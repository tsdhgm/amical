# Project context for Claude Code

This file is loaded automatically into Claude Code conversations on any machine
that clones this fork. It captures portable project context (Linux porting
status, build/release workflow, known platform quirks) so work can continue
seamlessly across machines, distros, and desktop environments.

Personal preferences, collaboration style, and any sensitive research stay
machine-local under `~/.claude/projects/<project>/memory/` — do not move them
here.

---

## Linux porting status

Porting Amical Desktop to Linux. This fork (`tsdhgm/amical`) tracks the
upstream `amicalhq/amical` and adds Linux-specific support.

- `main` is kept identical to upstream; merge it into `develop_ubuntu` often
- Active branch: `develop_ubuntu` — the Linux port on upstream v1.13.4
  (Ubuntu 26.04 LTS, Wayland session, app runs through XWayland)
- History: the port was first developed in `tosihide/amical`
  (`develop_ubuntu`, then `ubuntu-26.04-lts`, released up to
  `v1.1.0-linux.8`) and merged here in November 2026
- What broke in that move, and the checklist for the next upstream merge:
  `apps/desktop/docs/linux-upstream-sync-notes.md`

### Known platform quirks (Linux)
- **whisper.cpp + OpenMP**: static `libgomp.a` lacks `-fPIC`, so building the
  shared `whisper.node` addon fails. Worked around with `GGML_OPENMP=OFF`
  (`packages/whisper-wrapper/addon/CMakeLists.txt`).
- **evdev keyboard monitor**: requires the user to be in the `input` group.
  The helper detects missing membership and prints a fix command to stderr.
- **Wayland keymap**: `setxkbmap -query` does not return options on Wayland.
  Use `gsettings` instead, and `gsettings monitor` to detect runtime changes.
- **GNOME Dock icon**: Wayland matches `app_id` against `.desktop` filenames.
  Set Electron WM class to `amical` (`main.ts`) and ship a custom
  `desktop.ejs` with `StartupWMClass=amical` (commits `f025ac1`, `8f89dbf`).
- **Blank main window from the Dock (open-file limit)**: GNOME Shell starts
  apps with a soft `RLIMIT_NOFILE` of 1024. Electron raises it for the main
  process, but the zygote forks earlier, so renderers keep 1024. The main
  window loads about 1,750 script chunks and runs out of file descriptors
  near 1,000; the renderer then receives nothing from the main process and
  the window stays white. Terminals hand down a higher soft limit, so it only
  shows from the desktop shell. Fixed in the launch wrapper
  (`postPackage` in `apps/desktop/forge.config.ts`) with
  `ulimit -Sn "$(ulimit -Hn)"`. To reproduce: `ulimit -Sn 1024` before
  starting `Amical.bin` directly. Check with
  `grep 'open files' /proc/<renderer pid>/limits`.
- **Restart from inside the app (`app.relaunch()`)**: on Linux Electron
  starts the new instance with `no_new_privs` set, so the setuid sandbox
  helper cannot become root and the instance aborts at startup (SIGTRAP,
  "Zygote process exited prematurely"). It hit the restart after onboarding,
  the restart button in settings, and logout. Packaged Linux builds now use
  `relaunchApp()` in `apps/desktop/src/main/relaunch.ts`: a detached shell
  waits for the old process to exit, then runs the launch wrapper. Call
  `relaunchApp()` instead of `app.relaunch()` in new code, and check upstream
  merges for new `app.relaunch()` calls.
- **ydotool 1.x** (Ubuntu 26.04 default, package version 1.0.4):
  - Run as a **user-level** systemd service: `systemctl --user enable --now ydotool`
  - Socket: `/run/user/$UID/.ydotool_socket`
  - `/dev/uinput` udev rule ships with the `ydotool` package
  - **Only raw keycodes are accepted.** Name forms like `shift+Insert` are
    silently treated as a delay and exit 0 — they do nothing. `paste-text.ts`
    sends `42:1 110:1 110:0 42:0` (Shift+Insert) directly (commit `9e01cca`).
- Outstanding TODO: `paste-text.ts` could fall back to `wtype` when ydotool
  is unavailable.

### Submodule note
- `packages/whisper-wrapper/whisper.cpp` is a git submodule. The build
  (`bin/build-addon.js`) does **not** auto-init it — restore manually with
  `git submodule update --init packages/whisper-wrapper/whisper.cpp`.

---

## Build and release workflow

### Local dev
```bash
cd apps/desktop && ELECTRON_DISABLE_SANDBOX=1 pnpm start -- --ozone-platform=x11
```
Use a separate profile per app version: Amical 1.13.x upgrades the database in
`~/.config/Amical`, after which 1.1.0 resets its settings and cannot process
audio. (`pnpm start` already uses `~/.config/Amical-dev`; packaged builds
share `~/.config/Amical`.)

### Release build (.deb + AppImage)
```bash
cd apps/desktop && pnpm make:linux
```
Build with Node 24. Under Node 26 electron-packager exits without an error
and leaves no `out/` directory, and the `star-nudge` test fails because
`window.localStorage` is undefined.

Outputs:
- `apps/desktop/out/make/AppImage/x64/Amical-<version>-x64.AppImage`
- `apps/desktop/out/make/deb/x64/amical_<version>_amd64.deb`

### Pre-release on GitHub
- Releases come from `develop_ubuntu` (the repository's default branch)
  since December 2026, when its blank main window was fixed (see "Blank
  main window from the Dock" above). First one: `v1.13.4-linux.1`.
- Tag: `v<upstream version>-linux.N`, with N restarting at 1 for each
  upstream version
- `develop_ubuntu_electron38` (Amical 1.1.0 on Electron 38) was the stopgap
  release branch before that; its last release is `v1.1.0-linux.9`. The two
  lines cannot share a profile (see "Local dev").
- Repo: `tsdhgm/amical`, marked `--prerelease`
- Notes: **English required**; Japanese optional. When adding Japanese,
  put it after the English section under a `## Japanese` heading.

```bash
gh release create v1.13.4-linux.N \
  --repo tsdhgm/amical --target develop_ubuntu --prerelease \
  --title "v1.13.4-linux.N (<distro/context>)" \
  --notes "$(cat <<'EOF'
...English notes...
EOF
)" \
  apps/desktop/out/make/deb/x64/amical_*.deb \
  apps/desktop/out/make/AppImage/x64/Amical-*.AppImage
```

---

## Cross-machine / cross-distro testing

When working on a different machine, OS version, distro, or desktop
environment (e.g. KDE, Fedora):

- Project context above travels via this file. No setup required after
  `git clone` — Claude Code auto-loads `CLAUDE.md`.
- Document new environment-specific findings (e.g. KDE-specific quirks)
  inline here under "Known platform quirks", so they propagate back to
  every machine on the next `git pull`.
- Personal preferences/feedback stay machine-local under `~/.claude/`.

---

## Local research notes

Investigation outputs that should not enter git history go to
`/NOTES_<topic>.md` at the repo root (already in `.gitignore`).
