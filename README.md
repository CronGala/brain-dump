<h1 align="center">Brain Dump</h1>

![Brain Dump - Speak your thoughts. Review your prompt. Choose what happens next.](assets/brain-dump-readme-banner.png)

<p align="center">
  <a href="LICENSE"><img alt="License: GPL v3 only" src="https://img.shields.io/badge/license-GPL--3.0--only-blue?style=flat-square"></a>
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

After you choose, the assistant uses that version in the same conversation, subject to your permissions. Ask for copyable text only if that is all you need.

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

Length alone does not trigger review. A structured request or an explicit instruction to proceed takes priority. Discovery and adherence depend on the client and model; this is an instruction workflow, not an input interception hook.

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
| `Brain dump (OpenAI).zip` | Portable OpenAI manifest, Codex compatibility manifest, skill, and license |
| `Brain dump (Claude Code).zip` | Claude Code manifest, skill, and license inside `brain-dump/` |
| `Brain dump (Skill).zip` | `brain-dump/SKILL.md` and `brain-dump/LICENSE` for skill import |
| `Brain dump (Source).zip` | Source, both marketplace catalogs, documentation, build script, and full license |

Every ZIP is checked for its expected inventory and exact source bytes before replacing the generated output. Fixed timestamps and file permissions make repeated builds reproducible with the same toolchain. The build makes no network calls; `dist/` is excluded from Git.

## Privacy and permissions

Brain Dump contains instructions only: no server, telemetry, account credentials, hooks, or persistent storage implementation. During review, it instructs the assistant to keep notes in the conversation without saving copies or looking up their contents. Your AI provider still processes conversations under its own policies.

After you select a version, the requested task may use tools according to host and user permissions. Selecting text does not grant permission for external or irreversible actions.

## License

[GNU GPL v3 only](LICENSE), identified as `GPL-3.0-only`. Preserve the license and provide corresponding source when redistributing under its terms. The source ZIP is the complete redistribution bundle; accompany plugin and skill packages with the source when sharing them.

This project is maintained by its author and does not accept pull requests. You are welcome to fork it and develop your own changes under the GPL v3 license.
