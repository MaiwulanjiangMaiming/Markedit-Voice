# MarkEdit Voice 0.3.0

在 MarkEdit 里边读边听 Markdown。点窗口右下方、行列号上方的耳机，或按 **⌥⌘R**，从文档开头播放。试读文件是 [Voice-Demo.md](Voice-Demo.md)，后半段有一篇短故事《雨天书店》。

## 朗读设置

打开文档后，在 **Extensions → MarkEdit Voice → Settings…** 中进入通用设置。也可以右键点耳机，或者点播放条上的齿轮。点 Done、按 Esc 或点面板外部即可收起。展开动画会遵循 macOS 的“减弱动态效果”设置。

| 分组 | 用途 |
|---|---|
| **Voice** 声音 | 用右上方菜单切换 English voices 和 Chinese voices。点声音名称选用，点 Preview 仅试听。试听会暂停正文，点播放从原句继续。 |
| **Library** 语音库 | 比较本地普通话模型，查看下载进度，选用或移除已安装的语音包。 |
| **Follow** 跟读 | 开关句子高亮、修改颜色、设置默认自动滚动。播放条上的跟随按钮只影响本次朗读。 |
| **Content** 内容 | 单独设置是否读标题和引用。筛选后按原文位置重新定位。 |
| **General** 通用 | 在 Interface language 选择 English 或简体中文。默认英语，界面即时切换，原生菜单标题下次启动时更新。 |

语言设置只影响插件。独立中英文句子各自使用选定的声音。偏好保存在 MarkEdit 的本机网页存储中，键名为 `app.markedit.voice.settings.v1`，不记录正文和文件名。

## 本地语音库

从 **Extensions → MarkEdit Voice → Voice Library…** 打开，也可右键点耳机后选「语音库」。点「试听」不会改动选中的声音。未安装时播放随插件提供的短样本，安装后由本机引擎实时合成。点「使用」才会更改中文朗读声音。点「删除」后需要再次确认，删除正在使用的模型时会切回系统语音。

| 普通话语音包 | 模型大小 | 样本 |
|---|---:|---|
| [Huayan Medium](https://huggingface.co/rhasspy/piper-voices/tree/main/zh/zh_CN/huayan/medium) | 63.2 MB | [22.05 kHz 试听](samples/Huayan-medium.mp3) |
| [Huayan X-Low](https://huggingface.co/rhasspy/piper-voices/tree/main/zh/zh_CN/huayan/x_low) | 20.6 MB | [16 kHz 试听](samples/Huayan-x-low.mp3) |

上表不包含共用的 Python 和 Piper 运行环境。本机测试中，X-Low 合成时有声调标记缺失的警告。系统声音可通过 macOS 的[阅读与朗读设置](https://support.apple.com/zh-cn/guide/mac-help/mchlp2290/27/mac/27)下载，插件列出 WebKit 实际提供的本机中英文声音。

## 操作

| 想做什么 | 操作 |
| --- | --- |
| 开始、暂停、继续 | 点耳机或播放键，也可以用 ⌥⌘R |
| 清除朗读高亮 | 暂停即可清除并保留续读位置。继续时会重新高亮当前句，读完或停止后自动清除 |
| 从某一句开始 | 按住 Option 点文字。在编辑区也可以用「扩展 → MarkEdit Voice → 从光标处朗读」 |
| 跳句 | 两侧的上一句、下一句按钮，或拖动进度条。数字表示句序和总句数 |
| 换语速 | 点倍速数字循环切换，范围为 0.75× 到 2×。正在播放时会重读当前句 |
| 临时翻看前文 | 用滚轮或触控板滚动，声音继续播放。点倍速右侧的跟随按钮回到当前句 |
| 停止 | 点 ×，也可以从扩展菜单停止。改动正文会停止朗读，防止高亮错位 |

## 本地朗读与显示

- 默认使用本地系统声音。中文优先 Tingting，独立英文句优先 Samantha。中英混合的同一句只选一种声音。
- 打开语音库或使用 Piper 时会按需启动本机辅助程序。它通过带随机令牌的 127.0.0.1 端口逐句接收文本，在内存中返回音频。下载语音包时需要联网，模型和配置文件都通过 SHA-256 校验后才安装。正文不上传、不写入日志。空闲约 5 分钟且无下载任务时，辅助程序会退出。
- 耳机从右下方展开为居中播放条，关闭时缩回原位。设置从播放条上方展开。系统开启“减弱动态效果”时关闭这些动画。
- 保留标题、列表、行内代码和链接文字。跳过代码块、表格、图片、链接目标、删除线文字、HTML 块和开头的 YAML 元数据。超长句会拆短。
- 编辑区通过 CodeMirror 装饰高亮，预览区使用 CSS Custom Highlight，不改写原文件。与 MarkEdit 的 Markdown View Modes 预览插件搭配时，依赖其行号标记。遇到公式、复杂排版或预览文字与原文不一致时，可能高亮整段或无法定位。
- 目前不保存跨会话进度。0.3.0 的测试环境为 macOS 26.6.2、MarkEdit 1.38.0。其他版本的菜单位置、语音与预览兼容性可能不同。

## 安装和卸载

MarkEdit 通过下面的独立脚本加载插件。

```text
~/Library/Containers/app.cyan.markedit/Data/Documents/scripts/markedit-voice.js
```

在项目目录安装已有构建。第一条命令使用 uv、Python 3.11 和 Swift 编译器安装本地引擎。只用系统声音可以跳过这一步。完成后重启 MarkEdit。

```sh
npm run install:engine
node scripts/install.js
```

卸载时执行 `npm run remove:voice`，然后重启 MarkEdit。安装脚本保留其他插件，遇到来源不明的同名文件会停止。引擎、虚拟环境和模型位于 `~/Library/Application Support/MarkEdit Voice/`，卸载脚本不会删除此目录。如需一并卸载，待辅助程序退出后可将该目录移至废纸篓。

## 开发与验证

本机用 Node 26 构建。扩展运行时由 MarkEdit 提供 CodeMirror 和 Lezer，不需要常驻服务。

```sh
npm ci
npm test
npm run build
npm run deploy
```

`npm run deploy` 会重新构建并安装。重启 MarkEdit 后，在此目录执行以下命令，等示例文档加载完再运行最后一行。

```sh
open -a MarkEdit "$PWD/Voice-Demo.md"
npm run smoke
```

集成测试需要本地引擎。测试通过 AppleScript 在空闲的示例文档里检查面板、语音库、设置、播放、暂停、跳句、调速、滚动、读完与重播。安装了 Medium 时也会验证本地合成。测试临时更改插件偏好并在结束时恢复，不会修改系统音量。若 macOS 询问自动化权限，目标应用为 MarkEdit。

- `src/markdown.js` 解析 Markdown 并保存每句的原文位置。
- `src/player.js` 管理语音队列和播放状态。
- `src/highlight.js` 处理编辑区与预览的定位和高亮。
- `src/main.js` 和 `src/panel.css` 实现扩展菜单和悬浮播放条。
- `src/settings.js`、`src/preferences.js` 和 `src/i18n.js` 负责分组面板、偏好保存和界面语言。
- `src/library.js`、`src/engine.js` 和 `engine/` 管理语音包和本机合成。
