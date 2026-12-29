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
        run: npx mcr test "./test/**/*.test.js" -r v8,markdown-summary,markdown-details -o ./coverage-reports

      - name: Add coverage to the job summary
        if: ${{ !cancelled() && steps.tests.outcome != 'skipped' }}
        run: |
          cat coverage-reports/coverage-summary.md >> "$GITHUB_STEP_SUMMARY"
          printf '\n\n' >> "$GITHUB_STEP_SUMMARY"
          cat coverage-reports/coverage-details.md >> "$GITHUB_STEP_SUMMARY"

      - name: Upload HTML report
        if: ${{ !cancelled() && steps.tests.outcome != 'skipped' }}
        uses: actions/upload-artifact@v7
        with:
          name: coverage-report
          path: coverage-reports/
          if-no-files-found: error
```
