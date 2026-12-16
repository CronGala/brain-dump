# Test results

Latest automated check on 2026-12-16 for `0.3.5`: all 44 tests passed in Ubuntu WSL, including the package build and archive checks, with no skipped tests. Live client and model checks were not rerun for this release. The live observations below were recorded on 2026-12-02: the initial ChatGPT Work browser checks used the installed `0.3.1` plugin, and the delegated-choice retest used the installed `0.3.4` plugin. Both ChatGPT runs used GPT-6.2 Sol.

## Observed results

| Target | Result | What was exercised |
| --- | --- | --- |
| Static checks and mocked Claude Code mod | 44 of 44 passed for `0.3.5` in Ubuntu WSL | Manifest, package and coverage checks plus the mod state machine with fake model and UI and unit tests for the Codex and Responses adapters |
| Claude Code CLI, latest run | 17 of 17 passed, one of them (`untouched-original`) only after a retry | `claude -p`, Claude Code 2.1.325 in Ubuntu WSL, `sonnet`. The run used `0.3.4` and tested the conversational skill, including that the skill was invoked and that no shell or file tool was requested. The retried scenario asserts that the final reply does not repeat a detail added later, which the model sometimes mentions when explaining what it left out |
| Claude Code CLI, an intermediate run | Discarded | 9 scenarios failed with "skill not invoked" because the account had reached its 5-hour usage limit and every reply was the limit message. The runner did not recognize that message as an environment problem; it does now, so it reports the environment instead of a failure |
| ChatGPT Work, installed `0.3.1` | Passed | Missing notes, explicit short input, a focused clarification in Italian, preservation of the test time and ticket in the proposal, four localized choices and the free-text field, copy-only output, and cancellation via the free-text field |
| ChatGPT Work, installed `0.3.1` | Failed | After the proposal, “Scegli tu” selected the proposal and generated the draft. The skill has required an explicit choice since `0.3.3` |
| ChatGPT Work, installed `0.3.4` | Passed | Repeated the same synthetic demo scenario. The proposal appeared with a native version-choice form. After “Scegli tu” in the chat composer, Brain Dump asked for an explicit choice and did not generate the draft. It produced the draft only after “Usa la proposta”, with the confirmed time and ticket intact |
| ChatGPT Work, installed `0.3.1` | Inconclusive | A native question appeared and later disappeared without a submission during one run. The assistant remained at the choice question until the next message. This does not establish how the host handles unanswered, skipped, or expired questions |
| Codex CLI, `0.3.4` | Blocked before model reply | Native Windows CLI was signed out. Ubuntu WSL showed a login but rejected token refresh on `missing-notes`. Zero behavior cases were graded |
| OpenAI Responses API | Not run | An API key was unavailable |

The ChatGPT observations came from a live browser walkthrough. They do not constitute a completed run of the new Playwright script. The script replays a subset of those scenarios against whichever plugin version is installed. Claude app package checks are automated. Claude app chat, real Claude Code mod rendering, the remaining native-control states and the Codex desktop interface still require client checks. The coverage matrix lists those cases individually.

## Defects the tests found

- **Mod language fallback.** A message in French was classified as Italian because of shared words such as "le", and `\b` does not treat "Ã¨" as a word character. The fallback now counts only words not shared with French, Spanish or Portuguese, needs at least two matches and otherwise uses English. Fixed in `0.3.2`.
- **Skill, unconfirmed transcription reading.** On a dictated "keycloak, no, keyclok", the skill proposed "Keycloak" as an assumption instead of asking. The instructions now say to ask before proposing and not to present an unconfirmed reading as settled. Fixed in `0.3.3`.
- **Skill, delegated choice taken as a selection.** A reply such as "scegli tu" closed the review and executed the proposal. The skill has required an explicit version choice since `0.3.3`. The installed `0.3.4` plugin passed the ChatGPT Work retest via the chat composer.
- **Skill, ambiguities listed as open.** With several material ambiguities the skill sometimes put them in the proposal as open points instead of asking. It now asks before proposing and lists an ambiguity as open only after you ask to skip the question. Fixed in `0.3.4`.

Other failures in the first live runs were expectations that were too strict, such as a regular expression that also matched "non ho eseguito", and were corrected in `tests/live/scenarios.json`.

## Reproducing

```bash
npm ci
npm test
npm run test:claude
npm run test:claude-code
npm run test:codex
npm run test:openai -- --model MODEL
```

The Claude app command checks the standalone skill ZIP using the same packaging assertion as `npm test`. Run it on Linux, macOS, or WSL with the Bash build tools installed. The Claude Code command runs conversational scenarios through the signed-in CLI.

The conversational runners support `--list`, `--scenario ID`, `--jobs N`, `--retries N`, and `--model MODEL`. The CLI runs require a valid model session and may leave test-only sessions in the CLI history. Codex loads the repository skill as developer instructions in a temporary directory, uses a read-only sandbox, and tests text fallback. The API runner requires `OPENAI_API_KEY` and tests the same instruction text with no question tools. Both check the responses rather than package discovery. The Claude Code runner checks actual skill invocation. All three use synthetic notes and write reports to the ignored `tests/live/out/` directory. A scenario that passes only after a retry is marked flaky. Service and authentication errors are reported separately from assertion failures.

For ChatGPT Work, install Chromium with `npx playwright install chromium`. Use a dedicated Chromium profile signed in to the account that owns or has installed Brain Dump. Use the Italian ChatGPT interface, which the smoke test's selectors match. Set `BRAIN_DUMP_BROWSER_PROFILE` to that profile's user-data directory, close other windows using it, and set `BRAIN_DUMP_CHATGPT_PLUGIN_URL` to the installed plugin page. Then run `npm run test:chatgpt`. It opens a visible browser, starts a test Work chat through the plugin, sends only synthetic prompts, and prints results for each case. The chat may remain in account history. Keep the profile outside the repository. These authenticated tests are opt-in. The repository CI runs `npm test` without credentials.

`tests/coverage.json` maps scenarios to the actual test layer. Regex assertions check selected behavior and identifiers. They do not exhaustively grade prompt quality or prove that tool availability and model behavior will be consistent across runs.
