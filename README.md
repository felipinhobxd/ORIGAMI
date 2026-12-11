<div align="center">
  <img src="public/origami.svg" alt="" width="60" height="60">
  <h1>ORIGAMI</h1>
  <p><strong>See code unfold.</strong></p>
  <p>A visual Python lab. Run your code, pause the replay, and see what changed at each step.</p>
  <p>
    <a href="#quick-start">Quick start</a> ·
    <a href="#the-lab-in-action">Screenshots</a> ·
    <a href="#examples">Examples</a> ·
    <a href="docs/START_HERE.md">Documentation</a>
  </p>
</div>

![ORIGAMI editor with the Bubble Sort example, file panel, and Run button](docs/images/editor-desktop.png)

## The lab in action

Open the **Visualizer Library** in the Files panel to browse Array, Stack, Queue, Linked List, and Call Stack examples. Run an example and select **View results** to inspect the executed instruction alongside the visualization. Playback gives each step time to appear and holds visual operations a little longer. Choose **Recorded timing** to use the original event intervals.

![Bubble Sort replay showing two compared values highlighted, with event details in the inspector](docs/images/replay-desktop.png)

| In the editor | While the code runs | After the run |
| :--- | :--- | :--- |
| Create, rename, import, and delete Python files. Changes are saved in your browser. | Pyodide runs the active file in a Web Worker. The progress bar shows when execution is underway. | Step forward or back, change the playback speed, and inspect the recorded values. |

<details>
<summary>See the mobile layout</summary>

<br>
<img src="docs/images/editor-mobile.png" alt="ORIGAMI editor and file panel on a mobile screen" width="360">

</details>

## Quick start

Use Node.js 22.12 or later in the 22.x series, Node.js 24, or Node.js 26 or later.

```sh
git clone https://github.com/felipinhobxd/ORIGAMI.git
cd ORIGAMI
npm ci
npm run dev
```

1. Open the local URL printed by Vite.
2. Choose **Bubble Sort** from the example picker or import a `.py` file.
3. Click **Run**. The editor shortcut is `Ctrl+Enter` or `⌘+Enter`.
4. Select **View results** to open the visualization. Pressing **Play** at the final event restarts playback from the beginning.

The site opens in English and dark theme on your first visit. The language picker offers English, Brazilian Portuguese, Spanish, French, German, Hindi, Russian, Simplified Chinese, Japanese, and Arabic. The Sun/Moon button switches between dark and light themes. Language and theme choices are saved locally and also apply to the execution help page.

### Your files

- **New file** creates a Python file with a welcome comment in the selected language.
- **Import .py** accepts multiple UTF-8 Python files up to 16 KiB each. If a name already exists, the imported copy gets a numeric suffix.
- The icons next to the file name let you rename or delete the selected file. Deletion requires confirmation and removes the browser copy.
- **Saved locally** confirms that your changes reached browser storage. Files are saved in IndexedDB for the current browser and site address.
- **Session** downloads a versioned JSON backup with all files, the active selection, and the current trace and timeline when available. Imports show the file name, size, and contents before asking for confirmation. Restoring replaces the workspace without running Python and resumes with the replay paused. Files persist after reload; traces remain in memory unless exported.

## Examples

| Example | What to watch |
| :--- | :--- |
| **Bubble Sort** | Adjacent comparisons and swaps that move larger values to the end of the list. |
| **Insertion sort** | Each value moving into place in the sorted portion of the list. |
| **Quicksort** | Partitioning around a pivot and the recursive calls that follow. |
| **Factorial** | The call stack as recursion deepens and each function returns. |
| **Breadth-first search** | The order in which nodes are added to the visited list. |
| **Stack** | LIFO operations with TOP and distinct IDs for duplicate values. |
| **Queue** | FIFO operations with FRONT and REAR. |
| **Linked List** | Insertions, removals, and searches with HEAD, NULL, and the pointer changes recorded by Python. |

Comparison and swap events come from explicit calls to the `origami` API. The module also provides the instrumented `Stack`, `Queue`, and `LinkedList` classes. General trace events record lines, calls, returns, exceptions, and supported variable values. See the [data structure API](docs/06_VISUALIZER_SYSTEM.md#4-stack-queue-e-linked-list) for the method contracts.

## Development

| Command | What it does |
| :--- | :--- |
| `npm test` | Runs the unit tests. |
| `npm run typecheck` | Checks types across the app and tests. |
| `npm run build` | Builds the static site into `dist/`. |
| `npm run preview` | Serves the build locally for review. |
| `npx playwright install chromium firefox webkit` | Installs the browsers used by the end-to-end tests. |
| `npm run test:e2e` | Tests the build in Chromium, Firefox, and WebKit. Run `npm run build` first. |
| `npx playwright test --project=chromium` | Runs the E2E suite only in Chromium; `firefox` and `webkit` are also valid project names. |
| `npm run assets` | Prepares the local Pyodide files. The dev and build commands also run this step. |

**Stack:** React, TypeScript, Vite, CodeMirror, Pyodide, IndexedDB, Vitest, Playwright, and axe-core.

GitHub Actions runs unit tests, typecheck, and the production build, then runs the complete E2E and accessibility suite in separate Chromium, Firefox, and WebKit jobs. The workflow does not deploy the site.

Each run uses the active file. Source code and drafts stay in your browser. The app serves its own Pyodide assets, and a Web Worker keeps the editor responsive while running trusted code. See the [architecture](docs/03_ARCHITECTURE.md), [trace contract](docs/05_EVENT_SCHEMA.md), and [runtime limitations](docs/07_RUNTIME_SECURITY.md) for details.
