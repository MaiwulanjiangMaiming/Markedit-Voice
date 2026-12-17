import { packs, packID } from './engine.js'

export function mountLibrary(page, player, prefs, change, t, refreshVoices) {
  let state, pending, confirmKey, error, timer, visible = false
  let confirmationTimer
  page.innerHTML = `<div class="mev-packs"></div>
    <div class="mev-library-note" role="status"></div>
    <button type="button" data-retry hidden></button>`
  const list = page.querySelector('.mev-packs')
  const note = page.querySelector('.mev-library-note')
  const retry = page.querySelector('[data-retry]')
  for (const pack of packs) {
    const row = document.createElement('div')
    row.className = 'mev-pack'
    row.dataset.key = pack.key
    row.innerHTML = `<div class="mev-pack-title"><strong>${pack.name}</strong><small></small></div>
      <button type="button" data-op="listen"></button>
      <button type="button" data-op="use"></button>
      <button type="button" data-op="manage"></button>
      <progress max="100" hidden></progress>`
    list.append(row)
  }
  function render() {
    if (!visible) return
    for (const [i,pack] of packs.entries()) {
      const item = state?.[pack.key]
      const id = packID(pack.key)
      const row = list.children[i]
      const [listen,use,manage] = row.querySelectorAll('button')
      const progress = row.querySelector('progress')
      const getting = item?.progress != null
      const active = item?.installed && prefs.voice === id
      const confirm = confirmKey === pack.key
      row.querySelector('small').textContent = t('zh-CN') + ' · ' + (pack.bytes/1e6).toFixed(1) + ' MB'
      listen.textContent = t(player.sample === id ? 'stopSample' : 'preview')
      listen.setAttribute('aria-label',listen.textContent + ' ' + pack.name)
      use.hidden = !item?.installed
      use.textContent = t(confirm ? 'cancel' : active ? 'selected' : 'use')
      use.disabled = !confirm && (!!active || !!pending)
      use.setAttribute('aria-pressed',String(!confirm && !!active))
      manage.disabled = !!pending || !item || getting
      manage.classList.toggle('mev-danger',!!item?.installed)
      manage.textContent = getting ? item.progress + '%' : t(confirm ? 'confirm' :
        item?.installed ? 'remove' : item?.error ? 'retry' : 'install')
      progress.hidden = !getting
      if (getting) progress.value = item.progress
    }
    const failed = state && Object.values(state).some(v=>v.error)
    note.textContent = player.sampleError || t(error ? 'engineError' : confirmKey ? 'deleteNote'
      : player.sample ? 'listening' : failed ? 'installFailed' : !state ? 'checking' : 'packHint')
    retry.hidden = !error
    retry.textContent = t('retry')
  }
  async function run(op='status', key) {
    if (pending) return
    clearTimeout(timer)
    pending = op
    error = false
    render()
    try {
      state = await player.engine.call(op,key)
      if (op === 'remove' && prefs.voice === packID(key)) change('voice','')
      refreshVoices()
    } catch {
      error = true
      state = null
    } finally {
      pending = null
      render()
      if (visible && state && Object.values(state).some(v => v.progress != null)) {
        timer = setTimeout(()=>run(),800)
      }
    }
  }
  page.addEventListener('click', e => {
    const b = e.target.closest('button')
    if (!b) return
    if (b === retry) return run()
    const key = b.closest('[data-key]').dataset.key
    const id = packID(key)
    const confirmed = key === confirmKey
    confirmKey = null
    clearTimeout(confirmationTimer)
    if (b.dataset.op === 'listen') {
      if (player.sample === id) player.endPreview()
      else player.preview(id)
    } else if (b.dataset.op === 'use') {
      if (!confirmed) change('voice',id)
    } else if (!state[key].installed) {
      run('install',key)
    } else if (confirmed) {
      player.endPreview()
      run('remove',key)
    } else {
      confirmKey = key
      confirmationTimer = setTimeout(()=>{confirmKey=null;render()},6500)
    }
    render()
  })
  function show(value) {
    if (visible === value) return
    visible = value
    confirmKey = null
    clearTimeout(confirmationTimer)
    clearTimeout(timer)
    if (visible) run()
  }
  return {show,render}
}
