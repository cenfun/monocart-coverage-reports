```yaml
name: Test coverage

on: [push, pull_request]

permissions:
  contents: read

jobs:
  coverage:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci

      - name: Run tests and generate coverage
        id: tests
        run: |
          report_dir=$(mktemp -d "$RUNNER_TEMP/mcr.XXXXXXXX")
          echo "dir=$report_dir" >> "$GITHUB_OUTPUT"
          npx mcr test "./test/**/*.test.js" -r v8,markdown-summary,markdown-details --inline -o "$report_dir"

      - name: Verify reports and publish the summary
        id: reports
        if: ${{ !cancelled() && steps.tests.outputs.dir != '' }}
        env:
          REPORT_DIR: ${{ steps.tests.outputs.dir }}
        run: |
          test -s "$REPORT_DIR/index.html"
          test -s "$REPORT_DIR/coverage-summary.md"
          test -s "$REPORT_DIR/coverage-details.md"
          cat "$REPORT_DIR/coverage-summary.md" >> "$GITHUB_STEP_SUMMARY"

      - name: Upload coverage reports
        if: ${{ !cancelled() && steps.reports.outcome == 'success' }}
        uses: actions/upload-artifact@v7
        with:
          name: coverage-report
          path: ${{ steps.tests.outputs.dir }}/
          if-no-files-found: error
```
