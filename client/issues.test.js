import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareFields, queryString, actions } from './src/issues.js'

const original = { title: 'Bug', description: 'Broken', project: 'Web', priority: 'high', stepsToReproduce: 'Click' }

test('edits trim and send only changed writable values including cleared steps', () => {
  const values = { ...original, title: ' Bug ', stepsToReproduce: '', status: 'resolved', __v: 2 }
  assert.deepEqual(prepareFields(values, original), { errors: {}, body: { stepsToReproduce: '' } })
})

test('required text, maximum lengths and priorities are checked', () => {
  const { errors } = prepareFields({ title: ' ab ', description: ' ', project: 'a'.repeat(81),
    stepsToReproduce: 'x'.repeat(3001), priority: 'bad' })
  assert.equal(Object.keys(errors).length, 5)
})

test('filters encode literal terms, skip blanks and bound search length', () => {
  const query = queryString({ project: 'A&B', search: 'x'.repeat(110), status: ' ', other: 'test' })
  assert.deepEqual(Object.fromEntries(new URLSearchParams(query)), { project: 'A&B', search: 'x'.repeat(100) })
})

test('the action for each status points to the next allowed state', () => {
  assert.deepEqual([actions.open[1], actions.in_progress[1], actions.resolved[1]], ['in_progress', 'resolved', 'open'])
})
