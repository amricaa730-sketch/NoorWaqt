import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateZakat } from './zakat.ts';

test('calculates 2.5% zakat when net wealth meets or exceeds nisab', () => {
  const res = calculateZakat({
    cash: '450000',
    gold: '620000',
    silver: '60000',
    business: '350000',
    debts: '100000',
    nisab: '185000',
  });
  assert.equal(res.valid, true);
  assert.equal(res.totalAssets, 1480000);
  assert.equal(res.netWealth, 1380000);
  assert.equal(res.aboveNisab, true);
  assert.equal(res.zakatPayable, 34500);
});

test('returns zero zakat when net wealth is below nisab', () => {
  const res = calculateZakat({
    cash: '50000',
    gold: '0',
    silver: '0',
    business: '0',
    debts: '10000',
    nisab: '185000',
  });
  assert.equal(res.valid, true);
  assert.equal(res.aboveNisab, false);
  assert.equal(res.zakatPayable, 0);
});

test('rejects negative and non-numeric values cleanly', () => {
  const neg = calculateZakat({
    cash: '-500',
    gold: '0',
    silver: '0',
    business: '0',
    debts: '0',
    nisab: '1000',
  });
  assert.equal(neg.valid, false);
  assert.equal(neg.errorKey, 'negative_value');

  const nan = calculateZakat({
    cash: 'abc',
    gold: '0',
    silver: '0',
    business: '0',
    debts: '0',
    nisab: '1000',
  });
  assert.equal(nan.valid, false);
  assert.equal(nan.errorKey, 'invalid_number');
});
