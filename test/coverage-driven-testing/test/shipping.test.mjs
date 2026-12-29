import test from 'node:test';
import assert from 'node:assert/strict';
import { shippingFee } from '../src/shipping.mjs';

test('shipping is free at the threshold', () => {
    assert.equal(shippingFee(5000), 0);
});
