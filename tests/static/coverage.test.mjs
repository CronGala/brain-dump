// Keeps tests/coverage.json and docs/Behavior checks.md in step, so no scenario goes unaccounted for.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

import { behaviorScenarios, file, json, read } from './util.mjs'

const coverage = json('tests', 'coverage.json')
const LIVE_LAYERS = ['live-claude-code', 'live-codex', 'live-openai-api']
const LAYERS = ['mod', 'static', ...LIVE_LAYERS, 'live-chatgpt-ui', 'manual']
const testSources = dir => fs.readdirSync(file('tests', dir)).filter(f => f.endsWith('.test.mjs')).map(f => read('tests', dir, f)).join('\n')

test('every Behavior checks scenario has a coverage entry and nothing else does', () => {
  assert.deepEqual(Object.keys(coverage).sort(), behaviorScenarios().sort())
})

test('each entry uses known layers and a reason when it is manual', () => {
  for (const [name, entry] of Object.entries(coverage)) {
    assert.ok(entry.layers.length > 0 && entry.layers.every(l => LAYERS.includes(l)), name)
    if (entry.layers.includes('manual')) assert.ok(entry.reason, `${name} needs a reason`)
  }
})

test('mod and static entries have a test titled with the scenario in brackets', () => {
  const sources = { mod: testSources('mod'), static: testSources('static') }
  const escape = name => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  for (const [name, entry] of Object.entries(coverage)) {
    for (const layer of entry.layers.filter(l => l === 'mod' || l === 'static')) {
      assert.match(sources[layer], new RegExp(`test\\(\\s*'\\[${escape(name)}\\]`), `${name} has a ${layer} test`)
    }
  }
})

test('live entries are covered by a scenario in tests/live/scenarios.json', () => {
  const covered = new Set(json('tests', 'live', 'scenarios.json').flatMap(s => s.covers))
  for (const [name, entry] of Object.entries(coverage)) {
    if (entry.layers.some(layer => LIVE_LAYERS.includes(layer))) assert.ok(covered.has(name), `${name} has a live scenario`)
  }
})
