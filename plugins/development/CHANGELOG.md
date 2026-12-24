# Changelog

All notable changes documented here.
Format: [Common Changelog](https://common-changelog.org)
Versioning: [Semantic Versioning](https://semver.org/spec/v2.0.0.html)

## [Unreleased]

## [2.0.0] - 2026-12-21

### Changed

- Prefer the built-in nullability and flow attributes in `csharp.md`, with a table of method shapes and the attribute each needs, and close discarded results by API shape instead of a vendor attribute
- Make CA2007 an error for libraries only; apps without a `SynchronizationContext` turn it off
- Scope analyzer suppressions: `.editorconfig` only for a rule that applies nowhere, otherwise `[SuppressMessage]` with a justification on the one type
- Describe the output contract independently of a specific filter, and recommend copying `scripts/` into the project where a stable path matters

### Added

- Add guidance for changes across two systems without a shared transaction: outbox, commit order, idempotent compensation and a reconciliation sweep
- Add classification rows for values read back from a store
- Add where a named domain exception may be caught, which dependencies count as platform and stay unwrapped, and bounded retries of named transient failures on idempotent operations

### Removed

- **Breaking:** remove the build check hook and its `.claude/build-check.json` configuration; `coder` runs the build and tests itself
- **Breaking:** remove the `dotnet-build`, `dotnet-test`, `node-test`, `tsc`, `eslint` and `inspectcode` filters and `run.ts`; the coverage and CRAP filters remain
- **Breaking:** remove the `explorer` agent; it moved to the `project-intel-tool` plugin
- Remove `jetbrains-annotations.md` and all JetBrains annotation guidance from `negative-space-programming`
- Remove `jb inspectcode` from the CI steps and the ReSharper command line tools from the container image in `setup.md`

## [1.5.1] - 2026-12-21

### Fixed

- Fix `dotnet-build.ts` dropping diagnostics whose code has lower-case letters, such as `xUnit1051`, and show the end of the output instead of the start when no diagnostic is found
- Fix `dotnet-test.ts` counting a test application twice when the closing summary repeats it, and reject runs where a test application wrote no report or the reports disagree with the console count
- Fix `tsc.ts` checking no file under a solution-style `tsconfig.json`: follow its project references and resolve them against the config's directory
- Fix `render` writing a column as a line range (`file:line-column`) instead of `file:line:column`
- Fix a wrong character in the `verifier` description and register the `batch_file_tools` and `project-intel-tool` servers for `coder` and `verifier`

## [1.5.0] - 2026-11-08

### Changed

- Make `verifier` a code review only: it runs no builds or tests and expects a change that already builds and passes
- Run the build check only around `coder`; `verifier` no longer gets the start state
- Run the build check on every `coder` stop, also when nothing changed

### Removed

- Remove the build check's result cache and tree hash
- Remove the sweep of session data left by sessions that never ended

## [1.4.1] - 2026-11-08

### Changed

- Let `coder` inherit the main session's tools instead of a fixed list
- Let `verifier` use every tool except `Edit`, `Write`, `NotebookEdit` and `batch_edit` instead of a fixed list
- Load CLAUDE.md files in `explorer`, so project maps and orientation notes guide its search

### Removed

- Remove the Bash guard hook; Bash calls of `coder` and `verifier` go through the normal permission settings

## [1.4.0] - 2026-11-02

### Changed

- Let `coder` follow the preloaded `negative-space-programming` skill instead of invoking it a second time, and drop its `Skill` tool

### Added

- Add a Bash guard hook: `coder` and `verifier` may only run the build and test filter scripts, `verifier` also read-only git

### Fixed

- Fix `verifier` lacking the Bash tool it needs for `git diff` and test runs
- Fix `coder` lacking Bash although it is told to run builds and tests
- Remove the malformed `mcpServers` field from `coder`

## [1.3.0] - 2026-11-02

### Added

- Add `coder`, `explorer` and `verifier` agents for delegated implementation, verbatim search and independent review
- Add a build-check hook that gives `coder` and `verifier` the build and test state at start and blocks a `coder` from finishing with new failures, configured by `.claude/build-check.json`
- Add `dotnet-test.ts` (xUnit v3 TRX) and `node-test.ts` with `node-test-reporter.ts` filters to `negative-space-programming`
- Add the rule that a boolean parameter switching behaviour becomes two functions or a closed union

### Changed

- Export `checkBuild` and `checkTsc` from the build filters and accept a working directory in `runTool` and `runNodeTool`, so the filters can be called from code

## [1.2.0] - 2026-11-02

### Added

- Add rules to `negative-space-programming`: what to do when an assertion fires, one structural writer for shared mutable state, idempotent replay steps, the "returns nothing" test heuristic, and a domain glossary in the agent instructions file

## [1.1.0] - 2026-09-28

### Changed

- **Breaking:** run the `negative-space-programming` filter scripts directly with Node ≥ 22.18 (`node <skill-dir>/scripts/<filter>.ts`) instead of copying and compiling them; relative imports now end in `.ts`
- **Breaking:** collect C# coverage with xUnit v3 on Microsoft.Testing.Platform and `Microsoft.Testing.Extensions.CodeCoverage` instead of coverlet on VSTest
- Merge all Cobertura reports per class and method in `coverage.ts` and `crap.ts`, so a gap is reported once instead of once per test project and target framework
- Fold compiler-generated classes into their declaring class and name lambdas and async state machines readably in coverage and CRAP findings
- Accept result directories as input for `coverage.ts` and `crap.ts`
- Collect TypeScript coverage with `c8 --reporter=cobertura`

### Added

- Add xUnit v3 test project setup to `csharp.md`: `global.json` runner, packages, fixture libraries, root `.editorconfig` section for `CA1707`/`CA2007` in test projects
- Add xUnit v3 test rules to `csharp.md`: `TestContext.Current.CancellationToken`, `ValueTask` lifecycle, conditional skips
- Add `node:test` tests for the Cobertura reader, `coverage.ts`, `crap.ts` and `dotnet-build.ts`
- Add `scripts/package.json` so the scripts load as ES modules under any parent `package.json`

### Fixed

- Fix `dotnet-build.ts` dropping project-level diagnostics without a position (`NU*`, `MSB*`) and reporting only an exit code
- Fix the documented Node coverage reporter: Node's test runner writes lcov, not Cobertura
- Fix the claim that coverlet is the only C# source of per-method complexity

## [1.0.1] - 2026-09-19

### Added

- Add some findings and learned lessons from real work to the `negative-space-programming` skill which should close some minor gaps

## [1.0.0] - 2026-09-15

_First release._

### Added

- Add `negative-space-programming` skill

[unreleased]: https://github.com/thoeltig/skills-collection/compare/Development_v2.0.0...HEAD
[2.0.0]: https://github.com/thoeltig/skills-collection/compare/Development_v1.5.1...Development_v2.0.0
[1.5.1]: https://github.com/thoeltig/skills-collection/compare/Development_v1.5.0...Development_v1.5.1
[1.5.0]: https://github.com/thoeltig/skills-collection/compare/Development_v1.4.1...Development_v1.5.0
[1.4.1]: https://github.com/thoeltig/skills-collection/compare/Development_v1.4.0...Development_v1.4.1
[1.4.0]: https://github.com/thoeltig/skills-collection/compare/Development_v1.3.0...Development_v1.4.0
[1.3.0]: https://github.com/thoeltig/skills-collection/compare/Development_v1.2.0...Development_v1.3.0
[1.2.0]: https://github.com/thoeltig/skills-collection/compare/Development_v1.1.0...Development_v1.2.0
[1.1.0]: https://github.com/thoeltig/skills-collection/compare/Development_v1.0.1...Development_v1.1.0
[1.0.1]: https://github.com/thoeltig/skills-collection/compare/Development_v1.0.0...Development_v1.0.1
[1.0.0]: https://github.com/thoeltig/skills-collection/releases/tag/Development_v1.0.0
