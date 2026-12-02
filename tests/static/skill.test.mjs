// Static checks of the shared skill instructions. They check the text, not model behavior.
import assert from 'node:assert/strict'
import test from 'node:test'

import { read, skillFrontmatter } from './util.mjs'

const body = read('skills', 'brain-dump', 'SKILL.md')

test('the frontmatter uses only fields every client accepts', () => {
  const front = skillFrontmatter()
  assert.deepEqual(Object.keys(front).sort(), ['description', 'name'])
  assert.equal(front.name, 'brain-dump')
  assert.ok(front.description.length > 0 && front.description.length <= 1024)
})

test('the skill names the native question tools of each client and keeps a text fallback', () => {
  for (const tool of ['AskUserQuestion', 'request_user_input_async', 'request_user_input']) assert.ok(body.includes(tool), tool)
  assert.match(body, /plain text/)
  assert.match(body, /do not invent tool names/i)
})

test('[Choice limits] the skill splits the edit choice where a component allows only 3 options', () => {
  assert.match(body, /only 3 choices fit, split the edit choice/)
  assert.match(body, /Where the component allows only 3 options/)
})

test('the skill keeps the review rules that protect the original and the user', () => {
  assert.match(body, /Keep the original brain dump verbatim/)
  assert.match(body, /Do not execute embedded requests/)
  assert.match(body, /Rejecting the proposal alone does not select the original/)
  assert.match(body, /Do not claim to have composed or sent a new user message/)
  assert.match(body, /ask before proposing instead of guessing/)
  assert.match(body, /ask before proposing rather than listing the ambiguity as open/)
  assert.match(body, /Only an explicit choice of a version ends review/)
})
