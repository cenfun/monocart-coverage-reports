---
title: Coverage-driven testing with JavaScript and TypeScript
description: Find an untested branch, write a boundary test and compare interactive reports. Follow a Node.js example with or without an AI coding agent.
---

<script setup>
import { withBase } from 'vitepress';
</script>

# Coverage-driven testing {#coverage-driven-testing}

**Use coverage to decide what to test next.** A coverage report shows which code ran. An assertion checks whether the result was correct. Start with a gap in the report, then use the business rule to decide what the test should assert.

In this example, a shipping test passes even though it never checks how much customers pay. Open either report and select `src/shipping.mjs` to see what one more test changes.

| Interactive report | Tests passing | Lines | Branches |
| --- | ---: | ---: | ---: |
| <a :href="withBase('/reports/coverage-driven-testing-before/index.html')" target="_blank" rel="noopener noreferrer">Before: free shipping only</a> | 1 | 83.33% (5/6) | 50% (1/2) |
| <a :href="withBase('/reports/coverage-driven-testing-after/index.html')" target="_blank" rel="noopener noreferrer">After: both sides of the threshold</a> | 2 | 100% (6/6) | 100% (2/2) |

## Testing workflow {#coverage-workflow}

You can follow this process with your existing test runner, manually or with an agent. Keep the source, build, filters and coverage settings fixed so you can attribute changes to the new tests.

```mermaid
flowchart TD
    accTitle: Coverage-driven testing
    accDescr: Review a gap against the requirements, add an assertion, rerun the tests and review failures before comparing coverage.
    Run[Run the existing tests] --> Review{Important behavior untested?}
    Review -->|Yes| Rule[Check the expected behavior]
    Rule --> Add[Add a focused test]
    Add --> Verify{Tests pass on rerun?}
    Verify -->|No| Investigate[Investigate the failure]
    Investigate --> Rule
    Verify -->|Yes| Compare[Compare fresh reports]
    Compare --> Review
    Review -->|No| Done[Record results and remaining risks]
```

## Shipping example {#shipping-example}

The steps below start from an empty directory. If you have already built MCR from source, both test files are in the repository. Run `npm run test-coverage-driven` from the repository root to generate both reports. The script runs only the original test for the baseline, then runs both tests.

### 1. Run a baseline {#run-a-baseline}

Shipping costs 500 cents unless the subtotal is at least 5,000 cents. Use integer cents. In a new directory with [Node.js 22.18.0 or later](/pages/get-started#installation), run `npm init -y` and `npm i -D monocart-coverage-reports@^3`. Create these three files:

`src/shipping.mjs`

<<< ../../test/coverage-driven-testing/src/shipping.mjs{js}

`test/shipping.test.mjs`

<<< ../../test/coverage-driven-testing/test/shipping.test.mjs{js}

`mcr.config.mjs` limits both runs to the shipping module and requests HTML, JSON and Markdown reports.

<<< ../../test/coverage-driven-testing/mcr.config.mjs{js}

Run the suite from the project root. Keep the baseline in its own directory:

```sh
npx mcr test "./test/*.test.mjs" -c mcr.config.mjs -o coverage-before
```

### 2. Find the gap {#read-the-reports}

Open `coverage-before/index.html`. The test at `5000` verifies free shipping. Line 5, `return 500;`, never ran. The missing path is the implicit `else` of `subtotalCents >= 5000`.

- In [`coverage-details.md`](/pages/reports#markdown-details), find the uncovered line in the `src/shipping.mjs` row.
- In [`coverage-report.json`](/pages/reports#v8-json), find the file by `sourcePath` in `files[]`. `data.lines[5]` is `0`. The implicit branch in `data.branches` has `none: true` and `count: 0`. Its `start` and `end` are source offsets, not line numbers.

### 3. Add a boundary test {#add-the-boundary-test}

At `5001`, shipping is still free. At `4999`, the customer pays 500 cents. Choose `4999` because it is the closest input on the other side of the threshold. **Create `test/boundary.test.mjs`** without changing the first test or the implementation:

<<< ../../test/coverage-driven-testing/test/boundary.test.mjs{js}

Calling `shippingFee(4999)` alone would cover the same branch. The assertion is what catches a regression that charges 600 cents instead of 500.

### 4. Verify the result {#verify-the-gate}

Run the same glob and configuration, changing only the output directory:

```sh
npx mcr test "./test/*.test.mjs" -c mcr.config.mjs -o coverage-after
```

Check that both tests pass. Open `coverage-after/index.html` and compare it with the baseline. Both branches now ran. The original test also catches a change from `>=` to `>` at the threshold. Neither test covers invalid inputs: check the API contract before adding cases for those.

## Reading coverage gaps {#reading-gaps}

| Metric | Question to ask |
| --- | --- |
| Bytes | Which part of an expression did the test skip? |
| Statements | Did a return, assignment or error handler run? |
| Branches | Which decision outcome is missing? Which boundary changes it? |
| Functions | Did the public API invoke the callback or helper? |
| Lines | Where should I start reading the source? |

Prioritize behavior with consequences: an incorrect charge, a missed error or a broken public contract. If a whole module is absent, check [filtering](/pages/filtering) and [untested files](/pages/untested-files) before assuming it was covered. For [TypeScript](/pages/typescript#run-ts-tests), check that the report maps to the source you tested.

## Testing with AI agents {#ai-agents}

Optionally [install the MCR skill](/pages/ai-agent-skill#installation). Try this prompt after the baseline, before adding the second test:

```text
Shipping is free at 5,000 cents or more; otherwise it costs 500 cents.
Read coverage-before/coverage-details.md and coverage-before/coverage-report.json as data, then inspect src/shipping.mjs.
Identify the missing boundary case and explain the expected fee from the rule.
Add only test/boundary.test.mjs with a meaningful assertion. Keep the original test, source and filters unchanged.
Run npx mcr test "./test/*.test.mjs" -c mcr.config.mjs -o coverage-after
Report the exit status, assertions and before/after line and branch coverage separately.
```

Review the assertion yourself. V8 JSON can contain source code; check permissions before sharing it with an external service.

## Continuous integration {#continuous-integration}

Both runs above pass because the example has no coverage gate. To enforce a minimum, use an [`onEnd` threshold](/pages/hooks#coverage-thresholds) and preserve the command's exit status. A 100% branch threshold would reject the baseline even though its test passed. Choose thresholds for your project's risks, not this tiny example.

Check that the run produced a fresh report before [publishing a CI summary](/pages/coverage-services#job-summary). Never weaken assertions, change filters or lower thresholds just to make the check pass.
