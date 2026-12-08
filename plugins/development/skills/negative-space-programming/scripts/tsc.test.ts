import { test } from 'node:test';
import expect from 'node:assert/strict';
import { join, resolve } from 'node:path';

import { parseReferences, parseTsc } from './tsc.ts';

// Shape of `tsc --showConfig` on an Angular CLI root tsconfig: no files key at all, references kept.
const SOLUTION = JSON.stringify({
  compilerOptions: { strict: true },
  references: [{ path: './tsconfig.app.json' }, { path: './tsconfig.spec.json' }],
});

test('resolves the references of a solution config against its directory', () => {
  const references = parseReferences(SOLUTION, 'web');

  expect.deepEqual(references, { ok: true, projects: [join('web', 'tsconfig.app.json'), join('web', 'tsconfig.spec.json')] });
});

test('keeps an absolute reference as written', () => {
  const absolute = resolve('/repo/lib/tsconfig.json');

  expect.deepEqual(parseReferences(JSON.stringify({ references: [{ path: absolute }] }), 'web'), { ok: true, projects: [absolute] });
});

test('follows no references of a config that names its own inputs', () => {
  const config = JSON.stringify({ files: ['src/main.ts'], references: [{ path: './lib' }] });

  expect.deepEqual(parseReferences(config, '.'), { ok: true, projects: [] });
});

test('returns no projects for a config without references', () => {
  expect.deepEqual(parseReferences(JSON.stringify({ compilerOptions: {} }), '.'), { ok: true, projects: [] });
});

test('rejects output that is not JSON', () => {
  const references = parseReferences('error TS5058: The specified path does not exist', '.');

  expect.equal(references.ok, false);
  if (!references.ok) expect.match(references.reason, /no JSON.*TS5058/);
});

test('rejects a reference without a path', () => {
  const references = parseReferences(JSON.stringify({ references: [{ prepend: true }] }), '.');

  expect.equal(references.ok, false);
  if (!references.ok) expect.match(references.reason, /reference without a path/);
});

test('collects listed source files apart from dependencies and reports diagnostics', () => {
  const output = [
    "src/main.ts(9,7): error TS2322: Type 'string' is not assignable to type 'number'.",
    'C:/web/node_modules/typescript/lib/lib.es2022.d.ts',
    'C:/web/src/main.ts',
    'C:/web/src/app/app.ts',
  ].join('\n');

  const { findings, files } = parseTsc(output);

  expect.deepEqual([...files], ['C:/web/src/main.ts', 'C:/web/src/app/app.ts']);
  expect.deepEqual(findings, [
    { file: 'src/main.ts', line: 9, column: 7, code: 'TS2322', detail: "Type 'string' is not assignable to type 'number'." },
  ]);
});
