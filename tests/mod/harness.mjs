// Mock engine for hooks/register.tsx. It loads the real module and fakes the parts of
// the Claude Code mod API the module uses: state atoms, the model, the prompt box and
// the interface components. It checks logic and structure, not how the panel is drawn.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import ts from 'typescript'

const SOURCE = path.resolve(import.meta.dirname, '../../hooks/register.tsx')

let loading
const loadModule = () => (loading ??= transpileAndLoad())

async function transpileAndLoad() {
  const { outputText: code } = ts.transpileModule(fs.readFileSync(SOURCE, 'utf8'), {
    fileName: 'register.tsx',
    compilerOptions: { jsx: ts.JsxEmit.React, jsxFactory: 'h', module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  })
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-dump-mod-'))
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }))
  fs.writeFileSync(
    path.join(dir, 'mock.mjs'),
    `export const atom = (ref, initial) => ({ ref, initial })
const key = a => a.ref.plugin + '.' + a.ref.key
export const read = async (_, a) => (globalThis.__bdState.has(key(a)) ? globalThis.__bdState.get(key(a)) : a.initial)
export const update = async (_, a, fn) => { globalThis.__bdState.set(key(a), fn(await read(_, a))) }
`,
  )
  fs.writeFileSync(path.join(dir, 'mod.mjs'), code.replace(/from ['"]claude-code['"]/g, "from './mock.mjs'"))
  globalThis.h = (type, props, ...children) => ({
    type: typeof type === 'function' ? type.displayName : type,
    props: props ?? {},
    children: children.flat(Infinity),
  })

  return (await import(pathToFileURL(path.join(dir, 'mod.mjs')).href)).register
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
export const settle = (ms = 30) => sleep(ms)

export async function makeEngine() {
  const register = await loadModule()
  globalThis.__bdState = new Map()
  const E = { handlers: {}, submits: [], fills: [], toasts: [], store: new Map(), completeCalls: [], completeImpl: null, timers: [] }
  const on = (event, a, b) => {
    const handler = typeof a === 'function' ? a : b
    E.handlers[event + (typeof a === 'object' ? ':' + (a.command ?? a.component) : '')] = handler

    return { catch: () => ({}) }
  }
  register(on)
  const component = name => {
    const fn = () => {}
    fn.displayName = name

    return fn
  }
  E.$ = {
    store: { get: async k => E.store.get(k), set: async (k, v) => void E.store.set(k, v) },
    command: { register: async () => {} },
    clock: { after: (_, fn) => void E.timers.push(new Promise(resolve => setTimeout(() => (fn(), resolve()), 0))) },
    model: { complete: async request => (E.completeCalls.push(request), E.completeImpl(request)) },
    prompt: { submit: async x => void E.submits.push(x), fill: async x => void E.fills.push(x) },
    ui: {
      toast: t => void E.toasts.push(t),
      resolve: () => ({ Box: component('Box'), Button: component('Button'), Input: component('Input'), Text: component('Text') }),
    },
  }

  return E
}

const flat = n => (n && typeof n === 'object' ? (Array.isArray(n) ? n.flatMap(flat) : [n, ...(n.children ?? []).flatMap(flat)]) : [])
const textOf = n => (typeof n === 'string' ? n : n && typeof n === 'object' ? [].concat(n.children ?? []).map(textOf).join('') : '')

export const ev = (text, extra = {}) => ({ text, origin: { kind: 'composer' }, wait: false, ...extra })

export async function submit(E, event, wait = true) {
  const result = await E.handlers['prompt.submit'](E.$, event, e => ({ passed: e }))
  if (wait) {
    await Promise.all(E.timers.splice(0))
    await settle()
  }

  return result
}

export async function render(E, surface = 'terminal') {
  const tree = await E.handlers['ui.render:AbovePrompt'](E.$, { surface, props: { hasSurvey: false } }, async () => 'BELOW')
  if (tree === 'BELOW') return { empty: true, buttons: [], texts: [], inputs: [], framed: [] }
  const nodes = flat(tree)

  return {
    empty: false,
    buttons: nodes.filter(n => n.type === 'Button'),
    inputs: nodes.filter(n => n.type === 'Input'),
    texts: nodes.filter(n => n.type === 'Text').map(textOf),
    framed: nodes.filter(n => n.type === 'Box' && n.props.borderStyle).map(textOf),
  }
}

export async function press(E, label) {
  const view = await render(E)
  const button = view.buttons.find(b => b.props.label === label)
  if (!button) throw new Error(`no button "${label}" in [${view.buttons.map(b => b.props.label)}]`)
  await button.props.onPress()
  await settle(80)
}

export const labelsOf = view => view.buttons.map(b => b.props.label)
export const phase = () => globalThis.__bdState.get('brain-dump.phase') ?? 'idle'
export const LONG = Array.from({ length: 130 }, (_, i) => `parola${i}`).join(' ')
export const GOOD = (over = {}) => ({
  isAnswered: true,
  text: JSON.stringify({
    needsReview: true,
    questions: [{ question: 'Quale strumento?', options: ['Uno', 'Due'] }],
    clean: 'Testo pulito.',
    labels: {},
    ...over,
  }),
})
export const API_ERROR = { isAnswered: false, reason: 'api-error', status: null, error: 'unknown', usage: {} }
