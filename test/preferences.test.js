import test from 'node:test'
import assert from 'node:assert/strict'
import { preferences } from '../src/preferences.js'
import { translate } from '../src/i18n.js'

test('defaults to English and falls back safely on malformed settings',()=>{
  const defaults = preferences(null)
  assert.equal(defaults.language,'en')
  assert.equal(translate(defaults.language,'settings'),'Settings…')
  assert.deepEqual(preferences('incomplete'),defaults)
  assert.deepEqual(preferences('{"rate":12,"voice":false,"color":"__proto__","language":"xx"}'),defaults)
})

test('keeps supported preferences across reloads without storing document text',()=>{
  const prefs = {...preferences(null),rate:1.5,language:'zh',quotes:false,follow:false,voice:'Tingting',english:'Samantha'}
  assert.deepEqual(preferences(JSON.stringify({...prefs, text:'do not save'})),prefs)
  assert.equal(translate(prefs.language,'settings'),'设置…')
})
