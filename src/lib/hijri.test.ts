import assert from 'node:assert/strict';
import test from 'node:test';
import { gregorianToHijri, hijriToGregorian } from './hijri.ts';

test('calculates 1 Ramadan 1448 AH around 8 February 2027', () => {
  const feb8 = new Date(2027, 1, 8, 12, 0, 0);
  const h = gregorianToHijri(feb8, 0);
  assert.equal(h.year, 1448);
  assert.equal(h.month, 9);
  assert.ok(h.day >= 1 && h.day <= 2, `Expected 1 or 2 Ramadan 1448 on Feb 8 2027, got ${h.day}`);

  const start = hijriToGregorian(1448, 9, 1, 0);
  assert.ok(start !== null);
  assert.equal(start!.getFullYear(), 2027);
  assert.equal(start!.getMonth(), 1); // February
  assert.ok(start!.getDate() >= 7 && start!.getDate() <= 9);
});

test('hijri_offset shifts calculated day accurately within -2 to +2', () => {
  const baseDate = new Date(2027, 1, 10, 12, 0, 0);
  const h0 = gregorianToHijri(baseDate, 0);
  const hPlus1 = gregorianToHijri(baseDate, 1);
  const hMinus1 = gregorianToHijri(baseDate, -1);

  assert.equal(hPlus1.day - h0.day, 1);
  assert.equal(h0.day - hMinus1.day, 1);
});

test('round-trips Gregorian to Hijri and back', () => {
  const original = new Date(2026, 11, 29, 12, 0, 0);
  const h = gregorianToHijri(original, 0);
  const back = hijriToGregorian(h.year, h.month, h.day, 0);
  assert.ok(back !== null);
  assert.equal(back!.toISOString().slice(0, 10), original.toISOString().slice(0, 10));
});
