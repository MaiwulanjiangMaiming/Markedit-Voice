/*! MIT License

Copyright (c) 2026 MaiwulanjiangMaiming

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE. */
(() => {
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });

  // src/main.js
  var import_markedit_api = __require("markedit-api");
  var import_view2 = __require("@codemirror/view");

  // src/markdown.js
  var import_markdown = __require("@lezer/markdown");
  var markdown = import_markdown.parser.configure(import_markdown.GFM);
  var sentences = new Intl.Segmenter("zh", { granularity: "sentence" });
  var skip = /* @__PURE__ */ new Set([
    "FencedCode",
    "CodeBlock",
    "Table",
    "LinkReference",
    "HTMLBlock",
    "CommentBlock",
    "ProcessingInstructionBlock",
    "HorizontalRule",
    "Image",
    "URL",
    "Autolink",
    "HTMLTag",
    "Comment",
    "LinkLabel",
    "LinkTitle",
    "Strikethrough",
    "TaskMarker",
    "HardBreak",
    "HeaderMark",
    "QuoteMark",
    "ListMark",
    "CodeMark",
    "LinkMark",
    "EmphasisMark"
  ]);
  var entities = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  function readMarkdown(source, { headings = true, quotes = true } = {}) {
    const start = source.match(/^\uFEFF?---[ \t]*\r?\n(?:[^\n]*\n)*?(?:---|\.\.\.)[ \t]*(?=\r?\n|$)/)?.[0];
    const offset = start?.length ?? 0;
    const doc = source.slice(offset);
    const result = [];
    let plain = "", left = [], right = [];
    function append(str, from, to) {
      plain += str;
      for (let i = 0; i < str.length; i++) {
        left.push(offset + (to === void 0 ? from + i : from));
        right.push(offset + (to ?? from + i + 1));
      }
    }
    function emit(begin, end) {
      while (begin < end && /\s/.test(plain[begin])) begin++;
      while (end > begin && /\s/.test(plain[end - 1])) end--;
      const text = plain.slice(begin, end).replace(/\s+/g, " ");
      if (!/[\p{L}\p{N}]/u.test(text)) return;
      result.push({
        from: left[begin],
        to: right[end - 1],
        text,
        lang: new RegExp("\\p{Script=Han}", "u").test(text) || !/[a-z]/i.test(text) ? "zh-CN" : "en-US"
      });
    }
    function flush() {
      for (const { segment, index } of sentences.segment(plain)) {
        let begin = index;
        const end = index + segment.length;
        while (end - begin > 220) {
          let cut = begin + 220;
          while (cut > begin + 90 && !/[，；、,;\s]/.test(plain[cut - 1])) cut--;
          if (cut === begin + 90) cut = begin + 220;
          if (/[\uDC00-\uDFFF]/.test(plain[cut])) cut++;
          emit(begin, cut);
          begin = cut;
        }
        emit(begin, end);
      }
      plain = "";
      left = [];
      right = [];
    }
    function visit(node) {
      const { name: name2, from, to } = node;
      if (!headings && /Heading/.test(name2) || !quotes && name2 === "Blockquote") return;
      if (name2 === "Link") {
        const [open, close] = node.getChildren("LinkMark");
        if (open && close) {
          let pos = open.to;
          for (let child = open.nextSibling; child && child.from < close.from; child = child.nextSibling) {
            append(doc.slice(pos, child.from), pos);
            visit(child);
            pos = child.to;
          }
          append(doc.slice(pos, close.from), pos);
          return;
        }
      }
      if (skip.has(name2)) {
        if (name2 === "HardBreak" || name2 === "URL" && node.parent?.name !== "Link") append(" ", from, to);
        return;
      }
      if (name2 === "Escape") return append(doc.slice(from + 1, to), from + 1);
      if (name2 === "Entity") {
        const value = entities[doc.slice(from + 1, to - 1)];
        if (typeof value === "string") return append(value, from, to);
      }
      const container = ["Document", "BulletList", "OrderedList", "ListItem", "Blockquote"].includes(name2);
      let cursor = from;
      for (let child = node.firstChild; child; child = child.nextSibling) {
        if (!container && cursor < child.from) append(doc.slice(cursor, child.from), cursor);
        visit(child);
        cursor = child.to;
      }
      if (!container && cursor < to) append(doc.slice(cursor, to), cursor);
      if (/Heading|^(Paragraph|Task)$/.test(name2)) flush();
    }
    visit(markdown.parse(doc).topNode);
    flush();
    return result;
  }
  function indexAt(items, position) {
    const index = items.findIndex((item) => position < item.to);
    return index >= 0 ? index : items.length - 1;
  }

  // src/i18n.js
  var strings = {
    library: ["Library", "\u8BED\u97F3\u5E93"],
    voiceLibrary: ["Voice Library\u2026", "\u8BED\u97F3\u5E93\u2026"],
    install: ["Download", "\u4E0B\u8F7D"],
    remove: ["Remove", "\u5220\u9664"],
    confirm: ["Delete", "\u786E\u8BA4\u5220\u9664"],
    cancel: ["Cancel", "\u53D6\u6D88"],
    selected: ["In use", "\u4F7F\u7528\u4E2D"],
    use: ["Use", "\u4F7F\u7528"],
    packHint: ["Piper \xB7 Preview before downloading. Voices run offline.", "Piper \xB7 \u4E0B\u8F7D\u524D\u53EF\u8BD5\u542C\uFF0C\u5B89\u88C5\u540E\u79BB\u7EBF\u6717\u8BFB\u3002"],
    deleteNote: ["Delete this pack? If selected, the system voice will take over.", "\u786E\u8BA4\u5220\u9664\u8BED\u97F3\u5305\uFF1F\u5982\u679C\u6B63\u5728\u4F7F\u7528\uFF0C\u5C06\u5207\u56DE\u7CFB\u7EDF\u58F0\u97F3\u3002"],
    retry: ["Retry", "\u91CD\u8BD5"],
    checking: ["Checking installed voices\u2026", "\u6B63\u5728\u68C0\u67E5\u672C\u673A\u8BED\u97F3\u5305\u2026"],
    installFailed: ["Download or verification failed. Please retry.", "\u4E0B\u8F7D\u6216\u6821\u9A8C\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002"],
    packError: ["Voice unavailable. Check Library or select a system voice.", "\u8BED\u97F3\u5305\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5\u8BED\u97F3\u5E93\u6216\u6539\u7528\u7CFB\u7EDF\u58F0\u97F3\u3002"],
    engineError: ["Local engine unavailable. Check installation and retry.", "\u672C\u5730\u5F15\u64CE\u4E0D\u53EF\u7528\uFF0C\u8BF7\u68C0\u67E5\u5B89\u88C5\u5E76\u91CD\u8BD5\u3002"],
    play: ["Play", "\u64AD\u653E"],
    pause: ["Pause", "\u6682\u505C"],
    replay: ["Replay", "\u91CD\u64AD"],
    toggle: ["Play / Pause", "\u6717\u8BFB / \u6682\u505C"],
    cursor: ["Read from Cursor", "\u4ECE\u5149\u6807\u5904\u6717\u8BFB"],
    stop: ["Stop Reading", "\u505C\u6B62\u6717\u8BFB"],
    settings: ["Settings\u2026", "\u8BBE\u7F6E\u2026"],
    launch: ["Read aloud  \u2325\u2318R \xB7 Option-click a sentence to start there", "\u5F00\u59CB\u6717\u8BFB  \u2325\u2318R \xB7 \u6309\u4F4F \u2325 \u70B9\u6B63\u6587\u53EF\u4ECE\u8BE5\u53E5\u5F00\u59CB"],
    prev: ["Previous sentence", "\u4E0A\u4E00\u53E5"],
    next: ["Next sentence", "\u4E0B\u4E00\u53E5"],
    jump: ["Jump to sentence", "\u8DF3\u5230\u6307\u5B9A\u53E5\u5B50"],
    close: ["Stop and close", "\u505C\u6B62\u5E76\u6536\u8D77"],
    rate: ["Change speed and restart sentence", "\u5207\u6362\u8BED\u901F\uFF0C\u5F53\u524D\u53E5\u4F1A\u91CD\u65B0\u64AD\u653E"],
    suspend: ["Pause auto-scroll", "\u6682\u505C\u81EA\u52A8\u6EDA\u52A8"],
    refocus: ["Return to current sentence and follow", "\u56DE\u5230\u5F53\u524D\u53E5\u5E76\u8DDF\u968F\u6717\u8BFB"],
    finished: ["Finished \xB7 Play to restart", "\u5DF2\u8BFB\u5B8C \xB7 \u70B9\u51FB\u91CD\u64AD"],
    title: ["Reading settings", "\u6717\u8BFB\u8BBE\u7F6E"],
    done: ["Done", "\u5B8C\u6210"],
    voice: ["Voice", "\u58F0\u97F3"],
    reading: ["Follow", "\u8DDF\u8BFB"],
    content: ["Content", "\u5185\u5BB9"],
    general: ["General", "\u901A\u7528"],
    speed: ["Speed", "\u8BED\u901F"],
    preview: ["Preview", "\u8BD5\u542C"],
    stopSample: ["Stop", "\u505C\u6B62"],
    highlight: ["Highlight current sentence", "\u9AD8\u4EAE\u5F53\u524D\u53E5"],
    color: ["Highlight color", "\u9AD8\u4EAE\u989C\u8272"],
    mint: ["Mint", "\u8584\u8377\u7EFF"],
    blue: ["Sky blue", "\u5929\u7A7A\u84DD"],
    yellow: ["Honey", "\u8702\u871C\u9EC4"],
    purple: ["Lavender", "\u85B0\u8863\u8349\u7D2B"],
    follow: ["Auto-scroll", "\u81EA\u52A8\u8DDF\u968F\u6717\u8BFB"],
    example: ["Preview", "\u8DDF\u8BFB\u6548\u679C"],
    headings: ["Read headings", "\u6717\u8BFB\u6807\u9898"],
    quotes: ["Read block quotes", "\u6717\u8BFB\u5F15\u7528\u6BB5\u843D"],
    count: ["{n} sentences \xB7 Code blocks and tables skipped", "\u672C\u6587\u5C06\u6717\u8BFB {n} \u53E5 \xB7 \u8DF3\u8FC7\u4EE3\u7801\u5757\u548C\u8868\u683C"],
    language: ["Interface language", "\u754C\u9762\u8BED\u8A00"],
    chinese: ["Chinese voices", "\u4E2D\u6587\u58F0\u97F3"],
    english: ["English voices", "\u82F1\u6587\u58F0\u97F3"],
    languageHelp: ["Applies to MarkEdit Voice only. Reopen MarkEdit to update native menu titles.", "\u4EC5\u66F4\u6539\u63D2\u4EF6\u754C\u9762\u3002\u91CD\u542F MarkEdit \u540E\uFF0C\u539F\u751F\u83DC\u5355\u6807\u9898\u4E5F\u4F1A\u66F4\u65B0\u3002"],
    installed: ["Local voices \xB7 Language switches by sentence", "\u672C\u673A\u8BED\u97F3 \xB7 \u6309\u53E5\u5B50\u81EA\u52A8\u5207\u6362\u4E2D\u82F1\u6587"],
    listening: ["Previewing \xB7 Your reading position is saved", "\u6B63\u5728\u8BD5\u542C\uFF0C\u6B63\u6587\u4F4D\u7F6E\u5DF2\u4FDD\u7559"],
    missing: ["Voice unavailable. Using the first local voice.", "\u539F\u58F0\u97F3\u4E0D\u53EF\u7528\uFF0C\u4E34\u65F6\u4F7F\u7528\u5217\u8868\u9996\u4E2A\u58F0\u97F3"],
    noVoices: ["No local voices found. Check Read & Speak in System Settings.", "\u672A\u627E\u5230\u672C\u5730\u8BED\u97F3\uFF0C\u8BF7\u67E5\u770B\u7CFB\u7EDF\u8BBE\u7F6E\u4E2D\u7684\u300C\u9605\u8BFB\u4E0E\u6717\u8BFB\u300D"],
    storage: ["Could not save. Changes only apply in this window.", "\u672C\u673A\u5B58\u50A8\u4E0D\u53EF\u7528\uFF0C\u672C\u6B21\u4FEE\u6539\u4EC5\u5728\u5F53\u524D\u7A97\u53E3\u6709\u6548\u3002"],
    "zh-CN": ["Mandarin", "\u666E\u901A\u8BDD"],
    "zh-TW": ["Taiwan Mandarin", "\u53F0\u6E7E\u56FD\u8BED"],
    "zh-HK": ["Cantonese", "\u7CA4\u8BED"],
    "yue-HK": ["Cantonese", "\u7CA4\u8BED"],
    noText: ["No readable text", "\u6CA1\u6709\u53EF\u6717\u8BFB\u7684\u6B63\u6587"],
    unavailable: ["Speech is unavailable", "\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u7CFB\u7EDF\u6717\u8BFB"],
    lost: ["Voice unavailable. Choose another voice.", "\u8FD9\u6B3E\u58F0\u97F3\u5DF2\u4E0D\u53EF\u7528\uFF0C\u8BF7\u91CD\u65B0\u9009\u62E9"],
    failed: ["Unable to start. Please retry.", "\u8BED\u97F3\u672A\u542F\u52A8\uFF0C\u70B9\u51FB\u91CD\u8BD5"],
    interrupted: ["Speech interrupted \xB7 {detail}", "\u6717\u8BFB\u4E2D\u65AD \xB7 {detail}"],
    download: ["No local voice for {detail}", "\u7F3A\u5C11\u672C\u5730\u8BED\u97F3\uFF0C\u8BF7\u4E0B\u8F7D {detail} \u8BED\u97F3"]
  };
  function translate(language, key) {
    return strings[key]?.[language === "zh" ? 1 : 0] ?? key;
  }

  // src/player.js
  function voiceId(v) {
    return v.voiceURI || v.lang + "/" + v.name;
  }
  function chineseVoices(voices) {
    const priority = ["Tingting", "Meijia", "Sinji"];
    const order = (v) => priority.includes(v.name) ? priority.indexOf(v.name) : priority.length;
    return voices.filter((v) => v.localService && /^(zh|cmn|yue)(-|$)/i.test(v.lang)).sort((a, b) => order(a) - order(b));
  }
  function englishVoices(voices) {
    return voices.filter((v) => v.localService && /^en(-|$)/i.test(v.lang)).sort((a, b) => Number(b.name === "Samantha") - Number(a.name === "Samantha"));
  }
  var Player = class {
    constructor(synth, render, makeUtterance = (text) => new SpeechSynthesisUtterance(text)) {
      this.synth = synth;
      this.render = render;
      this.makeUtterance = makeUtterance;
      this.rate = 1;
      this.voice = "";
      this.english = "";
      this.language = "en";
      this.sample = "";
      this.sampleError = "";
      this.index = 0;
      this.earliestStart = 0;
      this.items = [];
      this.state = "idle";
      this.synth?.getVoices();
    }
    load(items, start = 0) {
      this.cancel();
      this.items = items;
      this.index = Math.max(0, start);
      this.state = "ready";
      this.render();
    }
    cancel() {
      clearTimeout(this.timer);
      this.sample = "";
      this.sampleError = "";
      this.releaseClip();
      if (this.current) {
        this.current = null;
        this.earliestStart = Date.now() + 120;
        this.synth.cancel();
        if (this.synth.paused) this.synth.resume();
      }
    }
    releaseClip() {
      const clip = this.clip;
      if (!clip) return;
      this.clip = null;
      clip.controller.abort();
      clip.audio.onended = clip.audio.onerror = null;
      clip.audio.pause();
      if (clip.url?.startsWith("blob:")) URL.revokeObjectURL(clip.url);
      clip.audio.removeAttribute("src");
    }
    async playClip(id, text) {
      const clip = { controller: new AbortController(), audio: new Audio() };
      this.clip = clip;
      const fail = () => {
        if (this.clip === clip) this.fail("packError");
      };
      clip.audio.onerror = fail;
      clip.audio.onended = () => {
        if (this.clip !== clip) return;
        this.releaseClip();
        this.advance();
      };
      try {
        const { url, speed } = await this.engine.audio(id, text, this.rate, !!this.sample, clip.controller.signal);
        if (this.clip !== clip) {
          if (url.startsWith("blob:")) URL.revokeObjectURL(url);
          return;
        }
        clip.url = url;
        clip.audio.src = url;
        clip.audio.playbackRate = speed;
        if (this.state === "playing" || this.sample) await clip.audio.play();
      } catch {
        if (this.state !== "paused" || !clip.url) fail();
      }
    }
    stop() {
      this.cancel();
      this.items = [];
      this.state = "idle";
      this.render();
    }
    fail(code, detail = "") {
      const message = translate(this.language, code).replace("{detail}", detail);
      const previewing = !!this.sample;
      this.cancel();
      if (previewing) {
        this.sampleError = message;
        this.render();
        return;
      }
      this.state = "error";
      this.error = message;
      this.render();
    }
    toggle() {
      if (this.state === "playing") {
        this.state = "paused";
        clearTimeout(this.timer);
        this.clip?.audio.pause();
        if (this.current) this.synth.pause();
        this.render();
      } else if (this.state === "paused" && this.clip) {
        this.state = "playing";
        const clip = this.clip;
        if (clip.url) clip.audio.play().catch(() => {
          if (this.clip === clip && this.state === "playing") this.fail("packError");
        });
        this.render();
      } else if (this.state === "paused" && this.current) {
        this.state = "playing";
        this.synth.resume();
        this.render();
      } else {
        this.go(this.state === "ended" ? 0 : this.index, true);
      }
    }
    go(index, play = this.state === "playing") {
      this.cancel();
      this.index = Math.max(0, Math.min(index, this.items.length - 1));
      if (!this.items.length) return this.fail("noText");
      this.state = play ? "playing" : "ready";
      this.render();
      if (play) this.speak();
    }
    setRate(rate) {
      this.rate = rate;
      if (this.sample) return this.preview(this.sample);
      if (this.current || this.clip || this.state === "playing") this.go(this.index);
      else this.render();
    }
    setVoice(id, key = "voice") {
      this[key] = id;
      if (this.sample) this.endPreview();
      if (this.items[this.index]?.lang === (key === "english" ? "en-US" : "zh-CN") && (this.current || this.clip || this.state === "playing")) {
        this.go(this.index);
      } else this.render();
    }
    // The sample shares WebKit's single speech queue, but never replaces the
    // document's cue. Returning to the document starts at the same sentence.
    preview(id) {
      this.cancel();
      if (this.state === "playing" || this.state === "paused") this.state = "ready";
      this.sample = id;
      this.render();
      this.speak();
    }
    endPreview() {
      if (!this.sample && !this.sampleError) return;
      this.cancel();
      this.render();
    }
    advance() {
      if (this.sample) return this.endPreview();
      if (this.index + 1 === this.items.length) {
        this.state = "ended";
        this.render();
      } else {
        this.index++;
        this.render();
        if (this.state === "playing") this.timer = setTimeout(() => this.speak(), 110);
      }
    }
    speak(retries = 16, retryUnstarted = true) {
      const wait = this.earliestStart - Date.now();
      if (wait > 0) {
        this.timer = setTimeout(() => this.speak(retries, retryUnstarted), wait);
        return;
      }
      const item = this.items[this.index];
      const pack = this.sample || (item?.lang === "zh-CN" ? this.voice : "");
      if (pack.startsWith("piper/")) {
        return this.playClip(pack, this.sample ? "\u8FD9\u6761\u8857\u4E0A\u6709\u5BB6\u5947\u602A\u7684\u4E66\u5E97\uFF0C\u53EA\u6709\u4E0B\u96E8\u624D\u5F00\u95E8\u3002" : item.text);
      }
      if (!this.synth) return this.fail("unavailable");
      const voices = this.synth.getVoices().filter((v) => v.localService);
      if (!voices.length && retries > 0) {
        this.timer = setTimeout(() => this.speak(retries - 1, retryUnstarted), 100);
        return;
      }
      const chinese = chineseVoices(voices);
      const english = englishVoices(voices);
      const preview = this.sample && [...chinese, ...english].find((v) => voiceId(v) === this.sample);
      if (this.sample && !preview) return this.fail("lost");
      const { text, lang } = preview ? { text: preview.lang.startsWith("en") ? "The little bookshop only opens on rainy days." : "\u8FD9\u6761\u8857\u4E0A\u6709\u5BB6\u5947\u602A\u7684\u4E66\u5E97\uFF0C\u53EA\u6709\u4E0B\u96E8\u624D\u5F00\u95E8\u3002", lang: preview.lang } : this.items[this.index];
      const zh = chinese.find((v) => voiceId(v) === this.voice) ?? chinese[0];
      const en = english.find((v) => voiceId(v) === this.english) ?? english[0];
      const voice = preview || (lang === "zh-CN" ? zh : en ?? zh);
      if (!voice) return this.fail("download", lang);
      const u = this.makeUtterance(text);
      this.current = u;
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = this.rate;
      let started = false;
      u.onstart = () => {
        started = true;
      };
      u.onerror = (event) => {
        if (this.current === u) this.fail("interrupted", event.error);
      };
      u.onend = () => {
        if (this.current !== u) return;
        this.current = null;
        if (!started) {
          if (!retryUnstarted) return this.fail("failed");
          if (this.sample || this.state === "playing") this.timer = setTimeout(() => this.speak(0, false), 150);
          return;
        }
        this.advance();
      };
      try {
        this.synth.speak(u);
      } catch {
        this.fail("failed");
      }
    }
  };

  // samples/Huayan-medium.mp3
  var Huayan_medium_default = "data:audio/mpeg;base64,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";

  // samples/Huayan-x-low.mp3
  var Huayan_x_low_default = "data:audio/mpeg;base64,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";

  // src/engine.js
  var packs = [
    { key: "medium", name: "Huayan Medium", bytes: 63201294, sample: Huayan_medium_default },
    { key: "x_low", name: "Huayan X-Low", bytes: 20628813, sample: Huayan_x_low_default }
  ];
  var packID = (key) => "piper/" + key;
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function createEngine(host) {
    const library = host.getDirectoryPath("library").replace(/\/$/, "");
    const dir = library.replace(/\/Containers\/app\.cyan\.markedit\/Data\/Library$/, "") + "/Application Support/MarkEdit Voice";
    let connecting;
    let ready = /* @__PURE__ */ new Set();
    async function inspect() {
      const found = await Promise.all(packs.map(async (pack) => {
        const base = dir + "/models/" + pack.key + "/" + pack.key + ".onnx";
        const file = await host.getFileInfo(base);
        if (file?.fileSize === pack.bytes && await host.getFileInfo(base + ".json")) return pack.key;
      }));
      ready = new Set(found.filter(Boolean));
    }
    function installed() {
      return packs.filter((p) => ready.has(p.key)).map((p) => ({
        name: p.name,
        voiceURI: packID(p.key),
        lang: "zh-CN",
        localService: true,
        engine: "Piper"
      }));
    }
    async function request(session, op, body, timeout, signal) {
      const ctl = new AbortController();
      const abort = () => ctl.abort();
      const timer = setTimeout(abort, timeout);
      signal?.addEventListener("abort", abort);
      try {
        const res = await fetch("http://127.0.0.1:" + session.port + "/" + op, {
          method: "POST",
          credentials: "omit",
          cache: "no-store",
          redirect: "error",
          signal: ctl.signal,
          headers: { "Content-Type": "application/json", "X-MEV": session.token },
          body: JSON.stringify(body)
        });
        if (!res.ok) throw Error(String(res.status));
        if (op === "speak") return await res.blob();
        const result = await res.json();
        ready = new Set(packs.filter((p) => result[p.key]?.installed).map((p) => p.key));
        return result;
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
      }
    }
    async function probe() {
      try {
        const session = JSON.parse(await host.getFileContent(dir + "/session.json"));
        if (!Number.isInteger(session.port) || !/^[a-f0-9]{64}$/.test(session.token)) return;
        const status = await request(session, "status", {}, 2500);
        return { session, status };
      } catch {
      }
    }
    async function connect() {
      const existing = await probe();
      if (existing) return existing;
      const path = dir + "/MarkEdit Voice Engine.app";
      if (!await host.getFileInfo(path) || !await host.openFile(path)) throw Error("Engine unavailable");
      for (let i = 0; i < 30; i++) {
        await sleep(120);
        const result = await probe();
        if (result) return result;
      }
      throw Error("Engine timeout");
    }
    async function call(op, key, extra = {}, signal) {
      connecting ??= connect().finally(() => {
        connecting = null;
      });
      const { session, status } = await connecting;
      if (signal?.aborted) throw Error("Cancelled");
      if (op === "status") return status;
      return request(session, op, { key, ...extra }, 3e4, signal);
    }
    async function audio(id, text, rate, sample, signal) {
      const pack = packs.find((p) => packID(p.key) === id);
      if (sample && !ready.has(pack.key)) return { url: pack.sample, speed: rate };
      const blob = await call("speak", pack.key, { text, rate }, signal);
      if (signal.aborted) throw Error("Cancelled");
      return { url: URL.createObjectURL(blob), speed: 1 };
    }
    return { inspect, installed, call, audio };
  }

  // src/highlight.js
  var import_state = __require("@codemirror/state");
  var import_view = __require("@codemirror/view");
  var mark = import_state.StateEffect.define();
  var active = import_view.Decoration.mark({ class: "mev-sentence" });
  var voiceField = import_state.StateField.define({
    create: () => import_view.Decoration.none,
    update(value, tr) {
      if (tr.docChanged) return import_view.Decoration.none;
      for (const effect of tr.effects) {
        if (!effect.is(mark)) continue;
        const item = effect.value;
        return item ? import_view.Decoration.set([active.range(item.from, item.to)]) : import_view.Decoration.none;
      }
      return value;
    },
    provide: (field) => import_view.EditorView.decorations.from(field)
  });
  function highlightEditor(view, item, { paint, scroll }) {
    const effects = [mark.of(paint ? item : void 0)];
    if (scroll && item) effects.push(import_view.EditorView.scrollIntoView(item.from, { y: "center" }));
    view.dispatch({ effects });
  }
  var name = "markedit-voice";
  var compact = (text) => text.replace(/\s/g, "");
  function blockMap(block) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    const points = [];
    let text = "";
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      for (let i = 0; i < n.length; i++) {
        if (/\s/.test(n.data[i])) continue;
        text += n.data[i];
        points.push([n, i]);
      }
    }
    return { text, points };
  }
  function previewRange(block, items, index, doc) {
    const { text, points } = blockMap(block);
    const first = doc.line(Number(block.dataset.lineFrom) + 1).from;
    let start = index;
    while (start > 0 && items[start - 1].from >= first) start--;
    let cursor = 0;
    for (let i = start; i <= index; i++) {
      const needle = compact(items[i].text);
      const at = text.indexOf(needle, cursor);
      if (at === -1) continue;
      cursor = at + needle.length;
      if (i === index) {
        const range = new Range();
        range.setStart(...points[at]);
        const [node, pos] = points[cursor - 1];
        range.setEnd(node, pos + 1);
        return range;
      }
    }
  }
  function clearPreview() {
    const highlight = CSS.highlights?.get(name);
    if (highlight) {
      highlight.clear();
      CSS.highlights.delete(name);
    }
  }
  function highlightPreview(view, items, index, { paint, scroll }) {
    const item = items[index];
    const pane = document.querySelector(".markdown-body");
    if (!pane || !item) return;
    const doc = view.state.doc;
    const line = doc.lineAt(item.from).number - 1;
    const nodes = pane.querySelectorAll("[data-line-from]");
    let block;
    for (const el of nodes) {
      const from = Number(el.dataset.lineFrom);
      if (from > line) break;
      if (Number(el.dataset.lineTo ?? from) >= line) block = el;
    }
    if (!block) return;
    const range = previewRange(block, items, index, doc) ?? document.createRange();
    if (range.collapsed) range.selectNodeContents(block);
    if (paint && CSS.highlights) CSS.highlights.set(name, new Highlight(range));
    if (!scroll || !pane.clientHeight) return;
    const rect = range.getBoundingClientRect();
    const parent = pane.getBoundingClientRect();
    const scale = parent.height / pane.offsetHeight || 1;
    const delta = (rect.top + rect.bottom) / 2 - parent.top - parent.height * 0.45;
    if (Math.abs(delta) > parent.height * 0.21) {
      pane.scrollBy({ top: delta / scale, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    }
  }
  function previewIndex(event, view, items) {
    const block = event.target.closest("[data-line-from]");
    if (!block) return -1;
    const doc = view.state.doc;
    const start = Number(block.dataset.lineFrom);
    const end = Number(block.dataset.lineTo ?? start);
    if (start >= doc.lines) return -1;
    const caret = document.caretRangeFromPoint?.(event.clientX, event.clientY);
    let best = -1;
    for (let i = 0; i < items.length; i++) {
      const line = doc.lineAt(items[i].from).number - 1;
      if (line < start) continue;
      if (line > end) break;
      if (best < 0) best = i;
      const range = previewRange(block, items, i, doc);
      if (caret && range && range.comparePoint(caret.startContainer, caret.startOffset) <= 0) return i;
    }
    return best;
  }

  // src/preferences.js
  var preferencesKey = "app.markedit.voice.settings.v1";
  var rates = [0.75, 1, 1.25, 1.5, 1.75, 2];
  var palette = {
    mint: ["\u8584\u8377\u7EFF", "31 182 159"],
    blue: ["\u5929\u7A7A\u84DD", "78 151 239"],
    yellow: ["\u8702\u871C\u9EC4", "235 173 44"],
    purple: ["\u85B0\u8863\u8349\u7D2B", "167 125 234"]
  };
  function preferences(raw) {
    let saved;
    try {
      saved = JSON.parse(raw);
    } catch {
    }
    return {
      language: saved?.language === "zh" ? "zh" : "en",
      english: typeof saved?.english === "string" ? saved.english : "",
      voice: typeof saved?.voice === "string" ? saved.voice : "",
      rate: rates.includes(saved?.rate) ? saved.rate : 1,
      color: Object.hasOwn(palette, saved?.color) ? saved.color : "mint",
      highlight: saved?.highlight !== false,
      follow: saved?.follow !== false,
      headings: saved?.headings !== false,
      quotes: saved?.quotes !== false
    };
  }
  function readPreferences() {
    try {
      return preferences(localStorage.getItem(preferencesKey));
    } catch {
      return preferences();
    }
  }
  function savePreferences(prefs) {
    try {
      localStorage.setItem(preferencesKey, JSON.stringify(prefs));
      return true;
    } catch {
      return false;
    }
  }

  // src/library.js
  function mountLibrary(page, player, prefs, change, t, refreshVoices) {
    let state, pending, confirmKey, error, timer, visible = false;
    let confirmationTimer;
    page.innerHTML = `<div class="mev-packs"></div>
    <div class="mev-library-note" role="status"></div>
    <button type="button" data-retry hidden></button>`;
    const list = page.querySelector(".mev-packs");
    const note = page.querySelector(".mev-library-note");
    const retry = page.querySelector("[data-retry]");
    for (const pack of packs) {
      const row = document.createElement("div");
      row.className = "mev-pack";
      row.dataset.key = pack.key;
      row.innerHTML = `<div class="mev-pack-title"><strong>${pack.name}</strong><small></small></div>
      <button type="button" data-op="listen"></button>
      <button type="button" data-op="use"></button>
      <button type="button" data-op="manage"></button>
      <progress max="100" hidden></progress>`;
      list.append(row);
    }
    function render() {
      if (!visible) return;
      for (const [i, pack] of packs.entries()) {
        const item = state?.[pack.key];
        const id = packID(pack.key);
        const row = list.children[i];
        const [listen, use, manage] = row.querySelectorAll("button");
        const progress = row.querySelector("progress");
        const getting = item?.progress != null;
        const active2 = item?.installed && prefs.voice === id;
        const confirm = confirmKey === pack.key;
        row.querySelector("small").textContent = t("zh-CN") + " \xB7 " + (pack.bytes / 1e6).toFixed(1) + " MB";
        listen.textContent = t(player.sample === id ? "stopSample" : "preview");
        listen.setAttribute("aria-label", listen.textContent + " " + pack.name);
        use.hidden = !item?.installed;
        use.textContent = t(confirm ? "cancel" : active2 ? "selected" : "use");
        use.disabled = !confirm && (!!active2 || !!pending);
        use.setAttribute("aria-pressed", String(!confirm && !!active2));
        manage.disabled = !!pending || !item || getting;
        manage.classList.toggle("mev-danger", !!item?.installed);
        manage.textContent = getting ? item.progress + "%" : t(confirm ? "confirm" : item?.installed ? "remove" : item?.error ? "retry" : "install");
        progress.hidden = !getting;
        if (getting) progress.value = item.progress;
      }
      const failed = state && Object.values(state).some((v) => v.error);
      note.textContent = player.sampleError || t(error ? "engineError" : confirmKey ? "deleteNote" : player.sample ? "listening" : failed ? "installFailed" : !state ? "checking" : "packHint");
      retry.hidden = !error;
      retry.textContent = t("retry");
    }
    async function run(op = "status", key) {
      if (pending) return;
      clearTimeout(timer);
      pending = op;
      error = false;
      render();
      try {
        state = await player.engine.call(op, key);
        if (op === "remove" && prefs.voice === packID(key)) change("voice", "");
        refreshVoices();
      } catch {
        error = true;
        state = null;
      } finally {
        pending = null;
        render();
        if (visible && state && Object.values(state).some((v) => v.progress != null)) {
          timer = setTimeout(() => run(), 800);
        }
      }
    }
    page.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b === retry) return run();
      const key = b.closest("[data-key]").dataset.key;
      const id = packID(key);
      const confirmed = key === confirmKey;
      confirmKey = null;
      clearTimeout(confirmationTimer);
      if (b.dataset.op === "listen") {
        if (player.sample === id) player.endPreview();
        else player.preview(id);
      } else if (b.dataset.op === "use") {
        if (!confirmed) change("voice", id);
      } else if (!state[key].installed) {
        run("install", key);
      } else if (confirmed) {
        player.endPreview();
        run("remove", key);
      } else {
        confirmKey = key;
        confirmationTimer = setTimeout(() => {
          confirmKey = null;
          render();
        }, 6500);
      }
      render();
    });
    function show(value) {
      if (visible === value) return;
      visible = value;
      confirmKey = null;
      clearTimeout(confirmationTimer);
      clearTimeout(timer);
      if (visible) run();
    }
    return { show, render };
  }

  // src/settings.js
  var names = { Tingting: "\u5A77\u5A77", Meijia: "\u7F8E\u4F73", Sinji: "\u5584\u6021" };
  var sections = ["voice", "library", "reading", "content", "general"];
  var label = (key) => `<span data-label="${key}"></span>`;
  var option = (id) => `<label class="mev-option">${label(id)}
  <input type="checkbox" data-pref="${id}" role="switch"></label>`;
  var markup = `
  <div class="mev-clip"><div class="mev-inner">
    <div class="mev-heading">
      <strong data-label="title"></strong>
      <select class="mev-locale">
        <option value="voice" data-label="chinese"></option>
        <option value="english" data-label="english"></option>
      </select>
      <button type="button" data-done data-label="done"></button>
    </div>
    <div class="mev-tabs" role="tablist">
      ${sections.map((id) => `<button type="button" role="tab" data-label="${id}" data-tab="${id}" id="mev-tab-${id}" aria-controls="mev-page-${id}"></button>`).join("")}
    </div>
    <div class="mev-page" id="mev-page-voice" role="tabpanel" aria-labelledby="mev-tab-voice">
      <div class="mev-voices" role="group"></div>
      <div class="mev-option">${label("speed")}<div class="mev-rates" role="group">
        ${rates.map((r) => `<button type="button" data-rate="${r}">${r}\xD7</button>`).join("")}
      </div></div>
      <div class="mev-note" role="status"></div>
    </div>
    <div class="mev-page" id="mev-page-library" role="tabpanel" aria-labelledby="mev-tab-library" hidden></div>
    <div class="mev-page" id="mev-page-reading" role="tabpanel" aria-labelledby="mev-tab-reading" hidden>
      ${option("highlight")}
      <div class="mev-option">${label("color")}<div class="mev-colors" role="group">
        ${Object.entries(palette).map(([id, [, rgb]]) => `<button type="button" data-color="${id}" style="--swatch:${rgb}"></button>`).join("")}
      </div></div>
      ${option("follow")}
      <div class="mev-example">${label("example")}<p><mark></mark></p></div>
    </div>
    <div class="mev-page" id="mev-page-content" role="tabpanel" aria-labelledby="mev-tab-content" hidden>
      ${option("headings")}
      ${option("quotes")}
      <div class="mev-example"><span class="mev-summary"></span>
        <p data-example="headings"></p><p class="mev-excerpt"></p><p data-example="quotes"></p>
      </div>
    </div>
    <div class="mev-page" id="mev-page-general" role="tabpanel" aria-labelledby="mev-tab-general" hidden>
      <label class="mev-option">${label("language")}
        <select data-pref="language"><option value="en">English</option><option value="zh">\u7B80\u4F53\u4E2D\u6587</option></select>
      </label>
      <div class="mev-example" data-label="languageHelp"></div>
    </div>
    <div class="mev-warning" role="alert" data-label="storage" hidden></div>
  </div></div>`;
  function mountSettings(root, player, prefs, change, count) {
    const gear = root.querySelector('[data-act="gear"]');
    const panel = document.createElement("div");
    panel.className = "mev-settings";
    panel.id = "mev-settings";
    panel.inert = true;
    panel.innerHTML = markup;
    root.querySelector(".mev-row").before(panel);
    gear.setAttribute("aria-controls", panel.id);
    gear.setAttribute("aria-expanded", "false");
    const get = (selector) => panel.querySelector(selector);
    const all = (selector) => [...panel.querySelectorAll(selector)];
    const list = get(".mev-voices");
    const locale = get(".mev-locale");
    const t = (key) => translate(prefs.language, key);
    locale.value = prefs.language === "en" ? "english" : "voice";
    let voices = [];
    let tab = "voice";
    let retry;
    let opened = false;
    const library = mountLibrary(get("#mev-page-library"), player, prefs, change, t, refreshVoices);
    function localize() {
      const zh = prefs.language === "zh";
      for (const node of all("[data-label]")) node.textContent = t(node.dataset.label);
      get(".mev-tabs").setAttribute("aria-label", t("title"));
      locale.setAttribute("aria-label", t("voice"));
      get(".mev-rates").setAttribute("aria-label", t("speed"));
      get(".mev-colors").setAttribute("aria-label", t("color"));
      for (const b of all("[data-color]")) {
        b.title = t(b.dataset.color);
        b.setAttribute("aria-label", b.title);
      }
      get("mark").textContent = zh ? "\u8FD9\u6761\u8857\u4E0A\u6709\u5BB6\u5947\u602A\u7684\u4E66\u5E97\uFF0C\u53EA\u6709\u4E0B\u96E8\u624D\u5F00\u95E8\u3002" : "The little bookshop only opens on rainy days.";
      get("[data-example=headings]").textContent = zh ? "\u96E8\u5929\u4E66\u5E97" : "The Rainy Day Bookshop";
      get(".mev-excerpt").textContent = zh ? "\u8FD9\u6761\u8857\u4E0A\u6709\u5BB6\u5947\u602A\u7684\u4E66\u5E97\u2026\u2026" : "There was a little bookshop on this street\u2026";
      get("[data-example=quotes]").textContent = zh ? "\u201C\u8BF7\u95EE\uFF0C\u8FD8\u6709\u4F1E\u5356\u5417\uFF1F\u201D" : "\u201CDo you have any umbrellas left?\u201D";
      refreshVoices();
      updateCount();
    }
    function selectTab(id) {
      if (tab !== id) player.endPreview();
      tab = id;
      get(".mev-tabs").style.setProperty("--tab", sections.indexOf(id));
      library.show(opened && id === "library");
      for (const b of all("[data-tab]")) {
        const active2 = b.dataset.tab === tab;
        b.setAttribute("aria-selected", String(active2));
        b.tabIndex = active2 ? 0 : -1;
        get("#mev-page-" + b.dataset.tab).hidden = !active2;
      }
      locale.hidden = id !== "voice";
      get(".mev-inner").scrollTop = 0;
      updateCount();
    }
    function updateCount() {
      if (opened && tab === "content") get(".mev-summary").textContent = t("count").replace("{n}", count());
    }
    function update() {
      if (!opened) return;
      library.render();
      const choice = prefs[locale.value];
      const chosen = voices.find((v) => voiceId(v) === choice) || voices[0];
      for (const b of list.querySelectorAll("[data-voice]")) {
        b.setAttribute("aria-pressed", String(!!chosen && b.dataset.voice === voiceId(chosen)));
      }
      for (const b of list.querySelectorAll("[data-sample]")) {
        b.textContent = t(b.dataset.sample === player.sample ? "stopSample" : "preview");
        b.setAttribute("aria-label", b.textContent + " " + b.dataset.name);
      }
      for (const b of all("[data-rate]")) b.setAttribute("aria-pressed", String(Number(b.dataset.rate) === prefs.rate));
      for (const el of all("input[data-pref]")) el.checked = prefs[el.dataset.pref];
      get("[data-pref=language]").value = prefs.language;
      for (const el of all("[data-example]")) el.classList.toggle("mev-skip", !prefs[el.dataset.example]);
      for (const b of all("[data-color]")) {
        const on = prefs.color === b.dataset.color;
        b.textContent = on ? "\u2713" : "";
        b.setAttribute("aria-pressed", String(on));
        b.disabled = !prefs.highlight;
      }
      get("mark").classList.toggle("mev-unlit", !prefs.highlight);
      get(".mev-note").textContent = player.sampleError || t(player.sample ? "listening" : !chosen ? "noVoices" : choice && choice !== voiceId(chosen) ? "missing" : "installed");
    }
    function refreshVoices() {
      if (!opened) return;
      const chinese = locale.value === "voice";
      const available = window.speechSynthesis?.getVoices() ?? [];
      voices = chinese ? [...chineseVoices(available), ...player.engine.installed()] : englishVoices(available);
      list.setAttribute("aria-label", t(chinese ? "chinese" : "english"));
      list.replaceChildren();
      for (const voice of voices) {
        const row = document.createElement("div");
        const id = voiceId(voice);
        const name2 = prefs.language === "zh" ? names[voice.name] || voice.name : voice.name;
        row.className = "mev-voice";
        row.innerHTML = '<button type="button"><span></span><small></small></button><button type="button"></button>';
        const [pick, sample] = row.children;
        pick.dataset.voice = id;
        pick.querySelector("span").textContent = name2;
        pick.querySelector("small").textContent = voice.engine || t(voice.lang);
        pick.title = voice.name + " \xB7 " + voice.lang;
        sample.dataset.sample = id;
        sample.dataset.name = name2;
        list.append(row);
      }
      update();
      const selected = list.querySelector("[aria-pressed=true]");
      if (selected) list.scrollTop = selected.offsetTop;
    }
    function show(value, page) {
      if (value && page) selectTab(page);
      if (value === opened) return;
      opened = value;
      gear.setAttribute("aria-expanded", String(opened));
      root.classList.toggle("mev-expanded", opened);
      panel.inert = !opened;
      clearTimeout(retry);
      if (opened) {
        selectTab(tab);
        refreshVoices();
        player.engine.inspect().then(refreshVoices, () => {
        });
        if (!voices.length) retry = setTimeout(refreshVoices, 800);
      } else {
        library.show(false);
        player.endPreview();
      }
    }
    panel.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const data = b.dataset;
      if (b.hasAttribute("data-done")) {
        show(false);
        gear.focus({ preventScroll: true });
      } else if (data.tab) selectTab(data.tab);
      else if (data.sample) {
        if (data.sample === player.sample) player.endPreview();
        else player.preview(data.sample);
      } else if (data.voice) change(locale.value, data.voice);
      else if (data.rate) change("rate", Number(data.rate));
      else if (data.color) change("color", data.color);
    });
    panel.addEventListener("change", (e) => {
      const el = e.target;
      if (el === locale) {
        player.endPreview();
        refreshVoices();
      } else if (el.dataset.pref) change(el.dataset.pref, el.type === "checkbox" ? el.checked : el.value);
    });
    document.addEventListener("pointerdown", (e) => {
      if (opened && !root.contains(e.target)) show(false);
    }, true);
    document.addEventListener("keydown", (e) => {
      if (!opened) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        show(false);
        gear.focus({ preventScroll: true });
      } else if (e.target.closest?.("#mev [data-tab]") && ["ArrowRight", "ArrowLeft"].includes(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        selectTab(sections[(sections.indexOf(tab) + (e.key === "ArrowRight" ? 1 : -1) + sections.length) % sections.length]);
        get('[data-tab="' + tab + '"]').focus({ preventScroll: true });
      }
    }, true);
    window.speechSynthesis?.addEventListener("voiceschanged", refreshVoices);
    window.addEventListener("focus", refreshVoices);
    localize();
    return {
      show,
      update,
      updateCount,
      localize,
      toggle: () => show(!opened),
      storageWarning: (failed) => {
        get(".mev-warning").hidden = !failed;
      }
    };
  }

  // src/panel.css
  var panel_default = '.mev-sentence { background: rgb(var(--mev-rgb) / .22); border-radius: 3px; }\n::highlight(markedit-voice) { background-color: rgb(var(--mev-rgb) / .29); }\n\n/* MarkEdit draws Ln / Col outside the web view at the bottom right. Reserve\n   the full strip for the launcher and for the player on narrow windows. */\nbody { --mev-status-space: 56px; --mev-player-bottom: 16px; }\n@media (max-width: 1023px) {\n  body { --mev-player-bottom: var(--mev-status-space); }\n}\nbody.mev-open .markdown-body::after { content: ""; display: block; height: calc(var(--mev-player-bottom) + 68px); }\nbody.mev-open .cm-scroller .cm-content { padding-bottom: calc(var(--mev-player-bottom) + 68px) !important; }\n\n#mev {\n  --surface: #fcfdfd;\n  --ink: #213331;\n  --dim: #526561;\n  --line: rgba(85,110,107,.19);\n  --accent: #067967;\n  --on: white;\n  --row-width:min(490px,calc(100vw - 30px));\n  --move:340ms cubic-bezier(.25,.95,.32,1);\n  --extent:290ms cubic-bezier(.3,.84,.34,1);\n  position: fixed;\n  box-sizing:content-box;\n  overflow:hidden;\n  width:36px;\n  transition:right var(--move),bottom var(--move),width var(--extent),border-radius var(--extent),box-shadow 220ms ease;\n  z-index: 2147483600;\n  bottom: var(--mev-status-space);\n  right: 16px;\n  font: 13px/1.3 -apple-system, sans-serif;\n  color: var(--ink);\n  user-select: none;\n  -webkit-user-select: none;\n  background: var(--surface);\n  border: 1px solid var(--line);\n  border-radius: 24px;\n  box-shadow: 0 4px 16px #001c1817, 0 1px 3px #0001;\n}\n#mev.dark {\n  --surface: #292d2f;\n  --ink: #eff6f5;\n  --dim: #bfcecb;\n  --line: #ffffff24;\n  --accent: #60dbc0;\n  --on: #0c312c;\n}\n#mev.open {\n  --move:420ms cubic-bezier(.22,.9,.26,1.015);\n  --extent:380ms cubic-bezier(.24,.88,.3,1);\n  right:calc((100vw - var(--row-width) - 2px) / 2);\n  bottom:var(--mev-player-bottom);width:var(--row-width);border-radius:19px;\n  box-shadow:0 6px 24px #001c1824,0 1px 4px #0001;\n}\n#mev button {\n  display: grid; place-items: center; width: 30px; height: 30px;\n  flex-shrink: 0; background: transparent; color: inherit; font: inherit;\n  border: none; margin: 0; padding: 0; border-radius: 50%; cursor: pointer;\n}\n#mev button:hover { background-color: var(--line); }\n#mev button:focus-visible, #mev input:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }\n#mev button:disabled { opacity: .32; cursor: default; }\n#mev svg { width: 17px; height: 17px; }\n#mev [data-act="launch"] {\n  position:absolute; right:calc(50% - 18px); bottom:calc(50% - 18px);\n  width:36px;height:36px;color:var(--accent);\n  transition:opacity 125ms ease-out 155ms,transform 195ms ease-out 115ms;\n}\n#mev.open [data-act=launch] {opacity:0;transform:scale(.72);pointer-events:none;transition-delay:0s}\n#mev [data-act="launch"] svg { width: 20px; height: 20px; }\n#mev [data-act="toggle"] { width: 36px; height: 36px; color: var(--on); background: var(--accent); }\n#mev [data-act="toggle"]:hover { filter: brightness(1.08); }\n#mev [data-act="follow"][aria-pressed="true"] { color: var(--accent); }\n#mev [data-act="rate"] { width: 43px; font-weight: 600; font-variant-numeric: tabular-nums; border-radius: 9px; }\n#mev .mev-row {\n  display:flex;align-items:center;box-sizing:border-box;padding:9px;gap:2px;\n  position:relative;left:50%;width:var(--row-width);height:36px;\n  opacity:0; transform:translateX(-50%) scale(.93);pointer-events:none;\n  transition:opacity 95ms ease-in,transform 170ms ease-in,height var(--extent);\n}\n#mev.open .mev-row {\n  height:54px;opacity:1;transform:translateX(-50%);pointer-events:auto;\n  transition:opacity 160ms ease-out 115ms,transform 260ms ease-out 70ms,height var(--extent);\n}\n#mev .mev-track { flex: 1; min-width: 0; margin: 0 9px; }\n#mev .mev-caption { display: flex; gap: 6px; justify-content: space-between; align-items: center; font-size: 12px; }\n#mev .mev-caption span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n#mev .mev-caption small { font-size: 11px; font-variant-numeric: tabular-nums; color: var(--dim); flex: none; }\n#mev .mev-track input { display: block; width: 100%; height: 14px; margin: 1px 0 0; padding: 0; accent-color: var(--accent); cursor: pointer; -webkit-appearance: none; background: transparent; }\n#mev .mev-track input::-webkit-slider-runnable-track { height: 4px; border-radius: 3px; background: linear-gradient(to right, var(--accent) var(--played), var(--line) var(--played)); }\n#mev .mev-track input::-webkit-slider-thumb { -webkit-appearance: none; border-radius: 50%; width: 10px; height: 10px; margin-top: -3px; background: var(--accent); }\n@media (max-width: 395px) {\n  #mev .mev-caption small { display: none; }\n  #mev .mev-track { margin: 0 3px; }\n  #mev .mev-row { gap: 0; padding: 6px; }\n}\n\n/* Expand a clipped track so the playback row remains anchored to the bottom. */\n#mev [hidden] { display:none !important }\n#mev { --well: #edf1f1; --tint: color-mix(in srgb, var(--accent) 13%, var(--surface)) }\n#mev.dark { --well:#1f2325 }\n#mev .mev-settings {\n  width:var(--row-width);\n  display:grid;\n  grid-template-rows:0fr;\n  transition:grid-template-rows 240ms cubic-bezier(.2,.8,.25,1);\n}\n#mev.mev-expanded .mev-settings { grid-template-rows:1fr }\n#mev .mev-clip { min-height:0; overflow:hidden; border-radius:18px 18px 0 0 }\n#mev .mev-inner {\n  box-sizing:border-box;\n  height:min(306px,calc(100vh - var(--mev-player-bottom) - 74px));\n  padding:12px 18px 9px;\n  overflow:auto;\n  overscroll-behavior:contain;\n  border-bottom:1px solid var(--line);\n  opacity:0;\n  transform:translateY(10px);\n  transition:opacity 130ms ease,transform 210ms ease;\n}\n#mev.mev-expanded .mev-inner { opacity:1;transform:none;transition-delay:40ms }\n#mev [data-act=gear] svg {transition:transform 250ms ease}\n#mev [data-act=gear][aria-expanded=true] {background:var(--tint);color:var(--accent);border-radius:9px}\n#mev [data-act=gear][aria-expanded=true] svg {transform:rotate(60deg)}\n#mev .mev-settings button {width:auto;height:29px;padding:0 9px;border-radius:8px;font-size:13px}\n#mev .mev-heading,#mev .mev-option,#mev .mev-voice {display:flex;align-items:center;justify-content:space-between;gap:8px}\n#mev .mev-heading {margin-bottom:9px}\n#mev .mev-heading strong {flex:1;font-size:15px;letter-spacing:-.2px;white-space:nowrap}\n#mev [data-done] {color:var(--accent);font-weight:600}\n#mev select {font:inherit;font-size:13px;background:var(--well);color:var(--ink);border:1px solid var(--line);border-radius:7px;padding:4px 6px;max-width:55%}\n#mev .mev-tabs,#mev .mev-rates {display:flex;gap:2px;background:var(--well);padding:3px;border-radius:10px}\n#mev .mev-tabs {margin-bottom:6px;position:relative;isolation:isolate}\n#mev .mev-tabs:before {\n  content:"";position:absolute;top:3px;left:3px;bottom:3px;z-index:-1;\n  width:calc((100% - 14px) / 5);border-radius:8px; background:var(--surface);\n  box-shadow:0 1px 3px #0002;transform:translateX(calc(var(--tab,0) * (100% + 2px)));\n  transition:transform 240ms cubic-bezier(.24,.9,.28,1);\n}\n#mev .mev-tabs button[aria-selected=true] {color:var(--ink);font-weight:600}\n#mev .mev-page:not([hidden]) {animation:mev-page-in 170ms ease-out}\n@keyframes mev-page-in {from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:none}}\n#mev .mev-rates {width:min(80%,276px);font-variant-numeric:tabular-nums}\n#mev .mev-tabs button,#mev .mev-rates button {flex:1;padding:0 3px;color:var(--dim);height:26px;white-space:nowrap}\n#mev .mev-rates [aria-pressed=true] {\n  color:var(--ink);background:var(--surface);box-shadow:0 1px 3px #0002;font-weight:600;\n}\n#mev .mev-option {min-height:43px;border-bottom:1px solid var(--line);font-size:14px}\n#mev .mev-option:has(input) {cursor:pointer}\n#mev .mev-option input {\n  flex:none;appearance:none;-webkit-appearance:none;box-sizing:border-box;\n  padding:2px;margin:0;width:35px;height:21px;\n  border:none;border-radius:20px;background:color-mix(in srgb, var(--dim) 40%, var(--well));cursor:pointer;\n}\n#mev .mev-option input:checked {background:var(--accent)}\n#mev .mev-option input:before {content:"";display:block;width:17px;height:17px;border-radius:50%;background:white;box-shadow:0 1px 3px #0002;transition:transform 130ms ease}\n#mev .mev-option input:checked:before {transform:translateX(14px)}\n#mev .mev-voices {height:129px;overflow:auto;overscroll-behavior:contain;position:relative}\n#mev .mev-voice {height:42px;border-bottom:1px solid var(--line);padding-right:5px}\n#mev [data-voice] {display:flex;align-items:center;gap:10px;padding:0 4px;flex:1;min-width:0;height:36px;font-size:14px;text-align:left}\n#mev [data-voice] span {overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#mev [data-voice] small {font-size:12px;color:var(--dim);white-space:nowrap}\n#mev [data-voice]:before {box-sizing:border-box;content:"";width:15px;height:15px;border:1.5px solid var(--dim);border-radius:50%;flex:none}\n#mev [data-voice][aria-pressed=true]:before {border:5px solid var(--accent)}\n#mev [data-sample] {color:var(--accent);background:var(--tint);min-width:68px;font-weight:500}\n#mev [data-sample]:hover {background:var(--line)}\n#mev #mev-page-voice .mev-option {min-height:48px;border:0}\n#mev .mev-note,#mev .mev-warning {font-size:12px;line-height:16px;color:var(--dim);margin-top:3px}\n#mev .mev-colors {display:flex;gap:8px}\n#mev .mev-colors [data-color] {padding:0;width:26px;height:26px;border-radius:50%;background:rgb(var(--swatch));color:white;font-weight:700;text-shadow:0 1px 2px #0005}\n#mev .mev-colors [data-color]:hover {filter:brightness(1.1);background:rgb(var(--swatch))}\n#mev .mev-example {margin-top:10px;padding:9px 12px;font-size:12px;line-height:1.5;background:var(--well);border-radius:10px;color:var(--dim)}\n#mev .mev-example p {margin:3px 0 0;color:var(--ink);font-size:13px}\n#mev .mev-example mark {background:rgb(var(--mev-rgb) / .32);border-radius:3px;color:var(--ink)}\n#mev .mev-example mark.mev-unlit {background:transparent}\n#mev .mev-example p.mev-skip {opacity:.52;text-decoration:line-through}\n@media (max-width:430px) {\n  #mev .mev-inner {padding:9px 10px}\n  #mev .mev-heading {gap:3px}\n  #mev .mev-heading strong {font-size:13px}\n  #mev .mev-heading select {font-size:12px;max-width:43%}\n  #mev .mev-heading button {padding:0 3px}\n  #mev .mev-tabs button,#mev .mev-rates button {font-size:11px;padding:0 1px}\n  #mev .mev-caption small {display:none}\n  #mev .mev-row {padding:6px;gap:0}\n  #mev .mev-track {margin:0 3px}\n  #mev .mev-row button:not([data-act=rate]):not([data-act=toggle]) {width:26px}\n  #mev .mev-colors {gap:5px}\n  #mev .mev-option {font-size:13px}\n  #mev [data-voice] {gap:6px;font-size:13px}\n  #mev [data-voice] small {font-size:11px}\n  #mev .mev-inner {height:min(314px,calc(100vh - var(--mev-player-bottom) - 66px))}\n}\n\n#mev .mev-pack {\n  display:flex;align-items:center;gap:6px;position:relative;\n  min-height:72px;border-bottom:1px solid var(--line)\n}\n#mev .mev-pack-title {flex:1;display:grid;gap:3px}\n#mev .mev-pack-title strong {font-size:14px;font-weight:550}\n#mev .mev-pack-title small,#mev .mev-library-note {font-size:12px;color:var(--dim)}\n#mev .mev-library-note {margin-top:12px;line-height:1.45}\n#mev .mev-pack button,#mev button[data-retry] {color:var(--accent);background:var(--tint);font-weight:500}\n#mev .mev-pack button[aria-pressed=true] {color:var(--dim);background:var(--well);opacity:1}\n#mev .mev-pack button.mev-danger {color:#be382b;background:transparent}\n#mev.dark .mev-pack button.mev-danger {color:#ffa394}\n#mev .mev-pack button:hover {background:var(--line)}\n#mev .mev-pack progress {position:absolute;bottom:1px;left:0;width:100%;height:4px;accent-color:var(--accent)}\n#mev button {transition:background-color 130ms ease, color 130ms ease}\n#mev button:not(:disabled):active svg {scale:.92}\n#mev svg {transition:scale 150ms ease}\n#mev [data-act=gear] svg {transition:transform 255ms cubic-bezier(.24,.86,.3,1),scale 150ms ease}\n@media (max-width:445px) {\n  #mev .mev-pack {flex-wrap:wrap;gap:3px;padding:5px 0}\n  #mev .mev-pack-title {display:flex;align-items:center;justify-content:space-between;flex-basis:100%}\n  #mev .mev-pack button {height:26px;font-size:12px}\n  #mev .mev-tabs button {padding:0;font-size:11px}\n}\n@media (prefers-reduced-motion:reduce) {\n  #mev,#mev *,#mev *:before { transition:none !important; animation:none !important }\n  #mev button:not(:disabled):active svg {scale:1}\n}\n';

  // src/main.js
  var paths = {
    launch: "M3 14v-2a9 9 0 0 1 18 0v2 M3 13h4v8H5a2 2 0 0 1-2-2z M21 13h-4v8h2a2 2 0 0 0 2-2z",
    prev: "M6 5v14 M18 5 8 12l10 7Z",
    next: "M18 5v14 M6 5l10 7-10 7Z",
    play: "M7 4v16l12-8Z",
    pause: "M6 5h3v14H6z M15 5h3v14h-3z",
    follow: "M3 8V4h4 M17 4h4v4 M3 16v4h4 M17 20h4v-4 M6 12h12",
    gear: "M9.4 4.1 10 2h4l.6 2.1 2.3 1.3 2.2-.5 2 3.5-1.6 1.7v3.8l1.6 1.7-2 3.5-2.2-.5-2.3 1.3L14 22h-4l-.6-2.1-2.3-1.3-2.2.5-2-3.5 1.6-1.7v-3.8L2.9 8.4l2-3.5 2.2.5z M15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0",
    close: "M6 6l12 12M6 18 18 6"
  };
  function icon(name2) {
    const fill = ["prev", "next", "play", "pause"].includes(name2) ? "currentColor" : "none";
    return `<svg viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name2]}"/></svg>`;
  }
  function button(action, content = icon(action)) {
    return `<button type="button" data-act="${action}">${content}</button>`;
  }
  function mount(view) {
    const style = document.createElement("style");
    style.textContent = panel_default;
    document.head.append(style);
    const root = document.createElement("div");
    root.id = "mev";
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", "MarkEdit Voice");
    root.innerHTML = `
    ${button("launch")}
    <div class="mev-row">
      ${button("prev")}
      ${button("toggle", icon("play"))}
      ${button("next")}
      <div class="mev-track">
        <div class="mev-caption"><span></span><small></small></div>
        <input type="range" min="0" step="1">
      </div>
      ${button("rate", "1\xD7")}
      ${button("follow")}
      ${button("gear")}
      ${button("close")}
    </div>`;
    document.body.append(root);
    const control = (action) => root.querySelector('[data-act="' + action + '"]');
    const caption = root.querySelector(".mev-caption span");
    const count = root.querySelector(".mev-caption small");
    const seek = root.querySelector("input[type=range]");
    const prefs = readPreferences();
    const t = (key) => translate(prefs.language, key);
    const parse = () => readMarkdown(view.state.doc.toString(), prefs);
    let following = prefs.follow;
    let position;
    let painting = false;
    let frame;
    let preparing = false;
    const player = new Player(window.speechSynthesis, render);
    player.engine = createEngine(import_markedit_api.MarkEdit);
    const settings = mountSettings(root, player, prefs, change, () => player.items.length);
    function redrawPreview(scroll) {
      cancelAnimationFrame(frame);
      clearPreview();
      if (!position || !painting && !scroll) return;
      frame = requestAnimationFrame(() => {
        if (!view.destroyed) highlightPreview(view, player.items, player.index, { paint: painting, scroll });
      });
    }
    function syncPosition(scroll) {
      redrawPreview(scroll);
      if (!view.destroyed) highlightEditor(view, position, { paint: painting, scroll });
    }
    function describe(action, key) {
      const b = control(action);
      b.title = t(key);
      b.setAttribute("aria-label", b.title);
    }
    function localize() {
      player.language = prefs.language;
      root.lang = prefs.language;
      for (const id of ["launch", "prev", "next", "close", "rate"]) describe(id, id);
      describe("gear", "settings");
      seek.setAttribute("aria-label", t("jump"));
      settings.localize();
    }
    function render() {
      const { items, index, state } = player;
      const playing = state === "playing";
      const open = state !== "idle";
      const item = playing || state === "paused" || state === "ready" ? items[index] : void 0;
      root.dataset.state = state;
      root.classList.toggle("open", open);
      root.querySelector(".mev-row").inert = !open;
      control("launch").inert = open;
      document.body.classList.toggle("mev-open", open);
      const paint = playing && prefs.highlight;
      if (position !== item || painting !== paint) {
        const moved = position !== item;
        position = item;
        painting = paint;
        syncPosition(!preparing && following && (moved || playing));
      }
      control("rate").textContent = player.rate + "\xD7";
      settings.update();
      if (!open) return;
      const label2 = state === "error" ? player.error : state === "ended" ? t("finished") : item?.text ?? t("noText");
      caption.textContent = label2;
      caption.title = label2;
      count.textContent = items.length ? index + 1 + " / " + items.length : "";
      seek.max = Math.max(1, items.length - 1);
      seek.disabled = items.length < 2;
      seek.value = index;
      seek.style.setProperty("--played", (items.length === 1 ? 100 : index / seek.max * 100) + "%");
      seek.setAttribute("aria-valuetext", count.textContent);
      control("prev").disabled = index <= 0;
      control("next").disabled = index >= items.length - 1;
      control("toggle").innerHTML = icon(playing ? "pause" : "play");
      describe("toggle", playing ? "pause" : state === "ended" ? "replay" : "play");
      control("follow").setAttribute("aria-pressed", String(following));
      describe("follow", following ? "suspend" : "refocus");
    }
    function configure() {
      player.rate = prefs.rate;
      player.voice = prefs.voice;
      player.english = prefs.english;
      document.documentElement.style.setProperty("--mev-rgb", palette[prefs.color][1]);
      localize();
    }
    function reparse() {
      if (player.state === "idle") return;
      const anchor = player.items[player.index]?.from ?? 0;
      const resume = player.state === "playing";
      const items = parse();
      const index = indexAt(items, anchor);
      prepare(items, index);
      if (resume && items.length && items[index].to > anchor) player.toggle();
      settings.updateCount();
    }
    function change(key, value, save = true) {
      if (prefs[key] === value) {
        if (key === "voice" || key === "english") player.endPreview();
        return;
      }
      prefs[key] = value;
      if (save) settings.storageWarning(!savePreferences(prefs));
      switch (key) {
        case "rate":
          player.setRate(value);
          break;
        case "voice":
        case "english":
          player.setVoice(value, key);
          break;
        case "language":
          localize();
          break;
        case "headings":
        case "quotes":
          reparse();
          break;
        case "follow":
          following = value;
          if (following && position) syncPosition(true);
          break;
        case "color":
          document.documentElement.style.setProperty("--mev-rgb", palette[value][1]);
          if (painting) syncPosition(false);
          break;
      }
      render();
    }
    window.addEventListener("storage", (e) => {
      if (e.key !== preferencesKey) return;
      const next = readPreferences();
      for (const key of Object.keys(next)) if (next[key] !== prefs[key]) change(key, next[key], false);
    });
    function start(items, index) {
      following = prefs.follow;
      player.load(items, index);
      player.toggle();
    }
    const actions = {
      launch: () => start(parse(), 0),
      toggle: () => {
        if (player.state === "idle") return actions.launch();
        if (player.state !== "playing") settings.show(false);
        player.toggle();
      },
      cursor: () => {
        const items = parse();
        start(items, indexAt(items, view.state.selection.main.from));
      },
      prev: () => player.go(player.index - 1),
      next: () => player.go(player.index + 1),
      rate: () => change("rate", rates[(rates.indexOf(player.rate) + 1) % rates.length]),
      close: () => {
        settings.show(false);
        player.stop();
      },
      gear: () => settings.toggle(),
      settings: (page) => {
        if (player.state === "idle") prepare(parse(), 0);
        settings.show(true, page);
      },
      follow: () => {
        following = !following;
        if (following && position) syncPosition(true);
        render();
      }
    };
    function prepare(items, index) {
      preparing = true;
      try {
        player.load(items, index);
      } finally {
        preparing = false;
      }
    }
    root.addEventListener("click", (e) => {
      const action = e.target.closest("button")?.dataset.act;
      if (action) actions[action]();
    });
    control("launch").addEventListener("contextmenu", (e) => {
      e.preventDefault();
      actions.settings("voice");
    });
    seek.addEventListener("input", () => {
      seek.style.setProperty("--played", seek.value / seek.max * 100 + "%");
      caption.textContent = player.items[Number(seek.value)]?.text ?? "";
      count.textContent = Number(seek.value) + 1 + " / " + player.items.length;
    });
    seek.addEventListener("change", () => player.go(Number(seek.value)));
    document.addEventListener("wheel", (e) => {
      if (following && position && !root.contains(e.target) && Math.abs(e.deltaY) > 0) {
        following = false;
        render();
      }
    }, { capture: true, passive: true });
    document.addEventListener("click", (e) => {
      if (!e.altKey || e.button !== 0 || root.contains(e.target)) return;
      const preview = e.target.closest(".markdown-body");
      if (!preview && !view.contentDOM.contains(e.target)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const items = parse();
      const pos = preview ? null : view.posAtCoords({ x: e.clientX, y: e.clientY });
      const index = preview ? previewIndex(e, view, items) : pos == null ? -1 : indexAt(items, pos);
      if (index >= 0) start(items, index);
    }, true);
    function observePreview() {
      observer.disconnect();
      observer.observe(document.body, { childList: true });
      const pane = document.querySelector(".markdown-body");
      if (pane) observer.observe(pane, { childList: true, attributes: true, attributeFilter: ["class"] });
      if (painting) redrawPreview(following);
    }
    const observer = new MutationObserver(observePreview);
    observePreview();
    const theme = () => root.classList.toggle("dark", view.state.facet(import_view2.EditorView.darkTheme));
    theme();
    import_markedit_api.MarkEdit.onEditorConfigChange(theme);
    window.addEventListener("pagehide", actions.close);
    configure();
    render();
    return { actions, player };
  }
  var current;
  import_markedit_api.MarkEdit.addExtension([voiceField, import_view2.EditorView.updateListener.of((update) => {
    if (!update.docChanged || !current || current.player.state === "idle") return;
    queueMicrotask(() => current.actions.close());
  })]);
  var menuLanguage = readPreferences().language;
  var title = (key) => translate(menuLanguage, key);
  import_markedit_api.MarkEdit.addMainMenuItem({
    title: "MarkEdit Voice",
    icon: "headphones",
    children: [
      { title: title("toggle"), key: "r", modifiers: ["Option", "Command"], action: () => current?.actions.toggle() },
      { title: title("cursor"), action: () => current?.actions.cursor() },
      { title: title("stop"), action: () => current?.actions.close() },
      { separator: true },
      { title: title("voiceLibrary"), icon: "waveform", action: () => current?.actions.settings("library") },
      { title: title("settings"), icon: "gearshape", action: () => current?.actions.settings("general") }
    ]
  });
  import_markedit_api.MarkEdit.onEditorReady((view) => {
    current = mount(view);
  });
})();
