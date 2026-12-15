export const ISSUE_STATUS = Object.freeze({
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
});

export const ALL_ISSUE_STATUSES = Object.freeze(Object.values(ISSUE_STATUS));

/**
 * Strict linear lifecycle: OPEN -> IN_PROGRESS -> RESOLVED.
 * Skipping steps or reverting to previous states is strictly disallowed.
 */
export const ALLOWED_TRANSITIONS = Object.freeze({
  [ISSUE_STATUS.OPEN]: ISSUE_STATUS.IN_PROGRESS,
  [ISSUE_STATUS.IN_PROGRESS]: ISSUE_STATUS.RESOLVED,
  [ISSUE_STATUS.RESOLVED]: null,
});

export function isValidStatusTransition(currentStatus, nextStatus) {
  return ALLOWED_TRANSITIONS[currentStatus] === nextStatus;
}

export const ISSUE_CATEGORIES = Object.freeze([
  'IT_SUPPORT',
  'FACILITIES',
  'HR',
  'ACCESS',
  'OTHER',
]);

export const ISSUE_PRIORITIES = Object.freeze(['LOW', 'MEDIUM', 'HIGH']);
