import test from 'node:test'
import assert from 'node:assert/strict'
import { Player } from '../src/player.js'
import { readMarkdown } from '../src/markdown.js'

function fixture(t) {
  const requests = []
  const clips = []
  const Original = globalThis.Audio
  globalThis.Audio = class {
    constructor() { this.plays = 0; this.paused = true; clips.push(this) }
    play() { this.plays++; this.paused = false; return Promise.resolve() }
    pause() { this.paused = true }
    removeAttribute() {}
  }
  t.after(()=>{globalThis.Audio = Original})
  const p = new Player(undefined,()=>{})
  p.engine = {
    audio: (id,text,rate,sample,signal) => new Promise((resolve,reject)=>{
      requests.push({id,text,rate,sample,signal,resolve:()=>resolve({url:'data:audio/wav;base64,',speed:1}),reject})
    })
  }
  p.voice = 'piper/medium'
  p.load(readMarkdown('第一句。第二句。'))
  p.toggle()
  return {p,requests,clips}
}

test('Piper cancels outdated synthesis and never starts it after a seek', async t=>{
  const {p,requests,clips} = fixture(t)
  p.go(1)
  assert.equal(requests[0].signal.aborted,true)
  requests[0].resolve()
  requests[1].resolve()
  await Promise.resolve()
  assert.equal(clips[0].plays,0)
  assert.equal(clips[1].plays,1)
  assert.equal(requests[1].text,'第二句。')
  clips[1].onended()
  assert.equal(p.state,'ended')
  assert.equal(p.clip,null)
})

test('pause during synthesis holds the new clip, resume reuses it and stop releases it', async t=>{
  const {p,requests,clips} = fixture(t)
  p.toggle()
  requests[0].resolve()
  await Promise.resolve()
  assert.equal(clips[0].plays,0)
  p.toggle()
  assert.equal(clips[0].plays,1)
  p.toggle()
  assert.equal(clips[0].paused,true)
  p.toggle()
  assert.equal(clips[0].plays,2)
  p.stop()
  assert.equal(clips[0].paused,true)
  assert.equal(clips[0].onended,null)
  assert.equal(p.state,'idle')
})

test('Piper sample uses the requested pack without replacing the selected voice', async t=>{
  const {p,requests,clips} = fixture(t)
  p.preview('piper/x_low')
  assert.equal(requests[1].id,'piper/x_low')
  assert.equal(requests[1].sample,true)
  requests[1].resolve()
  await Promise.resolve()
  clips[1].onended()
  assert.equal(p.state,'ready')
  assert.equal(p.index,0)
  p.toggle()
  assert.equal(requests[2].id,'piper/medium')
  p.stop()
})

test('engine failure reports an actionable error and keeps the retry location',async t=>{
  const {p,requests} = fixture(t)
  p.go(1)
  requests[1].reject(Error('offline'))
  await Promise.resolve()
  assert.equal(p.state,'error')
  assert.match(p.error,/Library/)
  p.toggle()
  assert.equal(requests[2].text,'第二句。')
  p.stop()
})

test('a failed render during pause can be retried',async t=>{
  const {p,requests} = fixture(t)
  p.toggle()
  requests[0].reject(Error('failed'))
  await Promise.resolve()
  assert.equal(p.state,'error')
  p.toggle()
  assert.equal(requests.length,2)
  p.stop()
})
