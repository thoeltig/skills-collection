/**
 * TypeScript compiler filter.
 *
 * Runs `tsc --noEmit --pretty false --listFiles`. `--pretty false` is required: the default
 * pretty output is multi-line and ANSI-coloured, and cannot be parsed reliably. `--listFiles`
 * supplies the checked count, which is what makes the wrong-include-glob failure visible —
 * a tsconfig that matches nothing exits 0 and looks identical to a clean run.
 *
 * A solution-style tsconfig (`"files": []` plus `references`, the Angular CLI default) checks no
 * file itself, so the filter checks each project it references. The references come from
 * `tsc --showConfig`, which resolves comments and `extends`. Build mode (`tsc -b`) follows them too,
 * but writes `.tsbuildinfo` files into the project and skips projects it considers up to date.
 *
 *   node tsc.ts [tsconfig.json]
 */

import { dirname, isAbsolute, join, resolve } from 'node:path';

import {
  assert,
  exitCode,
  isEntryPoint,
  render,
  reportCheckFailure,
  type CheckResult,
  type Finding,
} from './contract.ts';
import { DEFAULT_TIMEOUT_MS, runNodeTool } from './run.ts';

const TOOL = 'tsc';

/** Projects reachable through references. A graph beyond this is a misconfiguration, not a large workspace. */
const MAX_PROJECTS = 50;

const DIAGNOSTIC = /^(.+?)\((\d+),(\d+)\): (?:error|warning) (TS\d+): (.*)$/;
const SOURCE_FILE = /\.(?:ts|tsx|mts|cts)$/;

export interface TscParse {
  readonly findings: readonly Finding[];
  readonly files: ReadonlySet<string>;
}

export function parseTsc(output: string): TscParse {
  const findings: Finding[] = [];
  const files = new Set<string>();

  for (const raw of output.split('\n')) {
    const line = raw.trim();
    if (line.length === 0) continue;

    const match = DIAGNOSTIC.exec(line);
    if (match !== null) {
      const [, file, lineNumber, column, code, detail] = match;
      assert(file !== undefined && lineNumber !== undefined, `malformed tsc diagnostic: ${line}`);
      findings.push({
        file,
        line: Number(lineNumber),
        column: Number(column ?? '0'),
        code: code ?? 'TS',
        detail: (detail ?? '').trim(),
      });
      continue;
    }

    // --listFiles emits one path per line. Library and dependency declarations are not ours.
    if (SOURCE_FILE.test(line) && !line.includes('node_modules')) files.add(line);
  }

  return { findings, files };
}

export type References =
  | { readonly ok: true; readonly projects: readonly string[] }
  | { readonly ok: false; readonly reason: string };

function hasEntries(value: unknown): boolean {
  return Array.isArray(value) && value.length > 0;
}

/**
 * The projects a solution-style config references, resolved against its directory. Empty when the
 * config names inputs of its own: then it is not a solution config, merely one matching nothing.
 */
export function parseReferences(showConfig: string, configDirectory: string): References {
  let config: unknown;
  try {
    config = JSON.parse(showConfig);
  } catch {
    return { ok: false, reason: `tsc --showConfig printed no JSON: ${showConfig.slice(0, 200)}` };
  }
  if (typeof config !== 'object' || config === null) {
    return { ok: false, reason: `tsc --showConfig printed no object: ${showConfig.slice(0, 200)}` };
  }

  const { files, include, references } = config as { files?: unknown; include?: unknown; references?: unknown };
  if (hasEntries(files) || hasEntries(include) || references === undefined) return { ok: true, projects: [] };
  if (!Array.isArray(references)) return { ok: false, reason: `references is not an array: ${JSON.stringify(references)}` };

  const projects: string[] = [];
  for (const reference of references as unknown[]) {
    const path = (reference as { path?: unknown } | null)?.path;
    if (typeof path !== 'string' || path.length === 0) {
      return { ok: false, reason: `reference without a path: ${JSON.stringify(reference)}` };
    }
    projects.push(isAbsolute(path) ? path : join(configDirectory, path));
  }
  return { ok: true, projects };
}

type ProjectCheck =
  | { readonly ok: true; readonly parse: TscParse }
  | { readonly ok: false; readonly reason: string; readonly detail: string };

function checkProject(project: string, cwd: string, timeoutMs: number): ProjectCheck {
  const run = runNodeTool('typescript', 'tsc', ['--noEmit', '--pretty', 'false', '--listFiles', '-p', project], timeoutMs, cwd);
  if (!run.ok) return { ok: false, reason: run.reason, detail: run.detail };

  const parse = parseTsc(`${run.stdout}\n${run.stderr}`);

  // tsc exits non-zero with no parseable diagnostic only when the invocation itself was wrong
  // (a bad flag, a missing tsconfig). That is a run failure, not a clean codebase.
  if (run.status !== 0 && parse.findings.length === 0) {
    return { ok: false, reason: 'NoDiagnostics', detail: `${project} exited ${run.status} with no diagnostics\n${run.stdout.slice(0, 2000)}` };
  }
  return { ok: true, parse };
}

function readReferences(project: string, cwd: string, timeoutMs: number): References {
  const run = runNodeTool('typescript', 'tsc', ['--showConfig', '-p', project], timeoutMs, cwd);
  if (!run.ok) return { ok: false, reason: `${run.reason}: ${run.detail}` };
  if (run.status !== 0) return { ok: false, reason: `tsc --showConfig exited ${run.status}: ${run.stdout.slice(0, 500)}` };
  const directory = project.endsWith('.json') ? dirname(project) : project;
  return parseReferences(run.stdout, directory);
}

/** The same file checked by two referenced projects reports its error once. */
function distinct(findings: readonly Finding[]): Finding[] {
  const seen = new Set<string>();
  return findings.filter((finding) => {
    const key = `${finding.file}|${finding.line}|${finding.column ?? 0}|${finding.code}|${finding.detail}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function checkTsc(
  project: string = 'tsconfig.json',
  cwd: string = process.cwd(),
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): CheckResult {
  const pending = [project];
  const visited = new Set<string>();
  const findings: Finding[] = [];
  const files = new Set<string>();

  while (pending.length > 0) {
    const next = pending.shift() as string;
    // `lib` and `lib/tsconfig.json` name the same project.
    const identity = resolve(cwd, next.endsWith('.json') ? next : join(next, 'tsconfig.json'));
    if (visited.has(identity)) continue;
    visited.add(identity);
    if (visited.size > MAX_PROJECTS) {
      return { ok: false, tool: TOOL, reason: 'TooManyProjects', detail: `${project} references more than ${MAX_PROJECTS} projects` };
    }

    const checked = checkProject(next, cwd, timeoutMs);
    if (!checked.ok) return { ok: false, tool: TOOL, reason: checked.reason, detail: checked.detail };
    findings.push(...checked.parse.findings);
    for (const file of checked.parse.files) files.add(file);
    if (checked.parse.files.size > 0 || checked.parse.findings.length > 0) continue;

    const references = readReferences(next, cwd, timeoutMs);
    if (!references.ok) return { ok: false, tool: TOOL, reason: 'UnreadableConfig', detail: `${next}: ${references.reason}` };
    pending.push(...references.projects);
  }

  assert(files.size > 0, `tsc checked 0 source files in ${project} and its references — the include glob matches nothing`);
  return { ok: true, report: { tool: TOOL, checked: files.size, findings: distinct(findings) } };
}

function main(argv: readonly string[]): number {
  const result = checkTsc(argv[0]);
  if (!result.ok) return reportCheckFailure(result);
  process.stdout.write(render(result.report));
  return exitCode(result.report);
}

if (isEntryPoint(import.meta.url)) process.exitCode = main(process.argv.slice(2));
