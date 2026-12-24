import { test } from 'node:test';
import expect from 'node:assert/strict';

import { render } from './contract.ts';

function locationOf(column: number | undefined): string {
  const finding = column === undefined
    ? { file: 'src/a.ts', line: 8, code: 'TS2322', detail: 'x' }
    : { file: 'src/a.ts', line: 8, column, code: 'TS2322', detail: 'x' };
  const output = render({ tool: 'tsc', checked: 1, findings: [finding] });
  const match = /^ {2}(\S+) {2}\[TS2322\]/m.exec(output);
  assert(match !== null, `no finding line in ${output}`);
  return match[1]!;
}

function assert(condition: boolean, message: string): asserts condition {
  expect.ok(condition, message);
}

test('renders line and column as file:line:column, not as a line range', () => {
  expect.equal(locationOf(22), 'src/a.ts:8:22');
});

test('renders an unknown column as file:line', () => {
  expect.equal(locationOf(undefined), 'src/a.ts:8');
  expect.equal(locationOf(0), 'src/a.ts:8');
});
