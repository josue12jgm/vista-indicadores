import test from 'node:test';
import assert from 'node:assert/strict';
import { formatNumber, formatValue } from '../js/utils/format.js';

test('separa miles y conserva hasta dos decimales con formato es-MX', () => {
    assert.equal(formatNumber(999), '999');
    assert.equal(formatNumber(1000), '1,000');
    assert.equal(formatNumber(146911), '146,911');
    assert.equal(formatNumber(1234567.89), '1,234,567.89');
});

test('formatValue conserva textos y representa valores ausentes', () => {
    assert.equal(formatValue(null), '—');
    assert.equal(formatValue(undefined), '—');
    assert.equal(formatValue(Number.NaN), '—');
    assert.equal(formatValue('2024'), '2024');
});
