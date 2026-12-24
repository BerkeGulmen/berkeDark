# Privacy: berkeDark on AI chats and GitHub

Version 2.1.0, 24 December 2026

This statement is about the berkeDark extension in this folder, which gives claude.ai, ChatGPT, Gemini, Grok, Qwen, DeepSeek, Kimi and GitHub the look of berkeDark. What these sites themselves do with your messages is in their own statements. The berkeDark theme for the browser's frame holds colours only and handles no data.

**In short:** berkeDark sends nothing anywhere. In the seven chats it reads the replies, on claude.ai also the tools' status lines, only to colour words in them, and only after you have said yes. On GitHub it reads nothing.

## What it handles

**Text in your chats (website content, personal communications), only after your yes.** What berkeDark reads, while that text is on the screen or within 600 pixels above or below it:

| Where | What | To colour |
|---|---|---|
| claude.ai, chatgpt.com, gemini.google.com, grok.com, chat.qwen.ai, chat.deepseek.com, www.kimi.com, www.kimi.ai | The assistant's replies | Numbers, dates, labels, file paths, web addresses and commands |
| claude.ai | Also all program code in the replies, and the tools' status lines | The words of the code; in the status lines, numbers and file paths |
| The other six | The language label of a code block; the code only if the label names a shell such as Bash | The parts of the commands |

This happens in the browser's memory. The text is not saved and not sent.

The input box and your own messages are left out. Where a reply quotes you, the quoted words are read as part of the reply.

Before your yes, and after a no, the script that does this looks up your saved answer when a page of these seven chats opens, and does nothing more.

**Your answer.** Your yes or no is saved in this browser, in the extension's own storage; it is not passed on to your other devices. It is kept as two values: one for claude.ai, the only site that version 2.0 asked about, and one for all seven chats. Both are deleted when you remove berkeDark.

**On GitHub** (github.com and gist.github.com) berkeDark only changes the look. No part of it reads a page there. Kimi's pages about itself (help, features, blog and the like) and its design tool are left out altogether.

berkeDark does not read other websites, your accounts, cookies or your browsing history.

## What it does not do

There is no server, no analytics, no advertising, no account and no program code from elsewhere. berkeDark makes no network requests; its font is in its own package. Its developers receive nothing. No data is sold or transferred to third parties, and berkeDark gives nobody access to your chats.

## Your choice

A page with one question opens after installation. Without a yes you get the look alone; it comes from stylesheets, which take no text from the page. You can change your answer at any time: click the berkeDark icon in the browser's toolbar.

In version 2.0 this question was about claude.ai alone. After the update the browser switches berkeDark off until you accept the new sites; then the page with the question opens once more. Until you answer it, your earlier choice holds for claude.ai, and on the other six chats berkeDark reads nothing. Your new answer then holds for all seven.

## Limited use

berkeDark's use of information follows the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq), including its Limited Use requirements. The text is used only for the colours described here. It is not transferred, not used for advertising, not used to determine creditworthiness or for lending purposes, and berkeDark shows it to nobody.

## Changes and questions

If this statement changes, the new text will be here, with its date. A later version that handled data in another way would ask you first. For questions, open an issue: https://github.com/BerkeGulmen/berkeDark/issues

| Version | Date | What changed |
|---|---|---|
| 2.1.0 | 24 December 2026 | Six more chats, with the same question asked again; GitHub, where nothing is read |
| 2.0 | 23 December 2026 | First statement, for claude.ai |
