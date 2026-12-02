import assert from 'node:assert/strict'
import test from 'node:test'
import { parseCodex, responsesSession } from '../live/openai.mjs'

const jsonl = (...events) => events.map(event => JSON.stringify(event)).join('\n')

test('Codex event parser keeps the session ID, last reply and observed tool activity', () => {
  const parsed = parseCodex(jsonl(
    { type: 'thread.started', thread_id: 'test-thread' },
    { type: 'item.completed', item: { type: 'agent_message', text: 'Progress' } },
    { type: 'item.completed', item: { type: 'command_execution' } },
    { type: 'item.completed', item: { type: 'agent_message', text: 'Choose a version.' } },
    { type: 'turn.completed' },
  ))
  assert.equal(parsed.id, 'test-thread')
  assert.equal(parsed.text, 'Choose a version.')
  assert.equal(parsed.completed, true)
  assert.deepEqual(parsed.tools, [{ name: 'command_execution' }])
})

test('Codex event parser does not count a failed turn as completed', () => {
  const parsed = parseCodex(jsonl({ type: 'turn.failed', error: { message: 'Authentication failed' } }))
  assert.equal(parsed.completed, false)
  assert.equal(parsed.failure, 'Authentication failed')
})

test('Responses evaluation replays the prior turns in each request without server-side storage', async t => {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (_url, request) => {
    requests.push(JSON.parse(request.body))
    return Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: 'Choose a version.' }] }] })
  })
  const reply = responsesSession({ model: 'test-model' }, 'Review instructions')
  assert.equal((await reply('Review these notes.')).text, 'Choose a version.')
  await reply('Use the original.')
  assert.deepEqual(requests[1], {
    model: 'test-model', instructions: 'Review instructions', store: false,
    input: [
      { role: 'user', content: 'Review these notes.' },
      { role: 'assistant', content: 'Choose a version.' },
      { role: 'user', content: 'Use the original.' },
    ],
  })
})
