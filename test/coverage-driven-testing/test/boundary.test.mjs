import test from 'node:test';
import assert from 'node:assert/strict';
import { shippingFee } from '../src/shipping.mjs';

test('shipping costs 500 cents just below the threshold', () => {
    assert.equal(shippingFee(4999), 500);
});
