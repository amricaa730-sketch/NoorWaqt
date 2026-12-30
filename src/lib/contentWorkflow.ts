import type { ContentStatus, ReviewColumns } from '../types/database';

export function filterPublicPublished<T extends ReviewColumns>(records: T[]): T[] {
  return records.filter((r) => r.status === 'published');
}

export function isScholarReviewed(record: Pick<ReviewColumns, 'status' | 'reviewed_by' | 'reviewed_at'>): boolean {
  return (
    record.status === 'published' &&
    Boolean(record.reviewed_by && record.reviewed_by.trim().length > 0) &&
    Boolean(record.reviewed_at && record.reviewed_at.trim().length > 0)
  );
}

export interface TransitionValidation {
  allowed: boolean;
  error?: string;
}

export function validateApproval(input: {
  source_reference: string | null | undefined;
  reviewed_by: string | null | undefined;
}): TransitionValidation {
  if (!input.source_reference || input.source_reference.trim().length === 0) {
    return {
      allowed: false,
      error: 'Source reference is required before approving content.',
    };
  }
  if (!input.reviewed_by || input.reviewed_by.trim().length === 0) {
    return {
      allowed: false,
      error: 'Reviewer name is required before approving content.',
    };
  }
  return { allowed: true };
}

export function validatePublish(record: Pick<ReviewColumns, 'status' | 'source_reference' | 'reviewed_by' | 'reviewed_at'>): TransitionValidation {
  if (record.status !== 'approved' && record.status !== 'published') {
    return {
      allowed: false,
      error: 'Content must be approved before publishing.',
    };
  }
  const approval = validateApproval({
    source_reference: record.source_reference,
    reviewed_by: record.reviewed_by,
  });
  if (!approval.allowed) return approval;
  if (!record.reviewed_at || record.reviewed_at.trim().length === 0) {
    return {
      allowed: false,
      error: 'Review timestamp is required before publishing.',
    };
  }
  return { allowed: true };
}

export function getStatusAfterEdit(currentStatus: ContentStatus): ContentStatus {
  if (currentStatus === 'published' || currentStatus === 'approved') {
    return 'draft';
  }
  return currentStatus;
}

export function applyEditToRecord<T extends ReviewColumns>(
  record: T,
  updates: Partial<T>,
  nowIso = new Date().toISOString()
): T {
  const nextStatus = getStatusAfterEdit(record.status);
  const resetReview = record.status === 'published' || record.status === 'approved';
  return {
    ...record,
    ...updates,
    status: nextStatus,
    reviewed_by: resetReview ? null : (updates.reviewed_by ?? record.reviewed_by),
    reviewed_at: resetReview ? null : (updates.reviewed_at ?? record.reviewed_at),
    updated_at: nowIso,
  };
}
