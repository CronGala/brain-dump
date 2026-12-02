import fs from 'node:fs'
import path from 'node:path'

export const ROOT = path.resolve(import.meta.dirname, '../..')
export const file = (...parts) => path.join(ROOT, ...parts)
export const read = (...parts) => fs.readFileSync(file(...parts), 'utf8')
export const json = (...parts) => JSON.parse(read(...parts))
export const exists = (...parts) => fs.existsSync(file(...parts))

// First column of every scenario row in Behavior checks.md.
export function behaviorScenarios() {
  return read('docs', 'Behavior checks.md')
    .split('\n')
    .filter(line => line.startsWith('| ') && !line.startsWith('| ---'))
    .map(line => line.split('|')[1].trim())
    .filter(name => name !== 'Scenario')
}

// The skill's frontmatter as a plain key to value map.
export function skillFrontmatter() {
  const match = read('skills', 'brain-dump', 'SKILL.md').match(/^---\r?\n([\s\S]*?)\r?\n---/)
  const entries = (match?.[1] ?? '').split(/\r?\n/).map(line => line.match(/^([A-Za-z-]+):\s*(.*)$/)).filter(Boolean)

  return Object.fromEntries(entries.map(([, key, value]) => [key, value]))
}
