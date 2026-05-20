# Capy Desktop

An Electron desktop client for [Capy.ai](https://capy.ai)'s REST API. The agent
itself runs in Capy's cloud VMs — this app is a thin local proxy that lets you
authenticate with a `capy_xxx` token and interact with your projects, threads,
tasks, and pull requests from the desktop.

## Stack

- Electron 33 (`contextIsolation`, `sandbox`, `nodeIntegration: false`)
- [electron-vite](https://electron-vite.org) build pipeline (main + preload + renderer)
- React 18 + TypeScript (renderer)
- Tailwind CSS (dark theme)
- [zustand](https://github.com/pmndrs/zustand) for state
- `react-markdown` + `remark-gfm` for chat rendering
- Token storage: Electron `safeStorage.encryptString` → `app.getPath('userData')/token.enc`
- API client: plain `fetch` against `https://capy.ai/api/v1` — no SDK
- Packaging: `electron-builder` (config only)

## Getting started

```bash
cd capy-desktop
npm install
npm run dev
```

Other scripts:

- `npm run typecheck` — type-checks the renderer and the main/preload bundles
- `npm run build` — produces a production build into `out/`
- `npm run package` — builds and runs `electron-builder --dir` (unsigned, dev only)

## Getting a token

Generate one at <https://capy.ai/settings/tokens>. It looks like `capy_…`. The
app validates the token by hitting `GET /v1/projects` before saving.

## Where is my token stored?

On launch the main process encrypts the token with Electron's
[`safeStorage`](https://www.electronjs.org/docs/latest/api/safe-storage)
(macOS Keychain / Windows DPAPI / `libsecret` on Linux) and writes the
ciphertext to:

- macOS: `~/Library/Application Support/Capy Desktop/token.enc`
- Linux: `~/.config/Capy Desktop/token.enc`
- Windows: `%APPDATA%/Capy Desktop/token.enc`

If `safeStorage.isEncryptionAvailable()` returns `false` (e.g. a headless Linux
box without a secret service), the app falls back to plaintext with a
`plain:` prefix and surfaces a toast warning. It never refuses to work.

## Screenshots

_TODO: add screenshots of the login screen, three-pane layout, and new-thread modal._

## Known API quirks

These were found while integrating against
[`https://docs.capy.ai/openapi.json`](https://docs.capy.ai/openapi.json) (spec
`v1.0.0`). Where the spec disagreed with the task description, the spec wins.

- **Base URL is `https://capy.ai/api`**, not `https://capy.ai/api/v1`. The
  `/v1/...` segment is part of each path.
- **`GET /v1/threads` requires `projectId`** — there is no global thread list.
  The sidebar therefore forces a project selection before showing threads.
- **No standalone `/v1/tasks` list endpoint.** Tasks are returned embedded on
  the parent `Thread` payload as `thread.tasks[]`. The task panel reads them
  from the active thread and only `GET /v1/tasks/{taskId}` exists for
  single-task lookups (not used in v1).
- **Thread status vs run state.** `thread.status` is a coarse legacy enum
  (`active | idle | archived`). The "is it running right now?" signal lives on
  `thread.runState` (`running | queued | waiting | blocked | ready | archived`).
  The app uses `runState === 'running'` to decide poll cadence and whether to
  show the Stop button.
- **Message field is `source`, not `role`** (`user | assistant`). Plain text
  in `content`.
- **`POST /v1/threads/{threadId}/message` body uses `{ message: string }`,**
  not `{ content }`.
- **Task→PR linking is best-effort.** `Task.pullRequest` is `null` in the spec,
  but the parent thread exposes `pullRequests[]` with `headRef` strings like
  `capy/<code>-<threadIndex>-<slug>`. The app heuristically matches PRs to
  tasks by parsing the trailing `-<threadIndex>` from `headRef`. Unmatched PRs
  appear in an "Other pull requests" section so they remain accessible.
- **Polling cadence.** Per the v1 task description: 3 s while
  `runState === 'running'`, 20 s otherwise. Polling is paused while the window
  is hidden (`document.hidden`).

## Out of scope (v1)

- File / attachment upload to threads
- SSE / streaming responses
- Creating tasks, sending task messages, or opening PRs from the UI
- Diff viewer
- Multiple accounts or token switching
- Auto-updater
- Desktop notifications
- Syntax highlighting in code blocks

## License

MIT
