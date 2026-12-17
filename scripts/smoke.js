// Exercise the installed bundle inside MarkEdit, using only our demo document.
// Keep the real OS speech engine, attenuate this test's utterances only.
import { execFileSync } from 'node:child_process'
import { readFileSync, realpathSync } from 'node:fs'
import { readMarkdown } from '../src/markdown.js'

async function check(expected) {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
  const root = document.querySelector('#mev')
  const player = window.speechSynthesis
  if (root?.dataset.state !== 'idle' || player.speaking) return JSON.stringify({error:'Plugin missing or busy'})
  const original = player.speak
  const OriginalAudio = window.Audio
  const media = []
  window.Audio = function () {
    const clip = new OriginalAudio()
    clip.volume = 0.012
    clip.addEventListener('playing', () => media.push(clip))
    return clip
  }
  const button = id => root.querySelector('[data-act=' + id + ']')
  const hit = id => button(id).click()
  const seek = root.querySelector('input[type=range]')
  const q = selector => root.querySelector(selector)
  const select = (selector,value) => {
    const node = q(selector)
    node.value = value
    node.dispatchEvent(new Event('change',{bubbles:true}))
  }
  const tab = name => q('[data-tab='+name+']').click()
  const storageKey = 'app.markedit.voice.settings.v1'
  const originalPreferences = localStorage.getItem(storageKey)
  const restore = value => {
    if (value === null) localStorage.removeItem(storageKey)
    else localStorage.setItem(storageKey,value)
    window.dispatchEvent(new StorageEvent('storage',{key:storageKey}))
  }
  const jump = i => {
    seek.value = i
    seek.dispatchEvent(new Event('change'))
  }
  const pane = document.querySelector('.markdown-body')
  const originalRate = button('rate').textContent
  function resetRate(rate) {
    for (let i = 0; i < 6 && button('rate').textContent !== rate; i++) hit('rate')
  }
  const events = []
  const passed = []
  const assert = (cond, message) => {
    if (!cond) throw Error(message)
  }
  const assertClear = message => {
    assert(!document.querySelector('.mev-sentence'), message + ' (editor)')
    assert(!CSS.highlights?.has('markedit-voice'), message + ' (preview)')
  }
  const assertStatusSpace = message => {
    const rect = root.getBoundingClientRect()
    assert(rect.bottom <= innerHeight - 52 || rect.right <= innerWidth - 250, message)
    passed.push(message)
  }
  const until = async (predicate, message, timeout = 3200) => {
    const end = Date.now() + timeout
    while (!predicate()) {
      assert(Date.now() < end, message)
      await wait(35)
    }
    passed.push(message)
  }
  player.speak = function(u) {
    u.volume = 0.012
    for (const type of ['start','pause','resume','end','error']) {
      u.addEventListener(type, e => events.push([type, u.text, u.lang, u.rate, e.error]))
    }
    original.call(this, u)
  }
  try {
    restore(null)
    assertStatusSpace('headphones clear of Ln/Col')
    button('launch').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))
    await wait(350)
    assert(root.lang === 'en' && root.dataset.state === 'ready' && !player.speaking,'silent settings entry')
    assert(q('.mev-settings').offsetHeight > 120 && root.getBoundingClientRect().top >= 0, 'expanded layout')
    tab('general')
    select('[data-pref=language]', 'zh')
    assert(root.lang === 'zh' && q('[data-tab=voice]').textContent === '声音','switch to Chinese')
    assert(JSON.parse(localStorage.getItem(storageKey)).language === 'zh','save preferences')
    select('[data-pref=language]', 'en')
    tab('library')
    const pack = q('[data-key=medium]')
    await until(() => !pack.querySelector('[data-op=manage]').disabled, 'engine ready', 8500)
    if (!pack.querySelector('[data-op=use]').hidden) {
      pack.querySelector('[data-op=listen]').click()
      await until(() => media.length > 0, 'live Huayan Medium sample', 8000)
      assert(media[0].src.startsWith('blob:') && media[0].duration > 0, 'sample must use installed model')
      pack.querySelector('[data-op=use]').click()
      jump(2)
      hit('toggle')
      await until(() => media.length >= 2, 'offline document audio', 8000)
      hit('toggle')
      assert(media[1].paused,'pause offline clip')
      assertClear('pause offline')
      hit('toggle')
      await until(() => media.length > 2 && media[2] === media[1], 'resume same audio')
      hit('close')
      restore(null)
      await wait(390)
      button('launch').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))
      await wait(450)
    }
    tab('reading')
    q('[data-pref=highlight]').click()
    assert(q('[data-color]').disabled,'disable highlights')
    q('[data-pref=highlight]').click()
    q('[data-color=blue]').click()
    assert(q('[data-color=blue]').getAttribute('aria-pressed') === 'true','color setting')
    tab('content')
    jump(7)
    const text = q('.mev-caption span').textContent
    q('[data-pref=headings]').click()
    q('[data-pref=quotes]').click()
    assert(Number(seek.max) < expected.length - 1 && q('.mev-caption span').textContent === text,'keep cue after filtering')
    tab('voice')
    select('.mev-locale','voice')
    await until(() => !!q('[data-sample]'),'local voice list')
    const cue = seek.value
    q('[data-sample]').click()
    await until(() => events.some(e=>e[0]==='start' && e[1].startsWith('这条街')), 'local sample')
    assert(seek.value === cue, 'preview changed cue')
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}))
    await wait(350)
    assert(q('.mev-settings').offsetHeight === 0 && !player.speaking,'Escape stops preview')
    hit('gear')
    document.body.dispatchEvent(new Event('pointerdown',{bubbles:true}))
    assert(button('gear').getAttribute('aria-expanded') === 'false','click outside')
    hit('close')
    await wait(400)
    assertStatusSpace('collapse to headphones')
    restore(null)
    passed.push('language, storage, filters, colors, sample, close settings')
    hit('launch')
    resetRate('1×')
    await wait(470)
    assertStatusSpace('player clear of Ln/Col')
    const rect = root.getBoundingClientRect()
    assert(Math.abs(rect.x + rect.width / 2 - innerWidth / 2) < 1, 'player is centered')
    await until(() => events.some(e => e[0] === 'start' && e[1] === expected[1].text), 'auto advance', 6500)
    await wait(65)
    const oldHighlight = CSS.highlights?.get('markedit-voice')
    const oldCue = seek.value
    hit('toggle')
    assertClear('immediate pause cleanup')
    if (oldHighlight) assert(oldHighlight.size === 0, 'detached preview ranges')
    await until(() => player.paused, 'native pause')
    assertClear('paused cleanup')
    hit('toggle')
    await until(() => events.some(e => e[0] === 'resume'), 'native resume')
    await until(() => oldCue === seek.value && document.querySelector('.mev-sentence') &&
      (!pane || !CSS.highlights || CSS.highlights.has('markedit-voice')), 'resume at same sentence')
    jump(7)
    await until(() => events.some(e => e[0] === 'start' && e[1] === expected[7].text), 'jump to formatted text')
    hit('rate')
    await until(() => events.some(e => e[0] === 'start' && e[1] === expected[7].text && e[3] === 1.25), 'rate switch')
    jump(11)
    await until(() => events.some(e => e[0] === 'start' && e[2] === 'en-US'), 'English voice')
    hit('toggle')
    await until(() => player.paused, 'pause English')
    hit('prev')
    assert(Number(seek.value) === 10, 'previous')
    hit('next')
    assert(Number(seek.value) === 11, 'next')
    await wait(60)
    assertClear('no highlights during paused navigation')
    passed.push('previous / next')
    assert(Number(seek.max) === expected.length - 1, 'sentence count')
    // Inspect each range in playback mode without starting 47 overlapping
    // audio requests. Use real WebKit speech again for the final sentence.
    const speak = player.speak
    player.speak = () => {}
    hit('toggle')
    let previous
    for (const [i, item] of expected.entries()) {
      jump(i)
      if (previous) assert(previous.size === 0, 'old preview range ' + i)
      await wait(55)
      assert(root.querySelector('.mev-caption span').textContent === item.text, 'caption ' + i)
      const source = [...document.querySelectorAll('.mev-sentence')].map(el => el.textContent).join('')
      assert(source === editor.state.doc.sliceString(item.from, item.to), 'editor range ' + i + ' got ' + source)
      if (pane && CSS.highlights) {
        previous = CSS.highlights.get('markedit-voice')
        assert(previous.size === 1, 'only one preview range ' + i)
        const text = [...previous][0].toString()
        assert(text === item.text, 'preview range ' + i + ' got ' + text)
      }
    }
    player.speak = speak
    hit('toggle')
    jump(expected.length - 1)
    assertClear('pause after seek')
    passed.push(expected.length + ' ranges in ' + (pane ? 'source + preview' : 'source'))
    await wait(550)
    assert(editor.scrollDOM.scrollTop > 0 || editor.scrollDOM.clientHeight >= editor.scrollDOM.scrollHeight, 'editor scroll')
    if (pane && pane.clientHeight < pane.scrollHeight) {
      assert(pane.scrollTop > 0, 'preview scroll')
      const rect = pane.lastElementChild.getBoundingClientRect()
      assert(rect.bottom < root.getBoundingClientRect().top, 'last line hidden by controls ' + rect.bottom)
    }
    passed.push('scroll')
    document.dispatchEvent(new WheelEvent('wheel', {deltaY:100}))
    assert(button('follow').getAttribute('aria-pressed') === 'false', 'manual scroll')
    hit('follow')
    assert(button('follow').getAttribute('aria-pressed') === 'true', 'follow')
    passed.push('manual scroll / follow')
    hit('toggle')
    await until(() => root.dataset.state === 'ended', 'finish', 6500)
    assertClear('cleanup after finish')
    hit('toggle')
    await until(() => events.at(-1)?.[0] === 'start' && events.at(-1)?.[1] === expected[0].text, 'restart')
    resetRate(originalRate)
    hit('close')
    assertClear('cleanup on close')
    await wait(90)
    assertClear('no stale frame after close')
    passed.push('cleanup on pause, navigation, finish and close')
    return JSON.stringify({passed})
  } catch (err) {
    return JSON.stringify({passed, error:String(err), events})
  } finally {
    if (root.dataset.state !== 'idle') {
      if (root.dataset.state === 'playing') hit('toggle')
      resetRate(originalRate)
      hit('close')
    }
    player.speak = original
    window.Audio = OriginalAudio
    restore(originalPreferences)
    await wait(180)
    editor.scrollDOM.scrollTop = 0
    if (pane) pane.scrollTop = 0
  }
}
const file = realpathSync('Voice-Demo.md')
const expected = readMarkdown(readFileSync(file,'utf8'))
const js = 'return await (' + check.toString() + ')(' + JSON.stringify(expected) + ')'
const result = execFileSync('osascript', ['-', file, js], {encoding:'utf8', input:`
on run argv
  tell application "MarkEdit"
    set demo to document "Voice-Demo.md"
    set demoFile to (get file of demo) as alias
    if modified of demo or (POSIX path of demoFile) is not (item 1 of argv) then error "Open the unmodified demo"
    return evaluate demo JavaScript (item 2 of argv) callAsyncJavaScript true
  end tell
end run`})
console.log(result)
if (!JSON.parse(result).passed || JSON.parse(result).error) process.exitCode = 1
