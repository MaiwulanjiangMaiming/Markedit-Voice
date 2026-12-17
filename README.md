# MarkEdit Voice

**English** · [简体中文](README.zh-CN.md) · [Releases](https://github.com/MaiwulanjiangMaiming/Markedit-Voice/releases) · [MIT](LICENSE)

Listen to Markdown in [MarkEdit](https://github.com/MarkEdit-app/MarkEdit) on macOS. **Option-click any sentence** to start there, then follow the highlight as the page scrolls. MarkEdit Voice switches between English and Chinese voices sentence by sentence. You can start with the voices already on your Mac.

[![Add to MarkEdit](docs/images/add-to-markedit.svg)](https://maiwulanjiangmaiming.github.io/Markedit-Voice/)

![MarkEdit Voice reads an excerpt from The Rainy Day Bookshop. The highlight moves with the sentence counter, then the headphones button returns.](docs/images/reading-en.gif)

*The demo shows a short excerpt in [Markdown View Modes](https://github.com/MarkEdit-app/MarkEdit-preview). Reading and highlighting also work in the standard editor.*

[Install](#install) · [Playback controls](#playback-controls) · [Settings](#settings) · [Mandarin voice packs](#mandarin-voice-packs) · [Troubleshooting](#troubleshooting)

## Install

On a Mac with MarkEdit installed, open the [installation page](https://maiwulanjiangmaiming.github.io/Markedit-Voice/) and click **Add to MarkEdit**. MarkEdit asks you to confirm a direct download from GitHub. Check that the address matches the [release asset](https://github.com/MaiwulanjiangMaiming/Markedit-Voice/releases/download/v0.3.0/markedit-voice.js), then confirm and relaunch MarkEdit. Open a Markdown file and press **⌥⌘R**.

For manual installation, open MarkEdit once, quit with **⌘Q** and choose either Finder or Terminal below.

### With Finder

1. [Download the ZIP](https://github.com/MaiwulanjiangMaiming/Markedit-Voice/archive/refs/heads/main.zip) and unzip it. Find `markedit-voice.js` inside the `dist` folder.
2. In Finder, press **⇧⌘G** and paste `~/Library/Containers/app.cyan.markedit/Data/Documents/`.
3. Open the `scripts` folder, or create it if it's missing. Copy **only** `markedit-voice.js` into it. If a file with that name is already there, check it before replacing it.
4. Reopen MarkEdit and open a Markdown file. Look for the headphones above the line and column numbers in the lower-right corner.

### With Terminal

This method needs Git, Node.js and MarkEdit at `/Applications/MarkEdit.app`. Run these commands in Terminal. The last one opens the sample story. The installer uses the bundled script directly.

```sh
git clone https://github.com/MaiwulanjiangMaiming/Markedit-Voice.git MarkEdit-Voice
cd MarkEdit-Voice
node scripts/install.js
open -a MarkEdit "$PWD/docs/The-Rainy-Day-Bookshop.md"
```

## Playback controls

Try [The Rainy Day Bookshop](docs/The-Rainy-Day-Bookshop.md) or the [bilingual demo](Voice-Demo.md). Click the headphones to read from the top. Hold **Option (⌥)** and click a different sentence to jump straight to it.

| Action | Control |
| --- | --- |
| Start, pause or resume | Press **⌥⌘R** or use the play/pause button. Pausing clears the highlight and keeps your place. |
| Start at the cursor | In the editor, place the cursor in a sentence and choose **Extensions → MarkEdit Voice → Read from Cursor**. |
| Jump between sentences | Use the previous and next buttons or drag the slider. The counter shows the current sentence and total. |
| Change speed | Click **1×** to cycle from 0.75× to 2×. Changing speed restarts the current sentence. |
| Look back while listening | Scroll with the mouse or trackpad. Audio continues. Click the follow button beside the speed to return to the current sentence. |
| Stop and close | Click **×** or choose **Stop Reading** from the extension menu. Editing the document also stops playback. |

The highlight clears when reading ends. Closing the player clears your position. To pick up later, Option-click the sentence you want.

## Settings

Right-click the headphones, click the gear on the player, or choose **Extensions → MarkEdit Voice → Settings…**. Press **Esc**, click **Done** or click outside the panel to return to the player.

| Choose a voice and speed | Set the highlight and scrolling |
| --- | --- |
| ![The Voice tab lists English voices, Preview buttons and six speeds.](docs/images/voice-en.png) | ![The Follow tab shows four highlight colors, a sentence preview and the auto-scroll switch.](docs/images/follow-en.png) |

- **Voice** — Choose **English voices** or **Chinese voices** from the top menu. Click **Preview** to listen, then click a name to select it. A preview pauses the document. Press play to return to the same sentence. When available, the defaults are Samantha for English and Tingting for Chinese.
- **Follow** — Turn highlighting on or off, pick a color and set the default for auto-scroll. The follow button on the player only affects the current session.
- **Content** — Choose whether to read headings and block quotes. Lists, inline code and link text are read aloud. Code blocks, tables, images, link destinations, struck-through text, HTML blocks and YAML front matter are skipped.
- **General** — The interface defaults to English. Choose **Interface language → 简体中文** to switch immediately. Reopen MarkEdit to refresh the macOS menu titles. This setting is independent of the reading voices.
- **Library** — Preview, download and manage the optional [Mandarin voice packs](#mandarin-voice-packs).

## Mandarin voice packs

The optional Piper engine adds two offline Mandarin voices. Listen to the samples before installing anything.

| Voice | Model size | Sample |
| --- | ---: | --- |
| [Huayan Medium](https://huggingface.co/rhasspy/piper-voices/tree/main/zh/zh_CN/huayan/medium) | 63.2 MB | [MP3 · 22.05 kHz](samples/Huayan-medium.mp3) |
| [Huayan X-Low](https://huggingface.co/rhasspy/piper-voices/tree/main/zh/zh_CN/huayan/x_low) | 20.6 MB | [MP3 · 16 kHz](samples/Huayan-x-low.mp3) |

1. Install [uv](https://docs.astral.sh/uv/) and the Xcode Command Line Tools (`xcode-select --install` if needed).
2. In Terminal, open the cloned or unzipped project folder and run `bash scripts/install-engine.sh`. The script creates a Python 3.11 environment, installs Piper and builds the local helper. The shared runtime takes additional disk space.
3. In MarkEdit, choose **Extensions → MarkEdit Voice → Voice Library…**. Click **Download**, wait for the download to finish, then click **Use**. This changes the Chinese voice only.

<img src="docs/images/library-en.png" width="520" alt="Voice Library with Huayan Medium installed and Huayan X-Low available to download.">

**Preview** plays a bundled sample before download and synthesizes speech locally after installation. To remove a pack, click **Remove** and confirm with **Delete**. Removing the active pack switches back to a system voice.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| No headphones | Open a Markdown file. Verify that the file is named `scripts/markedit-voice.js` under the Documents folder above, then quit MarkEdit with **⌘Q** and reopen it. |
| A voice is missing | Look for **Read & Speak** in macOS System Settings, download a voice for that language, then reopen MarkEdit. The extension lists local voices exposed by WebKit. |
| A mixed sentence uses one voice | A sentence containing Chinese characters uses the Chinese voice. Put the English text in a separate sentence to switch voices. |
| The library reports “Local engine unavailable” | Check that the engine installer finished successfully, then click **Retry**. System voices work without the helper. |
| Highlighting looks different in preview | MarkEdit Voice relies on line markers in the **Markdown View Modes** preview. Formulas and complex layouts can highlight a whole paragraph or miss a match. Try the editor for precise positioning. |

Version 0.3.0 was tested with MarkEdit 1.38.0 on macOS 26.6.2. Huayan X-Low produced missing tone marker warnings in local tests. The player respects the macOS Reduce Motion setting.

## Privacy

The extension uses local voices and saves preferences in MarkEdit’s local storage under `app.markedit.voice.settings.v1`. It does not save the document text, file name or reading history. Highlighting leaves the Markdown file unchanged.

Piper sends one sentence at a time to a helper on `127.0.0.1` using a random session token. Audio stays in memory. The helper exits after about five idle minutes when no download is running. Installing the engine and downloading packs need internet access. The helper verifies the model and configuration files with SHA-256.

## Update or uninstall

If you used **Add to MarkEdit**, open the extension manager in MarkEdit to manage or remove the installed script. For a direct update, use the installation page for the new release. Relaunch MarkEdit to apply changes.

For manual installs, quit MarkEdit first and reopen it afterwards. Use the same method you used to install.

| Method | Update | Uninstall |
| --- | --- | --- |
| Finder | Download the latest ZIP and replace your copy of `markedit-voice.js` in `scripts`. | Move that file to the Trash. |
| Terminal | In the cloned folder, run `git pull --ff-only`, then `node scripts/install.js`. | Run `node scripts/install.js remove` in the project folder. |

The installer leaves other scripts alone and refuses to replace or remove a manually copied file. To remove Piper and all downloaded models as well, wait for the helper to exit, then move `~/Library/Application Support/MarkEdit Voice/` to the Trash.

## License

MarkEdit Voice code is available under the [MIT License](LICENSE). The separately installed Piper runtime and voice models have their own licenses.

## Development

The extension was built with Node.js 26. MarkEdit supplies CodeMirror and Lezer at runtime.

```sh
npm ci
npm test
npm run build
```

`npm run deploy` rebuilds and installs the extension. For the integration test, install the local engine and restart MarkEdit. Run `open -a MarkEdit "$PWD/Voice-Demo.md"`, wait for the document to load, then run `npm run smoke`. Allow Terminal to automate MarkEdit if prompted. The test plays quiet audio and restores the original preferences afterwards.

See [Markdown parsing](src/markdown.js), [playback](src/player.js), [highlighting](src/highlight.js), [the player UI](src/main.js), [settings](src/settings.js) and [the local engine](engine/).
