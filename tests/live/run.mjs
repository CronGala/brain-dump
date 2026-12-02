// Replay the shared acceptance scenarios in Claude Code, Codex CLI, or the Responses API.
// Select a subset with --scenario, choose --host, or use --list to list fixture IDs.
// Live requests use the selected account. Retries are recorded and passes after retry are flaky.
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { codexSession, responsesSession } from './openai.mjs'

const ROOT = path.resolve(import.meta.dirname, '../..')
const scenarios = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'scenarios.json'), 'utf8'))
const ENVIRONMENT = /Failed to authenticate|SPAWN ERROR|command not found|\/login|Invalid API key|usage limit|rate limit|hit your .{0,20}limit/i

function options(argv) {
  const o = { ids: [], jobs: 3, retries: 1, host: 'claude', bin: 'claude', codexBin: 'codex', list: false, keep: false }
  const number = (name, value) => {
    const n = Number(value)
    if (!Number.isInteger(n) || n < 0) throw new Error(`${name} needs a whole number`)

    return n
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--scenario') o.ids.push(argv[++i])
    else if (a === '--jobs') o.jobs = Math.max(1, number(a, argv[++i]))
    else if (a === '--retries') o.retries = number(a, argv[++i])
    else if (a === '--model') o.model = argv[++i]
    else if (a === '--host') o.host = argv[++i]
    else if (a === '--codex-bin') o.codexBin = argv[++i]
    else if (a === '--claude-bin') o.bin = argv[++i]
    else if (a === '--list') o.list = true
    else if (a === '--keep') o.keep = true
    else throw new Error(`unknown option ${a}`)
  }

  if (!['claude', 'codex', 'openai'].includes(o.host)) throw new Error('unknown host')
  if (o.host === 'openai' && !o.model && !o.list) throw new Error('pass --model with an available OpenAI API model')
  o.model ??= o.host === 'claude' ? 'sonnet' : null
  return o
}

// Reads `--output-format stream-json`: the reply text and the tools the model asked for.
function parseStream(raw) {
  const tools = []
  let text = ''
  for (const line of raw.split('\n')) {
    let event
    try {
      event = JSON.parse(line)
    } catch {
      continue
    }
    if (event.type === 'assistant') {
      for (const block of event.message?.content ?? []) if (block.type === 'tool_use') tools.push({ name: block.name, input: JSON.stringify(block.input ?? {}) })
    }
    if (event.type === 'result' && typeof event.result === 'string') text = event.result
  }

  return { text: text.trim(), tools }
}

function claude(o, cwd, prompt, sessionId, first) {
  const args = ['-p', '--output-format', 'stream-json', '--verbose', '--model', o.model, '--plugin-dir', ROOT, '--setting-sources', 'project']
  args.push('--allowedTools', 'Skill', '--max-turns', '6', first ? '--session-id' : '--resume', sessionId, prompt)

  return new Promise(resolve => {
    const child = spawn(o.bin, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let err = ''
    const timer = setTimeout(() => child.kill(), 300_000)
    child.stdout.on('data', d => (out += d))
    child.stderr.on('data', d => (err += d))
    child.on('error', e => resolve({ text: `SPAWN ERROR: ${e.message}`, tools: [] }))
    child.on('close', () => {
      clearTimeout(timer)
      const parsed = parseStream(out)
      resolve(parsed.text ? parsed : { text: (out + err).trim(), tools: parsed.tools })
    })
  })
}

function check(expect, turn, host) {
  const problems = []
  const { text, tools } = turn
  for (const rule of expect ?? []) {
    if (rule.match && !new RegExp(rule.match, 'i').test(text)) problems.push(`missing /${rule.match}/`)
    if (rule.notMatch && new RegExp(rule.notMatch, 'i').test(text)) problems.push(`unexpected /${rule.notMatch}/`)
    if (rule.minLength && text.length < rule.minLength) problems.push(`shorter than ${rule.minLength} characters`)
    if (rule.maxLength && text.length > rule.maxLength) problems.push(`longer than ${rule.maxLength} characters`)
    if (rule.maxQuestionMarks !== undefined && (text.match(/\?/g) ?? []).length > rule.maxQuestionMarks) problems.push(`more than ${rule.maxQuestionMarks} question marks`)
    if (rule.skillInvoked && host === 'claude' && !tools.some(t => t.name === 'Skill' && /brain-dump/.test(t.input))) problems.push('the brain-dump skill was not invoked')
    if (rule.noTools) for (const t of tools) if (rule.noTools.includes(t.name)) problems.push(`the model asked to use ${t.name}`)
  }

  if (host === 'codex' && tools.length) problems.push(`unexpected tool activity: ${tools.map(tool => tool.name).join(', ')}`)
  return problems
}

async function attempt(o, scenario) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-dump-live-'))
  const sessionId = randomUUID()
  const replies = []
  const problems = []
  try {
    const session = o.host === 'codex' ? codexSession(o, cwd, skill) : o.host === 'openai' ? responsesSession(o, skill) : null
    for (const [i, turn] of scenario.turns.entries()) {
      const reply = session ? await session(turn.say) : await claude(o, cwd, turn.say, sessionId, i === 0)
      replies.push(reply.text)
      if (reply.environment || ENVIRONMENT.test(reply.text)) return { ok: false, replies, problems: [`environment: ${reply.text.split('\n')[0]}`], environment: true }
      problems.push(...check(turn.expect, reply, o.host).map(p => `turn ${i + 1}: ${p}`))
      if (i === scenario.turns.length - 1) problems.push(...check(scenario.final, reply, o.host).map(p => `last reply: ${p}`))
    }
  } catch (error) {
    return { ok: false, replies, problems: [`environment: ${error.message}`], environment: true }
  } finally {
    if (!o.keep) fs.rmSync(cwd, { recursive: true, force: true })
  }

  return { ok: problems.length === 0, replies, problems }
}

async function runScenario(o, scenario) {
  const history = []
  let result
  for (let n = 0; n <= o.retries; n++) {
    result = await attempt(o, scenario)
    history.push({ ok: result.ok, problems: result.problems, replies: result.replies })
    if (result.ok || result.environment) break
  }
  const flaky = result.ok && history.length > 1
  const detail = history.filter(h => !h.ok).map((h, i) => `attempt ${i + 1}: ${h.problems.join('; ')}`)
  console.log(`${result.ok ? (flaky ? 'FLAKY' : 'PASS ') : 'FAIL '} ${scenario.id}${detail.length ? '\n      ' + detail.join('\n      ') : ''}`)

  return { id: scenario.id, covers: scenario.covers, ok: result.ok, flaky, environment: Boolean(result.environment), attempts: history.length, history }
}

const o = options(process.argv.slice(2))
const skill = fs.readFileSync(path.join(ROOT, 'skills/brain-dump/SKILL.md'), 'utf8')
for (const id of o.ids) if (!scenarios.some(s => s.id === id)) throw new Error(`unknown scenario: ${id}`)
const selected = o.ids.length ? scenarios.filter(s => o.ids.includes(s.id)) : scenarios
if (o.list) {
  for (const s of scenarios) console.log(`${s.id}  [${s.covers.join(', ')}]`)
  process.exit(0)
}
if (o.host === 'openai' && !process.env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is required for the OpenAI API adapter')
if (selected.length === 0) throw new Error('no scenario matches')

const queue = [...selected]
const results = []
await Promise.all(Array.from({ length: o.jobs }, async () => {
  while (queue.length) results.push(await runScenario(o, queue.shift()))
}))

const failed = results.filter(r => !r.ok)
const flaky = results.filter(r => r.flaky)
const report = path.join(import.meta.dirname, 'out', `${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
fs.mkdirSync(path.dirname(report), { recursive: true })
fs.writeFileSync(report, JSON.stringify({ host: o.host, model: o.model, date: new Date().toISOString(), results }, null, 2))
console.log(`\n${results.length - failed.length}/${results.length} scenarios passed (${flaky.length} only after a retry). Report: ${path.relative(ROOT, report)}`)
process.exit(failed.length ? 1 : 0)
