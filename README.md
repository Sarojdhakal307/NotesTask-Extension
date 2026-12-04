# NotesTask

<img src="public/icons/icon-128.png" width="64" height="64" alt="NotesTask icon" align="left" />

A local-first Manifest V3 Chrome extension for quick notes and task alerts. Everything is stored
on-device with `chrome.storage.local` — no account, no server, no sync.

<br clear="left" />

## Features

- **Notes** — capture a title, content, and tags; pin, archive, edit, or delete; full-text search.
- **Tasks** — add a task with a priority and optional deadline; get a Chrome notification (with
  optional sound) when it's due; overdue tasks are flagged automatically.
- **Themes** — Paper, Midnight, and Ocean, switchable from the header.
- **Settings** — rename the app (default `NotesTask`) from the gear icon in the header.
- **Help** — the question-mark icon in the header opens an in-app guide to every feature.

## Install it

[![Download dist.zip](https://img.shields.io/badge/Download-dist.zip-3e6b52?style=for-the-badge)](https://github.com/Sarojdhakal307/NotesTask-Extension/releases/latest/download/dist.zip)

Grabs the pre-built extension from the latest GitHub release — no `npm install`/`npm run build`
needed. See **[SETUP.md](SETUP.md)** for what to do with the download, or to build from source
instead.

## Development

```text
npm install
npm run check   # type-check
npm test        # unit tests (vitest)
npm run build   # production build -> dist/
```

Source layout:

```text
src/
  background/     service worker: schedules and fires task-deadline notifications
  offscreen/      offscreen document used to play the notification sound
  popup/          the popup UI (main.ts, styles.css, icons.ts)
  shared/         types and chrome.storage read/write helpers
```

Cloud sync, rich Markdown editing, and other integrations are tracked in
`Chromeextention.plan.me`.

## Author

Created by [Saroj Dhakal](https://www.sarojdhakal.com), a full stack developer in Kathmandu, Nepal.
Read [how it was built](https://www.sarojdhakal.com/projects/notestask).
