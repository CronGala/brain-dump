// Static checks of the manifests, the catalogs and the documented version.
import assert from 'node:assert/strict'
import test from 'node:test'

import { exists, json, read } from './util.mjs'

const base = json('plugin.json')
const codex = json('.codex-plugin', 'plugin.json')
const claude = json('.claude-plugin', 'plugin.json')

test('the three manifests agree on name, version, license and description', () => {
  assert.match(base.version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
  for (const manifest of [codex, claude]) {
    assert.equal(manifest.name, base.name)
    assert.equal(manifest.version, base.version)
    assert.equal(manifest.license, base.license)
    assert.equal(manifest.description, base.description)
  }
  assert.equal(base.license, 'GPL-3.0-or-later')
})

test('the Claude Code manifest points to files that exist', () => {
  assert.ok(exists(claude.icon))
  assert.ok(exists(claude.types))
  assert.ok(claude.homepage && claude.documentationUrl && claude.supportUrl && claude.author?.name)
  const hooks = json('hooks', 'hooks.json')
  for (const module of hooks.modules) assert.ok(exists('hooks', module), module)
})

test('the OpenAI manifests point to files that exist', () => {
  for (const key of ['logo', 'composerIcon']) assert.ok(exists(codex.interface[key]), key)
  assert.ok(exists(codex.skills, 'brain-dump', 'SKILL.md'))
})

test('both marketplace catalogs list the plugin under one name, and the Claude catalog from the repository root', () => {
  const claudeCatalog = json('.claude-plugin', 'marketplace.json')
  const openaiCatalog = json('.agents', 'plugins', 'marketplace.json')
  assert.equal(claudeCatalog.name, openaiCatalog.name)
  for (const catalog of [claudeCatalog, openaiCatalog]) {
    const entry = catalog.plugins.find(p => p.name === base.name)
    assert.ok(entry, `${base.name} listed in ${catalog.name}`)
  }
  assert.equal(claudeCatalog.plugins.find(p => p.name === base.name).source, './')
})

test('the documentation states the current version', () => {
  for (const doc of [['README.md'], ['docs', 'README.md']]) {
    assert.ok(read(...doc).includes(`Version \`${base.version}\``), `${doc.join('/')} mentions ${base.version}`)
  }
})
