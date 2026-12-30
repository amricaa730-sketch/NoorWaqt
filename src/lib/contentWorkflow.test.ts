import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyEditToRecord,
  filterPublicPublished,
  isScholarReviewed,
  validateApproval,
  validatePublish,
} from './contentWorkflow.ts';
import type { ReviewColumns } from '../types/database.ts';

function makeRecord(overrides: Partial<ReviewColumns> = {}): ReviewColumns {
  return {
    id: 'r1',
    status: 'draft',
    source_reference: null,
    reviewed_by: null,
    reviewed_at: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

test('public filter strictly returns only published records', () => {
  const list = [
    makeRecord({ id: '1', status: 'draft' }),
    makeRecord({ id: '2', status: 'approved' }),
    makeRecord({ id: '3', status: 'published' }),
  ];
  const pub = filterPublicPublished(list);
  assert.equal(pub.length, 1);
  assert.equal(pub[0].id, '3');
});

test('scholar badge displays only when published with reviewer name and timestamp', () => {
  assert.equal(isScholarReviewed(makeRecord({ status: 'published' })), false);
  assert.equal(
    isScholarReviewed(
      makeRecord({ status: 'approved', reviewed_by: 'Mufti A', reviewed_at: '2026-01-02T00:00:00Z' })
    ),
    false
  );
  assert.equal(
    isScholarReviewed(
      makeRecord({ status: 'published', reviewed_by: 'Mufti A', reviewed_at: '2026-01-02T00:00:00Z' })
    ),
    true
  );
});

test('approval and publish require source_reference, reviewer, and review timestamp', () => {
  assert.equal(validateApproval({ source_reference: '', reviewed_by: 'Mufti A' }).allowed, false);
  assert.equal(validateApproval({ source_reference: 'Book 1', reviewed_by: '' }).allowed, false);
  assert.equal(validateApproval({ source_reference: 'Book 1', reviewed_by: 'Mufti A' }).allowed, true);

  assert.equal(
    validatePublish(makeRecord({ status: 'draft', source_reference: 'Book 1', reviewed_by: 'A', reviewed_at: '2026-01-01T00:00:00Z' })).allowed,
    false
  );
  assert.equal(
    validatePublish(makeRecord({ status: 'approved', source_reference: 'Book 1', reviewed_by: 'A', reviewed_at: '2026-01-01T00:00:00Z' })).allowed,
    true
  );
});

test('editing published content resets status to draft and clears review fields', () => {
  const published = makeRecord({
    status: 'published',
    source_reference: 'Book 1',
    reviewed_by: 'Mufti A',
    reviewed_at: '2026-01-02T00:00:00Z',
  });
  const edited = applyEditToRecord(published, { source_reference: 'Book 2' }, '2026-01-03T00:00:00Z');
  assert.equal(edited.status, 'draft');
  assert.equal(edited.reviewed_by, null);
  assert.equal(edited.reviewed_at, null);
  assert.equal(edited.source_reference, 'Book 2');
});
