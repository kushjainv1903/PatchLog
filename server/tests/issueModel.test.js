import test from 'node:test'
import assert from 'node:assert/strict'
import Issue from '../src/models/Issue.js'
import { ISSUE_STATUSES, transitionIssue } from '../src/domain/issueLifecycle.js'
import { actions, limits, priorities, statuses } from '../../client/src/issues.js'

test('client priorities, field limits and next actions agree with server rules', () => {
  assert.deepEqual(priorities, Issue.schema.path('priority').enumValues)
  for (const [field, limit] of Object.entries(limits)) {
    assert.equal(limit, Issue.schema.path(field).options.maxlength)
  }
  assert.deepEqual(Object.keys(statuses), ISSUE_STATUSES)
  assert.deepEqual(Object.keys(actions), ISSUE_STATUSES)
  for (const status of ISSUE_STATUSES) {
    const target = actions[status][1]
    assert.notEqual(status, target)
    assert.equal(transitionIssue({ status }, target).status, target)
  }
})

function issue(fields = {}) {
  return new Issue({ title: '  Bug  ', description: '  Broken button  ', project: '  web  ', ...fields })
}

async function rejectsField(field, fields) {
  await assert.rejects(issue(fields).validate(), error =>
    error.name === 'ValidationError' && Boolean(error.errors[field]))
}

test('valid issue trims text and has generated id and creation defaults', async () => {
  const doc = issue()
  await doc.validate()
  assert.ok(doc._id)
  assert.deepEqual([doc.title, doc.description, doc.project], ['Bug', 'Broken button', 'web'])
  assert.deepEqual([doc.status, doc.priority, doc.resolvedAt, doc.stepsToReproduce],
    ['open', 'medium', null, ''])
  assert.equal(issue({ stepsToReproduce: '  Click  ' }).stepsToReproduce, 'Click')
})

for (const field of ['title', 'description', 'project']) {
  test(`${field} is required`, () => rejectsField(field, { [field]: undefined }))
  test(`${field} rejects whitespace`, () => rejectsField(field, { [field]: '   ' }))
}

for (const [field, limit] of Object.entries({
  title: 120, description: 2000, project: 80, stepsToReproduce: 3000,
})) {
  test(`${field} accepts its maximum length and rejects overflow`, async () => {
    await issue({ [field]: 'a'.repeat(limit) }).validate()
    await rejectsField(field, { [field]: 'a'.repeat(limit + 1) })
  })
}

test('trimmed title has at least three characters', async () => {
  await issue({ title: ' abc ' }).validate()
  await rejectsField('title', { title: ' ab ' })
})

test('priority accepts only the four supported values', async () => {
  for (const priority of ['low', 'medium', 'high', 'critical']) await issue({ priority }).validate()
  await rejectsField('priority', { priority: 'urgent' })
})

test('status rejects unknown values', () => rejectsField('status', { status: 'closed' }))
test('resolved requires a valid date', async () => {
  await rejectsField('resolvedAt', { status: 'resolved' })
  await rejectsField('resolvedAt', { status: 'resolved', resolvedAt: 'invalid' })
  await issue({ status: 'resolved', resolvedAt: new Date() }).validate()
})
for (const status of ['open', 'in_progress']) {
  test(`${status} rejects a resolution timestamp`, () =>
    rejectsField('resolvedAt', { status, resolvedAt: new Date() }))
}
