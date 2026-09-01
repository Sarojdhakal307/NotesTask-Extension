# Setup

<img src="public/icons/icon-128.png" width="72" height="72" alt="NotesTask icon" />

Two ways to get NotesTask into your browser: download the pre-built release, or build it yourself
from source. Either way, the last step (loading it into Chrome) is the same.

## Option A: Download the pre-built release

[![Download dist.zip](https://img.shields.io/badge/Download-dist.zip-3e6b52?style=for-the-badge)](https://github.com/OWNER/REPO/releases/latest/download/dist.zip)

1. Click the button above — it downloads `dist.zip`, always the latest tagged release.
2. Unzip it. You'll get a folder (e.g. `dist`) containing `manifest.json` and the rest of the
   extension files.
3. Continue to [Load it into Chrome](#load-it-into-chrome) below, using that unzipped folder.

> This button only works once the repo has been pushed to GitHub and a release tag (e.g. `v0.1.0`)
> has been pushed — `.github/workflows/release.yml` builds and attaches `dist.zip` automatically
> whenever a `v*.*.*` tag is pushed. Replace `OWNER/REPO` in the badge link with the real GitHub
> path once the repo exists.

## Option B: Build from source

```text
git clone <repository-url>
cd SarojNotes
npm install
npm run build
```

This produces a `dist/` folder containing the packaged extension. Continue below, using that
folder.

## Load it into Chrome

| Step | Action |
| --- | --- |
| 1 | Go to `chrome://extensions`. |
| 2 | Turn on **Developer mode** (top-right toggle). |
| 3 | Click **Load unpacked** (top-left). |
| 4 | Select the `dist` (or unzipped) folder from above. |
| 5 | Done — the NotesTask icon appears in your toolbar. Pin it for quick access. |

## Updating

- **Downloaded release:** download the latest `dist.zip` again, unzip over the old folder, then
  click the refresh icon on the NotesTask card in `chrome://extensions`.
- **Built from source:** repeat `npm run build`, then click the same refresh icon. Chrome does not
  auto-reload unpacked extensions when files change.
