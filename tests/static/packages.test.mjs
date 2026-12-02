// Builds the packages and checks what each one contains. Needs bash, jq, zip and unzip, so
// it runs on Linux, macOS and WSL, and is skipped on native Windows.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

import { file, read } from './util.mjs'

const tools = ['bash', 'jq', 'zip', 'unzip']
const missing = process.platform === 'win32' ? ['native Windows: run it from WSL'] : tools.filter(t => spawnSync('sh', ['-c', `command -v ${t}`]).status !== 0)
const skip = missing.length ? `needs ${missing.join(', ')}` : false

const build = skip ? null : spawnSync('bash', ['scripts/build.sh'], { cwd: file(), encoding: 'utf8' })
const entries = name => spawnSync('unzip', ['-Z1', file('dist', `Brain dump (${name}).zip`)], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean)

test('the build succeeds', { skip }, () => {
  assert.equal(build.status, 0, build.stderr)
})

test('[OpenAI scope] the OpenAI package has the skill and logo but no hooks, mod or MCP files', { skip }, () => {
  const list = entries('OpenAI')
  for (const wanted of ['plugin.json', '.codex-plugin/plugin.json', 'skills/brain-dump/SKILL.md', 'assets/brain-dump-logo.png', 'LICENSE']) {
    assert.ok(list.includes(wanted), wanted)
  }
  assert.ok(!list.some(e => /hooks|register|\.mcp|types\//.test(e)), list.join(', '))
  assert.match(read('skills', 'brain-dump', 'SKILL.md'), /does not register MCP forms or an MCP App/)
})

test('the Claude Code package carries the mod, its types and the logo', { skip }, () => {
  const list = entries('Claude Code')
  for (const wanted of ['hooks/hooks.json', 'hooks/register.tsx', 'types/index.d.ts', '.claude-plugin/plugin.json', 'skills/brain-dump/SKILL.md', 'assets/brain-dump-logo.png']) {
    assert.ok(list.includes(`brain-dump/${wanted}`), wanted)
  }
})

test('the Skill package for the Claude app has no mod', { skip }, () => {
  const list = entries('Skill').sort()
  assert.deepEqual(list, ['brain-dump/LICENSE', 'brain-dump/SKILL.md', 'brain-dump/brain-dump-logo.png'])
})

test('the Source package includes the tests and their tooling', { skip }, () => {
  const list = entries('Source')
  for (const wanted of ['package.json', 'package-lock.json', 'tests/coverage.json', 'tests/mod/mod.test.mjs', 'tests/static/packages.test.mjs', 'tests/live/run.mjs', 'tests/live/openai.mjs', 'tests/live/chatgpt.mjs', 'tests/live/scenarios.json']) {
    assert.ok(list.includes(`brain-dump/${wanted}`), wanted)
  }
})
