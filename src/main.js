import { MarkEdit } from 'markedit-api'
import { EditorView } from '@codemirror/view'
import { readMarkdown, indexAt } from './markdown.js'
import { Player } from './player.js'
import { createEngine } from './engine.js'
import { clearPreview, highlightEditor, highlightPreview, previewIndex, voiceField } from './highlight.js'
import { readPreferences, savePreferences, preferencesKey, palette, rates } from './preferences.js'
import { mountSettings } from './settings.js'
import { translate } from './i18n.js'
import css from './panel.css'

const paths = {
  launch: 'M3 14v-2a9 9 0 0 1 18 0v2 M3 13h4v8H5a2 2 0 0 1-2-2z M21 13h-4v8h2a2 2 0 0 0 2-2z',
  prev: 'M6 5v14 M18 5 8 12l10 7Z',
  next: 'M18 5v14 M6 5l10 7-10 7Z',
  play: 'M7 4v16l12-8Z',
  pause: 'M6 5h3v14H6z M15 5h3v14h-3z',
  follow: 'M3 8V4h4 M17 4h4v4 M3 16v4h4 M17 20h4v-4 M6 12h12',
  gear: 'M9.4 4.1 10 2h4l.6 2.1 2.3 1.3 2.2-.5 2 3.5-1.6 1.7v3.8l1.6 1.7-2 3.5-2.2-.5-2.3 1.3L14 22h-4l-.6-2.1-2.3-1.3-2.2.5-2-3.5 1.6-1.7v-3.8L2.9 8.4l2-3.5 2.2.5z M15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0',
  close: 'M6 6l12 12M6 18 18 6'
}
function icon(name) {
  const fill = ['prev','next','play','pause'].includes(name) ? 'currentColor' : 'none'
  return `<svg viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="2"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
function button(action, content = icon(action)) {
  return `<button type="button" data-act="${action}">${content}</button>`
}

function mount(view) {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  const root = document.createElement('div')
  root.id = 'mev'
  root.setAttribute('role', 'group')
  root.setAttribute('aria-label', 'MarkEdit Voice')
  root.innerHTML = `
    ${button('launch')}
    <div class="mev-row">
      ${button('prev')}
      ${button('toggle',icon('play'))}
      ${button('next')}
      <div class="mev-track">
        <div class="mev-caption"><span></span><small></small></div>
        <input type="range" min="0" step="1">
      </div>
      ${button('rate','1×')}
      ${button('follow')}
      ${button('gear')}
      ${button('close')}
    </div>`
  document.body.append(root)
  const control = action => root.querySelector('[data-act="' + action + '"]')
  const caption = root.querySelector('.mev-caption span')
  const count = root.querySelector('.mev-caption small')
  const seek = root.querySelector('input[type=range]')
  const prefs = readPreferences()
  const t = key => translate(prefs.language,key)
  const parse = () => readMarkdown(view.state.doc.toString(),prefs)
  let following = prefs.follow
  let position
  let painting = false
  let frame
  let preparing = false
  const player = new Player(window.speechSynthesis,render)
  player.engine = createEngine(MarkEdit)
  const settings = mountSettings(root, player, prefs, change, () => player.items.length)

  function redrawPreview(scroll) {
    cancelAnimationFrame(frame)
    clearPreview()
    if (!position || (!painting && !scroll)) return
    frame = requestAnimationFrame(() => {
      if (!view.destroyed) highlightPreview(view, player.items, player.index, { paint: painting, scroll })
    })
  }
  function syncPosition(scroll) {
    redrawPreview(scroll)
    if (!view.destroyed) highlightEditor(view, position, { paint: painting, scroll })
  }
  function describe(action,key) {
    const b = control(action)
    b.title = t(key)
    b.setAttribute('aria-label', b.title)
  }
  function localize() {
    player.language = prefs.language
    root.lang = prefs.language
    for (const id of ['launch','prev','next','close','rate']) describe(id,id)
    describe('gear','settings')
    seek.setAttribute('aria-label',t('jump'))
    settings.localize()
  }
  function render() {
    const {items, index, state} = player
    const playing = state === 'playing'
    const open = state !== 'idle'
    const item = playing || state === 'paused' || state === 'ready' ? items[index] : undefined
    root.dataset.state = state
    root.classList.toggle('open', open)
    root.querySelector('.mev-row').inert = !open
    control('launch').inert = open
    document.body.classList.toggle('mev-open', open)
    const paint = playing && prefs.highlight
    if (position !== item || painting !== paint) {
      const moved = position !== item
      position = item
      painting = paint
      syncPosition(!preparing && following && (moved || playing))
    }
    control('rate').textContent = player.rate + '×'
    settings.update()
    if (!open) return
    const label = state === 'error' ? player.error : state === 'ended' ? t('finished') : item?.text ?? t('noText')
    caption.textContent = label
    caption.title = label
    count.textContent = items.length ? (index + 1) + ' / ' + items.length : ''
    seek.max = Math.max(1, items.length - 1)
    seek.disabled = items.length < 2
    seek.value = index
    seek.style.setProperty('--played', (items.length === 1 ? 100 : index / seek.max * 100) + '%')
    seek.setAttribute('aria-valuetext', count.textContent)
    control('prev').disabled = index <= 0
    control('next').disabled = index >= items.length - 1
    control('toggle').innerHTML = icon(playing ? 'pause' : 'play')
    describe('toggle',playing ? 'pause' : state === 'ended' ? 'replay' : 'play')
    control('follow').setAttribute('aria-pressed', String(following))
    describe('follow',following ? 'suspend' : 'refocus')
  }

  function configure() {
    player.rate = prefs.rate
    player.voice = prefs.voice
    player.english = prefs.english
    document.documentElement.style.setProperty('--mev-rgb',palette[prefs.color][1])
    localize()
  }
  // Rebuild the queue only when its contents change. Map the previous cue by
  // source offset so filtering titles doesn't change where a paragraph starts.
  function reparse() {
    if (player.state === 'idle') return
    const anchor = player.items[player.index]?.from ?? 0
    const resume = player.state === 'playing'
    const items = parse()
    const index = indexAt(items, anchor)
    prepare(items,index)
    if (resume && items.length && items[index].to > anchor) player.toggle()
    settings.updateCount()
  }
  function change(key,value,save=true) {
    if (prefs[key] === value) {
      if (key === 'voice' || key === 'english') player.endPreview()
      return
    }
    prefs[key] = value
    if (save) settings.storageWarning(!savePreferences(prefs))
    switch (key) {
      case 'rate': player.setRate(value); break
      case 'voice':
      case 'english': player.setVoice(value,key); break
      case 'language': localize(); break
      case 'headings':
      case 'quotes': reparse(); break
      case 'follow':
        following = value
        if (following && position) syncPosition(true)
        break
      case 'color':
        document.documentElement.style.setProperty('--mev-rgb',palette[value][1])
        if (painting) syncPosition(false)
        break
    }
    render()
  }
  window.addEventListener('storage', e => {
    if (e.key !== preferencesKey) return
    const next = readPreferences()
    for (const key of Object.keys(next)) if (next[key] !== prefs[key]) change(key,next[key],false)
  })
  function start(items,index) {
    following = prefs.follow
    player.load(items,index)
    player.toggle()
  }
  const actions = {
    launch: () => start(parse(), 0),
    toggle: () => {
      if (player.state === 'idle') return actions.launch()
      if (player.state !== 'playing') settings.show(false)
      player.toggle()
    },
    cursor: () => {
      const items = parse()
      start(items, indexAt(items, view.state.selection.main.from))
    },
    prev: () => player.go(player.index - 1),
    next: () => player.go(player.index + 1),
    rate: () => change('rate',rates[(rates.indexOf(player.rate) + 1) % rates.length]),
    close: () => { settings.show(false); player.stop() },
    gear: () => settings.toggle(),
    settings: page => {
      if (player.state === 'idle') prepare(parse(),0)
      settings.show(true,page)
    },
    follow: () => {
      following = !following
      if (following && position) syncPosition(true)
      render()
    }
  }
  function prepare(items,index) {
    preparing = true
    try { player.load(items,index) } finally { preparing = false }
  }
  root.addEventListener('click', e => {
    const action = e.target.closest('button')?.dataset.act
    if (action) actions[action]()
  })
  control('launch').addEventListener('contextmenu', e => {
    e.preventDefault()
    actions.settings('voice')
  })
  seek.addEventListener('input', () => {
    seek.style.setProperty('--played', (seek.value / seek.max * 100) + '%')
    caption.textContent = player.items[Number(seek.value)]?.text ?? ''
    count.textContent = (Number(seek.value) + 1) + ' / ' + player.items.length
  })
  seek.addEventListener('change', () => player.go(Number(seek.value)))
  document.addEventListener('wheel', e => {
    if (following && position && !root.contains(e.target) && Math.abs(e.deltaY) > 0) {
      following = false
      render()
    }
  }, {capture:true, passive:true})
  document.addEventListener('click', e => {
    if (!e.altKey || e.button !== 0 || root.contains(e.target)) return
    const preview = e.target.closest('.markdown-body')
    if (!preview && !view.contentDOM.contains(e.target)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    const items = parse()
    const pos = preview ? null : view.posAtCoords({x:e.clientX, y:e.clientY})
    const index = preview ? previewIndex(e, view, items) : pos == null ? -1 : indexAt(items, pos)
    if (index >= 0) start(items, index)
  }, true)

  function observePreview() {
    observer.disconnect()
    observer.observe(document.body, {childList:true})
    const pane = document.querySelector('.markdown-body')
    if (pane) observer.observe(pane, {childList:true, attributes:true, attributeFilter:['class']})
    if (painting) redrawPreview(following)
  }
  const observer = new MutationObserver(observePreview)
  observePreview()
  const theme = () => root.classList.toggle('dark', view.state.facet(EditorView.darkTheme))
  theme()
  MarkEdit.onEditorConfigChange(theme)
  window.addEventListener('pagehide',actions.close)
  configure()
  render()
  return { actions, player }
}

let current
MarkEdit.addExtension([voiceField, EditorView.updateListener.of(update => {
  if (!update.docChanged || !current || current.player.state === 'idle') return
  queueMicrotask(() => current.actions.close())
})])
const menuLanguage = readPreferences().language
const title = key => translate(menuLanguage,key)
MarkEdit.addMainMenuItem({
  title: 'MarkEdit Voice', icon: 'headphones', children: [
    {title:title('toggle'), key:'r', modifiers:['Option','Command'], action: () => current?.actions.toggle()},
    {title:title('cursor'), action: () => current?.actions.cursor()},
    {title:title('stop'), action: () => current?.actions.close()},
    {separator:true},
    {title:title('voiceLibrary'), icon:'waveform', action: () => current?.actions.settings('library')},
    {title:title('settings'), icon:'gearshape', action: () => current?.actions.settings('general')}
  ]
})
MarkEdit.onEditorReady(view => { current = mount(view) })
