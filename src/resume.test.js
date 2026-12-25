import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanResume, fileNameFor, fillBlanks, listAnsweredLines, listBlanks } from './resume.js'
import { createDocx } from './docx.js'

const entry = { title: '', subtitle: '', dates: '', text: '', bullets: [] }
const resume = cleanResume({
  name: 'Sample Candidate',
  headline: '**Engineer**',
  contact: ['[write here: email]', ''],
  sections: [
    {
      title: 'Experience',
      entries: [{ ...entry, title: 'Developer', bullets: ['Served [Write here: users] in [write here]', ''] }],
    },
    { title: 'Skills', entries: [{ ...entry, title: 'skills', text: 'Node.js, command\u2011line' }] },
    { title: 'Awards', entries: [entry] },
  ],
})

test('tidies the reply', () => {
  assert.equal(resume.headline, 'Engineer')
  assert.deepEqual(resume.sections.map(({ title }) => title), ['Experience', 'Skills'])
  assert.equal(resume.sections[1].entries[0].title, '')
  assert.equal(resume.sections[1].entries[0].text, 'Node.js, command-line')
  assert.equal(resume.sections[0].entries[0].bullets.length, 1)
})

test('finds and fills blanks', () => {
  const blanks = listBlanks(resume)
  assert.deepEqual(blanks.map(({ label }) => label), ['email', 'users', 'write here'])
  assert.equal(new Set(blanks.map(({ key }) => key)).size, 3)

  const filled = fillBlanks(resume, { [blanks[1].key]: ' 500 users ', [blanks[2].key]: ' ' })
  assert.equal(filled.sections[0].entries[0].bullets[0], 'Served 500 users in [write here]')
  assert.equal(filled.contact[0], '[write here: email]')

  assert.deepEqual(listAnsweredLines(resume, { [blanks[1].key]: '500 users' }), ['Served 500 users in'])
  assert.deepEqual(listAnsweredLines(resume, {}), [])
})

test('makes safe file names', () => {
  assert.equal(fileNameFor({ name: 'Zoë O/Brien' }), 'Zoë O Brien Resume')
  assert.equal(fileNameFor({ name: 'Zoë' }, 'A/B Ltd.'), 'Zoë Resume A B Ltd')
  assert.equal(fileNameFor({ name: '[write here: name]' }), 'My Resume')
})

test('creates a Word document', async () => {
  const blob = await createDocx(resume)
  const start = new Uint8Array(await blob.arrayBuffer()).subarray(0, 2)
  assert.deepEqual([...start], [0x50, 0x4b])
})
