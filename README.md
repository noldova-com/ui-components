# UI Components for Angular

[![Build and test](https://github.com/noldova-com/ui-components/actions/workflows/build-and-test.yml/badge.svg?branch=main)](https://github.com/noldova-com/ui-components/actions/workflows/build-and-test.yml)
[![npm](https://badgen.net/npm/v/@noldova/ui.components.angular)](https://www.npmjs.com/package/@noldova/ui.components.angular)
[![License: MIT](https://badgen.net/static/license/MIT/blue)](LICENSE)

**Noldova's interface kit for Angular: design tokens, fonts, icons and components.**

It holds the design tokens (colors, text roles, spacing, radii and component metrics), the fonts and icons, and the Angular components that Noldova's products build their interfaces from.
The package is at `0.0.x` for now, and its API may change from one version to the next.

## Getting started

```bash
npm install @noldova/ui.components.angular
```

The kit's peers, Angular and RxJS, install at the exact versions it names, and its two CONTEXT packages within the range it names, as [the package's README](src/noldova.ui.components.angular/README.md) says.
[The package's README](src/noldova.ui.components.angular/README.md) says what an app needs and how to use code highlighting, Markdown, time formats, themes and the testing helpers; its type declarations document every export.

To report a bug or ask for a change, open an issue in this repository, as the organization's [contributing guide](https://github.com/noldova-com/.github/blob/main/CONTRIBUTING.md) says.
Report a security problem privately, as its [security policy](https://github.com/noldova-com/.github/blob/main/SECURITY.md) says.

## How it's built

- **Every file fully covered.** A full test run fails unless the kit's production code is fully covered, as [Coverage](#coverage) says.
- **Six targets.** Each change is built and tested on Linux, Windows and macOS, on x64 and arm64.
- **Reproducible.** A second build of the same commit packs a byte-identical archive.
- **Published from `main`** by the release workflow, with npm provenance, so each version names the commit it was built from.
- **Documented.** The kit's declarations document its whole public API.

## Build and test

The toolchain is Node.js 26.14.0 with npm 11.21.3, as `package.json` pins them.
The repository is one npm workspace: the root's `package.json` names the packages in `src/` as its workspaces and holds only TypeScript, the version Angular supports, which compiles the kit and checks each package's `scripts/`, and Node.js's types; each package's own `package.json` names what it uses, and the root's one `package-lock.json` holds every package the repository installs.
Each Angular package is its own Angular workspace: the kit's `src/noldova.ui.components.angular/` holds its `angular.json`, `tsconfig.json`, `tsconfig.spec.json` and `vitest.config.mts`, and the docs site's `src/noldova.ui.components.angular.docs/` its `angular.json` and `tsconfig.json`, which extends the kit's and runs its tests with the kit's `vitest.config.mts`; the kit's `tsconfig.json` and `scripts/tsconfig.json` extend the root's `tsconfig-base.json`; everything the kit's tests use is in its `tests/`, with the coverage plugin in `tests/coverage/`, the failed module request recorder's Node side in `tests/network/`, and the fixtures of the build and of the checks in `tests/fixtures/kit-bundles/`, `tests/fixtures/node-load/`, `tests/fixtures/failure-screenshot/` and `tests/fixtures/stuck-test/`, which the specs' compile leaves out.

```bash
npm run build:components
```

```bash
npm run build:docs
```

```bash
npm test
```

`npm run build:components` builds every components package, the kit today, `npm run build:docs` builds every docs site, the kit's docs site today, and `npm run build` builds everything, running `npm run build:components` then `npm run build:docs`.
`npm run build` passes what follows `--` to `npm run build:components` alone, and with anything after `--` it runs no `npm run build:docs`, since each option the kit's build takes builds nothing; so `npm run build --silent -- --list-copies` prints the kit's list below.
`npm run build:docs` builds no kit, and needs `npm run build:components` first, as [the docs site](documents/DOCS-SITE.md#commands) says.
The kit's build builds it each time: it compiles it, packs it into `_packages/` as `noldova-ui.components.angular-<version>.tgz`, at the version `version.json` holds, and installs the archive at the root without saving it.
It installs the npm packages first when `node_modules` is missing, and the browser for the Angular tests.
That `npm ci` runs again, up to three more times, through `src/noldova.ui.components.angular/scripts/processes/npm-ci.ts`, only when npm's debug log ends in `ETIMEDOUT` or `ECONNRESET` on a `read`, or on a download npm logs as `network aborted` with no syscall: npm retries a request until its response starts, but not a download that stalls after it, and each later run, 5, 30, then 60 seconds after the one before, reuses npm's cache, until the next would start more than 10 minutes after the first; it first prints the last requests in that log, and any other failure ends the build at once.
npm also drops an optional package whose download or unpacking fails and still passes, logging only `failed optional dependency` with the package's path, not the error; it never tries one whose `os` or `cpu` don't fit the machine, so each such package is one the machine needs (#348).
An `npm ci` that passed this way runs again in the same way when each package it left out has a fetch of its tarball logged with a 200 that wasn't a cache hit, a download that broke once its response began, or a 5xx; otherwise, or once those runs are spent, the build fails, printing npm's lines for those packages.
It writes into the package `glyphs.json`, the glyphs each exported part can draw and each exported model holds, which it reads from the kit's source as the [Part glyphs](#part-glyphs) check does, and which [KIT.md](documents/KIT.md#icons-a-site-subsets) describes; it compares the packed kit's `glyphs.json` with the file it wrote, byte for byte.
Each archive's `package.json` records the commit it was built from as `gitHead` when the clone has no changed tracked files and no untracked files that Git doesn't ignore, and leaves it out otherwise.
The kit's build also refuses an entry other than the testing entry that reaches `src/testing/` or Vitest.
`npm run docs:build -w src/noldova.ui.components.angular.docs` builds the docs site into `_build/docs` from the kit's source, `npm run docs:test -w src/noldova.ui.components.angular.docs` runs its tests, and `npm run docs:api -w src/noldova.ui.components.angular.docs` writes only its API reference; all three need `npm run build:components` first, as [the docs site](documents/DOCS-SITE.md) says.
At the root, `npm run test:docs` runs the docs site's tests as `npm run docs:test` does, on any platform, after `npm run build`.
`npm run build:components --silent -- --list-copies`, or `npm run build --silent -- --list-copies`, builds nothing and prints each file the build copies into the kit from outside its package, one per line, with tabs between its source, the package's name and its path inside the package, and then `end of copies`.
`npm run build:components --silent -- --inputs` builds nothing and prints each folder outside the package that the kit's stylesheets load files from, one per line.
Before it builds, the build checks the kit's `package.json`: its name, the version `__VERSION__`, its dependencies, development dependencies and peers as objects, every dependency pinned, any CONTEXT dependency at an exact version, and each CONTEXT peer at the range the kit's [README](src/noldova.ui.components.angular/README.md#what-an-app-needs) sets, from its exact development dependency.

The build loads the installed kit in Node.js without a bundler, after `@angular/compiler`, which partially compiled components need when they load unbuilt, and type-checks it with NodeNext resolution and `skipLibCheck` off, from `src/noldova.ui.components.angular/tests/fixtures/node-load/`.
It loads every entry but the testing entry, which imports Vitest and so loads only inside its test runner; that entry's declarations are type-checked.
The fixture names each entry in its own `await import`, so that the type check reads each one's declarations, `glyphs.json` and `package.json` as JSON, and the build fails first, naming the entry, when those imports and the kit's `package.json` exports with declarations or of a JSON file, but the testing entry, differ (`src/noldova.ui.components.angular/scripts/packages/node-load-entries.ts`).
The build also resolves two fresh installs of the packed kit, each in an empty project: one with only the peers the kit names at their versions, each CONTEXT range at its lowest, and one of the kit alone, which leaves npm to pick its peers.
Each fails when npm can't resolve it or finds any peer conflict, since it resolves with `--strict-peer-deps`.
A release's build, which the shared release workflow runs with `RELEASE_ADDONS` set, then adds Angular's build tools, `@angular/build`, at the kit's own development pin of them to the one alone, as a new app does after it installs the kit, and fails when npm can't resolve that; any other build, such as a pull request's or main's, skips that step and says so.
The step takes the pin rather than the kit's Angular version, since the build tools don't publish at every Angular version: Angular 22.3.0 came out with `@angular/build` only at 22.3.0-rc.0, and 0.0.14's release stopped there; Angular's newest check keeps the pin at the build tools' newest.
That step resolves as an app's own install does, without `--strict-peer-deps`, since the build tools' own optional packages conflict under strict peers: `@angular/build` 22.2.6's `@oxc-parser/binding-wasm32-wasi` 0.156.0 pins `@emnapi/core` 2.0.0-alpha.6, which its `@napi-rs/wasm-runtime` doesn't accept as a peer.
The step catches a newer Angular than the kit's, a patch or a minor in its major: `@angular/build`'s optional peers, such as `@angular/service-worker`, `@angular/platform-server` and `@angular/ssr`, resolve to their newest, which need that newer `@angular/core`, so even the build tools at the kit's pin stop with `ERESOLVE`, as they did with the kit at 22.2.1 once Angular's newest was 22.2.5, and at 22.2.5 once it was 22.2.6.
Each newer Angular then stops a release at this step, before its approval, until a kit version moves the kit's Angular to it; pull requests and main don't run this step, but the Angular's newest check below fails them first, so a version isn't tagged before the kit is on Angular's newest.
A new release of a package the kit's peers pull in can turn these steps red with no change here; the fix is a peer, a dependency or a pin in the kit's `package.json`, not a rerun.
It then compares the installed kit's declarations and API documentation with its source, and checks the types of each package's `scripts/`.
Those comparisons, and the kit's own build, which carries the documentation onto the declarations the Angular compiler writes, read the kit's source through TypeScript's compiler API in the same process, from `src/noldova.ui.components.angular/scripts/api/`.

`npm test` runs every test past the others' failures: the nativeElement assertions check, the browser APIs check, the OnPush strategies check, the poll and test limits check, the part glyphs check, on Linux x64 only the Kit bundles, the Kit copies, the Kit manifest and Angular's newest, the kit's Node.js tests, `src/noldova.ui.components.angular/tests/node/*.test.ts`, with `node --test`, of the symbols entry, the stylesheets that load the symbol font, the browser APIs check and the stuck test reporter, which no browser loads, and the kit's Angular specs, which must each report a result, with no test identity, the spec file and the titles of its suites and test, repeated, then, on Linux only, builds the docs site and tests it, as `npm run docs:build` and `npm run docs:test` do, as the static site it serves is the same on every platform.
With `NOLDOVA_SEPARATE_TEST=docs`, as the CI targets' tests set it, `npm test` leaves the docs site out, and the CI run's "Separate test" job checks it once, with `npm run build` and `npm run test:docs`.
The kit's Angular specs run in two runs of Angular's test builder, each in a browser of its own: first every test but those in a `describe(LayoutTraceFixture.suite, ...)`, then, from the spec files that hold one, only those. A layout trace records every tab of its browser, so in the first browser, under the whole suite, one could take over 10 seconds to end and keep another spec's trace from starting ([#198](https://github.com/noldova-com/ui-components/issues/198)); in the second only the tracing tests run. The spec files that run alone, as [Tests that run alone](#tests-that-run-alone) lists, take a third run of their own, with the builder's `isolate` option on, and the first two leave them out. Every run uses the Angular `part` configuration, and the script adds up their coverage as `npm run test:merge` does below, gating it on a whole run. The suite's title is in `src/noldova.ui.components.angular/tests/fixtures/layout-trace-suite.ts`, which the fixture and the script both read. After the runs, the script fails unless each test in any run's report passed or failed in exactly one of them, and each run after the first ran at least one test, so a traced test that both filters skip, or that both run, fails the run. Each run, and the docs site's run too through the same `BrowserSessionStages.runAsync`, sets `DEBUG` to `vitest:browser:playwright,vitest:browser:api,vite:deps`, added to any `DEBUG` already set, so its log holds the Playwright provider's few lines on each browser session, the last of which means the page's loading began, the browser API's on each session's orchestrator socket: its connects, its disconnects, a reconnect refused because its session closed, and pings it stopped answering, and Vite's dependency optimizer's, which show a rescan or a reload of the pages while the sessions connect; the script leaves the browser API's line on each command a test runs out of the log. When a session fails to connect within Vitest's connect timeout, on either output, the script names the browser's last stage, and each session's last provider stage and what its orchestrator did, from those lines ([#143](https://github.com/noldova-com/ui-components/issues/143)).
Vitest's own test and hook limits are timers in the browser page, which can't fire while the page doesn't answer, and the page sends its tests' progress from a timer too, so a stopped page held the docs site's run silent until the job's limit ([#270](https://github.com/noldova-com/ui-components/issues/270)). So each of the kit's runs and the docs site's run also report to `src/noldova.ui.components.angular/scripts/angular/stuck-test-reporter.ts`, in Vitest's main process, whose shape and limits come from Noldova's Git repository's, which the kit's `vitest.config.mts` adds through `scripts/angular/stuck-test-plugin.ts`: Angular's builder drops the configuration's own reporters when the command line names any, and a reporter Vitest loads by its path runs in Vite's module runner, whose stack mapping fails on its frames in each Playwright call's stack, so the plugin adds the reporter it imports to Vitest's resolved reporters. The reporter: every 5 seconds it checks how long each test file has been silent. Once a file's tests have started, when that passes the longer of the hook limit and the file's first unfinished test's limit by 30 seconds, it names the file and that test, `<file> > <test>`, or the file alone when Vitest's main process hasn't heard of its tests yet, as when its first test stops the page, as the browser sends a file's tests as they run; a file still loading after 100 seconds is named alone, and when no file is loading or running and the whole run has been silent for 100 seconds with files unfinished, it names each of them. The 100 seconds are over three times the longest start before a part's first file, 30.6 seconds on macOS x64 in main's last three Build and test runs of 2026-11-30. With the names, it gives each browser session's commands still running, such as a click or a viewport's resize, with the file that sent each and how long it has run, and what the session's page's main thread does, through the Chrome DevTools Protocol: busy, with the JavaScript stack the debugger's pause stops, idle when no JavaScript runs within 5 seconds of the pause, or silent when the page doesn't answer the pause. A page's debugger slows a run while it is on, so the reporter turns each page's on, with breakpoints and `debugger` statements off, only once the run stops: an idle page answers then, while a busy page, whose main thread no longer answers, is named unread. Over 91 of the kit's browser spec files, keeping each page's on from its first command took 4 to 35% longer than a run without the reporter on macOS and Windows, and turning it on only at the stop took within 3% of it; on Linux the test machine's run-to-run spread, 27 to 51 seconds, hid both, though arming at the stop was never slower than the run without the reporter in a round. Early arming, an option of `StuckTestPlugin` and the reporter, turns each page's on while the page still answers, before the session's first browser command runs, which reads a busy page's stack too, and waits for it at most 5 seconds; turning it on goes on past that, as a slow browser can still answer. A page whose debugger isn't on by the time the run stops is named unread, with the error that stopped it turning on, if any. The kit's runs arm early only when `NOLDOVA_STUCK_ARM_EARLY=1` is set, so in CI, flake-proof runs included, a busy page reads unread rather than its stack; setting it gets the stack in a run on a developer's computer or a test machine. After that report, on Linux, it reads each Chromium process the run launched from `/proc`, twice 1 second apart, for each thread's state, the kernel function it waits in and the CPU it used, and each renderer's native stack from the first of `eu-stack`, `gdb` and each of them through `sudo -n` that attaches, each tool killed after 10 seconds; a read that fails or takes over 60 seconds is named in one line, and on another system one line says the processes are read on Linux only ([#51](https://github.com/noldova-com/ui-components/issues/51)). It then stops the run with exit code 1. It reads Vitest's objects through interfaces of its own, in `scripts/angular/interfaces/`, as Vitest's types bring in the browser's, which the scripts' compile leaves out. Its Node.js test, `src/noldova.ui.components.angular/tests/node/stuck-test-reporter.test.ts`, reads busy, idle, silent and unread pages through stand-in DevTools sessions, runs the reporter on a stand-in project to show that by default it turns a page's debugger on only at the stop and reads a page that answers then, a page whose debugger turns on late, and a session's second arm, which waits for its first, and runs Vitest's browser mode with the reporter, from its plugin with short limits, on `tests/fixtures/stuck-test/`, where `NOLDOVA_STUCK_LOAD` and `NOLDOVA_STUCK_ARM_EARLY` set each run's load limit and early arming: on a test that loops forever, with early arming and without, a file whose import never settles, with a short load limit, and a test that passes a `debugger` statement, with early arming.
`npm test -- --shard=<part>/<parts>`, with 2 to 8 parts, runs only every `<parts>`-th spec file of the kit's sorted list, from the `<part>`-th, with the Angular `part` configuration, which keeps the coverage report in `_build/angular-coverage` without gating it, and runs the checks and the Node.js tests before the specs only in part 1.
`npm run test:merge -- <folder> <parts>`, with Node.js alone, first checks itself on small reports in a temporary folder, then adds up the coverage of the parts, each in a subfolder of `<folder>`, by where each function, statement and branch sits in its file, from only the parts that loaded the file, since a part that never loaded it maps it from its source and can map it otherwise, and fails as `npm test` does below the requirement in [Coverage](#coverage), naming what no part reached; it also fails when fewer subfolders than `<parts>` came, or when one holds no report or one that isn't JSON.
`npm test -- <filter>...` runs only the spec files and Node.js tests whose path from the repository root holds a filter, without the coverage gates, the nativeElement assertions check, the browser APIs check, the OnPush strategies check, the poll and test limits check, the part glyphs check, the Kit bundles, the Kit copies, the Kit manifest, Angular's newest and the docs site, and fails when nothing matches.
Each Angular test run keeps its JSON report in `_build/test-times/<project>`, `angular` for the kit's and `docs` for the docs site's, which the run empties first; a docs run that skips its tests leaves a note of why there instead.
`npm run test:timing`, after `npm test`, is the timing check that [Time per file](#time-per-file) describes, which judges those reports; CI doesn't run it yet, as [.github#75](https://github.com/noldova-com/.github/issues/75) says.
The root's `npm run build:components` and `npm test` run each workspace's own `build` and `test`, and `npm run build:docs` each workspace's own `docs:build`, passing on what follows `--`; each package's scripts run from its own folder, with paths relative to it, and write to the root's `_build/` and `_packages/`.
The kit's entry points are `src/noldova.ui.components.angular/scripts/build.ts` and `src/noldova.ui.components.angular/scripts/test.ts`, and the docs site's are in `src/noldova.ui.components.angular.docs/scripts/`.
The CI run passes two options, which the organization's shared workflow gives every repository:

```bash
npm test -- --skip-test-details --skip-coverage-details
```

The kit's test script accepts both without changing its output; besides them it takes only one `--shard=<part>/<parts>` and filters, as above, and refuses any other option.

## Checks

Every pull request into `main` must pass both checks before it merges.
A pull request adds no lines to [CHANGELOG.md](CHANGELOG.md), since each version's section is written when the version is released, as [Releases](#releases) says.

| Check | What it verifies |
|---|---|
| Check / Linked issue | `.github/workflows/require-linked-issue.yml`, the "PR" workflow: the PR description has a standalone `Issue: #N`, `Issue #N` or closing reference, such as `Closes #N`, that names an issue in this repository. |
| Check / Runner / Versions | The shared check's own call of the shared settings, which name the runner "Check / Linked issue" uses. |
| Build and test / Versions / Versions | The organization's shared settings, `.github`'s `versions.yml`, name the Node.js and npm versions and the runner for each target that "Build and test" uses. |
| Build and test / Plan the parts | It checks the caller's `shards`, `shard-outputs` and `separate-test` and lists the jobs below. |
| Build and test / Linux x64, Linux arm64, Windows x64, Windows arm64, macOS x64 (1 of 2), macOS x64 (2 of 2), macOS arm64 (1 of 2), macOS arm64 (2 of 2) | One job per target of `.github`'s shared `build-and-test.yml`, and two on each macOS target, whose tests take the longest, each running its half of the kit's spec files with `npm test -- --shard=<part>/2`, each on the GitHub-hosted runner the shared settings name for it: `npm run build` builds, packs and installs the kit, then builds the docs site; the toolchain is the Node.js and npm versions the shared settings name, Node.js 26.14.0 with npm 11.21.3 today; `.gitattributes` holds `* text=auto eol=lf`, and every tracked text file uses LF line endings and ends with exactly one newline; `npm test` runs the whole suite but the docs site, and the build and the tests leave every tracked file unchanged; a second build of the commit, in another folder, packs a byte-identical archive; and the archive passes the release's own check at the version `version.json` holds, in part 1 of a split target. |
| Build and test / Merge the parts of macOS x64, Merge the parts of macOS arm64 | With the caller's `shard-outputs: _build/angular-coverage`, each part keeps its coverage report, and one Linux x64 job per split target, with nothing installed, runs `npm run test:merge` on that target's parts, so macOS meets the kit's coverage requirement as the unsplit targets do. |
| Build and test / Separate test | One Linux x64 job builds as the targets do, the docs site included, then runs the docs site's tests, with their coverage and the built-site check, as `npm run test:docs`. |
| Build and test / End-to-end test | The shared workflow's end-to-end job, which runs only for a caller that names an `end-to-end` test; this repository names none, so it's skipped. |
| Build and test / All targets | Every target's jobs, each part of a split one, the plan, the merges of the parts and the separate test passed, and the end-to-end test passed or was skipped, and the shared settings named the versions and a runner for each target; it reports even when a job before it failed or was skipped, so `main` can require it. |

### Coverage

`npm test` measures the kit's coverage and `npm run docs:test` the docs site's, and each fails below this requirement; on a split target, `npm run test:merge` measures the kit's from all its parts together.
After every unfiltered run whose specs all pass, it names each function, statement and branch the specs never reached, by file, line and column, from the per-file report `_build/angular-coverage/coverage-final.json`, so a run that misses the requirement says what it missed; a spec that fails leaves no report, and a report it can't read is named in one line, with the result left to the thresholds.
The repository's automation, in each package's `scripts/`, has no coverage requirement: the build and the test run prove it, as the organization's testing standard says.

| Scope | Requirement |
|---|---|
| `src/noldova.ui.components.angular` | 100% of executable production code, measured by the component and service specs through the Angular unit-test builder, without the enum files and class-metadata calls that the Angular standard leaves out; the coverage plugin under `src/noldova.ui.components.angular/tests/coverage` marks those calls and reports how many it skipped. The Node.js entry's code, `src/symbols/`, `src/api/symbols.ts` and `src/app/exceptions/material-symbols.exception.ts`, loads in no browser, so the Angular specs leave it out and the Node.js tests measure it instead: `node --test --experimental-test-coverage` fails below 100% of its lines, branches and functions, in a whole run and in a shard's first part. |
| `src/noldova.ui.components.angular.docs` | 100% of executable production code, measured by the docs site's specs the same way, without its enum files and class-metadata calls and its entry points and server settings, `main.ts`, `main.server.ts`, `app.config.server.ts` and `app.routes.server.ts`, which run only in the browser's start and the prerender; the built-site check in `npm run docs:test` opens every page they produce. |

### OnPush strategies

A component, an example or a spec here writes a change detection strategy only as [Noldova's Angular standard](https://github.com/noldova-com/.github/blob/main/standards/stacks/ANGULAR.md) says, and the check below holds the code to it.
The OnPush strategies check, `src/noldova.ui.components.angular/scripts/checks/on-push-check.ts`, reads every TypeScript file, `.ts` and `.mts`, that git tracks under `src`, and fails on each `changeDetection` key, bare or quoted, whose value isn't `ChangeDetectionStrategy.Eager`, however its line is split, and on a shorthand `{ changeDetection }`, naming the file and line.
It first tests its own pattern on `ChangeDetectionStrategy.Eager` with and without spaces, which it accepts, and on other values, a quoted key and a shorthand, which it refuses, and fails when that test does.

### Product names

The kit is shared by every Noldova product, so its examples, specs, comments and documents name none of them: a product is `Example`, a host `example.com` or `example.noldova.com`.
The product names check, `src/noldova.ui.components.angular/scripts/checks/product-names-check.ts`, reads every text file git tracks, [CHANGELOG.md](CHANGELOG.md) too but its sections of version 0.0.47 and before, released before the check and kept as released, and fails on each of Noldova's product names in any case, written whole or with any run of spaces, hyphens and underscores between its words, naming the file and line; so a new version's notes name no product either.
Its Node.js test, `src/noldova.ui.components.angular/tests/node/product-names-check.test.ts`, runs it over a repository of its own.

### nativeElement assertions

A component fixture's `nativeElement` is typed `any`, so a spec reads its host through `DomFixture.host(fixture)`, in `src/noldova.ui.components.angular/tests/fixtures/dom.fixture.ts`, which narrows it with `instanceof HTMLElement` and throws when the host is anything else.
The nativeElement assertions check, `src/noldova.ui.components.angular/scripts/checks/native-element-assertion-check.ts`, reads every TypeScript file under `src/noldova.ui.components.angular/tests` and fails on each line that takes `nativeElement` as a type unchecked, naming the file and line.
It refuses an assertion, `… .nativeElement as HTMLElement` or `<HTMLElement>….nativeElement`, and an expression that ends in `.nativeElement`, through members, calls and indexes such as `fixture.debugElement.query(By.css("button")).nativeElement` or `children[0].nativeElement`, when it is read into a declaration, a parameter's default or a typed arrow that names a type other than `unknown`, returned, or assigned to a variable or property declared before.
It refuses as well an assertion of a query's result, `….querySelector(…) as HTMLElement` on any root, after a non-null `!`, and in a spread or an array too, such as `[...row.querySelectorAll(…)] as HTMLElement[]`, a tuple or `[row.querySelector(…), other] as HTMLElement[]`, though not when an item after the query holds brackets, as `[row.querySelector(…), items[0]]` does, and a query under `nativeElement`, such as `fixture.nativeElement.querySelector(…)` or `[...fixture.nativeElement.querySelectorAll(…)]`, read into a typed declaration or arrow or returned, and an angle-bracket assertion of a query on any root, `(<HTMLElement>row.querySelector(…))`.
The typed generic, `querySelector<HTMLElement>(…)`, stays allowed.
A spec reads such an element through the same fixture instead: `DomFixture.one(root, selector)` and `DomFixture.oneOf(root, selector, HTMLInputElement)` return the first match checked with `instanceof` and throw when nothing matches or the match is of another class, `DomFixture.maybe` returns `null` where nothing matches for a spec that expects the element absent, `DomFixture.all` and `allOf` check every match, and `DomFixture.present` checks that an element a spec found in a list is there.
It reads one line at a time: it refuses an assertion that a line break splits from its expression, a line that starts with `as HTMLElement`, `] as HTMLElement[]` or `as [HTMLElement, HTMLElement]`, or a code line that ends in `as`, but a read that a line break splits after its `=` passes, as does an untyped `nativeElement` passed to a typed parameter.

### Browser APIs

The kit supports the browsers `src/noldova.ui.components.angular/README.md` names, Safari 16.5 among them, so a part calls no browser API one of them lacks: whether an element is drawn comes from `ElementVisibility.isDrawn`, in `src/noldova.ui.components.angular/src/app/models/element-visibility.ts`, which reads the element's boxes, whether an ancestor skips its content, as one with `content-visibility: hidden` or a closed `<details>` does, and its computed `visibility` when asked, where `Element.checkVisibility()` exists only from Safari 17.4.
The browser APIs check, `src/noldova.ui.components.angular/scripts/checks/browser-api-check.ts`, reads every TypeScript file under `src/noldova.ui.components.angular/src` and `src/noldova.ui.components.angular.docs/src` and fails on each line that names `checkVisibility` as a whole word, so a call, an optional call `?.()`, an indexed `["checkVisibility"]()` and a borrowed `.call(…)` alike, naming the file and line and what to call instead; specs and fixtures, which run in Chromium only, may still call it.
Its Node.js test, `src/noldova.ui.components.angular/tests/node/browser-api-check.test.ts`, runs it over each of those forms.

### Part glyphs

The part glyphs check, `src/noldova.ui.components.angular/scripts/checks/part-glyphs-check.ts`, reads the glyphs each part the kit's entries export can draw, as the build writes them to the package's `glyphs.json`, with TypeScript's type checker over every source file under `src/noldova.ui.components.angular/src` but the specs.
A glyph is a string literal typed `IconName`, or, in a constant written `as const`, an icon name under a property whose name holds glyph or icon; an icon written between the symbol font's span tags in a template is one too, and so is an icon name a template gives an input, or model, that a part's selector places and types `IconName` or a list of them: the attribute's value, such as `icon="forum"`, or each quoted literal of a bound expression and each one between backticks with no interpolation, such as `[icon]="open() ? 'close' : 'menu'"` or ``[icon]="`forum`"``.
A part's list holds the glyphs its own file gives, those of the files it imports, not only for types, that its code uses or its template names, the icons its template draws as written, and the same of every part it imports, which it shows.
Each other class the entries export, a model such as `LinkReferenceAction`, gets a list of the glyphs of its files its code uses, such as the glyph it defaults to, when it has any, under `models`, since a part draws what a model holds.
The check fails on each glyph of the source that no part's or model's list holds, naming its file and line, since a part could draw it and a site's subset of the font would leave it out.
It first reads a small source of its own, with a part that shows another, a resources class with a used and an unused glyph, a template's glyph, icons handed to an input as written, a constant's, a model that defaults to a glyph and one that holds none, and fails when that reading differs from the one it expects.
A glyph a part takes as an input or a model field, such as `IconButtonComponent.icon`, is the site's own and in no list.

### Kit bundles

The Kit bundles check builds fourteen small apps against the packed kit, with production settings, and reads which modules each chunk of the build holds.
It runs on Linux x64 only, as the Kit copies and the Kit manifest checks do, since the release builds, packs and publishes the kit on Linux x64 (`.github`'s shared `release-npm.yml`), and the other targets' CI jobs are the longer ones; elsewhere `npm test` says it skipped them and Angular's newest.
The apps are in `src/noldova.ui.components.angular/tests/fixtures/kit-bundles/`, each with its own TypeScript configuration there and its project in the kit's `angular.json`, and they resolve `@noldova/ui.components.angular` to the installed package instead of its source.

| App | What its build must show |
|---|---|
| `bundle-typography`, which takes only the typography | No initial chunk holds the code highlighter, and no chunk holds its library or a grammar. |
| `bundle-code-block`, which shows a code block without highlighting | The same. |
| `bundle-code-block-entry`, which imports `CodeBlockComponent` and `ClipboardWriter` from `@noldova/ui.components.angular/code-block` alone, never the main entry, and provides its own writer | The same, and no chunk holds KaTeX or `markdown-it`. Its initial chunks hold the code block, its toolbar or its tooltip, so the cap can't pass on a start that dropped the block, and at most 345,000 bytes of code, about a twentieth above the 329,001 they held when the cap was set; the check writes the bytes on every run. |
| `bundle-site-code-block`, whose start shows `SiteCodeBlockComponent` with `ClipboardWriter` from `@noldova/ui.components.angular/site/code-block`, never the main entry, and provides its own writer | No chunk holds the code highlighter's library, a grammar, KaTeX or `markdown-it`. Its initial chunks hold the code block, but neither the tooltip's engine, `tooltip-engine.js`, nor the anchored overlay and the Angular CDK's dialog, overlay and portal the engine brings, which come in a lazy chunk once the block renders, as the kit's README, Lazy pages, says; the check prints the start's size. |
| `bundle-highlighted-code-block`, which adds `provideCodeHighlighting()` | No initial chunk holds the highlighter's library, and the grammars come in lazy chunks. |
| `bundle-highlighting-worker`, which adds `provideCodeHighlightingWorker` with a worker file that calls `serveCodeHighlighting` | The same, and a chunk built from the worker file holds every grammar the page's lazy chunks hold and imports no other chunk, since Angular's build leaves out the chunks a worker's lazy imports share. |
| `bundle-message`, which shows a message and adds `provideMarkdown()` | `markdown-it` comes in a lazy chunk; no chunk of the other twelve apps holds it. |
| `bundle-progress`, which binds `isDelayed` on a spinner and a progress bar | It builds, as an app that binds an input of a host directive needs that directive exported from the entry point, and no chunk holds the code highlighter, a grammar or `markdown-it`. |
| `bundle-menu`, which binds `disabled` and `triggered` on a menu group action | The same as `bundle-progress`. |
| `bundle-button`, which imports `ButtonComponent` alone | The same as `bundle-progress`. Of the kit's strings files, named `resources.js`, its chunks hold only the DOM names, `dom-resources.js`, and those of the classes the button reaches: the spinner's delay, `reveal-delay.resources.js`, the busy guard's, `busy-guard.resources.js`, and the clock's, `clock-tokens.resources.js` and `system-time-source.resources.js`. Its initial chunks hold at most 21,200 bytes of them, about a tenth above the 19,250 they held when the cap was set; the check writes the bytes on every run. |
| `bundle-lazy-code-block`, whose start imports `ButtonComponent` from `@noldova/ui.components.angular/button` and the typography painter from `@noldova/ui.components.angular/typography`, never the main entry, and which later loads three pages, as lazy routes do, one with `CodeBlockComponent` from `@noldova/ui.components.angular/code-block` | The same as `bundle-progress`, and no initial chunk holds the code block, its toolbar or its tooltip, which come in a lazy chunk, as the kit's README, Lazy pages, says; the code block's chunk holds its own strings and none of the kit's shared strings in `src/resources.ts`. With three lazy pages, Angular's build merges its chunks, as it does for an app with as many lazy routes. |
| `bundle-lazy-pages`, the same start and pages without the code block's page | Nothing of its own: the check compares its start with `bundle-lazy-code-block`'s. It writes both starts' sizes and fails when `bundle-lazy-code-block`'s start holds a file of the kit that this one doesn't, or when either holds the kit's shared strings in `src/resources.ts` or the code block's own strings, its copy and word-wrap strings and its lines' class, since a lazy page's parts add nothing to a start that doesn't use them, as the kit's README, Lazy pages, says. |
| `bundle-site`, whose start shows the site header and footer, a quiet search field in the header, a large one on its page and a hero, strip, section, card, repository section, questions and closing from `@noldova/ui.components.angular/site`, never the main entry, and which later loads the same three pages | No initial chunk holds a part of the kit other than the site header and footer and the parts they show, the site hero, strip, sections, cards, repository section, questions and closing, the button, the icon button, the tooltip, the choice pills, the spinner, the progress bar and the text field with its box, which its header's quiet search and its page's large one show, and none holds the kit's shared strings, `src/resources.ts`, or its icon list, `IconNames`; the check prints the start's size; the code block comes in a lazy chunk, as the kit's README, Lazy pages, says. |
| `bundle-site-frame`, whose start shows only the site header and footer, from `@noldova/ui.components.angular/site/header` and `@noldova/ui.components.angular/site/footer`, with `SiteStageService` from `@noldova/ui.components.angular/site/stage` giving its header's link, and which later loads a home page with a hero, strip, section, card, repository section, questions and closing from their own entries | No initial chunk holds the site hero, strip, sections, cards, repository section, questions or closing, and each comes in a lazy chunk; the initial chunks hold the site header and footer; the check prints the start's size, as the kit's README, Lazy pages, says. |

### Kit copies

The Kit copies check, `src/noldova.ui.components.angular/scripts/checks/kit-copies-check.ts`, reads the list of files the build copies into the kit from outside its package, `npm run build --silent -- --list-copies` in the kit's folder, after `npm run build:components`, since it reads the packed kit.
The list must be exactly `LICENSE`, the kit's `README.md` and every file of the kit's inputs, which `npm run build --silent -- --inputs` names in the kit's folder, then the line `end of copies`, and the packed kit must hold each one byte for byte.
The root's `npm run build --silent -- --list-copies`, which the release's archive check runs, must print the same list.
Both options must refuse another argument, exiting with 1, printing nothing on standard output and saying the option takes no other value.
In a temporary folder that holds only `LICENSE` and the kit's `package.json`, the list must name `LICENSE` alone, then `LICENSE` and the README once the README is there; the repository's own files are never moved.
Like the Kit bundles check, it runs on Linux x64 only.

### Kit manifest

The Kit manifest check, `src/noldova.ui.components.angular/scripts/checks/kit-manifest-check.ts`, runs the build's check of the kit's `package.json` on the kit's own, which must pass.
In a temporary folder, it names `@noldova/context.core` as a peer at `0.0.2`, `^0.0.2`, `>=0.0.2 <0.0.3`, `>=0.0.1 <0.1.0` and `>=0.0.2 <1.0.0` in turn, and the build's check must refuse each, naming the package.
It also takes the package out of the development dependencies, and pins it there at `^0.0.2` and at `>=0.0.2 <0.1.0`, and the build's check must refuse each, naming the package, and it gives the development dependencies as `"0.0.2"` and as `null`, which the build's check must refuse as not an object.
It also checks the range the build expects from a lowest version, `>=0.3.1 <0.4.0` from 0.3.1 and `>=1.2.3 <2.0.0` from 1.2.3, and the lowest version it reads back from each range, which the build's fresh install with the kit's peers installs.
Like the Kit bundles and the Kit copies checks, it runs on Linux x64 only.

### Angular's newest

The Angular's newest check, `src/noldova.ui.components.angular/scripts/checks/angular-newest-check.ts`, asks npm for the newest version, in the kit's major and not deprecated, of each `@angular/*` package the kit's `package.json` names, and of each `@angular/*` package that `@angular/build` at the kit's version takes as a peer, such as `@angular/service-worker`, `@angular/platform-server` and `@angular/ssr`.
It fails when any is ahead of the kit, naming each package with both versions: a package the kit names against the version the kit names, `@angular/ssr`, which follows the build tools' versions and gets patches of its own, against the kit's `@angular/build`, and any other against the kit's `@angular/core`.
An app's install of the kit with the build tools at the kit's version takes those peers at their newest, which need the newer `@angular/core`, so it stops with `ERESOLVE`, as a release's build does; this check says so on every pull request and in the nightly run, before a release tags a version.
A newer Angular can so turn every pull request red with no change here; the failure names each package ahead and its newest version, and the fix is a version pull request that moves the kit's `@angular/*` pins to Angular's newest and relocks, as [Releases](#releases) says.
When npm can't answer, as when the registry can't be reached or doesn't answer, the check fails with npm's own error rather than as a package ahead, and the specs after it still run: each `npm view` gives up after a 20 s fetch timeout and one retry, inside the check's 60 s limit for it.
The repository's automation has no spec runner of its own, as [Coverage](#coverage) says, so the check tests itself as it runs, as the Kit manifest check does: through a stand-in for npm, `scripts/checks/stood-in-npm.ts`, it passes with the kit at Angular's newest and with an `@angular/ssr` patch at the kit's build tools, and fails, as it must, on a peer ahead of the kit's `@angular/core`, naming that peer alone, while a deprecated newer version doesn't count; and it fails with the reason, and not as a package ahead, on each failure of npm: an error, an answer that isn't JSON, no answer in time, an error reading the build tools' peers, `npm_execpath` unset, and a kit that doesn't name `@angular/build`.
Like the Kit bundles, the Kit copies and the Kit manifest checks, it runs on Linux x64 only, and the nightly "Newest context" run, whose `npm test` runs it too, opens or comments on its issue when it fails.

### Hang limit

The kit's and the docs site's specs have one hang limit, 30 seconds for each test and each hook, set in `src/noldova.ui.components.angular/vitest.config.mts`; no spec sets its own, and `src/noldova.ui.components.angular/tests/hang-limit.spec.ts` checks that the run uses it.
The limit is at least three times the slowest test in main's runs: over the "Build and test" runs of 1d54803, 2f26351, b2316e9, e86e8b0 and 8af4e86, the slowest took 8.1 seconds, on Windows arm64, so 30 seconds is 3.7 times it.
The slowest `beforeAll`, measured with its spec file running alone, twice, on a Linux, a Windows and a macOS test machine, is the compiled language spec's grammar load, at most 821 ms, on Linux; the web language spec's took at most 717 ms, the TypeScript grammar's warm 416 ms, and the media reset and the tokenizer spec's first tokenizer at most 21 ms.
A test's time there includes its `beforeEach` and `afterEach` hooks, so the figure covers them too.
The `beforeAll` hooks, each under the same limit and outside the figure, are the media reset and the pointer's first move out of the page, which the browser starts inside it, in `src/noldova.ui.components.angular/tests/shared-page.setup.ts`, and the TypeScript grammar's warm in `src/noldova.ui.components.angular/tests/typescript-grammar.setup.ts`, which run once in every kit spec file; the grammar loads of `code-highlighter-languages-web.spec.ts` and `code-highlighter-languages-compiled.spec.ts`; and the first tokenizer of `code-tokenizer.spec.ts`, whose `afterAll`, the only one, disposes it.
Every poll is bounded at half the limit, 15 seconds, as [Fixed pauses](#fixed-pauses) says, so a poll that never passes fails first, with what it waited for, and stops; the hang-limit spec shows a hung `vi.waitFor`, a hung `expect.poll`, a hung `ChangeSignalFixture.untilAsync`, which every wait on a change runs on, and a layout that never settles failing on their bound with their own message.
A test that reaches either limit is a bug to fix, never a reason to raise it; Vitest names the test, and for a test that reaches the hang limit, the limit and the command it was waiting on.

### Poll and test limits

The poll and test limits check, `src/noldova.ui.components.angular/scripts/checks/poll-bound-check.ts`, reads every TypeScript file under the kit's `tests` and `src/testing` and the docs site's `tests`, with strings and comments read as blanks, and fails, naming the file and line, on a `vi.waitFor` or `vi.waitUntil` call that doesn't pass `HangLimitFixture.wait`, on a `DomChangeFixture.untilAsync` call given a limit after its check or a `ChangeSignalFixture.untilAsync` call given one after how it listens or a `LayoutSettleFixture.settledAsync` call given one after its pass, on a `timeout` key, such as a poll's or a test's own limit, on `vi.setConfig`, and on a test or suite given a third argument, or a hook a second, which can only be a limit or options of its own.
The hang-limit spec alone is left out, since it shows a hung poll with a short bound of its own.
It first tests itself on small sources, the shared bound passed, missing, in a string or overridden, for `vi.waitFor` and `vi.waitUntil`, a wait on the page's changes, on a change signal or for a layout to settle with and without a limit, a poll's and a test's own limits, as a number, a name or an expression after an inline or a named callback, a regular expression and a comment, and fails when that test does.

### Time per file

The organization's testing standard has a component spec file's median test finish in under 100 ms, measured on a test machine, and README list each component test over 1 second with its time and cause.
Every spec here, the kit's and the docs site's, is a component spec, since each runs in the browser through Angular's test builder.

`npm run test:timing`, after `npm test`, is the timing check; it runs no spec, and judges the times the last `npm test` kept in `_build/test-times/<project>`, each of the run's Angular test builder reports, so a filtered or sharded run's files are judged alone.
From the kit's folder it judges the kit's specs, and from the docs site's folder, on Linux, the docs site's; from the repository's root it does both.
It takes no spec file names, and fails when given any: to time some files, `npm test -- <names>` runs them first.
It fails when npm test kept no times, unless npm test skipped the docs site's tests and left its note why, as with `NOLDOVA_SEPARATE_TEST=docs`, which it prints.
It takes each test's median over the reports that hold it, with `TestTimingCheck.median` from `@noldova/context.testing`, leaving failed tests out, and fails a spec file whose tests' median is over 100 ms times the limit factor `NOLDOVA_TIMING_LIMIT_FACTOR`, 1 when unset; it fails when the factor isn't a number of 1 or more.
It also prints each test whose median is over 1 second, which the list below holds.
CI doesn't turn on the shared workflow's `test-times` input yet, which would run it on Linux x64 after the tests with the factor at 2: there it would judge one run with coverage on, whose times are up to about twice those of a run without coverage, so the files over the line change from run to run, and [.github#75](https://github.com/noldova-com/.github/issues/75) asks the workflow to time a run without coverage, or several; on a test machine, `npm test -- <names>` then `npm run test:timing` with the factor set judges a run of those files.
Its code is `src/noldova.ui.components.angular/scripts/angular/angular-test-timing.ts`, with the kept reports in `scripts/angular/test-times.ts`, run by `scripts/angular/angular-timing-script.ts`, which each package's `scripts/test-timing.ts` or `scripts/test-docs-timing.ts` starts.
Before it judges, it checks itself on small reports in a temporary folder: a file within the budget, over twice it and within twice it at factor 2, over it at factor 1, a test's median over reports, a test over 1 second, a failed test, a file missing from a report and a missing report, and the factor's reading; it fails when that check does.

The files below were over 100 ms, at factor 1, on a Linux, a Windows or a macOS test machine under the whole suite, when the check ran the suite itself, three times; [#148](https://github.com/noldova-com/ui-components/issues/148) brought them down from 76.
Each is listed below by kind with its median test on one test machine of each system, a cell within the budget saying so, and the docs site's tests running only on Linux.
The times are from one run of `npm run test:timing` on each system at 9bb5b36, while [#178](https://github.com/noldova-com/ui-components/issues/178) is open; the notes after the list that give a file's time alone say so, beside these cells.
A file near the line may fall either side on another run: against a run on each of the same machines at 9265927, 4 files left the list and 5 joined it, besides the spinner's, which #178 changed between them.
A cause is measured where its kind says so; where it says not measured, it names only what the tests do.

The Gallery's Focus and Hover cell specs render each specimen on its own, one test each, then give each Focus cell the real keyboard focus, or move a real pointer onto each Hover cell, and read the cell's computed styles until they match.
One test in each renders its whole section and checks which specimens hold a cell of the state, so a specimen added to the section is checked too.
Measured on a Linux test machine with one spec file running, a test's setup takes about 50 ms: parking the pointer 15 ms, rendering 5 to 10 ms, settling 5 to 12 ms, the Shift key a Focus test presses 8 ms and reducing motion and resetting it 2 to 13 ms; then each pointer move takes about 16 ms, a frame.
Each of these is a frame or a round trip to the browser that the check needs, so none was cut.
Under the whole suite their files' medians are those in the table below.
The slowest are the feed's tests, 600 to 700 ms on Linux, rendering its virtual feed and its messages; the diff view's Focus test, about 280 ms; the button's Hover test, about 300 ms for its seven pointer moves; and each file's section test, which renders its whole section.

| File | Linux | Windows | macOS |
|---|---|---|---|
| `gallery-state-focus-content.spec.ts` | 196 ms | 262 ms | within |
| `gallery-state-focus-forms.spec.ts` | 150 ms | 172 ms | within |
| `gallery-state-focus-navigation.spec.ts` | 169 ms | 195 ms | within |
| `gallery-state-focus-overlays.spec.ts` | 125 ms | 182 ms | within |
| `gallery-state-hover-content.spec.ts` | 194 ms | 258 ms | within |
| `gallery-state-hover-forms.spec.ts` | 148 ms | 232 ms | within |
| `gallery-state-hover-navigation.spec.ts` | 164 ms | 227 ms | within |
| `gallery-state-hover-overlays.spec.ts` | 133 ms | 178 ms | within |

The Gallery's section specs render a whole section, or the whole Gallery, and read its specimens.
Rendering the navigation and content sections is measured above; the other sections' share is not measured.

| File | Linux | Windows | macOS |
|---|---|---|---|
| `gallery-feed.component.spec.ts` | 994 ms | 1097 ms | 138 ms |
| `gallery-message.component.spec.ts` | 357 ms | 374 ms | within |
| `gallery-overlays.component.spec.ts` | within | 165 ms | within |
| `gallery-virtual-feed.component.spec.ts` | 667 ms | 713 ms | 177 ms |
| `gallery.component.spec.ts` | 158 ms | within | within |

The feed's, the virtual feed's and the messages' specs wait for what they read to settle through `LayoutSettleFixture.settledAsync`, a pass of it a stable fixture and two frames in the messages' spec, a stable fixture, a frame and a task in the virtual feed's, and a stable fixture and a task, without a frame, in the feed's, whose stand-ins wait on no frame for anything it reads.
With three such rounds to a pass, in 285 settles over five runs on one test machine of each system, what they read never changed again after a round that left it unchanged, so [#176](https://github.com/noldova-com/ui-components/issues/176) made a pass one round, with the same check.
What stays is rendering their messages, measured in two of those runs on each system.
The message states' 25 messages with Markdown and code take 200 to 690 ms to render at once on Linux, 190 to 820 ms on Windows and 60 to 120 ms on macOS.
That render is Angular's own work, spread over creating its views and components and its after-render hooks with no one part standing out, and the shared page keeps no elements, styles or heap from one spec file to the next.
Since [#319](https://github.com/noldova-com/ui-components/issues/319) the messages' spec reads them first once its fixture is stable, so one settle pass confirms them rather than a second after the first: three filtered runs of the Gallery left no file over the line on Linux and the messages' spec within it on macOS, while two such runs on Windows put it at 347.7 and 356.6 ms against 397.9 ms for main, in runs where main had 11 files over.
The virtual feed's five lists then take 400 to 1,080 ms, 420 to 1,500 ms and 120 to 260 ms of frames as they lay out their rows.
Since #289 the feed's spec renders stand-ins for its messages and its virtual feed, which their own specs render, and the virtual feed's spec renders its lists 6rem tall; [#296](https://github.com/noldova-com/ui-components/issues/296) follows what stays over the budget in the two, the waits for the layout to settle and the first test's warm-up.
Cutting those two specs' settle passes to the frames above left them over the budget in filtered runs on the test machines: three runs of the two files at factor 2 put the feed's median test at 235, 330 and 263 ms on Linux, Windows and macOS, and the virtual feed's at 215 and 255 ms on macOS and Windows; three runs of the whole Gallery put the virtual feed's at 282 and 261 ms on Linux and Windows, and the virtual feed's file took 1.37 to 1.90 s across the three Linux runs, so the first test's warm-up is what #296 took next.
That warm-up had two parts: the browser starts a page's pointer inside it, so the first test ended with the move out of the page, about 85 to 135 ms on Linux, which the shared setup now makes before the page's first spec file's tests; and the first render of a page's own components, which the first test on a page still pays, about 130 ms more than a later render of the same components on Linux: a component's first creation on a page builds its template and adds its styles, and a generic warm-up of Angular takes only about 13 ms, so no shared step pays it ahead.
Since then the virtual feed's tests that read some of its cells hide the others, whose lists then lay out no rows.
In three filtered runs on each system, judged at factor 2, the two files were within the line on Linux and macOS and the virtual feed's median test was 203.4 ms on Windows, and the whole Gallery had none over on Windows and macOS and the message states' spec, at 246.8 ms, on Linux.
On Windows the virtual feed's median test stays over the line, at 203.4 ms in those runs and 206.4 ms in a probe run of the two files since, and that is its known cost there: its tests spend 100 to 700 ms in their first stable fixture, which is the page's own work, its long tasks adding up to about as much, rendering the 19 to 36 rows of messages with Markdown and code that the virtual list's 600px overscan brings into its 6rem list.
Its settle passes measure rows in 3 to 17 ms in all.
An overscan tied to a short list's view height broke a following feed's end, its first render there, a reply followed as it streams, a smooth scroll's full distance and a saved position near it, which all need the rows beyond the view measured before the view reaches them, so the overscan stays at 600px.
These three files' rows are from one run of `npm run test:timing` on each system with that change, under more load than the 9bb5b36 rows beside them: on Linux and Windows the check found 82 and 88 files over the budget in those runs.
A run of main without the change on the same machines, which found 75 and 71, gave the feed's 1,186, 1,088 and 283 ms, the messages' 508, 529 and 217 ms and the virtual feed's 877, 929 and 433 ms, on Linux, Windows and macOS.

The code block's specs render a block and wait for its layout to settle over animation frames.
Measured on a macOS test machine in the code-size specs: the waits for the layout to settle and for frames were the largest phases.
Measured on a Linux test machine for [#174](https://github.com/noldova-com/ui-components/issues/174), what stays:

- A pixel read, in the `settled-pixels`, `forced-highlights`, `forced-spans` and `lines` specs, goes through `ScreenshotFixture.pixelsAsync`, which asks Chromium's DevTools protocol for the page's pixels clipped to the element, rounded out to whole pixels; it gives the same bytes as Playwright's screenshot of the element in a median 33 ms on macOS, 39 ms on Linux and 42 ms on Windows, against Playwright's 67, 168 and 215 ms.
  A read costs the same whatever its size, so reading less doesn't help; each read covers every pixel its check compares, and the forced-colors tests take one read, of the block and of a plain twin below it in the same host at a whole pixel's offset, through `ScreenshotFixture.piecesAsync`, and the others two or three reads each.
- The streaming specs follow each scroll and each change of the code with one rendered frame, an animation frame and the task after it, through `RenderedFrameFixture.nextAsync()`: the block follows its end in a `ResizeObserver` callback, which runs after that frame's layout, so a check that nothing moved has seen the frame a move would come in, though no event signals it.
  A check that the block followed its end waits two frames, checking after each, and fails if the block hasn't reached its end by the second or leaves it once there, through `CodeBlockHarness.followedAsync`.
  Where a check waits for the follow itself, as the streaming spec's newest-line test does after each new line, it waits on the page's changes for the block to reach its end, with no frame before.
  With these waits, a `ScrollEndFollower` that always follows fails the streaming-scroll and streaming-return specs, and one that never follows fails the streaming and streaming-return specs, on Linux and macOS test machines.
- The scrollbar and settled-layout specs wait for their layout to settle, through `CodeBlockHarness.settledAsync`, a pass of one rendered frame and a stable fixture at a time, until a pass leaves what the spec names of the layout unchanged.
  The token-colors spec waits for the forced-colors media query's change before it settles, since the block puts its highlights back in that change's listener, which the browser runs at its next rendering step.
- The `lines` spec presses real keys and clicks with a real pointer: a click costs 60 to 155 ms and a key 10 to 30 ms.
  The Run specs `run-keys` and `run-state` press real keys, Enter and Space in one call, and click Run with Playwright's `force`, each click just after `PressFixture.blockers` finds Run shown, enabled, uncovered and not moving, the checks `force` skips; a button counts as moving only while it or an element holding it animates its place or size, such as a transform, an inset, a width or a margin, since Playwright's stable check reads its box, so neither a fade nor Run's own spinner does.
- A pixel read waits for no frame before it, since it draws a fresh frame of the page as it is; a forced-colors drawing waits one rendered frame after forced colors turn on, for the block's listener of that media change, and turning forced colors off sends nothing when none are emulated.
- `code-block-highlighting-start.component.spec.ts` checks a page's first TypeScript highlight, which takes 335 to 705 ms; [#184](https://github.com/noldova-com/ui-components/issues/184) keeps that cost of the product's in view.

`src/noldova.ui.components.angular/tests/typescript-grammar.setup.ts` highlights a TypeScript sample once a page, through the highlighter's own tokenizer, before each spec file's first test, so that cost doesn't fall on whichever test renders the page's first block: with it, a page's first code block render took 124 to 149 ms instead of 335 to 705 ms.
The code highlighter's specs and `code-block-highlighting-start.component.spec.ts` skip it, matched by name, so those that check a grammar's first load find it unloaded; they pay for it unless an earlier spec file on their page has already warmed it, as they did before when an earlier file showed a code block.
The language specs check each language's colors, not a first load, and skip it only by that name; the web and compiled ones highlight no TypeScript, so the warm would only load a grammar they never use.
The language specs, `code-highlighter-languages-web.spec.ts` and `code-highlighter-languages-compiled.spec.ts`, load all their languages' grammars together in a `beforeAll`, into the page's one shared Shiki primitive, `CodeHighlightingFixture.sharedShiki`, so that load falls before their tests rather than in each language's test; each test still gets its own `CodeHighlighter`, which finds its grammar loaded, highlights its sample and checks each token's place.

The code block's rows are from one run of `npm run test:timing` on each system naming these nine files together, as [#174](https://github.com/noldova-com/ui-components/issues/174) measures them, so they share one browser; their time is bound by the waits their checks need, a frame for each layout the code block follows or each scroll event that must land before the next growth, and a forced-colors switch and a screenshot for each forced-colors drawing.

| File | Linux | Windows | macOS |
|---|---|---|---|
| `code-block-forced-highlights.component.spec.ts` | 156 ms | within | 270 ms |
| `code-block-forced-spans.component.spec.ts` | 323 ms | within | 314 ms |
| `code-block-run-keys.component.spec.ts` | 150 ms | within | within |
| `code-block-run-state.component.spec.ts` | 191 ms | within | within |
| `code-block-settled-layout.component.spec.ts` | 183 ms | within | 134 ms |
| `code-block-settled-pixels.component.spec.ts` | 160 ms | 133 ms | 202 ms |
| `code-block-streaming-return.component.spec.ts` | within | within | 150 ms |
| `code-block-streaming.component.spec.ts` | within | within | 166 ms |
| `code-block-streaming-scroll.component.spec.ts` | 120 ms | within | 272 ms |

The virtual list's specs step rendered frames, checking each frame of a scroll, a drag or a key press, so their time is bound by the frames their checks need and by the machine that runs them.
[#178](https://github.com/noldova-com/ui-components/issues/178) cut the focus ring's, kit rows' and spinner's settles to a pass of one rendered frame, and the spinner's file was within the budget on every system at 9bb5b36.
It then measured the rest on one test machine of each system, three runs each: in `virtual-list.component.spec.ts` the settles take about 22 seconds of a run, about 100 ms a test, at 276 places, and 103 of them never changed the list's rows or scroll.
Of those 103, the 4 after a step that gives the list nothing to lay out, its busy or a field's state outside it or a click on a control that resizes nothing, now wait for a stable fixture only; the rest follow a step that can move the list, so their frame is what the test checks.
On a Windows test machine with only their two files running, the focus ring's median test took about 71 ms and the kit rows' about 85 ms, settles being 65 to 80% of each test, against the table's 171 ms and 134 ms under the whole suite.

| File | Linux | Windows | macOS |
|---|---|---|---|
| `virtual-list-focus-ring.component.spec.ts` | 124 ms | 171 ms | within |
| `virtual-list-kit-rows.spec.ts` | within | 134 ms | within |
| `virtual-list.component.spec.ts` | 150 ms | 151 ms | 132 ms |

`message-popover.spec.ts` opens a popover from a message's actions or footer end with the keyboard, with the pointer away, and checks what the message shows meanwhile.
Four of its six tests wait out a fade of the message's actions twice, as the trigger takes the focus and once the popover has closed: the message's opacity transition of 120 ms.
Measured in three runs on one test machine of each system, each wait took 97 to 171 ms on Linux, 88 to 154 ms on Windows and 129 to 152 ms on macOS, and parking the pointer before it 80 to 604 ms, 125 to 730 ms and 42 to 69 ms, a park that now hovers at once, as the paragraph below says.
Its tests now finish each fade at once, through the transition's own `finish()`, and read the opacity it ends at, which is what they check, so an opacity that never changes still fails.
Before that, its median test took 622 ms on Linux, 593 ms on Windows and 401 ms on macOS in the loaded runs of the Gallery's rows above, against 555, 563 and 402 ms in the runs of main before them; with the park at once, it took 432, 441 and 374 ms in the runs of the table below.

The pointer specs move the real pointer through Vitest's `userEvent.hover`, which first waits until Playwright finds the target visible, still over frames and able to take events.
Measured on one test machine of each system, a hover took about 120 ms on Linux and Windows and about 50 ms on macOS, most of it those waits.
A hover whose target is laid out and still now goes through `PointerFixture.hoverAsync` with `isForced`, which moves the real pointer at once, and the test still reads the look the pointer gives, so a hover that lands elsewhere still fails.
That is the tab action's buttons and the docs site's search field, and was `AppearanceFixture.parkPointerAsync`'s move onto a fixed 4 px element of its own until the change below; a hover after a scroll or an opening, such as the scroll reveal's on its area, keeps Playwright's waits.
The docs site's search spec types `zqzq` where it typed a 17-character query, for its check that nothing matches, since a key took about 90 ms on Linux; it still types key by key, as search as you type sees it.
The table gives each file's median test before and after that change, in three runs on one test machine of each system, each switching between the two, every test still followed by the pointer's move off the page that [#199](https://github.com/noldova-com/ui-components/issues/199) measured.

| File | Linux | Windows | macOS |
|---|---|---|---|
| `icon-button-tab-action.component.spec.ts` | 246 to 116 ms | 256 to 132 ms | 116 to 50 ms |
| `scroll-reveal.service.spec.ts` | 319 to 152 ms | 226 to 165 ms | 101 to 68 ms |
| `tab-leading.component.spec.ts` | 174 to 102 ms | 164 to 120 ms | 67 to 33 ms |
| `toolbar-button-open-pressed.component.spec.ts` | 215 to 138 ms | 202 to 182 ms | 100 to 67 ms |
| docs site, `docs-search.component.spec.ts` | 341 to 287 ms | not run | not run |

What stays in these files is the pointer moves, clicks and keys their checks make, and the move off the page.

`AppearanceFixture.parkPointerAsync` now moves the pointer off the page, just outside the window's top left corner, the same move as the move off the page after each test, and fails if anything in the page is still hovered; that move then has nothing to do, so a test that parks the pointer makes one forced move where it made two.
A forced move took 56 to 66 ms on Linux and Windows and about 16 ms on macOS, measured with nine of these files running alone in three runs on one test machine of each system.
The park still shows its 4 px element in the corner, for a test to hover when it moves the pointer away from something later; while the pointer is off the page, the page's `html` and `body` aren't hovered, so the page's own scrollbar thumb, which shows on a hovered element, stays hidden, and no spec reads it.
The table gives each file's median test before and after that change, with only the park's spec files running, in three runs on one test machine of each system, each switching between the two:

| File | Linux | Windows | macOS |
|---|---|---|---|
| `message-popover.spec.ts` | 560 to 443 ms | 486 to 508 ms | 375 to 368 ms |
| `scroll-reveal.service.spec.ts` | 243 to 153 ms | 178 to 152 ms | 67 to 50 ms |
| `split-button.component.spec.ts` | 134 to 71 ms | 76 to 52 ms | 6 to 7 ms |
| `tab-leading.component.spec.ts` | 172 to 101 ms | 132 to 102 ms | 33 to 17 ms |
| `toolbar-button-open-pressed.component.spec.ts` | 218 to 90 ms | 141 to 116 ms | 67 to 50 ms |

What stays in the scroll reveal's spec is its hovers after a scroll, which keep Playwright's waits, and in the popover's its pointer park, as above.
In the same runs of the nine files alone, the tab action's spec spends 154 to 157 ms a test on Linux and Windows in the forced hovers onto the tab close and the action whose look it reads, and the configuration table's row hover spec 76 to 81 ms in its forced hovers onto the cells it checks, each followed by the move off the page, so neither was cut.
Measured in the same way, some files are bound by a wait their checks need, so none was cut:

- `short-screenshot-names.spec.ts` takes a real screenshot in each test, 60 to 106 ms each on macOS; its tests took 169 to 403 ms on Linux and Windows.
- `hang-limit.spec.ts` waits out its 100 ms stand-in for the shared bound in three of its five tests, 104 to 114 ms a test on Linux and Windows.
- `gallery-overlays.component.spec.ts` renders its section, about 170 ms a test on Linux and Windows against 20 ms on macOS.
- The docs site's `tokens-page.component.spec.ts` renders the tokens page, 180 to 630 ms a test on Linux.
- The docs site's `docs-on-this-page.component.spec.ts` goes to every page of the catalog in one test, which took 8.3 seconds on Linux in the run that timed each test for #176, against the 3,300 ms the list of tests over 1 second below gives from the timing check at 60fda17; that run's probe timed every test as it ran, which adds its own time.

The configuration table's row hover spec and the focus start spec now move the real pointer at once too, onto cells and buttons laid out and still: the hovers through `PointerFixture.hoverAsync` with `isForced`, each followed by a check that the cell is hovered, and the clicks with Playwright's `force`, each followed by a check that the button has the focus.
Unlike the list above, the two tables below give each file's median test in runs of a few files alone, next to the cells the timing check at 9bb5b36 gave it under the whole suite; a file alone runs faster than under the whole suite, and its time alone also moves with what else runs beside it.
Measured in three runs on one test machine of each system, each switching between main and that change, with only these two files running:

| File | Timing check, Linux, Windows, macOS | Alone, Linux | Alone, Windows | Alone, macOS |
|---|---|---|---|---|
| `configuration-table-row-hover.component.spec.ts` | within, 132 ms, within | 101 to 67 ms | 197 to 166 ms | 66 to 34 ms |
| `focus-start.fixture.spec.ts` | 127 ms, within, within | 115 to 84 ms | 357 to 161 ms | 77 to 46 ms |

On Windows, what stays in a test is the forced hovers, 61 ms, or the forced clicks, 113 ms, and the move off the page, about 48 ms.
The other files near the line, measured before that change in three runs on one test machine of each system, with these seven files running together:

| File | Timing check, Linux, Windows, macOS | Alone, Linux, Windows, macOS | Where the time goes |
|---|---|---|---|
| `message-shell-runs.component.spec.ts` | 138 ms, 170 ms, within | 123 ms, 112 ms, 68 ms | Most of it outside the pointer and the keys, in rendering and settling its messages; its Run clicks take 96 ms a test on Linux on average. |
| `pointer-rest.fixture.spec.ts` | within, 127 ms, within | 165 ms, 148 ms, 65 ms | Its real hovers, about 110 ms a test on Linux, are the moves it checks the leave against, so none is forced. |
| `virtual-list-focus-ring.component.spec.ts` | 124 ms, 171 ms, within | 229 ms, 167 ms, 108 ms | Real clicks, key presses and the list's scroll over frames, with none of them over 50 ms a test on average. |
| `gallery.component.spec.ts` | 158 ms, within, within | 106 ms, 94 ms, 20 ms | Within the line in these runs. |
| `gallery-forms.component.spec.ts` | within, within, within | 96 ms, 104 ms, 14 ms | Within the line in both. |

The focus ring's 167 ms on Windows here and its 71 ms in the paragraph on the virtual list's settles above are both runs without the whole suite, on different days and loads: that one ran its file and the kit rows' alone, and this one ran seven files together, through a probe that times each test's phases, on a Windows machine whose speed moved within the hour, as the row hover spec's 146 ms and 197 ms before the change, on the same machine eight minutes apart, show.

The focus ring spec now clicks its articles, and the slot between two of them, at once too, with Playwright's `force`, each click followed by the test's existing check of where the focus went; the Jump to latest button, which shows and moves, keeps its real click.
Measured in three runs on one test machine of each system, each switching between main and that change, with only this file running, its median test went from 180 to 148 ms on Linux, from 165 to 114 ms on Windows, and from 74 to 80 ms on macOS, where it was within the line before and after the change, and its clicks from 78 to 34 ms a test on Linux and from 72 to 16 ms on Windows.
On Linux what stays in that test, about 113 ms, is the render, the Tab and the move off the page that every test in the file has, its theme tests taking about 75 ms with no click, so the file stays over the line on Linux under [#176](https://github.com/noldova-com/ui-components/issues/176).

Not measured here: the Gallery overlay container spec, which [#199](https://github.com/noldova-com/ui-components/issues/199) takes.

| File | Linux | Windows | macOS |
|---|---|---|---|
| `gallery-overlay-container.spec.ts` | 146 ms | 136 ms | within |

The tests over 1 second, waiting for the Owner's acceptance: every one the timing check printed at 60fda17 on one Linux, one Windows and one macOS test machine, each with its slowest median of three runs there, rounded up to 100 ms, and its cause, from what the test does, or the issue that measures it: The Gallery's Focus and Hover cell rows were printed for #173 on the same three systems, after their specs were split by specimen.

| Test | Time | Cause |
|---|---|---|
| `markdown-view.component.spec.ts`, while its text streams: lays out its text in one frame of every three while it streams, as each burst reveals more, and in every frame once the stream ends, until the text is whole | 9900 ms | It runs the browser's performance trace twice, over 30 and then 6 frames on the fake timers, and counts the layouts in it. |
| `tooltip.directive.spec.ts`: reads no layout when a change on the page covers its anchor and the pointer leaves for the cover, and hides once the pointer moves on away from both | 8300 ms | It runs the browser's performance trace around a pointer leave, then moves the real pointer away and waits for the tooltip to hide. |
| `failed-module-requests.setup.spec.ts`: prints, when the port's socket listing never ends, that it couldn't be listed once the listing's limit stopped it, and the run's close waits for that | 5400 ms | Its listing never ends, so the probe waits out its 5-second limit, counted in turns of the event loop; measured for #340, one run on each system. |
| `markdown-view.component.spec.ts`, while its text streams: streams a 10,000-character reply in 100-character batches through its first and last 1,000 characters and 1,000-character batches between, parsing only each batch and the text not yet settled, and changing nodes after each batch and in each frame in proportion to the text it adds or reveals | 3300 ms | It sets 28 lengths of the reply, and after each steps 3 frames of 16 ms on the fake timers, 112 steps in all. |
| docs site, `docs-on-this-page.component.spec.ts`: lists exactly the sections of every page the menu links, with the Specification's second- and third-level headings nested under it | 3300 ms | It goes through the router to every page of the catalog and waits for each page's headings and outline. |
| `tool-call.component.spec.ts`: folds its words, then its status word, then its kind's icon as the panel narrows, and unfolds them in turn as it widens, each at one width and with one class change, and again when its spacing changes, in the fixture.contrast theme | 2800 ms | For each fold level it bisects the panel's width, about 9 resizes, each settling over frames, then measures the crossings again. |
| `gallery.component.spec.ts`: draws every specimen's name in a kit section, the navigation's, in its scope's strong text color | 2700 ms | Not measured; #176 takes its file. |
| `gallery.component.spec.ts`: colors the code in its code blocks though the app provides no code highlighting | 2600 ms | Not measured; #176 takes its file. |
| `virtual-list.component.spec.ts`: holds an element taller than the view where the view shows it, in every frame as the row grows and shrinks above it, and lets it go once the person scrolls | 2400 ms | Not measured alone; its file's tests spend about 80% of their time waiting for rendered frames at 60 Hz, as #178 measured. |
| `gallery.component.spec.ts`: shows every control listed under the kit's _GalleryNavigationComponent in a scope | 2400 ms | Not measured; #176 takes its file. |
| `virtual-list.component.spec.ts`: never moves a row it shows back when a smooth scroll near the start measures rows that grew by more than the space before them, which sets the scroll position at once | 2300 ms | It scrolls up from row 300, 90 px at a time, letting each step settle for up to 10 frames, then records a smooth scroll on every frame. |
| `gallery-state-focus-navigation.spec.ts`: shows in each of the Focus cells of nol-gallery-feed the look its control has when it really holds the keyboard focus | 2300 ms | It renders the feed on its own, with its virtual feed and its messages, gives each of its Focus cells the real keyboard focus and reads its computed styles. |
| `kit.spec.ts`, kit styles in forced colors: draws the sash's bar and the drop line in the highlight and grips in the text color, where they were drawn with fills alone | 2100 ms | It renders the whole Gallery navigation section under forced colors before reading computed colors. |
| `kit.spec.ts`, kit styles in forced colors: fills the navigation section's selected tab, current tree row, pressed… with the highlight, their text and icons in the highlighted text without the backplate the system draws behind text | 1800 ms | It renders the whole Gallery navigation section under forced colors before reading computed colors. |
| `virtual-list.component.spec.ts`, scrolled frame by frame through 10,000 rows: never shows the loading line on any frame of a scrollbar drag from the top to the end over rows of mixed heights from a source that answers within a frame, and fills the rows in view within three frames of each step | 1800 ms | It jumps the scroll position in 30 steps from top to end, with up to 3 frames each. |
| `gallery-state-hover-navigation.spec.ts`: shows in each of the Hover cells of nol-gallery-feed the look its control has when the pointer is really over it | 1800 ms | It renders the feed on its own, with its virtual feed and its messages, moves a real pointer onto each of its Hover cells and reads its computed styles until they match. |
| `kit.spec.ts`, kit styles in forced colors: outlines every hovered control of the content section with a dashed highlight, since the hover fill is forced away, and rings every focused one with the highlight at twice the border width, a field, a select, a checked pill and a selected tab included | 1700 ms | It renders the whole Gallery content section under forced colors before reading each Hover and Focus cell's outline. |
| `gallery-virtual-feed.component.spec.ts`: reads older messages at a local store's speed, and shows a slow source in a cell of its own, marked with a class of its own, whose loading line shows once a read has taken 250 ms | 1700 ms | It renders the virtual feed's Default and Slow source lists of messages with Markdown and code, the other cells hidden, and waits for them to settle; the time is from before the other cells were hidden, and in three filtered runs of the Gallery since, on each system, it stayed under 1 second. |
| `gallery-state-focus-navigation.spec.ts`: finds a Focus cell in every specimen of the section but one marked noFocus, and only in the specimens above | 1700 ms | It renders the whole navigation section, with its feed, and reads which specimens hold a Focus cell. |
| `link-reference-chip.component.spec.ts`: gives the app each card link's address on a click, a middle click or Enter, as a link's, and hides the card | 1600 ms | It renders the chip 9 times, each with a real hover, a real click and a wait for the card to close. |
| `appearance-fixture.spec.ts`: waits out a scroll's reveal and the thumb's transitions before it reads the thumb hidden, and then shown on hover | 1500 ms | It waits out a scroll's reveal and the thumb's transitions, then hovers the area with the real pointer and waits out the transitions again. |
| `markdown-view.component.spec.ts`, while its text streams: keeps a streaming code's ended lines past the reveal as empty token spans, the text never past the reveal and never laid out more than a line below it in any frame, with forced colors | 1500 ms | It streams 40 code lines in 5 reveals, settling each until highlighted and stepping 10 frames, then up to 500 more frames. |
| `virtual-list.component.spec.ts`: holds an element from where a click above it puts it when its row starts inside the view, in every frame as the row then grows below and above it | 1500 ms | It steps 80 rendered frames, 20 for each of four reads. |
| `virtual-list.component.spec.ts`, scrolled frame by frame through 10,000 rows: holds the scroll height and writes no scrollTop through a thumb drag in rtl to both ends, its rows following one way, and moves nothing on release | 1500 ms | It drags the thumb in 24 steps, with up to 3 frames each and 3 more after the release. |
| `message.component.spec.ts`: streams Markdown 200 characters at a time to 5,000, then 5,000 at a time to 15,000, changing and moving no block above the one that grows | 1500 ms | It renders a reply at 27 lengths up to 15,000 characters of Markdown with code, lists and tables, and measures the blocks above the growing one after each. |
| `kit.spec.ts`, kit styles in forced colors: outlines every hovered control of the navigation section with a dashed highlight, since the hover fill is forced away, and rings every focused one with the highlight at twice the border width, a field, a select, a checked pill and a selected tab included | 1500 ms | It renders the whole Gallery navigation section under forced colors before reading each Hover and Focus cell's outline. |
| `virtual-list.component.spec.ts`, scrolled frame by frame through 10,000 rows: holds the scroll height and writes no scrollTop through a thumb drag in ltr to both ends, its rows following one way, and moves nothing on release | 1400 ms | It drags the thumb in 24 steps, with up to 3 frames each and 3 more after the release. |
| `gallery-virtual-feed.component.spec.ts`: shows a conversation of 10,000 messages at its end, each named by its author and time, with code among them | 1400 ms | It renders the virtual feed's Default list of messages with Markdown and code, the other cells hidden, and waits for it to settle; the time is from before the other cells were hidden, and in three filtered runs of the Gallery since, on each system, it stayed under 1 second. |
| `markdown-view.component.spec.ts`, while its text streams: keeps a streaming code's ended lines past the reveal as empty token spans, the text never past the reveal and never laid out more than a line below it in any frame, with the fixture.contrast theme in Dark mode | 1400 ms | It streams 40 code lines in 5 reveals, settling each until highlighted and stepping 10 frames, then up to 500 more frames. |
| `gallery-state-hover-navigation.spec.ts`: finds a Hover cell in every specimen of the section but one marked noHover, and only in the specimens above | 1400 ms | It renders the whole navigation section, with its feed, and reads which specimens hold a Hover cell. |
| `gallery-state-hover-forms.spec.ts`: finds a Hover cell in every specimen of the section but one marked noHover, and only in the specimens above | 1400 ms | It renders the whole forms section and reads which specimens hold a Hover cell. |
| `gallery-virtual-feed.component.spec.ts`: streams a reply word by word at its end, which the feed follows and marks busy meanwhile, and the message announces its end politely | 1300 ms | It renders the virtual feed's Default list of messages with Markdown and code, the other cells hidden, and waits for it to settle; the time is from before the other cells were hidden, and in three filtered runs of the Gallery since, on each system, it stayed under 1 second. |
| `diff-view.component.spec.ts`: heads each file with its path, status and counts, a rename with both paths, and its state below the header | 1300 ms | Not measured; #176 takes its file. |
| `gallery.component.spec.ts`: gives every section in the kit's _GalleryNavigationComponent a long-text row, except a section marked noLongText, which has none | 1300 ms | Not measured; #176 takes its file. |
| `virtual-list.component.spec.ts`, scrolled frame by frame through 10,000 rows: never shows the loading line or a blank row in view on any frame of a fast wheel, 800 px a frame, over rows of mixed heights from a source that answers two frames later, from row 500 past row 1000 | 1300 ms | Not measured alone; its file's tests spend about 80% of their time waiting for rendered frames at 60 Hz, as #178 measured. |
| `group-header.component.spec.ts`: starts its twistie's ink at the section text's start, folded and open, at rest and hovered, in both directions, with its hover fill on its own edges, in the fixture.contrast theme in Dark mode | 1300 ms | It takes 8 screenshots, one for each direction, fold and hover, to find where the twistie's ink starts. |
| `failed-module-requests.setup.spec.ts`: reads a refused connect on every localhost address as refused when Node's event loop stalls past the probe's limit before the refusal is read | 1300 ms | It blocks Node's thread until another process's connects to the port end, then 1 second more, past the probe's 500 ms limit; measured for #340, one run on each system. |
| `gallery.component.spec.ts`: keeps each long-text specimen in the kit's _GalleryNavigationComponent at most 12rem wide and inside its cell, with nothing spilling out of it | 1200 ms | Not measured; #176 takes its file. |
| `virtual-list.component.spec.ts`: keeps a focused article rendered, with the focus in it, while the keys scroll far from it | 1200 ms | It presses Page Up 20 times as real keys in a 1,000-row feed, letting each press settle for up to 10 frames. |
| `group-header.component.spec.ts`: starts its twistie's ink at the section text's start, folded and open, at rest and hovered, in both directions, with its hover fill on its own edges, in the noldova.default theme in Light mode | 1200 ms | It takes 8 screenshots, one for each direction, fold and hover, to find where the twistie's ink starts. |
| `gallery-virtual-feed.component.spec.ts`: fits each feed cell's feed, list and button in a cell narrower than the list's 30rem | 1200 ms | It renders the virtual feed's five lists of messages with Markdown and code, since it reads every cell, and waits for them to settle. |
| `gallery-virtual-feed.component.spec.ts`: shows a newest-first feed at its top, where a row added at the top shows | 1200 ms | It renders the virtual feed's Newest first list of messages with Markdown and code, the other cells hidden, and waits for it to settle; the time is from before the other cells were hidden, and in three filtered runs of the Gallery since, on each system, it stayed under 1 second. |
| `gallery-state-focus-content.spec.ts`: finds a Focus cell in every specimen of the section but one marked noFocus, and only in the specimens above | 1200 ms | It renders the whole content section and reads which specimens hold a Focus cell. |
| `failed-module-requests.setup.spec.ts`: reads a socket listing that ended while Node's event loop stalled past the probe's limit, rather than stopping it as run out | 1200 ms | It blocks Node's thread until the listing's marker file appears, then 1 second more, past the probe's 500 ms limit; measured for #340, one run on each system. |
| `tool-call.component.spec.ts`: folds its words, then its status word, then its kind's icon as the panel narrows, and unfolds them in turn as it widens, each at one width and with one class change, and again when its spacing changes, in the noldova.default theme | 1100 ms | For each fold level it bisects the panel's width, about 9 resizes, each settling over frames, then measures the crossings again. |
| `virtual-list-focus-ring.component.spec.ts`: shows no ring when a click between articles focuses the feed and the arrows, Page Up, Page Down, Home or End follow | 1100 ms | One real click and 6 real key presses, each settling over about 6 frames. |
| `virtual-list-focus-ring.component.spec.ts`: shows no ring when a click on an article is followed by the arrows, Page Up, Page Down, Home or End | 1100 ms | One real click and 6 real key presses, each settling over about 6 frames. |
| `virtual-list.component.spec.ts`, scrolled frame by frame through 10,000 rows: never shows the loading line or a blank row in view on any frame of a fast wheel, 800 px a frame, over rows of mixed heights from a source that answers two frames later, from row 0 past row 500 | 1100 ms | Not measured alone; its file's tests spend about 80% of their time waiting for rendered frames at 60 Hz, as #178 measured. |

`src/noldova.ui.components.angular/tests/app/models/markdown.reader.spec.ts` is the slowest file whose median test fits: its streaming specs read the whole text after every length they stream, through the reader's real paragraph step and margin, `markdownParagraphStep` and `markdownParagraphMargin`, 1000 and 500 characters, which stay as they are.
Two kinds of spec keep their time down by what they render.
The Gallery's Focus and Hover specs, `gallery-state-focus-sections.spec.ts` and `gallery-state-hover-sections.spec.ts`, render each of the kit's sections alone, with the others stood in for: the whole Gallery took about half of the 15-second limit a test then had to render on macOS x64.
The docs site's page specs check the desktop and phone widths; only the tables' fit, in `component-page.component.spec.ts` and `docs-shell.component.spec.ts`, runs at every width the site promises, on every page that holds a table or may gain one.

### Fixed pauses

Angular specs wait for what the page signals with `DomChangeFixture.untilAsync`, from `src/noldova.ui.components.angular/tests/fixtures/dom-change.fixture.ts`, which runs its check again on each change anywhere in the document, a move of focus or of the pointer, a scroll, an image's load or failure and a transition's run, start, end or cancel, and fails at the shared bound with the check's own failure.
What changes no part of the page, such as a frame request, a test double's state or code's CSS highlights, a spec waits for on a `ChangeSignalFixture`, from `src/noldova.ui.components.angular/tests/fixtures/change-signal.fixture.ts`, which the spec or its test double fires as the state changes, and on which `DomChangeFixture` is built: the test time source fires it on each timer, frame or idle callback it gains or loses, the code worker fixtures on each start and answer, the highlighter's worker bed on each error, and `CodeHighlightsFixture.watch()` on each highlight the page's `CodeHighlights` adds or takes back.
A resting opacity, such as a message footer's once its transition ends, a spec waits for with `RestingOpacityFixture.atAsync`, from `src/noldova.ui.components.angular/tests/fixtures/resting-opacity.fixture.ts`, built on `DomChangeFixture`, whose first read must already show the change, the value or a running animation, and which fails naming every read's value, running animations, time and frames.
Each wait's check runs at once and never gives a promise; a check that does fails the wait.
No spec pauses for a fixed time but the two waits below.
Every poll, and every wait on a change, has one bound, half the [hang limit](#hang-limit): `vitest.config.mts` gives it to `expect.poll`, and each `vi.waitFor` or `vi.waitUntil`, which take no bound from the config, passes `HangLimitFixture.wait`, from `src/noldova.ui.components.angular/tests/fixtures/hang-limit.fixture.ts`, which reads it from there, as `ChangeSignalFixture.untilAsync` does for every wait on a change; the [poll and test limits](#poll-and-test-limits) check holds every poll and wait to it.

- The one real deadline a spec waits out is 20 ms: `src/noldova.ui.components.angular/tests/fixtures/live-region.fixture.spec.ts` checks that `LiveRegionFixture.spokenAsync` fails, naming its limit, when the region speaks nothing within it.
- `LayoutTraceFixture.startAsync`, in `src/noldova.ui.components.angular/tests/fixtures/layout-trace.fixture.ts`, tries again every 50 ms, for up to 10 seconds, while the browser refuses its trace because a spec file in another tab is tracing. The browser tells only the tab that started a trace when it ends, so there is no event to wait for. A spec waits only while another trace runs. A trace records every tab, and under the whole suite one of a few milliseconds can hold tens of thousands of other tabs' events, so `LayoutTraceFixture.endAsync` has the browser hand the trace back as one stream and frees it for the next trace before reading that stream; sent event by event, such a trace held the browser for up to 20 seconds on macOS ([#198](https://github.com/noldova-com/ui-components/issues/198)).

Specs poll only where no signal serves:

- A grammar the code highlighter loads on the page is a promise it keeps to itself, and asking it for tokens would start the very load the spec counts, so these poll, every millisecond, for the load to end or the next idle callback to be asked for: `CodeHighlighterFixture.idleStepsAsync` in `src/noldova.ui.components.angular/tests/fixtures/code-highlighter.fixture.ts`, `code-block-highlighting-start.component.spec.ts`, `code-highlighter-worker-preload.spec.ts` and `src/noldova.ui.components.angular/tests/testing/models/code-highlighting-fixture.spec.ts`.
- A description the browser's accessibility tree gives a button is read through a server command, and the tree catches up with the page after its changes, so no page signal says when it is current, and a wait on a change takes no async check: `tooltip.directive.spec.ts` polls its ten reads of a description with `vi.waitFor` and the shared bound.
- A layout that has stopped moving fires no event, and the shape it settles into isn't known before, so `LayoutSettleFixture.settledAsync`, in `src/noldova.ui.components.angular/tests/fixtures/layout-settle.fixture.ts`, reads what a spec names of it once a pass of the spec's own, a frame and a stable fixture unless the spec says otherwise, until a pass leaves it as it was, and fails at the shared bound, naming what it waited on and its last shape: `configuration-table.directive.spec.ts`'s table and grid classes as a table fits its width, `tool-call.component.spec.ts`'s nested calls' classes; a tooltip's, card's or menu's place in the `tab`, `tooltip`, `tool-call`, `link-reference-chip`, `menu-item`, `menu-item-chevron`, `menu-trigger`, `context-menu-trigger`, `menu-group`, `menu-group-action` and `message` specs; the code block's advance, highlights, spans and lines, through `CodeBlockHarness.settledAsync` in `src/noldova.ui.components.angular/tests/fixtures/code-block-harness.fixture.ts`; the code blocks' and run outputs' places and scroll in the `message-run` and `message-shell-runs` specs; and a feed's rows and scroll in `diff-view.component.spec.ts`, `virtual-list-kit-rows.spec.ts`, `virtual-list.component.spec.ts`, `virtual-list-fractional-end.spec.ts`, `virtual-list-focus-ring.component.spec.ts`, `virtual-list-spinner.component.spec.ts`, `message.component.spec.ts` and the `gallery-message` and `gallery-virtual-feed` specs; a reply history's rows and scroll in `virtual-list-frame-late-feed.spec.ts`, whose pass is two frames, as its source answers a frame late; the feed's elements and height in the `gallery-feed` spec, whose pass is a stable fixture and a task; and a feed's rows and scroll in `virtual-list-settled.spec.ts`, whose pass is one rendered frame, to show they don't move after the list's `isSettled` turns true and that the list stays unsettled while a read or an image decode waits.
- The hang-limit spec polls for a condition that never holds, to show the bound ending it.

Specs wait a fixed number of frames to show that something doesn't change or doesn't happen, which no event signals; to let the browser's next rendering step run, which paints and sends transition and animation events and which a DOM wait doesn't ask for, before they read pixels or what such an event does; or to make a step start in a frame of its own.
Each count covers the frames the code it checks runs in.
A spec that steps a test time source a frame at a time, to check each frame, waits for nothing: the code it checks runs on that clock.

- `dialog.component.spec.ts`: a press with a secondary button or from Close starts no drag, a pointer past the window's edge moves the dialog no further, and a drag doesn't move it while it is maximized.
- `select.component.spec.ts`: its value's option stays in view, and a press on a disabled option changes nothing.
- `mention-field-chips.spec.ts`: a full box's field getting shorter raises no resize loop error and changes no scroll or width.
- `tool-call.component.spec.ts`: a long title keeps its toggle a span, and a cut title with no tooltip side opens none; and a scroll key waits for the next rendered frame, so the output is in a rendered frame before the key, as no person can press a key on a scroller the page hasn't rendered ([#451](https://github.com/noldova-com/ui-components/issues/451)).
- `frame-count.fixture.spec.ts`: the frames counted, that a frame counts only once it has rendered, and that a stopped count doesn't move.
- `quick-input.component.spec.ts`: Tab away and a blur show no tooltip.
- `diff-view.component.spec.ts`: the forced-color highlights and the selection are painted before the spec reads their pixels.
- `checkbox.component.spec.ts`, `choice-row.component.spec.ts`, `switch.component.spec.ts` and `radio.component.spec.ts`: a disabled control keeps focus, and a key or a click changes nothing.
- `message-column.component.spec.ts`: no tooltip opens without a description.
- `configuration-table.directive.spec.ts`: a short value stays wide and a table doesn't go on to its narrowest, a destroyed table changes no class, and a fitted table's layout doesn't flip again; two frames let pending fits drain before an observer starts.
- `menu-group.component.spec.ts`: two focus moves start in a frame of their own and keep the scroll the first made, and a settled box is the first one painted.
- `virtual-list.component.spec.ts`: a part's or a revealed row's top, the scroll, the view and a held jump stay the same in every sampled frame, and no loading line or blank row shows; its simulated drags, wheels and smooth scrolls step the test time source frame by frame.
- `anchored-overlay.spec.ts`: a settled box is the first one, and no reposition follows an open.
- `tree-drag-session-zoom.spec.ts`: a zoom change starts in a frame of its own, and leaves the drawn size unchanged until the drag's next tick.
- `virtual-list-frame-late-feed.spec.ts`: a row's growth starts in the frame after the source's late answer adds it, and the next row in the frame after that, as a reply history's store and its host bring them.
- `tab.component.spec.ts`, `tooltip.directive.spec.ts`, `menu-item.component.spec.ts`, `menu-trigger.directive.spec.ts`, `context-menu-trigger.directive.spec.ts` and `menu-group-action.directive.spec.ts`: no tooltip, menu or submenu opens, an open one stays, and the focus stays where it is, where nothing should change; a tooltip stays shown while the pointer crosses the gap to it.
- `dialog.service.spec.ts`: a backdrop shows in the frame after it opens, its fade-in ends before the spec listens, an older backdrop is gone once a rendering step has sent its fade's end, while a newer one stays, or when its fade is cut short, and a dialog keeps its own focus when no control matches its first focus.
- `message.component.spec.ts` and `message-run.component.spec.ts`: no tooltip without tooltip text, and a short run adds no scroll space after its measure; their streaming specs step a test time source frame by frame.
- `virtual-list-focus-ring.component.spec.ts`: keys after a click keep the focus where it is and show no ring.
- The code block's specs: a write to a line the block no longer follows adds no highlight (`code-block-spans`), a hidden block keeps its advance (`code-block-settled-layout`), a short code doesn't scroll (`code-block-streaming`), and the inline lines' and a reveal's paint land before their pixels are read (`code-block-lines`, `code-block-settled-pixels`).

`AppearanceFixture.expectThumbRevealsOnHoverAsync`, from the testing entry, waits until the scroll area shows no scroll's reveal, which `[data-nol-scrolling]` keeps for a second after a scroll, and runs no transition, checking again as the attribute goes and as the transitions end; the testing entry can't read the specs' bound, so it fails at a limit of its own, the same 15 seconds, naming what still ran.

A hovered tooltip opens after a 500 ms rest, so a spec that hovers an anchor to check what its tooltip shows provides `TooltipFixture.atOnce`, from the testing entry, `src/noldova.ui.components.angular/src/testing/models/tooltip-fixture.ts`, which opens it, and a hovered link reference chip's card, at once; the rest itself is checked on a test time source, in the tooltip's own spec.

### The Angular tests' ports

The kit's `vitest.config.mts`, which the docs site's tests also use, sets `test.api.port` to 24315, below the dynamic range, because Vitest's browser server otherwise takes 63315, which Windows can reserve.
A reserved port is refused, not in use, so listening fails with `EACCES` and Vite doesn't move on to the next port.
Vitest ignores port 0, so it can't ask the system for a free port.

- Angular's test builder gives the setting to its root server and to its browser project, so during a run 24315 and 24316 both listen: the root takes 24315 and the browser project, finding it in use, moves on to 24316, where the test page loads from.
- A machine whose reserved ranges, or whose lowered dynamic range, cover 24315 or 24316 still fails with `EACCES`.
- It also sets `test.api.host` to 127.0.0.1, which Angular's builder gives the browser project too, so both servers listen there and the test page loads from `http://127.0.0.1:24316`, with no name for the browser to resolve, as `tests/test-server-address.spec.ts` checks; the Failure screenshots check's own config, `tests/fixtures/failure-screenshot/vitest.config.mts`, sets the same host.
- On `localhost` the servers listened on `::1` alone, the address Node takes first for it on Windows, and on GitHub's Windows runners a browser request was at times refused, a module such as a grammar chunk or a spec file then failing to load, while Node, a moment later, connected on `::1` and was refused on 127.0.0.1; which address the browser had tried isn't recorded.
- Its plugin `KeptConnections`, in `tests/network/kept-connections.ts`, keeps both servers' idle connections for 10 minutes, past any gap between a run's requests, where Node's default is 5 seconds, as `tests/test-server-connections.spec.ts` checks on the server the test page loads from.
  With the default, the servers closed most of the browser's connections between spec files, and the browser opened new ones: a whole run on Windows 11 opened about 120 on the shared page, where it now opens about 30, all at the page's start.
  On Windows each new connection takes a random local port, which at times fails with `net::ERR_NO_BUFFER_SPACE`, and every spec file importing the module it was for then failed to import ([#30](https://github.com/noldova-com/ui-components/issues/30)).
  Chromium closes a connection it has used after 5 minutes idle, so the servers never close one first.

### Tests that run alone

The Angular specs run with Vitest's `isolate: false`, the Angular test builder's default, so the spec files in one browser page share its globals.
After each spec test, `src/noldova.ui.components.angular/tests/shared-page.setup.ts` fails the test if it left a timer global replaced, such as `setInterval` or `Date`, names it, and puts the page's own back.
It then moves the pointer just outside the page, so the next test starts with no element under it and no spec file resets the pointer itself, but only when the real pointer came into the page during the test, so a test that never moves it pays no round trip to the browser for it; a page's first test moves it out whatever it did, since where the pointer rests when a page loads isn't known.
Every way a spec moves the real pointer, a user event, a locator's click or hover and the like, ends in the browser's own pointer events, which `src/noldova.ui.components.angular/tests/fixtures/pointer-rest.fixture.ts` listens for on the page's window and keeps there as `nolPointerRest`, the page's one watch of the pointer, since the files on one page share its window; the move's own pointerout outside the page clears the watch, so the browser's pointer events that land before it, such as its hover of what comes under the pointer when a teardown removes the element there, don't count.
Before each spec test, it leaves no element focused and starts keyboard navigation at the top of the page, through `src/noldova.ui.components.angular/tests/fixtures/focus-start.fixture.ts`, so a test's first Tab doesn't depend on what an earlier test focused or clicked.
Before each spec file, it also sets the emulated media to no reduced motion and no forced colors, so no file sees what the machine prefers or what an earlier file left emulated.
`src/noldova.ui.components.angular/tests/typescript-grammar.setup.ts` keeps one property of its own on the page's `window`, `nolTypeScriptWarming`, the page's one TypeScript warming, which Time per file explains: a setup file and the modules it imports load again for each spec file, while the files on one page share its window.
Specs emulate media only through `src/noldova.ui.components.angular/tests/fixtures/emulated-media.fixture.ts`, which the motion and forced-colors fixtures use: each emulation call replaces the whole emulated set, so the fixture sends every feature each time.
A spy's own `mockRestore()` leaves its restore in Vitest's registry, where a later spec file's `vi.restoreAllMocks()` runs it again, so a test that spies on a faked timer global restores it with `vi.restoreAllMocks()`.
By the maintainer's decision, `src/noldova.ui.components.angular/tests/testing/services/kit-stylesheet-fixture.spec.ts` fakes `setTimeout` to reach `KitStylesheetFixture`'s 30 s load deadline and the 5 s limit on its diagnostic fetch of a font that failed.
No event can stand in for a load or an answer that never comes, and the fixture is a public helper with no injected time source; the spec restores the timers in its `afterEach`, and it runs alone, as the table below says.
A spec that needs its own resize observers, to hold, count or call their callbacks, provides them through `ResizeTokens.observers` in `src/noldova.ui.components.angular/src/app/models/resize-tokens.ts`, whose default starts the browser's own, with one of the fake sources in `src/noldova.ui.components.angular/tests/fixtures`, such as `CountingResizeObserversFixture`.
A spec that reads media queries provides them through `MediaTokens.queries` in `src/noldova.ui.components.angular/src/app/models/media-tokens.ts`, whose default reads the browser's own.
A spec that waits on frames provides a time source through `ClockTokens.timeSource`, a spec of `SystemTimeSource` gives it idle callbacks of its own, and a spec under Vitest's fake timers counts the frames still waiting with `vi.getTimerCount()`.
A spec that checks a browser without the CSS Custom Highlight API calls `CodeHighlightsFixture.withoutHighlightApi()`, which provides `false` for `HighlightTokens.available` in `src/noldova.ui.components.angular/src/app/models/highlight-tokens.ts`, whose default finds the page's own API, so the page keeps its `Highlight` and `CSS.highlights`.
A spec that checks a browser that can't run an edit command, a window that lost focus, a page with no 2D canvas or images still loading provides a fake through `DocumentTokens.editCommands`, `DocumentTokens.windowFocus`, `DocumentTokens.canvasContexts` or `DocumentTokens.imageLoads` in `src/noldova.ui.components.angular/src/app/models/document-tokens.ts`, whose defaults use the page's own document, canvas and images; a spec of `MarkdownReveal` gives it a selection source of its own.

No spec replaces a global in the shared page, a property of its window such as `ResizeObserver`, `matchMedia`, `Date.now` or `console`, or a method of its document or of a built-in prototype such as `Element.prototype`, `String.prototype` or `HTMLCanvasElement.prototype`, since the specs that run after it on the page would see the replacement.
The one exception is Vitest's fake timers, which replace `setTimeout`, `requestAnimationFrame`, `Date` and the page's other timer globals while a test runs: seven spec files on the shared page use them, `api/index.spec.ts`, `app/components/markdown-view/markdown-view.component.spec.ts`, `app/components/message/message-run.component.spec.ts`, `app/models/markdown-reveal.spec.ts`, `app/models/text-reveal.spec.ts`, `testing/services/appearance-fixture.spec.ts` and `testing/services/markdown-fixture.spec.ts`, in `src/noldova.ui.components.angular/tests`. Each restores them with `vi.useRealTimers()` after each test, and the shared page's setup, above, fails a test that leaves one replaced.
A spec file that has to, to check how the kit behaves where a browser feature is missing or broken, to count what the kit reads or calls through the document or a built-in prototype, or to read what reaches only the console, is listed in `src/noldova.ui.components.angular/tests/fixtures/isolated-specs.ts` and runs alone.
`npm test` leaves the listed files out of the shared page's run and runs them in a run of their own, with the Angular test builder's `isolate` option on, which loads each file in a page of its own, with its own window; it merges that run's coverage with the others' before the coverage gate, and fails when the list names a file that doesn't exist.

| File, in `src/noldova.ui.components.angular/tests` | Why it runs alone |
|---|---|
| `app/components/code-block/code-block-server.component.spec.ts`, `app/components/site-card/site-card.component.spec.ts`, `app/components/site-hero/site-hero.component.spec.ts`, `app/components/site-theme-switch/site-theme-switch.component.spec.ts` | Each sets Angular's own `ngServerMode` global, which decides whether render hooks run, to render as a server does. |
| `app/models/link-reference-color.spec.ts` | Removes `CSS`, as when the package loads in Node.js. |
| `app/models/markdown-link.spec.ts` | Replaces `URL` with one that parses a drive path as Windows does, and `decodeURIComponent` with one that throws an error other than a broken encoding. |
| `app/models/mention-value.spec.ts` | Replaces `decodeURIComponent` with one that throws an error other than a broken encoding. |
| `app/services/code-highlighter-time-limit.spec.ts` | Replaces `Date.now` with a clock that jumps, to reach the time limit for a line, which Shiki's own tokenizer reads from `Date.now`, so no injected clock can stand in for it. |
| `app/services/overlay-bounds-server.service.spec.ts` | Spies on the window's `addEventListener` to check that the service listens for nothing outside a browser, where it measures nothing, so no listener's effect shows; the service's other specs share the page. |
| `app/components/code-block/code-block-selection-reads.spec.ts` | Spies on the document's `getSelection` to count how often a code block reads the selection; the code block's other specs share the page. |
| `app/components/markdown-view/markdown-view-html.spec.ts` | Spies on `MarkdownIt.prototype`'s `render` and `renderInline` and on `Element.prototype`'s HTML setters to check that the view writes no HTML; the view's other specs share the page. |
| `app/components/message/message-flash-reads.spec.ts` | Spies on `Element.prototype.getAnimations` to count a message's reads of its flash; the message's other specs share the page. |
| `app/components/site-header/site-header-unsupported.spec.ts`, `app/models/element-visibility-unsupported.spec.ts` | Replaces `Element.prototype.checkVisibility` with one that throws, as in a browser without it, to check that it's never called; the header's and the visibility check's other specs share the page. |
| `app/components/tab/tab-focus-listeners.spec.ts` | Spies on the document's `addEventListener` and `removeEventListener` to check the focus listeners a tab's field adds and takes away; the tab's other specs share the page. |
| `app/models/markdown-math-scan.spec.ts`, `app/models/markdown-text-references-scan.spec.ts` | Spy on `String.prototype.indexOf` and `RegExp.prototype.exec`, through `TextScanFixture`, to bound how much a long paragraph is read and searched; the parsers' other specs share the page. |
| `app/models/markdown-reveal-reads.spec.ts` | Spies on `Element.prototype`'s `classList` to count the elements a reveal walks; the reveal's other specs share the page. |
| `app/models/rendered-text-reads.spec.ts` | Spies on `CharacterData.prototype`'s `data`, `Element.prototype`'s `classList` and `Node.prototype.compareDocumentPosition` to count what rendered text reads; its other specs share the page. |
| `testing/services/kit-stylesheet-fixture.spec.ts` | Replaces `fetch` to answer the fixture's diagnostic fetch of a font; `KitStylesheetFixture` is a public helper with no injected fetch. |
| `app/components/mention-field/mention-field-chips.spec.ts` | Spies on `console.warn` for the field's warning, in development, that its parent isn't positioned. |
| `app/components/message/message.component.spec.ts` | Spies on `console.warn` for Angular's warning of an output emitted after its component is destroyed. |
| `app/services/code-highlighter-lifetime.spec.ts` | Spies on `console.warn` for Shiki's warning that too many highlighters were made. |
| `fixtures/timer-globals.fixture.spec.ts` | Spies on the faked `setInterval` to check the shared page's own check of timer globals. |

### Newest context

The "Newest context" workflow, `.github/workflows/newest-context.yml`, runs each night on Linux x64, and on demand.
`npm run newest-context`, `src/noldova.ui.components.angular/scripts/newest-context.ts`, moves each CONTEXT peer of the kit to the newest version npm publishes inside its range: the kit's development pin and the docs site's pin become that version, the range starts there, and the lockfile follows; nothing is committed.
The workflow then runs `npm run build` and `npm test`, so the kit is built and tested with the CONTEXT release an app would take, as [Noldova's TypeScript standard](https://github.com/noldova-com/.github/blob/main/standards/stacks/TYPESCRIPT.md#dependencies) requires.
When a step fails, it opens an issue titled "The kit fails its build or tests with the newest context in its peer range", or comments on the open one with the run's link.

### Failed module requests

A spec file the browser can't import fails before its tests run with Vitest's "Failed to fetch dynamically imported module", which doesn't say why.
So the kit's first setup file, `src/noldova.ui.components.angular/tests/failed-module-requests.setup.ts`, has the run print each module request the browser fails, through a browser command in `vitest.config.mts` that listens on the test page once.
A request that ends in a network error prints "Failed module request" with the time, the error, such as `net::ERR_ABORTED` for a request the browser cancelled or `net::ERR_CONNECTION_RESET` for one the connection dropped, and the URL.
A request answered with an error status, or with a success whose type isn't JavaScript, prints "Failed module response" with the time, the status, the content type and the URL.
A request whose connection failed, with a `net::ERR_CONNECTION_` error such as `net::ERR_CONNECTION_REFUSED`, to a URL that names its port, as the test server's do, also prints "Failed module request's server" just after, from `tests/network/connection-probe.ts`: whether Node connects to that port on each address `localhost` resolves to, in Node's order, the sockets listening on it, and how many other sockets it has by state, from `netstat` on Windows and macOS and `ss` on Linux.
Each connection and the listing stop after 5 seconds, counted in 100 ms turns of Node's event loop by `tests/network/loop-limit.ts`, so a loop stalled past the limit on a loaded runner counts as one turn and reads the refusal or the listing that ended meanwhile rather than taking it for one that ran out (#340); a probe that throws prints "the port couldn't be probed" with its error in place of what the port held, and a listing that fails prints "the sockets couldn't be listed" with its error.
The run's close waits for probes still running, so a refusal in the run's last spec file still prints its server line.
A browser connection refused while Node connects on the server's address points at the browser's side, and one refused while nothing listens at the server's.
A response printed this way is printed once, though the browser also cancels its request.
A font request the browser fails prints "Failed font request" with the time, the network error and the URL, and the browser's console warning for a downloaded font it couldn't decode prints "Font decode warning" with the time and the warning, "Failed to decode downloaded font: <URL>" and then "OTS parsing error: <reason>", from the browser's font sanitizer.
With the kit stylesheet setup's report of a face that failed, which says what the page's own load of each source got beside the server's `Content-Length`, where a short body shows as fewer bytes than that, they tell a font the browser got whole but couldn't decode from one whose request failed: the browser rejects either with the same `NetworkError`.
Every run prints eleven such lines from `tests/failed-module-requests.setup.spec.ts`, which fails a module on purpose each way, and a font each way: four `net::ERR_UNSAFE_PORT` module requests to port 1, one missing file's error status, one HTML page's `text/html`, one `net::ERR_CONNECTION_REFUSED` request, with its server line, to a port nothing listens on, one `net::ERR_UNSAFE_PORT` font request, and the two decode warnings for the stylesheet it loads as a font; `tests/testing/services/kit-stylesheet-fixture.spec.ts` prints two more decode warnings, for its face whose source isn't a font.
The refused module request goes to a port, which the browser command `closedPort` in `tests/network/closed-port.ts` frees for it and keeps once Node's connection to it is refused on every address `localhost` resolves to. It takes the port from 20000 to 29999, below each system's default dynamic range, which both a listener the system gives a port of its own and an outgoing connection take their ports from; a machine whose dynamic range was lowered over it loses that. A port taken from the dynamic range once connected on 127.0.0.1 after the check, with nothing listening on it by the time it was listed.
Its tests of a probe that throws, a listing that fails and a listing that never ends, stopped at its limit, go through the browser command `scriptedRefusal` in `tests/network/scripted-refusal.ts`, whose recorder of its own, with the doubles in `tests/network/fakes/`, prints to its own run rather than the spec run's output.
Its tests of a connect and a listing read after the loop stalled past a 500 ms limit go through the browser command `stalledProbe` in `tests/network/stalled-probe.ts`, whose stall ends only once the I/O has finished, another process's connects to the same addresses or the listing's marker file, then blocks 1 second more.
A request of any type, a stylesheet or a fetch too, still open 10 s after it started prints once "Stalled request at <time>: <type> <URL> open <seconds> s since <start>; <count> other requests open, oldest first: <type> <URL> open <seconds> s, ...", which lists the 20 oldest of the others and counts the rest, since a request can wait behind others for one of the browser's six connections to the test server; once it finishes or fails it prints "Stalled request ended at <time>: finished after <seconds> s, <type> <URL>", or "failed, <network error>" in place of "finished".
A run prints its first 20 stalls and their ends, and once it closes, "Stalled requests not printed, past the first 20: <count>" if there were more; the stall lines go to the log only, and the command gives back only the failure lines.
A timer checks every second, from the first call until the run closes; its tests go through the browser command `scriptedStall` in `tests/network/scripted-stall.ts`, whose recorder of its own has a 10 ms check and no stall limit, or a 500 ms one in the scenario that checks the limit; it waits at most 15 s for its stall lines, naming how many it saw, and closes its run whatever happens.
Playwright reports every request's end whether or not anything listens, so the cost is one command call per spec file; on a Windows test machine, passes with and without that call took the same time within their spread.

### Failure screenshots

When a spec test fails, Vitest saves a screenshot of the page under `.vitest/attachments/failure-screenshots/<spec file>/`, named after the test's full name.
A name past the 255 bytes a file name may take on macOS, Linux and Windows would fail with `ENAMETOOLONG` and lose the screenshot, so `vitest.config.mts` puts the kit's `ShortScreenshotNames`, which `@noldova/ui.components.angular/testing/node` exports from `src/noldova.ui.components.angular/src/testing/node/short-screenshot-names.ts`, in place of Vitest's own screenshot command, `__vitest_screenshot`.
It names such a file with the name's first 100 bytes, never cut inside a character, a hyphen, the first 16 hexadecimal digits of the name's SHA-256 hash and the same extension, so a path stays short enough to unpack anywhere, and prints `Screenshot of "<long file name>": <path>` in the run's output, so the test's full name stays beside the screenshot; a name that fits stays as it is.
The command keeps Vitest's own timing, right after the failed test and before its `afterEach` hooks clean the page up, and does what Vitest's does after the name: the Playwright provider's `__vitest_takeScreenshot` takes the screenshot.
Two checks guard it, since it leans on two of Vitest's internal command names:
- The "Failure screenshots" check in `npm test`, `src/noldova.ui.components.angular/scripts/checks/failure-screenshot-check.ts`, runs Vitest's browser mode on `src/noldova.ui.components.angular/tests/fixtures/failure-screenshot/`, whose one test fails with a title past 255 bytes. It fails unless the run saves one screenshot under the short name, within 255 bytes, and prints the long name beside its path, so it catches a Vitest that no longer sends its failure screenshot through `__vitest_screenshot`.
- `src/noldova.ui.components.angular/tests/short-screenshot-names.spec.ts` fails if a name past 255 bytes, or one of about 200 bytes, isn't cut to its first 100 bytes and the hash, if `__vitest_screenshot` or `__vitest_takeScreenshot` is renamed, or if `__vitest_takeScreenshot` stops giving back the image and its path.

Neither catches a change in what Vitest's own `__vitest_screenshot` does before or after calling the provider, such as a new option, so a Vitest update means comparing its `packages/browser/src/node/commands/screenshot.ts` with `short-screenshot-names.ts`.

### Flake proof

The "Flake proof" workflow, `.github/workflows/flake-proof.yml`, runs the organization's shared flake proof, which [the `.github` repository's README](https://github.com/noldova-com/.github#proving-flakes) describes under "Proving flakes".

## Releases

The kit is published to npm as `@noldova/ui.components.angular` from `main` by the release workflow, `.github/workflows/release-npm.yml`, with provenance and without a stored token.
A maintainer starts it with the version and the commit: `gh workflow run release-npm.yml -f version=<version> -f commit=<commit>`.
Its version is `version.json`'s at the released commit, such as `{ "version": "0.0.1" }`; the pull request that changes it writes that version's section in [CHANGELOG.md](CHANGELOG.md).
The release tags the commit `v<version>` first, before it builds or publishes; a version whose build or publish then fails keeps its tag, so releasing other changes needs a new version.
A release's build also adds Angular's build tools to a fresh install of the kit, as the checks above say, so a release whose Angular is behind Angular's newest stops there; the Angular's newest check fails pull requests and the nightly run first, and the next version pull request moves the kit's `@angular/*` pins to Angular's newest and relocks, as the 0.0.5 one did.
Once the version is published, the workflow deploys that tag's docs to staging and then, once staging's deploy succeeds, to production, as [Deploying the docs site](#deploying-the-docs-site) says; a failed build or publish deploys nothing.
The maintainer's approval of the release in the `release` environment covers both deploys, so they wait for no other approval.
After a release, the workflow proposes the version to each public repository that pins the kit, in one pull request each, through a GitHub App whose key the `version-updates` environment holds.

## Deploying the docs site

The docs image has three moving labels, one for each environment that serves it: `latest`, `staging` and `production`.
Each push to `main` moves `latest` to the image it built, so the sandbox follows `main` by itself.
Each release deploys its version to staging and then production, its own approval covering both, as [Releases](#releases) says; the image of its commit is built by that commit's push to `main`, so a release started before that build ends fails to deploy and is deployed by hand once the image is there.
Staging and production are also deployed by hand, on a version tag, to repair or roll back:

```bash
gh workflow run deploy.yml --ref v<version> -f environment=staging
```

The "Deploy" workflow, `.github/workflows/deploy.yml`, checks that the tag is a version tag that points at the commit to deploy, finds the image tagged with that commit and moves the environment's label to it, without building anything; if there is no such image, it fails and moves nothing.
Its summary records the tag, the commit, the digest, the environment and where the deploy was approved.
A run started by hand, once it has found the image, waits in the `deploy-staging` or `deploy-production` environment, and `deploy-production` needs a maintainer's approval; both accept version tags only, and a run started by hand has no way to skip them.
Only the release, which calls it with the tag and the commit it published, deploys without them: a run called with a commit fails unless its calling workflow is this repository's `release-npm.yml`, so no other workflow can skip them.
To undo a deploy, run the same command on an older tag.
A run uses the workflow file at its tag, so a tag from before this workflow, such as `v0.0.1`, can't be deployed.

## License

The kit is licensed under the [MIT License](LICENSE).

It includes and depends on third-party material under its own licenses:

| What | Where | License | Obligations |
|---|---|---|---|
| Noldova Sans, derived from Inter by The Inter Project Authors | `assets/fonts/noldova-sans*.woff2`, packed as `fonts/` | SIL Open Font License 1.1, in `INTER-OFL.txt` beside the fonts | Every copy carries the copyright notice and the license, a modified version is released only under the same license, the font is never sold by itself, and the authors' names are never used to promote a derived work. The license reserves no font name. |
| Noldova Mono, derived from Inconsolata by The Inconsolata Project Authors | `assets/fonts/noldova-mono*.woff2`, packed as `fonts/` | SIL Open Font License 1.1, in `INCONSOLATA-OFL.txt` beside the fonts | The same as Noldova Sans. |
| Material Symbols 0.47.5 | the `material-symbols` package, a dependency, pinned exactly | Apache License 2.0, in the package's own `LICENSE` | The kit imports the package's stylesheet and copies none of its files, so products receive the license with the package. The package has no NOTICE file. |
| markdown-it 15.0.3, which parses the Markdown view's text | the `markdown-it` package, a dependency, pinned exactly | MIT License, in the package's own `LICENSE` | Every copy keeps the copyright notice and the license. Only an app that adds `provideMarkdown()` loads it, on first use, and the kit copies none of its files, so products receive the license with the package; a product that bundles it keeps the notice in its bundle's third-party licenses. |
| linkify-it 6.1.0, mdurl 2.1.0, punycode.js 2.3.1 and uc.micro 3.0.0, which markdown-it uses | their packages, installed with `markdown-it` | MIT License, each in its package's own `LICENSE` | The same as markdown-it. |
| entities 8.1.0, which markdown-it uses, and entities 9.0.0, which parse5 uses | the `entities` package, installed with `markdown-it`, and a second copy installed with `parse5` | BSD 2-Clause License, in the package's own `LICENSE` | A copy in source or bundled form keeps the copyright notice, the conditions and the disclaimer. |
| argparse 3.0.4, which markdown-it's command-line tool uses | the `argparse` package, installed with `markdown-it` | Python Software Foundation License 2.0, in the package's own `LICENSE` | The kit never loads it, so no bundle holds it; a copy keeps the license and its copyright notice. |
| KaTeX 0.19.0, which draws the Markdown view's formulas | the `katex` package, a dependency, pinned exactly | MIT License, in the package's own `LICENSE` | Every copy keeps the copyright notice and the license. The Markdown view loads it on the first formula it shows, and the kit copies none of its files, so products receive the license with the package; a product that bundles it keeps the notice in its bundle's third-party licenses. |
| The KaTeX fonts, which draw the formulas' symbols | `dist/fonts/` in the `katex` package; the kit's `kit.css` imports `katex/dist/katex.css`, whose fonts a product's build copies | SIL Open Font License 1.1; each font file's metadata holds the copyright notices of Design Science and Khan Academy, names the license and links its text | Every copy carries the copyright notice and the license, which the files' metadata holds, a modified version is released only under the same license, and the fonts are never sold by themselves. The metadata reserves no font name. |
| commander 15.1.0, which KaTeX's command-line tool uses | the `commander` package, installed with `katex` | MIT License, in the package's own `LICENSE` | The kit never loads it, so no bundle holds it; a copy keeps the license and its copyright notice. |
| Angular's Component Dev Kit 22.3.3, which the kit's overlays, focus handling and keyboard handling use | the `@angular/cdk` package, a dependency, pinned exactly | MIT License, in the package's own `LICENSE` | Every copy keeps the copyright notice and the license. The kit copies none of its files, so products receive the license with the package; a product that bundles it keeps the notice in its bundle's third-party licenses. |
| parse5 8.1.1, which `@angular/cdk` uses | the `parse5` package, installed with `@angular/cdk` | MIT License, in the package's own `LICENSE` | The same as `@angular/cdk`. |
| tslib 2.8.1, which `@angular/cdk` uses | the `tslib` package, installed with `@angular/cdk` | BSD Zero Clause License, in the package's own `LICENSE.txt` | None: the license asks for no notice. |
| Shiki 4.5.0, which highlights code blocks: its JavaScript engine, its grammars and its highlighter | the `@shikijs/engine-javascript`, `@shikijs/langs` and `@shikijs/primitive` packages, dependencies, pinned exactly | MIT License, each in its package's own `LICENSE` | Every copy keeps the copyright notice and the license. The kit copies none of their files, so products receive the license with the packages; a product that bundles them keeps the notice in its bundle's third-party licenses. Each grammar in `@shikijs/langs` is converted from another project's grammar, under that project's license, which the package's files don't carry; [tm-grammars' list](https://github.com/shikijs/textmate-grammars-themes/tree/main/packages/tm-grammars#grammars) names each grammar's source and license. Of the 33 grammars the kit loads, in `code-language.ts`, toml and yaml are under TextMate's permission notice and the other 31 under the MIT License, so a product that bundles a grammar keeps its source's notice in its bundle's third-party licenses. |
| `@shikijs/types` 4.5.0 and `@shikijs/vscode-textmate` 10.1.0, which Shiki's packages use | their packages, installed with Shiki | MIT License, in `@shikijs/types`'s own `LICENSE` and `@shikijs/vscode-textmate`'s own `LICENSE.md` | The same as Shiki. |
| oniguruma-to-es 4.3.6, oniguruma-parser 0.12.2, regex 6.1.0, regex-recursion 6.0.2 and regex-utilities 2.3.0, which Shiki's JavaScript engine uses | their packages, installed with `@shikijs/engine-javascript` | MIT License, each in its package's own `LICENSE` | The same as Shiki. |
| `@types/hast` 3.0.5 and `@types/unist` 3.0.3, the type declarations Shiki's packages name | their packages, installed with Shiki | MIT License, each in its package's own `LICENSE` | Type declarations only: no bundle holds them; a copy keeps the license and its copyright notice. |

The docs site, which isn't published as a package, also shows two marks that aren't Noldova's, as [the docs site](documents/DOCS-SITE.md) records with their sources:

| What | Where | License | Obligations |
|---|---|---|---|
| The GitHub mark (Invertocat), `GitHub_Invertocat_Black.svg` from GitHub's brand page | the docs site's `public/brand/github.svg`, drawn by the site header | GitHub's logo terms, https://brand.github.com | Unchanged, and linking only to Noldova's GitHub account. GitHub is a trademark of GitHub, Inc. |
| The X logo, `logo.svg` from X's brand toolkit | the docs site's `public/brand/x.svg`, drawn by the site header | X's Trademark Guidelines | Unchanged, and linking only to Noldova's X account. X is a trademark of X Corp. |

## Trademarks

The code is under the MIT License, while the name "Noldova" and its logos are not: the MIT License grants no right to them.
They are the Noldova wordmark, `src/noldova.ui.components.angular.docs/public/assets/noldova-wordmark.svg`, and the Noldova "N" favicons beside it, `favicon.svg`, `favicon-32.png` and `apple-touch-icon.png`, which the docs site shows, and the Noldova logo the site footer draws in its notice, `assets/brand/noldova-wordmark.svg`, copied unchanged from noldova.com's `public/brand/noldova-wordmark.svg` (SHA-256 6d22a233af9c3df792d6a3cc131f24738c9ddb22dfde42593e7a0dbad6f60b94), whose path the footer's `site-footer-logo.resources.ts` holds.
A build from this code that is published by anyone but Noldova uses another name and its own logos.
