<h1 align="center">Brain Dump</h1>

![Brain Dump - Speak your thoughts. Review your prompt. Choose what happens next.](assets/brain-dump-readme-banner.png)

<p align="center">
  <a href="LICENSE"><img alt="License: GPL v3 or later" src="https://img.shields.io/badge/license-GPL--3.0--or--later-blue?style=flat-square"></a>
  <a href="https://agentskills.io"><img alt="Agent Skills" src="https://img.shields.io/badge/Agent_Skills-portable-6D5BD0?style=flat-square"></a>
  <a href="#build-the-packages"><img alt="Build with Bash" src="https://img.shields.io/badge/build-Bash-4EAA25?style=flat-square&logo=gnubash&logoColor=white"></a>
</p>

<p align="center">
  <a href="docs/README.md">Guide</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#install">Install</a> ·
  <a href="#build-the-packages">Build</a> ·
  <a href="#privacy-and-permissions">Privacy</a>
</p>

Brain Dump turns rough notes and dictated thoughts into a clear prompt you can review before using it. It keeps your original intact, asks focused questions when needed, and waits for you to choose which version to use.

Built for everyday conversations with ChatGPT, Codex, Claude, Claude Code, and other assistants that support Agent Skills. Questions, proposals, headings, and choices follow your language, while the shared skill and documentation stay in English.

## Think out loud

When you use AI every day, typing a polished request can interrupt your train of thought. Turn on dictation in your AI client or operating system, say what you have in mind, and let Brain Dump organize the resulting transcript.

You can repeat yourself, change direction, or leave details unresolved. Brain Dump separates goals, context, requests, and constraints into a proposal for you to review. Dictation happens in your client or operating system; Brain Dump works with the text it produces.

> **Your thoughts, your decision.** Use the proposal, keep the original, or edit either version before proceeding.

## How it works

1. **Capture.** Invoke Brain Dump and dictate or paste your notes. Short notes work too.
2. **Clarify.** Answer one focused question at a time when the answer would materially change the prompt.
3. **Review.** Read the proposed prompt in your language. Your untouched original remains available.
4. **Choose.** Use the proposal, use the original, edit the proposal, or edit the original.

After you choose, the assistant uses that version in the same conversation, subject to your permissions. Ask for copyable text only if that is all you need. Questions and choices use a native component when one is available and permitted in your session, including asynchronous questions on supported ChatGPT and Codex clients; otherwise, Brain Dump asks in plain text. See [native question and choice boxes](docs/README.md#native-question-and-choice-boxes) for the capabilities and limits.

<details>
<summary><strong>Example: from dictated thoughts to a prompt</strong></summary>

**You dictate:**

> Use Brain Dump. I need to compare two project management tools for our team, maybe three, no, let's start with two. We are six people. I care about recurring tasks and a simple interface. Give me a comparison first, don't sign us up for anything.

**Brain Dump proposes:**

```text
Goal
Compare two project management tools for a team of six.

Requirements
Focus on recurring tasks and a simple interface.
Explain the trade-offs in a clear comparison.

Constraints
Do not create accounts or sign up for services.
```

You then choose whether to use the proposal, use the original, or edit either version. The assistant does not research the tools or create accounts during review.

</details>

### When it activates

Explicitly invoking Brain Dump starts review even for a short message. When a client makes the skill available for automatic discovery, a message over 120 whitespace-separated words may also be a candidate if it contains scattered notes, unresolved options, or intertwined requests.

For the shared skill, length alone does not trigger review. A structured request or an explicit instruction to proceed takes priority. Discovery and adherence depend on the client and model. The Claude Code mod uses a separate pre-send check, described below.

### Current implementation

Version `0.3.5` provides two interfaces for the same review goal:

| Installation | Implemented experience |
| --- | --- |
| ChatGPT and Codex plugin, or standalone skill | Review inside the conversation, with native question components when exposed and permitted, including asynchronous questions; text fallback otherwise |
| Claude app or Claude Code standalone skill | The shared conversational workflow, using the question components offered by the session |
| Claude Code plugin with mod support | A review panel above the prompt, with the exact outgoing text, clarification controls, editing, retry, and cancellation |

The OpenAI package contains no composer interception hook, custom panel, or MCP server. The Claude Code mod is specific to compatible Claude Code surfaces; it does not add its panel to ordinary Claude app chat. For the component selection rules and mod controls, see the [usage guide](docs/README.md).

#### Claude compared with ChatGPT and Codex

The shared skill defines the same review workflow across clients; the controls depend on the session. The Claude Code plugin also adds a mod with a separate pre-send interface. The main differences in the current implementation:

| Aspect | Claude app and Claude Code standalone skill | Claude Code plugin (mod) | ChatGPT and Codex |
| --- | --- | --- | --- |
| Where review happens | In the conversation | In a panel above the prompt, before the held text becomes the operational request; classification already uses a model call | In the conversation |
| What starts it | Explicit invocation, or implicit review of eligible rough notes when the skill is discoverable | With the mod enabled, `bd:` forces review; at least 120 words or 700 characters triggers classification of eligible text | Explicit invocation, or implicit review of eligible rough notes when the skill is discoverable |
| Questions | One at a time with an exposed, permitted question tool such as `AskUserQuestion`; text fallback otherwise | Up to three shown together, with buttons and a free-text field | One at a time with an exposed, permitted tool such as `request_user_input_async` or `request_user_input`; text fallback otherwise |
| After your choice | The selected text becomes the request in the same conversation; no new message is sent for you | A send button submits the chosen text as a user message; submitting edited text in the composer also ends review | The selected text becomes the request in the same conversation; no new message is sent for you |
| Question or sorting failure | Unusable question controls lead to one plain-text question; an asynchronous acknowledgement remains pending | A sorting error holds the text for sending the original, retrying, or cancelling | Unusable question controls lead to one plain-text question; an asynchronous acknowledgement remains pending |
| Model processing | Normal conversation turns; no separate model call implemented by the skill | One explicit auxiliary call per sorting attempt, including classification; retry calls again | Normal conversation turns; no separate model call implemented by the skill |

The full comparison, including editing, language and stored state, is in [Behavior by client](docs/README.md#behavior-by-client).

Build validation checks package structure and source bytes. Conversational behavior and mod rendering still require checks in the target client. [Behavior checks](docs/Behavior%20checks.md) defines the scenarios; the [automated tests](#tests) cover different layers for Claude, Claude Code, ChatGPT, and Codex. The [test results](docs/Test%20results.md) record observed results and remaining client checks.

## Install

Choose one method per client to avoid duplicate discovery. Compare or back up an existing installation before replacing it. Build the ZIPs below from this repository using the [Bash build](#build-the-packages).

| Client | Install | Invoke |
| --- | --- | --- |
| ChatGPT web/mobile | Import `Brain dump (OpenAI).zip` through Plugin Creator where available, then install/select the resulting plugin | Ask to use Brain Dump |
| Codex | Install from the repository marketplace below, or copy `skills/brain-dump/` to `~/.agents/skills/brain-dump/` | `$brain-dump` for the standalone skill |
| Claude | Upload `Brain dump (Skill).zip` in **Customize > Skills > + > Create skill**, then enable it | Ask to use Brain Dump |
| Claude Code | Copy `skills/brain-dump/` to `~/.claude/skills/brain-dump/`, or load the plugin directory | `/brain-dump` standalone; `/brain-dump:brain-dump` as a plugin |

Codex also supports project-local installation under `.agents/skills/brain-dump/`. Claude Code uses `.claude/skills/brain-dump/` for project-local skills. The installed skill file must be `brain-dump/SKILL.md`. If discovery does not refresh, start a new session. Available import options depend on client and organization permissions.

### Codex marketplace

Install from this repository's marketplace in Codex CLI:

```bash
codex plugin marketplace add CronGala/brain-dump
codex plugin add brain-dump@crongala
```

Start a new session after installation. Supported desktop clients can also add `CronGala/brain-dump` through **Add plugin marketplace**. To use a local clone, replace `CronGala/brain-dump` in the first command with the clone's directory.

The OpenAI catalog at `.agents/plugins/marketplace.json` and the Claude catalog at `.claude-plugin/marketplace.json` both point to the same plugin in the repository root. They share the marketplace name `crongala` and the canonical skill; no duplicate implementation is needed.

Repository marketplaces are a distribution route for supported local clients. Adding one locally does not make the plugin available to personal ChatGPT accounts on the web or mobile; those surfaces use account plugins. Workspace administrators have a separate GitHub import workflow. See [OpenAI marketplace documentation](https://developers.openai.com/plugins/build/plugins#marketplace-metadata).

### Claude Code marketplace

To load the Claude Code plugin from a clone of this repository:

```bash
claude --plugin-dir .
```

Alternatively, extract `Brain dump (Claude Code).zip` and pass its `brain-dump/` folder to `--plugin-dir`.

To install the plugin persistently from this repository's own marketplace:

```bash
claude plugin marketplace add CronGala/brain-dump
claude plugin install brain-dump@crongala
```

Official client guides: [OpenAI skills](https://learn.chatgpt.com/docs/build-skills), [Claude skills](https://support.claude.com/en/articles/12512180-use-skills-in-claude), and [Claude Code plugins](https://code.claude.com/docs/en/plugins).

### Other AI tools

Import [the canonical skill](skills/brain-dump/SKILL.md) into a client supporting [Agent Skills](https://agentskills.io), following its installation instructions. If skills are unavailable, paste the Markdown body after the YAML frontmatter as conversation or project instructions. That fallback does not add native discovery or menus.

Client compatibility requires testing in the actual host; package validation alone does not demonstrate installation or conversational behavior.

## Build the packages

Requirements: **Bash 3.2 or later**, `jq`, `zip`, `unzip`, standard Unix utilities, and either `sha256sum` or `shasum`. Install missing commands with your package manager. On Windows, use WSL with these tools installed.

From the repository root:

```bash
bash scripts/build.sh
```

The build checks manifest consistency and skill frontmatter, scans for common private metadata, and creates the following files under `dist/`:

| Package | Contents |
| --- | --- |
| `Brain dump (OpenAI).zip` | Portable OpenAI manifest, Codex compatibility manifest, shared skill, logo, and license |
| `Brain dump (Claude Code).zip` | Claude Code manifest, shared skill, mod handlers, state types, logo, and license inside `brain-dump/` |
| `Brain dump (Skill).zip` | Shared skill, logo, and license inside `brain-dump/` for skill import; no mod |
| `Brain dump (Source).zip` | Source, both marketplace catalogs, documentation, build script, tests with their tooling and workflow, and full license |

Every ZIP is checked for its expected inventory and exact source bytes before replacing the generated output. Fixed timestamps and file permissions make repeated builds reproducible with the same toolchain. The build makes no network calls; `dist/` is excluded from Git.

## Tests

Install the development tools with `npm ci` on Node.js 22 or later. These tools are separate from plugin installation.

| Command | Coverage | Requirements |
| --- | --- | --- |
| `npm test` | Static skill and package checks for all four clients, plus Claude Code mod logic on a mock engine | Node.js. Package checks also need Bash, `jq`, `zip`, and `unzip` |
| `npm run test:claude` | Builds the packages and checks the standalone Claude app skill ZIP | Bash build tools (Linux, macOS, or WSL) |
| `npm run test:claude-code` | Shared-skill scenarios through Claude Code headless, including skill invocation | Authenticated Claude Code CLI |
| `npm run test:codex` | The same conversational scenarios through Codex CLI with the repository skill provided as instructions | Authenticated Codex CLI. Native UI and plugin discovery remain separate checks |
| `npm run test:chatgpt` | ChatGPT Work browser smoke test for the installed plugin, including native choices and review decisions | Playwright Chromium and a dedicated signed-in browser profile |
| `npm run test:openai -- --model MODEL` | The same conversational scenarios through the OpenAI Responses API | `OPENAI_API_KEY` and access to the selected API model. This checks model behavior independently of the ChatGPT UI |

[Behavior checks](docs/Behavior%20checks.md) defines the scenarios. `tests/coverage.json` records the layers that exercise each one. The [test results](docs/Test%20results.md) explain how to run each layer, what has been observed, and which behaviors still need a real client.

## Privacy and permissions

The skill contains instructions only: no server, telemetry, account credentials, or persistent storage implementation. During review, it instructs the assistant to keep notes in the conversation without saving copies or looking up their contents.

The Claude Code mod sends eligible text to a Claude model through Claude Code to decide whether review is needed and prepare a proposal. Candidates have at least 120 whitespace-separated words or 700 characters; `bd:` forces review for shorter notes too. Structured text can pass through unchanged after classification unless review was forced. Once review is required, the mod waits for an explicit send or submission of edited text; a sorting failure offers retry, original text, or cancellation. Messages with attachments are excluded from interception. `go:` bypasses the mod and `/bd` toggles it. Only the on/off switch is stored persistently.

Your AI provider still processes conversations and model calls under its own policies. See the [Claude Code mod controls](docs/README.md#claude-code-mod-controls) for the interface and language limits.

After you select a version, the requested task may use tools according to host and user permissions. Selecting text does not grant permission for external or irreversible actions.

## License

[GNU GPL v3 or later](LICENSE), identified as `GPL-3.0-or-later`. Preserve the license and provide corresponding source when redistributing under its terms. The source ZIP is the complete redistribution bundle; accompany plugin and skill packages with the source when sharing them.

This project is maintained by its author and does not accept pull requests. You are welcome to fork it and develop your own changes under the GPL v3 or later license.
