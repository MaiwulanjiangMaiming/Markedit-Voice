# MarkEdit Voice

[English](README.md) · **简体中文** · [版本下载](https://github.com/MaiwulanjiangMaiming/Markedit-Voice/releases) · [MIT 许可证](LICENSE)

在 Mac 上用 [MarkEdit](https://github.com/MarkEdit-app/MarkEdit) 边看边听 Markdown。**按住 Option 点任意一句**，就从那句开始读。当前句会高亮，页面会跟着朗读自动滚动。中英文可以分别选声音，插件会按句子切换。用 Mac 自带的声音就能开始听。

[![添加到 MarkEdit](docs/images/add-to-markedit.svg)](https://maiwulanjiangmaiming.github.io/Markedit-Voice/#zh)

![朗读《雨天书店》片段时，高亮和播放条上的句序同步变化，最后收起为耳机按钮。](docs/images/reading-zh.gif)

*动图展示了在 [Markdown View Modes](https://github.com/MarkEdit-app/MarkEdit-preview) 预览中朗读短篇节选的效果。在默认编辑区里也能朗读和高亮。*

[安装](#安装) · [播放操作](#播放操作) · [朗读设置](#朗读设置) · [普通话语音包](#普通话语音包) · [常见问题](#常见问题)

## 安装

在装有 MarkEdit 的 Mac 上打开[安装页](https://maiwulanjiangmaiming.github.io/Markedit-Voice/#zh)，点「添加到 MarkEdit」。从 GitHub 直接下载时，MarkEdit 会提示来源未经审核。核对下载地址与[发布的脚本](https://github.com/MaiwulanjiangMaiming/Markedit-Voice/releases/download/v0.3.0/markedit-voice.js)一致后，确认安装并重启 MarkEdit。打开 Markdown 文件，按 **⌥⌘R** 开始朗读。

如果想手动安装，先打开一次 MarkEdit，再按 **⌘Q** 完全退出。下面两种方法任选一种。

### 用访达安装

1. [下载 ZIP 压缩包](https://github.com/MaiwulanjiangMaiming/Markedit-Voice/archive/refs/heads/main.zip)并解压，在 `dist` 文件夹里找到 `markedit-voice.js`。
2. 打开访达，按 **⇧⌘G**，粘贴 `~/Library/Containers/app.cyan.markedit/Data/Documents/` 并回车。
3. 打开里面的 `scripts` 文件夹。如果没有，就新建一个。只需把 **`markedit-voice.js`** 复制进去。如果已有同名文件，替换前请先确认其来源。
4. 重新启动 MarkEdit，打开任意 Markdown 文件。窗口右下角、行列号上方会出现耳机按钮。

### 用终端安装

需要 Git 和 Node.js，MarkEdit 应安装在 `/Applications/MarkEdit.app`。在终端运行以下命令，最后一行会打开中英双语试读文档。可以跳过 `npm install` 和构建步骤。

```sh
git clone https://github.com/MaiwulanjiangMaiming/Markedit-Voice.git MarkEdit-Voice
cd MarkEdit-Voice
node scripts/install.js
open -a MarkEdit "$PWD/Voice-Demo.md"
```

## 播放操作

**切换到中文界面**　插件默认显示英文。打开文档后，选 **Extensions → MarkEdit Voice → Settings…**，再到 **General → Interface language** 选择「简体中文」。面板会立即切换，重启 MarkEdit 后菜单标题也会更新。

打开[双语试读文档](Voice-Demo.md)或[英文短篇《雨天书店》](docs/The-Rainy-Day-Bookshop.md)。点耳机从头播放。想直接听某一句，按住 **Option（⌥）** 点那句话就行。

| 想做什么 | 怎么操作 |
| --- | --- |
| 开始、暂停或继续 | 按 **⌥⌘R**，或点播放条上的播放、暂停按钮。暂停时高亮消失，续读位置保留。 |
| 从光标处开始 | 在编辑区把光标放进目标句，选 **扩展 → MarkEdit Voice → 从光标处朗读**。 |
| 跳句或重听 | 点上一句、下一句，或拖动进度条。数字表示当前句序和总句数。 |
| 调整语速 | 点 **1×** 循环切换，范围是 0.75× 到 2×。调速后会用新速度重读当前句。 |
| 边听边翻看前文 | 用鼠标滚轮或触控板滚动，声音会继续播放。点倍速右侧的跟随按钮，就能回到当前句。 |
| 停止并收起 | 点 **×**，或在扩展菜单选「停止朗读」。修改正文也会停止播放。 |

读完后高亮会自动清除。关闭播放条后，插件不会保存进度。下次打开文档时，可以按住 Option 点想继续听的那句话。

## 朗读设置

右键点耳机、点播放条上的齿轮，或选 **扩展 → MarkEdit Voice → 设置…**。按 **Esc**、点「完成」或点面板外部都能回到播放条。

| 选声音和语速 | 调整高亮和自动滚动 |
| --- | --- |
| ![声音面板列出本机中文声音、试听按钮和六档语速。](docs/images/voice-zh.png) | ![跟读面板展示四种高亮颜色、当前句预览和自动跟随开关。](docs/images/follow-zh.png) |

- **声音**　用右上角的菜单切换「英文声音」和「中文声音」。点「试听」听效果，点声音名称才会选用。试听时正文暂停，点播放可从原句继续。默认优先选用英文的 Samantha 和中文的婷婷。
- **跟读**　开关高亮、选择颜色，或设置默认是否自动滚动。播放条上的跟随按钮只影响本次朗读。
- **内容**　可以分别设置是否朗读标题和引用。列表、行内代码和链接文字会读出来。代码块、表格、图片、链接地址、删除线文字、HTML 块和文首的 YAML 元数据会跳过。
- **通用**　在「界面语言」里选择 English 或简体中文。这个选项只影响插件界面，中英文朗读用的声音可以单独设置。
- **语音库**　试听、下载和管理可选的[普通话语音包](#普通话语音包)。

## 普通话语音包

装好可选的 Piper 引擎后，可以离线使用下面两款普通话声音。想先听效果，直接打开表里的音频即可。

| 声音 | 模型大小 | 试听 |
| --- | ---: | --- |
| [Huayan Medium](https://huggingface.co/rhasspy/piper-voices/tree/main/zh/zh_CN/huayan/medium) | 63.2 MB | [MP3 · 22.05 kHz](samples/Huayan-medium.mp3) |
| [Huayan X-Low](https://huggingface.co/rhasspy/piper-voices/tree/main/zh/zh_CN/huayan/x_low) | 20.6 MB | [MP3 · 16 kHz](samples/Huayan-x-low.mp3) |

1. 安装 [uv](https://docs.astral.sh/uv/) 和 Xcode 命令行工具。后者如果还没装，可以运行 `xcode-select --install`。
2. 在终端进入克隆或解压后的项目目录，运行 `bash scripts/install-engine.sh`。脚本会创建 Python 3.11 环境、安装 Piper 并编译本机辅助程序。上表大小不包含这个共用环境。
3. 在 MarkEdit 里选 **扩展 → MarkEdit Voice → 语音库…**，点「下载」，完成后再点「使用」。这只会更改中文朗读声音。

<img src="docs/images/library-zh.png" width="520" alt="语音库中已安装 Huayan Medium，Huayan X-Low 可以下载。">

下载前点「试听」会播放内置样本，安装后则由本机实时合成。要移除语音包，点「删除」后再点「确认删除」。如果删掉的是当前使用的语音包，插件会切回系统声音。

## 常见问题

| 遇到的问题 | 可以这样处理 |
| --- | --- |
| 看不到耳机 | 先打开一份 Markdown 文件。检查上面提到的 Documents 目录里是否有 `scripts/markedit-voice.js`，再按 **⌘Q** 退出并重开 MarkEdit。 |
| 找不到想用的声音 | 在 macOS 系统设置里搜索「阅读与朗读」，下载对应语言的声音，再重开 MarkEdit。插件只列出 WebKit 能调用的本机声音。 |
| 同一句里的中英文用了同一个声音 | 含汉字的句子会使用中文声音。把英文另起一句，插件就会切换到英文声音。 |
| 语音库提示「本地引擎不可用」 | 确认引擎安装脚本成功运行，再点「重试」。使用系统声音时可以跳过引擎安装。 |
| 预览中高亮位置不准 | 插件依靠 **Markdown View Modes** 预览里的行号标记定位，碰到公式或复杂排版时可能高亮整段，或无法定位。可以切回编辑区试试。 |

0.3.0 版的测试环境是 MarkEdit 1.38.0 和 macOS 26.6.2。本机测试中，Huayan X-Low 曾出现声调标记缺失的警告。播放条动画会遵循 macOS 的「减弱动态效果」设置。

## 隐私

插件用本机声音朗读，把偏好保存在 MarkEdit 本地存储的 `app.markedit.voice.settings.v1` 中，不保存正文、文件名或收听历史。高亮不会改动 Markdown 原文件。

使用 Piper 时，插件通过带随机会话令牌的 `127.0.0.1` 连接，把文字逐句交给本机辅助程序。音频只保留在内存里。没有下载任务时，辅助程序空闲约五分钟会自动退出。安装引擎和下载语音包需要联网，模型与配置文件都会经过 SHA-256 校验。

## 更新和卸载

通过「添加到 MarkEdit」安装的用户，可以在 MarkEdit 的扩展管理器中管理或移除插件。要直接更新，请打开新版本的安装页。操作完成后重启 MarkEdit。

如果是手动安装，先退出 MarkEdit，按当初的安装方式操作，然后重新打开应用。

| 安装方式 | 更新 | 卸载 |
| --- | --- | --- |
| 访达 | 下载最新版 ZIP，用新的 `markedit-voice.js` 替换之前复制到 `scripts` 的文件。 | 把自己复制进去的这个文件移到废纸篓。 |
| 终端 | 在克隆的目录里运行 `git pull --ff-only`，再运行 `node scripts/install.js`。 | 在项目目录运行 `node scripts/install.js remove`。 |

安装脚本会保留其他扩展，也不会覆盖或删除手动复制进去的文件。要一并移除 Piper 和下载的所有模型，等辅助程序退出后，把 `~/Library/Application Support/MarkEdit Voice/` 移到废纸篓即可。

## 许可证

MarkEdit Voice 的代码采用 [MIT 许可证](LICENSE)。单独安装的 Piper 运行环境和语音模型各自适用其原有许可。

## 开发与验证

本项目使用 Node.js 26 构建。运行时由 MarkEdit 提供 CodeMirror 和 Lezer。

```sh
npm ci
npm test
npm run build
```

`npm run deploy` 会重新构建并安装扩展。做集成测试前，请装好本地引擎并重启 MarkEdit。运行 `open -a MarkEdit "$PWD/Voice-Demo.md"`，等文档加载完成后再运行 `npm run smoke`。如果 macOS 询问自动化权限，允许终端控制 MarkEdit。测试会以较低音量播放声音，结束后恢复原有偏好。

代码入口包括 [Markdown 解析](src/markdown.js)、[播放](src/player.js)、[高亮](src/highlight.js)、[播放条](src/main.js)、[设置](src/settings.js)和[本地引擎](engine/)。
