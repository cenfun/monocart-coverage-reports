`src/math.mjs`

```js
export const abs = (value) => {
    if (value < 0) {
        return -value;
    }
    return value;
};
```

`test/math.test.mjs`

```js
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { abs } from '../src/math.mjs';

test('positive number', () => {
    assert.equal(abs(10), 10);
});
```

```sh
npx --package=monocart-coverage-reports mcr test ./test/math.test.mjs
```
