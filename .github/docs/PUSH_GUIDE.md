# Push Guide

How to push changes and cut a release for `NotesTask-Extension`. Written for **PowerShell**
(Windows) — bash equivalents are noted where they differ.

## PowerShell vs bash: `&&`

Windows PowerShell 5.1 does not support `&&` as a command separator:

```text
PS> git tag v0.1.0 && git push origin v0.1.0
+ git tag v0.1.0 && git push origin v0.1.0
+                ~~
The token '&&' is not a valid statement separator in this version.
```

Run the commands one at a time instead, or separate them with `;` (runs the second command
regardless of whether the first succeeded):

```powershell
git tag v0.1.0
git push origin v0.1.0
```

```powershell
git tag v0.1.0; git push origin v0.1.0
```

(In bash/Git Bash, `&&` does work and only runs the second command if the first succeeds — that's
the more common syntax you'll see copy-pasted from guides written for macOS/Linux.)

## 1. Push regular code changes

```powershell
git status
git add <files>
git commit -m "describe the change"
git push origin master
```

## 2. Cut a new release (triggers the `dist.zip` build)

`.github/workflows/release.yml` watches for tags matching `v*.*.*` (e.g. `v0.1.0`, `v0.2.1`). When
one is pushed, GitHub Actions checks out the code, runs `npm run check`, `npm test`, `npm run
build`, zips the `dist` folder, and attaches `dist.zip` to a new GitHub Release automatically.

Steps:

1. Make sure `master` is pushed and everything you want in the release is committed.
2. Bump the version in `package.json` and `manifest.json` if you track versions there (optional,
   but keeps them in sync with the tag).
3. Create the tag:
   ```powershell
   git tag v0.1.0
   ```
4. Push the tag:
   ```powershell
   git push origin v0.1.0
   ```
   Do **not** chain these with `&&` in PowerShell (see above) — run them as two separate lines.
5. Watch the build: open the repo on GitHub → **Actions** tab → the "Release" workflow run for
   your tag. It takes about a minute.
6. Once it finishes, open **Releases** → the new tag has `dist.zip` attached, and the download
   button in [README.md](../../README.md) / [SETUP.md](../../SETUP.md) picks it up automatically
   (the link always points at `releases/latest/download/dist.zip`).

## 3. If you tagged the wrong commit or need to redo a release

Delete the tag locally and on GitHub, then re-tag:

```powershell
git tag -d v0.1.0
git push origin :refs/tags/v0.1.0
git tag v0.1.0
git push origin v0.1.0
```

Deleting the tag on GitHub does **not** automatically delete the release or its `dist.zip` asset —
delete the release itself from the **Releases** page if you don't want it listed, then re-run the
tag push to trigger a fresh build.

## 4. Next version checklist

- [ ] Code changes committed and pushed to `master`
- [ ] `npm run check` and `npm test` pass locally
- [ ] `npm run build` produces a working `dist/` (spot check by loading it unpacked in Chrome)
- [ ] New tag follows `vMAJOR.MINOR.PATCH` (e.g. `v0.2.0`)
- [ ] Tag pushed, Actions run green, `dist.zip` present on the new release
