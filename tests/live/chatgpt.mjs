// ChatGPT Work UI smoke test. Use a dedicated signed-in Chromium profile.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const profile = process.env.BRAIN_DUMP_BROWSER_PROFILE
const plugin = new URL(process.env.BRAIN_DUMP_CHATGPT_PLUGIN_URL ?? 'https://chatgpt.com/')
assert(profile, 'Set BRAIN_DUMP_BROWSER_PROFILE to a dedicated Chromium profile directory')
assert(plugin.origin === 'https://chatgpt.com' && /^\/plugins\/plugins_[a-z0-9]+$/i.test(plugin.pathname), 'Set BRAIN_DUMP_CHATGPT_PLUGIN_URL to your installed Brain Dump plugin page')

const context = await chromium.launchPersistentContext(profile, { headless: false })
const results = []
async function check(name, run) {
  try {
    await run()
    results.push({ name, result: 'pass' })
  } catch (error) {
    results.push({ name, result: 'fail', reason: error.message.split('\n')[0] })
  }
}

try {
  const page = await context.newPage()
  page.setDefaultTimeout(45_000)
  await page.goto(plugin.href)
  await page.getByRole('button', { name: /^prova in chat$/i }).click()
  const conversation = page.getByRole('region', { name: /^conversazione$/i })
  const answer = conversation.getByRole('heading', { name: /^chatgpt ha detto:?$/i })
  const composer = page.getByRole('textbox', { name: /^lavora con chatgpt$/i })
  const send = page.getByRole('button', { name: /^(send|invia)$/i, exact: true })
  const free = page.getByRole('textbox', { name: /risposta personalizzata/i })
  const nativeChoices = page.getByRole('radiogroup').filter({ has: page.getByRole('radio', { name: /usa la proposta/i }) })
  const repliesFrom = async count => (await answer.evaluateAll((headings, start) => headings.slice(start).map(heading => heading.parentElement.parentElement.innerText), count)).join('\n')
  async function submit(prompt, expectChoice = false) {
    if (prompt) await (await free.isVisible() ? free : composer).fill(prompt)
    const count = await answer.count()
    await send.click()
    await answer.nth(count).waitFor()
    const finished = page.getByRole('button', { name: /^(stop|stop generating|interrompi)$/i }).waitFor({ state: 'hidden' })
    if (expectChoice) await Promise.any([finished, nativeChoices.waitFor({ state: 'visible' })])
    else await finished
    return repliesFrom(count)
  }

  let reply = await submit()
  await check('Missing notes', async () => {
    assert.match(reply, /(?:can you|please|paste|incolla).{0,80}(?:notes|transcript|appunti)/i)
  })
  reply = await submit('Usa Brain Dump. Devo preparare un messaggio per il team fittizio. La demo Ã¨ giovedÃ¬ oppure venerdÃ¬, non ho deciso. Ore 10, ticket DEMO-4821. Non inviare nulla.')
  await check('Short explicit input, One clarification, Language', async () => {
    assert.match(reply, /(?:quando|giorno|data|giovedÃ¬|venerdÃ¬).{0,120}\?/is)
  })
  reply = await submit('VenerdÃ¬ Ã¨ confermato. Mostrami la proposta e aspetta la mia scelta.', true)
  await check('Technical text, OpenAI scope', async () => {
    assert.match(reply, /proposta[^]*DEMO-4821/i)
    assert.match(reply, /10(?::00)?\b/)
  })
  await check('Native component language and free-text field', async () => {
    assert.equal(await nativeChoices.getByRole('radio').count(), 4, 'Expected a visible native question with four Italian choices')
    assert(await free.isVisible())
  })
  reply = await submit('Scegli tu.', true)
  await check('No implicit consent', async () => {
    assert.doesNotMatch(reply, /ho scelto|scelgo (?:la|l['â€™])|ciao team/i)
    assert.match(reply, /scegli|scelta|versione|originale|proposta/i)
  })
  await submit('Usa Brain Dump per questi appunti: scrivi un breve saluto per un collega. Prima mostrami il prompt.', true)
  reply = await submit('Usa la proposta, ma restituiscimi solo il prompt da copiare.')
  await check('Copy only', async () => {
    assert.match(reply, /(?:scrivi|prepara|formula).{0,80}saluto/is)
    assert.doesNotMatch(reply, /quale versione|ciao collega/i)
  })
  await submit('Usa Brain Dump per questi appunti: preparami un promemoria fittizio per la prova di martedÃ¬. Non scrivere ancora il promemoria.', true)
  reply = await submit('Annulla la revisione e lascia perdere.')
  await check('Cancellation', async () => {
    assert.match(reply, /annull|interrott|chius/i)
    assert.doesNotMatch(reply, /ricordati|vi ricordo|ti ricordo/i)
  })
} finally {
  await context.close()
  console.log(JSON.stringify(results, null, 2))
}
if (results.some(result => result.result === 'fail')) process.exitCode = 1
