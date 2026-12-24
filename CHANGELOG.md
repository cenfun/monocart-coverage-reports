## Changelog

- Unreleased
    - speed up report generation for sources with many comments
    - replace `execa` with `tinyexec`
    - bundle `istanbul` 
    - bundle `acorn`
    - respect the logging level for CLI commands, config loading and errors from `--env`, `--import` and `--require`
    - fix the CLI returning exit code `0` when no coverage report is generated, while preserving nonzero child process exit codes
    - log missing merge inputs at the `error` level and continue with the available coverage data
    - reduce peak memory of the report generation by releasing the mappings and AST info of each dist file once its sourcemap is unpacked
    - parse the lines and comments of an original file once, not once per dist file that bundles it

- 3.3.2
    - fix MCR loading on Bun without `stripTypeScriptTypes` ([#145](https://github.com/cenfun/monocart-coverage-reports/pull/145), [@darbymanning](https://github.com/darbymanning))
    - update docs and dependencies

- 3.3.1
    - add light and dark modes to the V8 HTML report
    - fix an unexpected page scroll when closing the source view in an embedded V8 HTML report
    - update docs

- 3.3.0
  - run TypeScript directly with `mcr node` and `mcr test`, and report coverage against the original source. See [TypeScript support](https://cenfun.github.io/monocart-coverage-reports/pages/typescript.html).
  - **Node.js requirement:** all CLI commands and APIs now require Node.js 22.18.0 or later (previously 22.15.0). If you use Node.js 22.15–22.17, upgrade Node.js or stay on MCR 3.2.x.

- 3.2.1
  - **Bug Fixes**
    - fix branch coverage counts in class field initializers, avoiding false coverage for uninstantiated classes and preserving initializer execution counts (#142)

- 3.2.0
  - **Features**
    - add `onTestEnd(testResults)` for `mcr test`, with structured test results and TypeScript types
    - export test results in raw reports and debug caches, with hook-based redaction before publication
  - **Bug Fixes**
    - fix sourcemapped coverage merging for never-run copies, single mappings and range boundaries (#141)

- 3.1.0
  - **Features**
    - support CSS sourcemaps for Less, Sass, Stylus, PostCSS and SugarSS, including coverage merging across bundles (#138)
    - support `.styl`, `.stylus`, `.postcss`, `.pcss` and `.sss` in `all`, and recognize style extensions case-insensitively
  - **Bug Fixes**
    - fall back to generated CSS when sourcemaps cannot be reliably mapped, including Sass mixins
    - fix coverage and report generation for untested files, and prevent empty entries from altering real coverage
    - tolerate foreign or malformed file URLs and partially missing sourcemap sources without aborting reports (#139, #140)

- 3.0.0
  - [Migration guide: upgrading from 2.x to 3.x](https://cenfun.github.io/monocart-coverage-reports/pages/migration-to-3.html)
  - **Breaking Changes**
    - require Node.js >= 22.15.0
    - migrate to ESM only; replace the callable `require('monocart-coverage-reports')` entry with default/named imports, or dynamic `import()` from CommonJS
    - use `export default` in ESM config files; rename existing CommonJS configs to `.cjs` (still supported)
    - `loadConfig()` throws on missing explicit configs or loading errors
    - load external reporters and CLI preloads with native ESM `import()` only; CJS interoperability is handled by Node without a separate loader; local file extensions are required and `--require` is a deprecated alias for `--import`
    - require `./` or `../` prefixes for relative reporter file paths, with explicit file extensions; names such as `test/custom-v8-reporter.js` are treated as package specifiers instead of falling back to local files; absolute paths and `file:` URLs remain supported
    - replace `foreground-child` with `execa` for CLI command execution, preserving argument boundaries without enabling shell mode; shell command strings, pipes and redirections are no longer interpreted by MCR
    - apply a default 30000ms total deadline to HTTP helper requests; `timeout` covers both response headers and body transfer, and `0` disables the deadline
  - **Features**
    - use synchronous `module.registerHooks()` for source capture, including CommonJS modules loaded through `require()` and `createRequire()`
    - add `outputFilter` to filter final V8 results by `sourcePath`, including converted Istanbul reports (#132)
    - add `mcr test` with the native Node.js test runner and automatic coverage reports
    - support config/CLI test targets and Node runner arguments after `--`
    - add configurable CDP command timeouts (`requestTimeout`, default 30000ms; `0` disables the deadline)
    - expose `CoverageClient` as a named export and as `MCR.CoverageClient`
    - ship an AI agent skill for MCR 3.x with collection, filtering, reporting, and validated CI/shard-merging recipes
  - **Bug Fixes**
    - generate coverage after failed tests and preserve test/report failure exit codes
    - preserve config error details and original causes, including non-Error throws
    - propagate V8/`both` custom reporter loading and initialization failures instead of silently skipping the reporter
    - normalize local CLI preload paths and escape paths in `NODE_OPTIONS`
    - propagate concurrency task failures and drain in-flight work before queue cleanup
    - settle HTTP requests on timeout, cancellation or premature response closure and release their connections
    - retry localhost requests through IPv4 only on connection refusal, not on HTTP errors, JSON parsing failures, timeouts or cancellation
    - reject pending WebSocket commands on disconnect or detach, clean up request timers, and propagate CDP protocol errors
    - terminate stalled CDP WebSocket handshakes and apply the connection timeout to HTTP debugger discovery
  - **Performance**
    - defer untested source reads until after filtering when source-path callbacks do not need the source
    - avoid intermediate arrays when finding enclosing covered blocks
    - initialize GC only on demand without installing host globals, and skip unnecessary memory sampling
  - **Maintenance**
    - add Open Graph/Twitter Card metadata and a social preview image to the docs site, with a Playwright-based image generator (#133)
    - remove obsolete Node.js version checks from test builds
    - clarify custom reporter interfaces and the meaning of the `both` report type in English and Chinese docs
    - align English/Chinese TypeScript transformation and strict threshold examples
    - lint README JavaScript examples with the project ESLint rules via `lint:readme`, including autofix and paired exclusion markers that preserve highlighting for nonstandard demonstrations

For 2.x and 1.x changelogs, see [GitHub Releases](https://github.com/cenfun/monocart-coverage-reports/releases).
