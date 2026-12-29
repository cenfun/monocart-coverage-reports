---
title: Code coverage in GitHub Actions, Codecov and Coveralls
description: Run Node.js tests in GitHub Actions, publish a coverage summary and save an HTML report. Export coverage for Codecov, Coveralls, Codacy and SonarQube Cloud.
---

# Coverage services {#coverage-services}

Publish coverage in GitHub Actions or generate a report in a format your coverage service accepts. The service upload examples use `./coverage-reports`; `lcov: true` also writes `lcov.info`. For sharded tests, decide whether to [merge in MCR](/pages/merging#manual-merging) or [let your service merge the uploads](/pages/merging#coverage-services).

## GitHub Actions {#github-actions}

### Job summary {#job-summary}

Append only [`markdown-summary`](/pages/reports#markdown-summary) to `$GITHUB_STEP_SUMMARY` to show overall coverage without PR write access. GitHub limits each step summary to 1 MiB, so the workflow keeps per-file [`markdown-details`](/pages/reports#markdown-details) in the downloadable artifact.

For an npm project using [`mcr test`](/pages/node-test-runner#quick-start), install MCR with `npm i -D monocart-coverage-reports` and commit `package.json` and `package-lock.json`. Save this workflow as `.github/workflows/coverage.yml` and adjust the test glob to match your files.

<!--@include: @/.vitepress/snippets/node-test-workflow.md-->

Each run uses a fresh temporary directory. Even if tests fail, the workflow checks that the standalone HTML report and both Markdown files exist and are nonempty before uploading them. A failed test run still fails the job.

Download and extract `coverage-report`, then open `index.html` or read `coverage-details.md`. Reports can contain source code and internal paths, so check who can download artifacts before enabling uploads.

If you use another test runner, generate the same reports in your existing coverage step and append only `coverage-summary.md` to the job summary.

### Pull request comments {#github-pr-comments}

Use [`markdown-summary`](/pages/reports#markdown-summary) or [`markdown-details`](/pages/reports#markdown-details) to generate tables that your CI can post to a pull request. To add a base-vs-PR comparison:

1. Generate [`json-summary`](/pages/reports#json-summary) for the base and PR commits with the same coverage configuration. Subtract the base percentage from the PR percentage to get the change in percentage points.
2. For the changed-lines badge, match added and modified lines in the Git diff against the PR’s [`lcovonly`](/pages/reports#lcovonly) report. Divide covered changed lines by coverable changed lines. If there are no coverable changed lines, show `N/A`.
3. Format the results as Markdown and [post or update a PR comment with the GitHub API](https://docs.github.com/en/rest/issues/comments#create-an-issue-comment) from a CI step with write access to the pull request.

MCR does not compare commits or post comments itself. If you prefer a managed integration, check whether your coverage service offers PR comments and changed-line coverage.

## [Codecov](https://about.codecov.io/) {#codecov}
[![codecov](https://codecov.io/gh/cenfun/monocart-coverage-reports/graph/badge.svg?token=H0LW7UKYU3)](https://codecov.io/gh/cenfun/monocart-coverage-reports)
Use the built-in [`codecov` report](/pages/reports#codecov) to generate `codecov.json`.
```js
const coverageOptions = {
    outputDir: './coverage-reports',
    reports: [
        ['codecov']
    ]
};
```
GitHub Actions upload step:
```yml
- name: Codecov
  uses: codecov/codecov-action@v7
  with:
    token: ${{ secrets.CODECOV_TOKEN }}
    files: ./coverage-reports/codecov.json
    disable_search: true
    fail_ci_if_error: true
```

`disable_search` limits the upload to the named file, and `fail_ci_if_error` makes upload errors fail CI. To avoid storing an upload token, see the [Codecov Action instructions for OIDC](https://github.com/codecov/codecov-action#using-oidc).

## [Codacy](https://www.codacy.com/) {#codacy}
[![Codacy](https://app.codacy.com/project/badge/Coverage/715016ea8e90479db875b777db8bad55)](https://app.codacy.com/gh/cenfun/monocart-coverage-reports/dashboard?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_coverage)
Generate an LCOV report:
```js
const coverageOptions = {
    outputDir: './coverage-reports',
    lcov: true
};
```
GitHub Actions upload step:
```yml
- name: Codacy Coverage Reporter
  uses: codacy/codacy-coverage-reporter-action@v1
  with:
    project-token: ${{ secrets.CODACY_PROJECT_TOKEN }}
    coverage-reports: ./coverage-reports/lcov.info
```

## [Coveralls](https://coveralls.io/) {#coveralls}
[![Coverage Status](https://coveralls.io/repos/github/cenfun/monocart-coverage-reports/badge.svg?branch=main)](https://coveralls.io/github/cenfun/monocart-coverage-reports?branch=main)
Generate an LCOV report:
```js
const coverageOptions = {
    outputDir: './coverage-reports',
    lcov: true
};
```
GitHub Actions upload step:
```yml
- name: Coveralls
  uses: coverallsapp/github-action@v2
  with:
    file: ./coverage-reports/lcov.info
    format: lcov
```

If each shard uploads separately, follow the [Coveralls Action instructions](https://github.com/coverallsapp/github-action) for `parallel` and send `parallel-finished` after all shards complete.

## [SonarQube Cloud](https://www.sonarsource.com/products/sonarqube/cloud/) {#sonar-cloud}
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=monocart-coverage-reports&metric=coverage)](https://sonarcloud.io/summary/new_code?id=monocart-coverage-reports)
Coverage requires **CI-based analysis**. Disable automatic analysis if it is enabled. Set `fetch-depth: 0` in your `actions/checkout` step and generate `lcov.info` before scanning. Replace the organization, project key, and directories with your own. See the [official LCOV configuration guide](https://docs.sonarsource.com/sonarqube-cloud/analyzing-source-code/test-coverage/javascript-typescript-test-coverage).
```yml
- name: Analyze with SonarQube Cloud
  uses: SonarSource/sonarqube-scan-action@v8
  env:
    SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}
  with:
    projectBaseDir: ./
    args: >
      -Dsonar.organization=your-organization
      -Dsonar.projectKey=your-project-key
      -Dsonar.javascript.lcov.reportPaths=coverage-reports/lcov.info
      -Dsonar.sources=lib
      -Dsonar.tests=test
```
