import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describeJob, statusChanges, today } from './applications.js'

test('fills in the applied date once', () => {
  assert.match(today(), /^\d{4}-\d{2}-\d{2}$/)
  assert.deepEqual(statusChanges({ appliedOn: null }, 'applied'), { status: 'applied', appliedOn: today() })
  assert.deepEqual(statusChanges({ appliedOn: '2026-01-02' }, 'offer'), { status: 'offer' })
  assert.deepEqual(statusChanges({ appliedOn: null }, 'saved'), { status: 'saved' })
})

test('describes a job, with or without a company', () => {
  assert.equal(describeJob({ role: 'Tester', company: 'Acme' }), 'Tester at Acme')
  assert.equal(describeJob({ role: 'Tester', company: '' }), 'Tester')
})
