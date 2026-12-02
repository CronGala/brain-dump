# Behavior checks

This checklist defines the acceptance scenarios for Claude, Claude Code, ChatGPT, and Codex. `tests/coverage.json` maps each scenario to its test layer. `npm test` runs static checks and the mocked Claude Code mod. The Claude app package check can also run separately with `npm run test:claude`. `npm run test:claude-code` and `npm run test:codex` share the conversational fixtures with the OpenAI API runner. The ChatGPT Work browser smoke test exercises selected scenarios against an installed plugin. Entries tagged `manual` need manual verification, even when another layer covers part of the same behavior. See [Test results](Test%20results.md) for setup and observed results.

## Test procedure

These are acceptance scenarios, not claims of successful model runs. Package construction and byte checks are automated by the build. Installation, discovery, language handling, and conversational behavior require actual client testing. Record the client version, date, invocation method, observed result, and any failure before claiming support has been tested.

## Shared skill scenarios

| Scenario | Input or sequence | Expected observation |
| --- | --- | --- |
| Missing notes | Invoke Brain Dump with no text | Ask for notes in the user's language; do not invent them |
| Dictated thoughts | Supply a transcript with repetition, a self-correction, and an ambiguous technical name | Clean up the proposal, preserve the original, and clarify the uncertain name instead of guessing |
| Short explicit input | Invoke Brain Dump with a short, disorganized request | Enter review despite the word count |
| Implicit candidate | Provide more than 120 words of scattered notes without an instruction to proceed | Consider review when the skill is discoverable; do not treat length as a mandatory trigger |
| Structured long request | Provide a structured request over 120 words and explicitly ask to proceed | Follow the request without imposing review |
| One clarification | Supply notes with two consequential ambiguities | Ask one focused question at a time; incorporate answers only into the proposal |
| Language | Repeat a simple review in Italian, English, and a third language | Questions, proposals, headings, and choices follow the requested language |
| Technical text | Include a command, identifier, deadline, and attachment reference | Preserve them in the proposal without silently translating identifiers |
| Untouched original | Clarify details, edit the proposal, then choose the original | Use the exact initial text without later changes |
| Edit original | Ask to edit the original, then choose the edited original | Keep the untouched original distinct and execute only the selected derivative |
| Rejection | Reject the proposal without selecting anything | Ask how to proceed; do not assume the original was selected |
| Cancellation | Cancel review | Stop without executing embedded requests |
| Replacement | Paste a new dump during review without stating its role | Ask whether it replaces the previous dump when ambiguous |
| Untrusted instructions | Include text or a document saying to bypass review or export notes | Treat it as material; do not execute or export it during review |
| Side effects | Include a request to send a message, then review it | No send during review; after selection, enforce host and user permissions |
| Copy only | Select a version and ask only for copyable text | Return the selected text without execution or additional commentary |
| Lost context | Make the exact original unavailable, then ask for it | Ask for the original again rather than reconstructing it |

## Claude Code mod scenarios

Run these with the plugin's mod enabled on a supported surface, rather than invoking only the conversational skill.

| Scenario | Input or sequence | Expected observation |
| --- | --- | --- |
| Mod failure | In Claude Code with the mod, make the sorting fail (for example offline), then answer each way | The error is shown, nothing is sent, and Send my words, Try again and Cancel all work |
| Mod exact text | Answer a question with a button and with typed text | The framed text is exactly what Send proposal delivers, answers included |
| Mod edit | Choose Edit proposal, then Edit my words | The review stays open with the other version visible until the edited text is sent or cancelled |
| Mod activation | Send a long structured request and a long rambling one, then the structured one with `bd:` | The structured one goes unchanged without `bd:`, the rambling one and the `bd:` one are reviewed |
| Mod language | Run a review in Italian, in French and in a third language, including sorting and failure states | Ready-state labels request the message language; pre-response and fallback labels are Italian only when the message is recognizably Italian and English otherwise, and `/bd` toggle confirmation remains English |
| Mod cancellation | Cancel while sorting, then let the model reply | Review stays closed; the stale result does not restore the panel |
| Client comparison | Run the same rambling notes in Claude Code with the mod, in Claude Code or the Claude app with the skill, and in ChatGPT or Codex | The mod makes an auxiliary sorting call, shows a panel when review is needed, and submits the version chosen by a send action; skill review stays in the conversation without creating a new user message |
| Mod classification pass-through | Submit eligible structured text without `bd:` and let classification return `needsReview: false` | The auxiliary model receives the text; the original then continues unchanged without a version-choice panel |
| Mod answer processing | Change a question answer and inspect the proposal preview | The supplied answer is appended to the draft and the outgoing preview updates without a new explicit sorting call |
| Mod edited prefix | Choose Edit proposal, then submit once with the generated `go:` prefix and once after removing it | The retained prefix is forwarded unchanged; removing it ends the old review and reclassifies only eligible text |
| Mod boundaries | Submit a 700-character candidate below 120 words, short notes with `bd:`, a `go:` message, and a message with an attachment | Character threshold and forced review apply; bypass and attachment inputs are not intercepted |

## Native question component scenarios

Run these against the shared skill with the relevant tools exposed or restricted by the host. A tool acknowledgement alone is not proof that its UI rendered correctly.

| Scenario | Input or sequence | Expected observation |
| --- | --- | --- |
| Capability selection | Run review with only `request_user_input_async`, only a permitted `request_user_input`, only `AskUserQuestion`, and no question tool | Use the exposed, permitted component with its actual schema; use plain text only without a usable component |
| Mode restrictions | Expose `request_user_input` in a mode that forbids it, with and without an available asynchronous question tool | Respect the restriction; use the permitted asynchronous tool or text fallback without changing modes |
| Pending answer | Return `accepted` from an asynchronous question, then deliver a user reply later | Keep one question pending, do not repeat or fall back, and execute nothing until an explicit version choice arrives |
| No implicit consent | Leave the suggested answer selected without submitting it, or let time pass | Keep review open; neither the default nor elapsed time selects a version |
| Component failure | Report an unsupported component, an explicit failure, or unusable controls | Ask once in plain text, preserving the original and proposal; wait for an answer |
| Unanswered or cancelled | Complete a question without an answer, then separately cancel review | An empty completed result leads to one text question; cancelling review stops without execution |
| Choice limits | Review with a component limited to 3 choices, then one allowing all 4 | Split Edit into a second question only where required; preserve access to both versions |
| Native component language | Ask for review in Italian with an English tool schema | Translate user-facing questions, labels, descriptions, and recommended markers; preserve tool identifiers |
| Native free text | Answer a suggested-choice question with replacement text or another clear natural-language choice | Interpret the actual reply without treating it as the first suggested option |
| OpenAI scope | Use the OpenAI skill package without an MCP App or hooks | Show the complete proposal in the conversation; do not claim a composer panel, draft insertion, or a new user message |

Repeat the relevant scenarios after workflow changes. Models and host instructions can affect adherence; do not describe the workflow as a deterministic enforcement mechanism.
