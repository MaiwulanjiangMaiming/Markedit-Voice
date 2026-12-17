import test from 'node:test'
import assert from 'node:assert/strict'
import { readMarkdown, indexAt } from '../src/markdown.js'

const list = source => readMarkdown(source).map(item => item.text)
test('keeps visible formatting and link labels, removes targets, titles and images', () => {
  assert.deepEqual(list('## **欢迎**\n\n请读[这个**链接**](https://example.org "标题")。\n\n![image](pic.jpg)\n\n这是`API`。'), ['欢迎', '请读这个链接。', '这是API。'])
})
test('omits YAML, fenced and indented code, tables, comments and reference definitions', () => {
  const doc = ['---','author: test','---','','~~~js','ignored','~~~','','    ignored','','| a | b |','| --- | --- |','| 1 | 2 |','','<!-- private -->','','[id]: https://example.com',''].join('\n')
  assert.deepEqual(list(doc), [])
  assert.deepEqual(list(doc+'\n[正文][id]。'), ['正文。'])
  assert.deepEqual(list('    code only'), [])
})
test('keeps ordinary text between horizontal rules', () => {
  assert.deepEqual(list('A\n\n---\n\nB\n\n---\n\nC'), ['A','B','C'])
})
test('separates headings, list entries and quotes without bullet markers', () => {
  assert.deepEqual(list('# 目标\n- [x] 已完成\n- [ ] 继续\n\n> 注意。\n> 下一句！'), ['目标','已完成','继续','注意。','下一句！'])
})
test('maps UTF-16 offsets even after metadata, emoji, repeated words and markup', () => {
  const doc = '---\r\ntitle: X\r\n---\r\n\r\n🌙 **晚安**。晚安。\n\nHello! Next.'
  const items = readMarkdown(doc)
  assert.deepEqual(items.map(x => doc.slice(x.from,x.to)), ['🌙 **晚安**。','晚安。','Hello!','Next.'])
  assert.deepEqual(items.map(x=>x.lang), ['zh-CN','zh-CN','en-US','en-US'])
  assert.equal(indexAt(items,doc.indexOf('**晚安')),0)
  assert.equal(indexAt(items,items[1].to),2)
  assert.equal(indexAt(items,doc.length),3)
  assert.equal(indexAt([],0),-1)
})
test('bounded sentences do not split surrogate pairs', () => {
  const source = '文'.repeat(219) + '🙂' + '字'.repeat(347)
  const items = list(source)
  assert.equal(items.join(''), source)
  assert.ok(items.every(s => s.length <= 221 && s.isWellFormed()))
})
test('ignores raw URLs, deleted text and unclosed fenced code', () => {
  assert.deepEqual(list('One https://example.com two.\n\n~~removed~~\n\n```js\nnot spoken'),['One two.'])
})
test('heading and block quote preferences filter whole blocks without shifting source offsets', () => {
  const doc = '# 开场\n\n> 引文。\n> 还是引文。\n\n正文。\n\n小结\n==='
  assert.deepEqual(readMarkdown(doc,{headings:false}).map(i=>i.text),['引文。','还是引文。','正文。'])
  assert.deepEqual(readMarkdown(doc,{quotes:false}).map(i=>i.text),['开场','正文。','小结'])
  const items = readMarkdown(doc,{quotes:false,headings:false})
  assert.equal(items.length,1)
  assert.equal(items[0].from,doc.indexOf('正文'))
})
