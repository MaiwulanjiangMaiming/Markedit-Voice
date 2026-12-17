import { chineseVoices, englishVoices, voiceId } from './player.js'
import { rates, palette } from './preferences.js'
import { translate } from './i18n.js'
import { mountLibrary } from './library.js'

const names = { Tingting: '婷婷', Meijia: '美佳', Sinji: '善怡' }
const sections = ['voice', 'library', 'reading', 'content', 'general']
const label = key => `<span data-label="${key}"></span>`
const option = id => `<label class="mev-option">${label(id)}
  <input type="checkbox" data-pref="${id}" role="switch"></label>`

const markup = `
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
      ${sections.map(id => `<button type="button" role="tab" data-label="${id}" data-tab="${id}" id="mev-tab-${id}" aria-controls="mev-page-${id}"></button>`).join('')}
    </div>
    <div class="mev-page" id="mev-page-voice" role="tabpanel" aria-labelledby="mev-tab-voice">
      <div class="mev-voices" role="group"></div>
      <div class="mev-option">${label('speed')}<div class="mev-rates" role="group">
        ${rates.map(r => `<button type="button" data-rate="${r}">${r}×</button>`).join('')}
      </div></div>
      <div class="mev-note" role="status"></div>
    </div>
    <div class="mev-page" id="mev-page-library" role="tabpanel" aria-labelledby="mev-tab-library" hidden></div>
    <div class="mev-page" id="mev-page-reading" role="tabpanel" aria-labelledby="mev-tab-reading" hidden>
      ${option('highlight')}
      <div class="mev-option">${label('color')}<div class="mev-colors" role="group">
        ${Object.entries(palette).map(([id,[,rgb]]) =>
          `<button type="button" data-color="${id}" style="--swatch:${rgb}"></button>`).join('')}
      </div></div>
      ${option('follow')}
      <div class="mev-example">${label('example')}<p><mark></mark></p></div>
    </div>
    <div class="mev-page" id="mev-page-content" role="tabpanel" aria-labelledby="mev-tab-content" hidden>
      ${option('headings')}
      ${option('quotes')}
      <div class="mev-example"><span class="mev-summary"></span>
        <p data-example="headings"></p><p class="mev-excerpt"></p><p data-example="quotes"></p>
      </div>
    </div>
    <div class="mev-page" id="mev-page-general" role="tabpanel" aria-labelledby="mev-tab-general" hidden>
      <label class="mev-option">${label('language')}
        <select data-pref="language"><option value="en">English</option><option value="zh">简体中文</option></select>
      </label>
      <div class="mev-example" data-label="languageHelp"></div>
    </div>
    <div class="mev-warning" role="alert" data-label="storage" hidden></div>
  </div></div>`

export function mountSettings(root, player, prefs, change, count) {
  const gear = root.querySelector('[data-act="gear"]')
  const panel = document.createElement('div')
  panel.className = 'mev-settings'
  panel.id = 'mev-settings'
  panel.inert = true
  panel.innerHTML = markup
  root.querySelector('.mev-row').before(panel)
  gear.setAttribute('aria-controls', panel.id)
  gear.setAttribute('aria-expanded','false')
  const get = selector => panel.querySelector(selector)
  const all = selector => [...panel.querySelectorAll(selector)]
  const list = get('.mev-voices')
  const locale = get('.mev-locale')
  const t = key => translate(prefs.language, key)
  locale.value = prefs.language === 'en' ? 'english' : 'voice'
  let voices = []
  let tab = 'voice'
  let retry
  let opened = false
  const library = mountLibrary(get('#mev-page-library'),player,prefs,change,t,refreshVoices)

  function localize() {
    const zh = prefs.language === 'zh'
    for (const node of all('[data-label]')) node.textContent = t(node.dataset.label)
    get('.mev-tabs').setAttribute('aria-label', t('title'))
    locale.setAttribute('aria-label', t('voice'))
    get('.mev-rates').setAttribute('aria-label',t('speed'))
    get('.mev-colors').setAttribute('aria-label',t('color'))
    for (const b of all('[data-color]')) {
      b.title = t(b.dataset.color)
      b.setAttribute('aria-label',b.title)
    }
    get('mark').textContent = zh ? '这条街上有家奇怪的书店，只有下雨才开门。' : 'The little bookshop only opens on rainy days.'
    get('[data-example=headings]').textContent = zh ? '雨天书店' : 'The Rainy Day Bookshop'
    get('.mev-excerpt').textContent = zh ? '这条街上有家奇怪的书店……' : 'There was a little bookshop on this street…'
    get('[data-example=quotes]').textContent = zh ? '“请问，还有伞卖吗？”' : '“Do you have any umbrellas left?”'
    refreshVoices()
    updateCount()
  }
  function selectTab(id) {
    if (tab !== id) player.endPreview()
    tab = id
    get('.mev-tabs').style.setProperty('--tab',sections.indexOf(id))
    library.show(opened && id === 'library')
    for (const b of all('[data-tab]')) {
      const active = b.dataset.tab === tab
      b.setAttribute('aria-selected', String(active))
      b.tabIndex = active ? 0 : -1
      get('#mev-page-' + b.dataset.tab).hidden = !active
    }
    locale.hidden = id !== 'voice'
    get('.mev-inner').scrollTop = 0
    updateCount()
  }
  function updateCount() {
    if (opened && tab === 'content') get('.mev-summary').textContent = t('count').replace('{n}',count())
  }
  function update() {
    if (!opened) return
    library.render()
    const choice = prefs[locale.value]
    const chosen = voices.find(v => voiceId(v) === choice) || voices[0]
    for (const b of list.querySelectorAll('[data-voice]')) {
      b.setAttribute('aria-pressed', String(!!chosen && b.dataset.voice === voiceId(chosen)))
    }
    for (const b of list.querySelectorAll('[data-sample]')) {
      b.textContent = t(b.dataset.sample === player.sample ? 'stopSample' : 'preview')
      b.setAttribute('aria-label', b.textContent + ' ' + b.dataset.name)
    }
    for (const b of all('[data-rate]')) b.setAttribute('aria-pressed', String(Number(b.dataset.rate) === prefs.rate))
    for (const el of all('input[data-pref]')) el.checked = prefs[el.dataset.pref]
    get('[data-pref=language]').value = prefs.language
    for (const el of all('[data-example]')) el.classList.toggle('mev-skip',!prefs[el.dataset.example])
    for (const b of all('[data-color]')) {
      const on = prefs.color === b.dataset.color
      b.textContent = on ? '✓' : ''
      b.setAttribute('aria-pressed', String(on))
      b.disabled = !prefs.highlight
    }
    get('mark').classList.toggle('mev-unlit', !prefs.highlight)
    get('.mev-note').textContent = player.sampleError || t(player.sample ? 'listening'
      : !chosen ? 'noVoices' : choice && choice !== voiceId(chosen) ? 'missing' : 'installed')
  }
  function refreshVoices() {
    if (!opened) return
    const chinese = locale.value === 'voice'
    const available = window.speechSynthesis?.getVoices() ?? []
    voices = chinese ? [...chineseVoices(available),...player.engine.installed()] : englishVoices(available)
    list.setAttribute('aria-label', t(chinese ? 'chinese' : 'english'))
    list.replaceChildren()
    for (const voice of voices) {
      const row = document.createElement('div')
      const id = voiceId(voice)
      const name = prefs.language === 'zh' ? names[voice.name] || voice.name : voice.name
      row.className = 'mev-voice'
      row.innerHTML = '<button type="button"><span></span><small></small></button><button type="button"></button>'
      const [pick, sample] = row.children
      pick.dataset.voice = id
      pick.querySelector('span').textContent = name
      pick.querySelector('small').textContent = voice.engine || t(voice.lang)
      pick.title = voice.name + ' · ' + voice.lang
      sample.dataset.sample = id
      sample.dataset.name = name
      list.append(row)
    }
    update()
    const selected = list.querySelector('[aria-pressed=true]')
    if (selected) list.scrollTop = selected.offsetTop
  }
  function show(value, page) {
    if (value && page) selectTab(page)
    if (value === opened) return
    opened = value
    gear.setAttribute('aria-expanded',String(opened))
    root.classList.toggle('mev-expanded',opened)
    panel.inert = !opened
    clearTimeout(retry)
    if (opened) {
      selectTab(tab)
      refreshVoices()
      player.engine.inspect().then(refreshVoices,()=>{})
      if (!voices.length) retry = setTimeout(refreshVoices, 800)
    } else {
      library.show(false)
      player.endPreview()
    }
  }
  panel.addEventListener('click', e => {
    const b = e.target.closest('button')
    if (!b) return
    const data = b.dataset
    if (b.hasAttribute('data-done')) { show(false); gear.focus({preventScroll:true}) }
    else if (data.tab) selectTab(data.tab)
    else if (data.sample) {
      if (data.sample === player.sample) player.endPreview()
      else player.preview(data.sample)
    } else if (data.voice) change(locale.value,data.voice)
    else if (data.rate) change('rate',Number(data.rate))
    else if (data.color) change('color',data.color)
  })
  panel.addEventListener('change', e => {
    const el = e.target
    if (el === locale) { player.endPreview(); refreshVoices() }
    else if (el.dataset.pref) change(el.dataset.pref, el.type === 'checkbox' ? el.checked : el.value)
  })
  document.addEventListener('pointerdown', e => {
    if (opened && !root.contains(e.target)) show(false)
  }, true)
  document.addEventListener('keydown', e => {
    if (!opened) return
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopImmediatePropagation()
      show(false)
      gear.focus({preventScroll:true})
    } else if (e.target.closest?.('#mev [data-tab]') && ['ArrowRight','ArrowLeft'].includes(e.key)) {
      e.preventDefault()
      e.stopImmediatePropagation()
      selectTab(sections[(sections.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : -1) + sections.length) % sections.length])
      get('[data-tab="' + tab + '"]').focus({preventScroll:true})
    }
  }, true)
  window.speechSynthesis?.addEventListener('voiceschanged', refreshVoices)
  window.addEventListener('focus',refreshVoices)
  localize()
  return { show, update, updateCount, localize, toggle: () => show(!opened),
    storageWarning: failed => { get('.mev-warning').hidden = !failed } }
}
