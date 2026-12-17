import mediumSample from '../samples/Huayan-medium.mp3'
import smallSample from '../samples/Huayan-x-low.mp3'

export const packs = [
  {key:'medium', name:'Huayan Medium', bytes:63201294, sample:mediumSample},
  {key:'x_low', name:'Huayan X-Low', bytes:20628813, sample:smallSample}
]
export const packID = key => 'piper/' + key
const sleep = ms => new Promise(r => setTimeout(r,ms))

// The updater and synthesizer run in a user-local helper. Its port and random
// session token are private to the macOS account and change at each launch.
export function createEngine(host) {
  const library = host.getDirectoryPath('library').replace(/\/$/,'')
  const dir = library.replace(/\/Containers\/app\.cyan\.markedit\/Data\/Library$/,'') +
    '/Application Support/MarkEdit Voice'
  let connecting
  let ready = new Set()

  async function inspect() {
    const found = await Promise.all(packs.map(async pack => {
      const base = dir + '/models/' + pack.key + '/' + pack.key + '.onnx'
      const file = await host.getFileInfo(base)
      if (file?.fileSize === pack.bytes && await host.getFileInfo(base+'.json')) return pack.key
    }))
    ready = new Set(found.filter(Boolean))
  }
  function installed() {
    return packs.filter(p => ready.has(p.key)).map(p => ({
      name:p.name, voiceURI:packID(p.key), lang:'zh-CN', localService:true, engine:'Piper'
    }))
  }
  async function request(session, op, body, timeout, signal) {
    const ctl = new AbortController()
    const abort = () => ctl.abort()
    const timer = setTimeout(abort,timeout)
    signal?.addEventListener('abort',abort)
    try {
      const res = await fetch('http://127.0.0.1:' + session.port + '/' + op, {
        method:'POST', credentials:'omit', cache:'no-store', redirect:'error', signal:ctl.signal,
        headers:{'Content-Type':'application/json', 'X-MEV':session.token},
        body:JSON.stringify(body),
      })
      if (!res.ok) throw Error(String(res.status))
      if (op === 'speak') return await res.blob()
      const result = await res.json()
      ready = new Set(packs.filter(p => result[p.key]?.installed).map(p => p.key))
      return result
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort',abort)
    }
  }
  async function probe() {
    try {
      const session = JSON.parse(await host.getFileContent(dir+'/session.json'))
      if (!Number.isInteger(session.port) || !/^[a-f0-9]{64}$/.test(session.token)) return
      const status = await request(session,'status',{},2500)
      return {session,status}
    } catch { /* First start or the previous idle session expired. */ }
  }
  async function connect() {
    const existing = await probe()
    if (existing) return existing
    const path = dir+'/MarkEdit Voice Engine.app'
    if (!await host.getFileInfo(path) || !await host.openFile(path)) throw Error('Engine unavailable')
    for (let i=0;i<30;i++) {
      await sleep(120)
      const result = await probe()
      if (result) return result
    }
    throw Error('Engine timeout')
  }
  async function call(op,key,extra={},signal) {
    connecting ??= connect().finally(() => { connecting = null })
    const {session,status} = await connecting
    if (signal?.aborted) throw Error('Cancelled')
    if (op === 'status') return status
    return request(session,op,{key,...extra},30000,signal)
  }
  async function audio(id,text,rate,sample,signal) {
    const pack = packs.find(p => packID(p.key) === id)
    // A short bundled sample lets the user compare voices before installing.
    if (sample && !ready.has(pack.key)) return {url:pack.sample,speed:rate}
    const blob = await call('speak',pack.key,{text,rate},signal)
    if (signal.aborted) throw Error('Cancelled')
    return {url:URL.createObjectURL(blob),speed:1}
  }
  return {inspect, installed, call, audio}
}
