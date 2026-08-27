# SarojNotes

SarojNotes is a local-first Manifest V3 Chrome extension for quick notes and task alerts.

## Run

```text
npm install
npm test
npm run check
npm run build
```

To install the development build in Chrome:

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Choose **Load unpacked**.
4. Select the `dist` folder.

The popup has two tabs: **Notes** (write, edit, pin, archive, delete) and **Tasks** (add a task with a deadline, which doubles as its alert time). Add a task with a future deadline and Chrome will schedule it through the extension service worker and show a notification when it's due, tagging it "Overdue" in the list if it's missed. Enable `sound` on the task to allow the notification sound.

The extension currently stores notes locally with `chrome.storage.local`; cloud sync, rich Markdown editing, and integrations remain planned features in `Chromeextention.plan.me`.