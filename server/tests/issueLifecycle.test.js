import test from 'node:test'
import assert from 'node:assert/strict'
import { INITIAL_STATUS, transitionIssue } from '../src/domain/issueLifecycle.js'

test('issues start open', () => assert.equal(INITIAL_STATUS, 'open'))

const states = ['open', 'in_progress', 'resolved']
const originalTime = new Date('2025-01-01T00:00:00Z')
for (const status of states) {
  for (const target of states) {
    test(`${status} to ${target}`, () => {
      const issue = Object.freeze({ status, resolvedAt: status === 'resolved' ? originalTime : null })
      if (status === target) {
        assert.deepEqual(transitionIssue(issue, target), issue)
      } else if (status === 'in_progress' && target === 'resolved') {
        const start = Date.now()
        const result = transitionIssue(issue, target)
        assert.equal(result.status, target)
        assert.ok(result.resolvedAt instanceof Date)
        assert.ok(result.resolvedAt.getTime() >= start && result.resolvedAt.getTime() <= Date.now())
      } else if ((status === 'open' && target === 'in_progress') ||
                 (status === 'resolved' && target === 'open')) {
        assert.deepEqual(transitionIssue(issue, target), { status: target, resolvedAt: null })
      } else {
        assert.throws(() => transitionIssue(issue, target), { code: 'INVALID_TRANSITION' })
      }
    })
  }
}

test('unknown current or requested states fail even when equal', () => {
  for (const [status, target] of [['closed', 'open'], ['open', null], ['unknown', 'unknown']]) {
    assert.throws(() => transitionIssue({ status, resolvedAt: null }, target), { code: 'UNKNOWN_STATUS' })
  }
})
