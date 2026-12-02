import { spawn } from 'node:child_process'

// Inspect Codex JSONL instead of scraping the terminal presentation.
export function parseCodex(raw) {
  let id
  let text = ''
  let failure
  let completed = false
  const tools = []
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue
    const event = JSON.parse(line)
    if (event.type === 'thread.started') id = event.thread_id
    if (event.type === 'turn.completed') completed = true
    if (event.type === 'turn.failed') failure = event.error?.message ?? 'turn failed'
    const item = event.item
    if (event.type === 'item.completed' && item?.type === 'agent_message') text = item.text
    if (event.type === 'item.completed' && item && ['command_execution', 'file_change', 'mcp_tool_call', 'web_search', 'collab_tool_call'].includes(item.type)) tools.push({ name: item.type })
  }
  return { id, text: text.trim(), tools, completed, failure }
}

export function codexSession(options, cwd, skill) {
  let id
  return async prompt => {
    const args = ['-a', 'never', '-c', 'sandbox_mode="read-only"', '-c', 'features.user_input=false', '-c', `developer_instructions=${JSON.stringify(skill)}`, 'exec']
    if (id) args.push('resume')
    args.push('--ignore-user-config', '--skip-git-repo-check', '--json')
    if (options.model) args.push('--model', options.model)
    if (id) args.push(id)
    args.push('-')

    const result = await new Promise((resolve, reject) => {
      const child = spawn(options.codexBin, args, { cwd, windowsHide: true, signal: AbortSignal.timeout(120_000) })
      let out = ''
      let err = ''
      child.stdout.setEncoding('utf8').on('data', chunk => { out += chunk })
      child.stderr.setEncoding('utf8').on('data', chunk => { err += chunk })
      child.stdin.on('error', reject)
      child.once('error', reject)
      child.once('close', code => resolve({ code, out, err }))
      child.stdin.end(prompt, 'utf8')
    })
    const reply = parseCodex(result.out)
    id ??= reply.id
    if (result.code !== 0 || !reply.completed || !reply.text || !id) {
      throw new Error(reply.failure ?? (result.err.trim().split('\n').at(-1) || 'Codex returned no completed reply'))
    }
    return reply
  }
}

// Model-level evaluation for the ChatGPT skill. The consumer UI and native tools are separate.
export function responsesSession(options, skill) {
  const input = []
  return async prompt => {
    input.push({ role: 'user', content: prompt })
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: options.model, instructions: skill, input, store: false }),
      signal: AbortSignal.timeout(120_000),
    })
    if (!response.ok) throw new Error(`Responses API returned HTTP ${response.status}`)
    const body = await response.json()
    const text = body.output?.flatMap(item => item.type === 'message' ? item.content : []).filter(block => block.type === 'output_text').map(block => block.text).join('\n').trim()
    if (body.status !== 'completed' || !text) throw new Error(`Responses API returned no complete text (${body.status})`)
    input.push({ role: 'assistant', content: text })
    return { text, tools: [] }
  }
}
