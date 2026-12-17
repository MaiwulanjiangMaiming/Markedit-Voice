import { translate } from './i18n.js'

export function voiceId(v) {
  return v.voiceURI || v.lang + '/' + v.name
}

export function chineseVoices(voices) {
  const priority = ['Tingting', 'Meijia', 'Sinji']
  const order = v => priority.includes(v.name) ? priority.indexOf(v.name) : priority.length
  return voices.filter(v => v.localService && /^(zh|cmn|yue)(-|$)/i.test(v.lang))
    .sort((a, b) => order(a) - order(b))
}

export function englishVoices(voices) {
  return voices.filter(v => v.localService && /^en(-|$)/i.test(v.lang))
    .sort((a, b) => Number(b.name === 'Samantha') - Number(a.name === 'Samantha'))
}

// A cancelled WebKit utterance may still emit 'end' or 'error'. Only the active
// utterance can advance the queue. Do not enqueue the entire document.
export class Player {
  constructor(synth, render, makeUtterance = text => new SpeechSynthesisUtterance(text)) {
    this.synth = synth
    this.render = render
    this.makeUtterance = makeUtterance
    this.rate = 1
    this.voice = ''
    this.english = ''
    this.language = 'en'
    this.sample = ''
    this.sampleError = ''
    this.index = 0
    this.earliestStart = 0
    this.items = []
    this.state = 'idle'
    this.synth?.getVoices()
  }

  load(items, start = 0) {
    this.cancel()
    this.items = items
    this.index = Math.max(0, start)
    this.state = 'ready'
    this.render()
  }

  cancel() {
    clearTimeout(this.timer)
    this.sample = ''
    this.sampleError = ''
    this.releaseClip()
    if (this.current) {
      this.current = null
      // WebKit sometimes delivers the previous utterance's completion to
      // a replacement if speak() runs in the same turn as cancel().
      this.earliestStart = Date.now() + 120
      this.synth.cancel()
      if (this.synth.paused) this.synth.resume()
    }
  }

  releaseClip() {
    const clip = this.clip
    if (!clip) return
    this.clip = null
    clip.controller.abort()
    clip.audio.onended = clip.audio.onerror = null
    clip.audio.pause()
    if (clip.url?.startsWith('blob:')) URL.revokeObjectURL(clip.url)
    clip.audio.removeAttribute('src')
  }

  async playClip(id, text) {
    const clip = {controller:new AbortController(), audio:new Audio()}
    this.clip = clip
    const fail = () => {
      if (this.clip === clip) this.fail('packError')
    }
    clip.audio.onerror = fail
    clip.audio.onended = () => {
      if (this.clip !== clip) return
      this.releaseClip()
      this.advance()
    }
    try {
      const {url,speed} = await this.engine.audio(id,text,this.rate,!!this.sample,clip.controller.signal)
      if (this.clip !== clip) {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url)
        return
      }
      clip.url = url
      clip.audio.src = url
      clip.audio.playbackRate = speed
      if (this.state === 'playing' || this.sample) await clip.audio.play()
    } catch {
      // Pausing can interrupt play(), but a failed request has no clip to resume.
      if (this.state !== 'paused' || !clip.url) fail()
    }
  }

  stop() {
    this.cancel()
    this.items = []
    this.state = 'idle'
    this.render()
  }

  fail(code, detail = '') {
    const message = translate(this.language, code).replace('{detail}', detail)
    const previewing = !!this.sample
    this.cancel()
    if (previewing) {
      this.sampleError = message
      this.render()
      return
    }
    this.state = 'error'
    this.error = message
    this.render()
  }

  toggle() {
    if (this.state === 'playing') {
      this.state = 'paused'
      clearTimeout(this.timer)
      this.clip?.audio.pause()
      if (this.current) this.synth.pause()
      this.render()
    } else if (this.state === 'paused' && this.clip) {
      this.state = 'playing'
      const clip = this.clip
      if (clip.url) clip.audio.play().catch(() => {
        if (this.clip === clip && this.state === 'playing') this.fail('packError')
      })
      this.render()
    } else if (this.state === 'paused' && this.current) {
      this.state = 'playing'
      this.synth.resume()
      this.render()
    } else {
      this.go(this.state === 'ended' ? 0 : this.index, true)
    }
  }

  go(index, play = this.state === 'playing') {
    this.cancel()
    this.index = Math.max(0, Math.min(index, this.items.length - 1))
    if (!this.items.length) return this.fail('noText')
    this.state = play ? 'playing' : 'ready'
    this.render()
    if (play) this.speak()
  }

  setRate(rate) {
    this.rate = rate
    if (this.sample) return this.preview(this.sample)
    if (this.current || this.clip || this.state === 'playing') this.go(this.index)
    else this.render()
  }

  setVoice(id, key = 'voice') {
    this[key] = id
    if (this.sample) this.endPreview()
    if (this.items[this.index]?.lang === (key === 'english' ? 'en-US' : 'zh-CN') && (this.current || this.clip || this.state === 'playing')) {
      this.go(this.index)
    } else this.render()
  }

  // The sample shares WebKit's single speech queue, but never replaces the
  // document's cue. Returning to the document starts at the same sentence.
  preview(id) {
    this.cancel()
    if (this.state === 'playing' || this.state === 'paused') this.state = 'ready'
    this.sample = id
    this.render()
    this.speak()
  }

  endPreview() {
    if (!this.sample && !this.sampleError) return
    this.cancel()
    this.render()
  }

  advance() {
    if (this.sample) return this.endPreview()
    if (this.index + 1 === this.items.length) {
      this.state = 'ended'
      this.render()
    } else {
      this.index++
      this.render()
      if (this.state === 'playing') this.timer = setTimeout(() => this.speak(), 110)
    }
  }

  speak(retries = 16, retryUnstarted = true) {
    const wait = this.earliestStart - Date.now()
    if (wait > 0) {
      this.timer = setTimeout(() => this.speak(retries, retryUnstarted), wait)
      return
    }
    const item = this.items[this.index]
    const pack = this.sample || (item?.lang === 'zh-CN' ? this.voice : '')
    if (pack.startsWith('piper/')) {
      return this.playClip(pack, this.sample ? '这条街上有家奇怪的书店，只有下雨才开门。' : item.text)
    }
    if (!this.synth) return this.fail('unavailable')
    const voices = this.synth.getVoices().filter(v => v.localService)
    if (!voices.length && retries > 0) {
      this.timer = setTimeout(() => this.speak(retries - 1, retryUnstarted), 100)
      return
    }
    const chinese = chineseVoices(voices)
    const english = englishVoices(voices)
    const preview = this.sample && [...chinese,...english].find(v => voiceId(v) === this.sample)
    if (this.sample && !preview) return this.fail('lost')
    const {text, lang} = preview
      ? {text: preview.lang.startsWith('en') ? 'The little bookshop only opens on rainy days.' : '这条街上有家奇怪的书店，只有下雨才开门。', lang: preview.lang}
      : this.items[this.index]
    const zh = chinese.find(v => voiceId(v) === this.voice) ?? chinese[0]
    const en = english.find(v => voiceId(v) === this.english) ?? english[0]
    const voice = preview || (lang === 'zh-CN' ? zh : en ?? zh)
    if (!voice) return this.fail('download', lang)
    const u = this.makeUtterance(text)
    this.current = u
    u.voice = voice
    u.lang = voice.lang
    u.rate = this.rate
    let started = false
    u.onstart = () => { started = true }
    u.onerror = event => {
      if (this.current === u) this.fail('interrupted', event.error)
    }
    u.onend = () => {
      if (this.current !== u) return
      this.current = null
      if (!started) {
        if (!retryUnstarted) return this.fail('failed')
        if (this.sample || this.state === 'playing') this.timer = setTimeout(() => this.speak(0, false), 150)
        return
      }
      this.advance()
    }
    try {
      this.synth.speak(u)
    } catch {
      this.fail('failed')
    }
  }
}
