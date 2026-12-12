export const INITIAL_STATUS = 'open'
export const ISSUE_STATUSES = Object.freeze([INITIAL_STATUS, 'in_progress', 'resolved'])

const nextStatus = {
  open: 'in_progress',
  in_progress: 'resolved',
  resolved: 'open',
}

// Return the two fields to persist together. The caller owns the current issue.
export function transitionIssue({ status, resolvedAt }, requestedStatus) {
  if (!ISSUE_STATUSES.includes(status) || !ISSUE_STATUSES.includes(requestedStatus)) {
    throw Object.assign(new Error('Unknown issue status'), { code: 'UNKNOWN_STATUS' })
  }

  if (status === requestedStatus) return { status, resolvedAt }

  if (requestedStatus !== nextStatus[status]) {
    throw Object.assign(new Error(`Cannot move from ${status} to ${requestedStatus}`), {
      code: 'INVALID_TRANSITION',
    })
  }

  return {
    status: requestedStatus,
    resolvedAt: requestedStatus === 'resolved' ? new Date() : null,
  }
}
