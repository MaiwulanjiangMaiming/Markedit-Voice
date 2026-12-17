import test from 'node:test'
import assert from 'node:assert/strict'
import { Player } from '../src/player.js'
import { readMarkdown } from '../src/markdown.js'

function setup(t) {
  t.mock.timers.enable({apis:['Date','setTimeout'],now:1000})
  const spoken = []
  const synth = {
    getVoices: () => [
      {name:'Web', lang:'zh-CN', localService:false},
      {name:'Tingting', lang:'zh-CN', localService:true},
      {name:'Samantha', lang:'en-US', localService:true}
    ],
    speak(u) {spoken.push(u)},
    cancel() {},
    pause() {this.paused = true},
    resume() {this.paused = false}
  }
  const p = new Player(synth, () => {}, text => ({text}))
  p.load(readMarkdown('你好。Hello!'))
  p.toggle()
  return {p,synth,spoken,tick:ms=>t.mock.timers.tick(ms)}
}
test('local voices, pause, resume, advance and restart', t => {
  const {p,synth,spoken,tick} = setup(t)
  const first = spoken[0]
  assert.equal(first.voice.name, 'Tingting')
  first.onstart()
  p.toggle()
  assert.equal(synth.paused,true)
  p.toggle()
  assert.equal(synth.paused,false)
  assert.equal(spoken.length,1)
  first.onend()
  tick(120)
  assert.equal(spoken[1].voice.name,'Samantha')
  spoken[1].onstart()
  spoken[1].onend()
  assert.equal(p.state,'ended')
  p.toggle()
  assert.equal(spoken[2].text,first.text)
})
test('late completion on cancel cannot advance a replacement', t => {
  const {p,spoken,tick} = setup(t)
  spoken[0].onstart()
  p.go(1)
  p.go(0)
  p.setRate(1.5)
  spoken[0].onend()
  spoken[0].onerror({error:'canceled'})
  tick(130)
  assert.equal(spoken.length,2)
  assert.equal(spoken[1].rate,1.5)
  assert.equal(p.index,0)
  spoken[1].onend()
  tick(160)
  assert.equal(spoken[2].text,spoken[1].text)
  assert.equal(p.index,0)
})
test('stop blocks queued speech in the gap between sentences', t => {
  const {p,spoken,tick} = setup(t)
  spoken[0].onstart()
  spoken[0].onend()
  p.stop()
  tick(400)
  assert.equal(spoken.length,1)
  assert.equal(p.state,'idle')
})
test('no body text and no local voice produce recoverable errors', t => {
  const {p,synth,spoken,tick} = setup(t)
  p.load([])
  p.toggle()
  assert.equal(p.state,'error')
  assert.match(p.error,/readable text/)
  synth.getVoices = () => [{name:'Web',lang:'zh-CN',localService:false}]
  p.load(readMarkdown('内容。'))
  p.toggle()
  for (let i = 0; i < 20; i++) tick(100)
  assert.equal(p.state,'error')
  assert.match(p.error,/local voice/)
  assert.equal(spoken.length,1)
})

test('voice preview keeps the cue and never substitutes its voice for the document', t => {
  const {p,synth,spoken,tick} = setup(t)
  const old = spoken[0]
  const normal = synth.getVoices()
  synth.getVoices = () => normal.concat({name:'Sinji',lang:'yue-HK',voiceURI:'cantonese',localService:true})
  p.preview('cantonese')
  tick(125)
  old.onend()
  const sample = spoken[1]
  assert.equal(sample.lang,'yue-HK')
  sample.onstart()
  sample.onend()
  assert.equal(p.state,'ready')
  assert.equal(p.index,0)
  assert.equal(p.sample,'')
  p.toggle()
  assert.equal(spoken[2].voice.name,'Tingting')
  assert.equal(spoken[2].text,old.text)
})

test('English and Chinese voice choices are independent of interface language', t => {
  const {p,synth,spoken,tick} = setup(t)
  const normal = synth.getVoices()
  synth.getVoices = () => normal.concat(
    {name:'Meijia',lang:'zh-TW',localService:true,voiceURI:'taiwan'},
    {name:'Karen',lang:'en-AU',localService:true,voiceURI:'australia'})
  p.language = 'zh'
  p.setVoice('australia','english')
  assert.equal(spoken.length,1)
  p.setVoice('taiwan')
  tick(125)
  assert.equal(spoken.at(-1).lang,'zh-TW')
  p.go(1)
  tick(125)
  assert.equal(spoken.at(-1).lang,'en-AU')
  p.preview('unavailable')
  tick(125)
  assert.match(p.sampleError,/不可用/)
  assert.equal(p.index,1)
  assert.equal(p.state,'ready')
})

test('stopping a delayed sample cancels all callbacks and leaves no speech',t=>{
  const {p,spoken,tick} = setup(t)
  p.preview('zh-CN/Tingting')
  p.endPreview()
  tick(2000)
  assert.equal(spoken.length,1)
  assert.equal(p.sample,'')
})
