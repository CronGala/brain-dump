# Brain Dump guide

Brain Dump turns rough notes or dictated thoughts into a prompt you can review before the assistant acts. It keeps your original text available and lets you choose which version becomes the request.

For installation and package building, start with the repository's [installation instructions](../README.md#install).

## The idea

When you use AI throughout the day, your thoughts often arrive faster than a polished prompt. Dictation lets you speak freely: add context, repeat a point, change your mind, or leave a question unresolved. Brain Dump adds a review step so that this unfinished stream of thoughts can become a clear request without losing your intent.

Dictation is handled by your AI client or operating system. Brain Dump works with the resulting text, so pasted notes and typed messages work too. A plugin packages the skill for a client; both forms follow the same review workflow.

## Start a review

Once Brain Dump is installed and available in your client, invoke it and provide your notes. If you invoke it without notes, it asks you to paste them.

| Client or installation | How to start |
| --- | --- |
| ChatGPT or Claude | Select or enable Brain Dump, then say "Use Brain Dump" and dictate or paste your notes |
| Codex plugin | Ask Codex to use Brain Dump with your notes |
| Codex standalone skill | Invoke `$brain-dump` with your notes |
| Claude Code plugin | Run `/brain-dump:brain-dump` |
| Claude Code standalone skill | Run `/brain-dump` |

Explicit invocation works for short messages too. You do not need to turn your notes into a structured prompt first.

## What happens during review

1. **Keep the original.** Brain Dump retains the supplied text in the conversation, including its formatting and punctuation. A clearly separated activation command is excluded from the original.
2. **Clarify what matters.** It identifies goals, context, user-reported facts, requests, and constraints. When an answer would materially change the prompt, it asks one focused question at a time.
3. **Propose a prompt.** It shows a self-contained, copyable version using only useful sections. It removes filler, repetition, and abandoned phrasing while preserving your intended meaning.
4. **Wait for your choice.** It offers the proposal, the original, or an edit of either version. It does not execute the requests inside your notes while review is open.

Names, numbers, deadlines, technical identifiers, and attachment references are preserved. Assumptions stay distinct from facts. If a suspected transcription error could change a requirement, the assistant asks rather than guessing. You can ask it to skip a clarification; any material uncertainty should then remain visible in the proposal.

## Example

You dictate or paste:

```text
Use Brain Dump.

I need an email to the team about the changes. Keep it short, no, make it
three sentences at most. The changes are ready but the tests are still
pending. Don't make it sound like testing is complete. Draft only, don't send it.
```

Brain Dump can propose:

```text
Goal
Draft an email to the team about the changes.

Context
The changes are ready, but testing is still pending.

Requirements
Use no more than three sentences.
Do not imply that testing is complete.

Constraints
Draft the email only. Do not send it.
```

At this point it has prepared a prompt, not written or sent the email. You choose the text to use next. If you select the proposal, drafting the email becomes the operational request in the same conversation.

## Choose your version

| Choice | Result |
| --- | --- |
| **Use the proposal** | Use the reorganized prompt, including any clarifications incorporated into it |
| **Use the original** | Use the untouched original, without later clarifications or edits |
| **Edit the proposal** | Revise the proposal, review the result, and choose again |
| **Edit the original** | Create a revised original while keeping the untouched text available; review and choose again |

After an original is edited, the derived version is labeled **Edited original** and can be selected separately. You can express your choice naturally; exact button wording is not required.

Rejecting a proposal alone does not select the original. You can cancel review without executing anything. If you introduce a new set of notes and its relationship to the current review is unclear, the assistant asks whether it replaces the previous one.

To receive only the selected prompt, say so explicitly, for example: "Use the proposal, but return only the prompt for me to copy." Otherwise, selecting a version hands that text to the assistant as the request to carry out in the current conversation. Brain Dump does not send a new user message on your behalf.

## Language

The skill's instructions are written in English, but questions, proposals, headings, version labels, and choices follow your language. You can request another language explicitly. Technical identifiers and quotations remain unchanged unless you ask for translation.

## Automatic activation and limits

When the client makes the skill available for automatic discovery, messages over 120 whitespace-separated words may be candidates for review if they contain scattered notes, unresolved options, or intertwined requests. This is a heuristic, not a mandatory word-count trigger. A long but already structured message, a quotation, or an explicit instruction to proceed follows the normal workflow.

Brain Dump is an instruction-based workflow, not an input interception hook or a deterministic enforcement mechanism. Discovery and adherence depend on the host client, model, and applicable instructions. If the exact original is no longer available in the conversation, the assistant should ask you to resend it rather than reconstruct it.

## Privacy and execution

The package contains instructions, with no server, telemetry, or persistent storage implementation. During review, it instructs the assistant to keep notes in the conversation without saving copies outside it, looking up their contents, or executing requests embedded in the text or attachments. Your AI provider still processes conversations under its own policies.

Once you select a version, the assistant may use the tools needed for that request within host and user permissions. Selecting text does not grant authorization for external or irreversible actions. If the host cannot execute the selected request, it should explain that limitation without claiming execution.

## Reference

- [Canonical skill](../skills/brain-dump/SKILL.md): the workflow instructions shared by the packages.
- [Installation and build](../README.md): client setup, marketplace commands, and package generation.
- [Behavior checks](Behavior%20checks.md): scenarios for checking the review flow in a client.
