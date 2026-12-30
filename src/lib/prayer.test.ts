import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculatePrayerSchedule,
  calculateQiblaBearing,
  distanceToKaabaKm,
} from './prayer.ts';

test('calculates valid daily prayer times for Karachi, London, and Jakarta', () => {
  const sampleDate = new Date('2026-06-21T12:00:00Z');
  const cities = [
    { name: 'Karachi', lat: 24.8607, lng: 67.0011, timezone: 'Asia/Karachi', method: 'Karachi' as const },
    { name: 'London', lat: 51.5072, lng: -0.1276, timezone: 'Europe/London', method: 'MuslimWorldLeague' as const },
    { name: 'Jakarta', lat: -6.2088, lng: 106.8456, timezone: 'Asia/Jakarta', method: 'Singapore' as const },
  ];

  for (const c of cities) {
    const res = calculatePrayerSchedule(c, sampleDate, c.method, 'hanafi');
    assert.ok(!Number.isNaN(res.fajr.getTime()), `${c.name} fajr invalid`);
    assert.ok(!Number.isNaN(res.isha.getTime()), `${c.name} isha invalid`);
    assert.ok(res.fajr < res.sunrise, `${c.name} fajr before sunrise`);
    assert.ok(res.sunrise < res.dhuhr, `${c.name} sunrise before dhuhr`);
    assert.ok(res.dhuhr < res.asr, `${c.name} dhuhr before asr`);
    assert.ok(res.asr < res.maghrib, `${c.name} asr before maghrib`);
    assert.ok(res.maghrib < res.isha, `${c.name} maghrib before isha`);
  }
});

test('handles high-latitude city (Tromsø) without invalid dates', () => {
  const summerDate = new Date('2026-06-21T12:00:00Z');
  const res = calculatePrayerSchedule(
    { lat: 69.6492, lng: 18.9553, timezone: 'Europe/Oslo' },
    summerDate,
    'MuslimWorldLeague',
    'hanafi'
  );
  assert.equal(res.highLatitudeAdjusted, true);
  assert.ok(!Number.isNaN(res.fajr.getTime()));
  assert.ok(!Number.isNaN(res.isha.getTime()));
});

test('calculates accurate Qibla bearings and Kaaba distance', () => {
  const karachiBearing = calculateQiblaBearing(24.8607, 67.0011);
  assert.ok(karachiBearing >= 264 && karachiBearing <= 270, `got ${karachiBearing}`);

  const londonBearing = calculateQiblaBearing(51.5072, -0.1276);
  assert.ok(londonBearing >= 116 && londonBearing <= 122, `got ${londonBearing}`);

  const karachiDist = distanceToKaabaKm(24.8607, 67.0011);
  assert.ok(karachiDist > 2750 && karachiDist < 2860, `got ${karachiDist}`);
});
