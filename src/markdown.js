import { parser, GFM } from '@lezer/markdown'

const markdown = parser.configure(GFM)
const sentences = new Intl.Segmenter('zh', { granularity: 'sentence' })
const skip = new Set([
  'FencedCode', 'CodeBlock', 'Table', 'LinkReference', 'HTMLBlock', 'CommentBlock',
  'ProcessingInstructionBlock', 'HorizontalRule', 'Image', 'URL', 'Autolink', 'HTMLTag',
  'Comment', 'LinkLabel', 'LinkTitle', 'Strikethrough', 'TaskMarker', 'HardBreak',
  'HeaderMark', 'QuoteMark', 'ListMark', 'CodeMark', 'LinkMark', 'EmphasisMark',
])
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

// Build a spoken string and retain both ends of each UTF-16 unit in the original file.
// CodeMirror offsets and Intl.Segmenter indices use the same unit, even for emoji.
export function readMarkdown(source, { headings = true, quotes = true } = {}) {
  const start = source.match(/^\uFEFF?---[ \t]*\r?\n(?:[^\n]*\n)*?(?:---|\.\.\.)[ \t]*(?=\r?\n|$)/)?.[0]
  const offset = start?.length ?? 0
  const doc = source.slice(offset)
  const result = []
  let plain = '', left = [], right = []
  function append(str, from, to) {
    plain += str
    for (let i = 0; i < str.length; i++) {
      left.push(offset + (to === undefined ? from + i : from))
      right.push(offset + (to ?? from + i + 1))
    }
  }
  function emit(begin, end) {
    while (begin < end && /\s/.test(plain[begin])) begin++
    while (end > begin && /\s/.test(plain[end - 1])) end--
    const text = plain.slice(begin, end).replace(/\s+/g, ' ')
    if (!/[\p{L}\p{N}]/u.test(text)) return
    result.push({ from: left[begin], to: right[end - 1], text,
      lang: /\p{Script=Han}/u.test(text) || !/[a-z]/i.test(text) ? 'zh-CN' : 'en-US' })
  }
  function flush() {
    for (const {segment, index} of sentences.segment(plain)) {
      // Keep navigation responsive in very long sentences, including punctuation-free notes.
      let begin = index
      const end = index + segment.length
      while (end - begin > 220) {
        let cut = begin + 220
        while (cut > begin + 90 && !/[，；、,;\s]/.test(plain[cut - 1])) cut--
        if (cut === begin + 90) cut = begin + 220
        if (/[\uDC00-\uDFFF]/.test(plain[cut])) cut++
        emit(begin, cut)
        begin = cut
      }
      emit(begin, end)
    }
    plain = ''
    left = []
    right = []
  }
  function visit(node) {
    const {name, from, to} = node
    if ((!headings && /Heading/.test(name)) || (!quotes && name === 'Blockquote')) return
    // Only traverse the label. Whitespace between a URL and an optional title
    // is Markdown syntax too and must not introduce a pause.
    if (name === 'Link') {
      const [open, close] = node.getChildren('LinkMark')
      if (open && close) {
        let pos = open.to
        for (let child = open.nextSibling; child && child.from < close.from; child = child.nextSibling) {
          append(doc.slice(pos, child.from), pos)
          visit(child)
          pos = child.to
        }
        append(doc.slice(pos, close.from), pos)
        return
      }
    }
    if (skip.has(name)) {
      if (name === 'HardBreak' || (name === 'URL' && node.parent?.name !== 'Link')) append(' ', from, to)
      return
    }
    if (name === 'Escape') return append(doc.slice(from + 1, to), from + 1)
    if (name === 'Entity') {
      const value = entities[doc.slice(from + 1, to - 1)]
      if (typeof value === 'string') return append(value, from, to)
    }
    const container = ['Document','BulletList','OrderedList','ListItem','Blockquote'].includes(name)
    let cursor = from
    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (!container && cursor < child.from) append(doc.slice(cursor, child.from), cursor)
      visit(child)
      cursor = child.to
    }
    if (!container && cursor < to) append(doc.slice(cursor, to), cursor)
    if (/Heading|^(Paragraph|Task)$/.test(name)) flush()
  }
  visit(markdown.parse(doc).topNode)
  flush()
  return result
}

export function indexAt(items, position) {
  const index = items.findIndex(item => position < item.to)
  return index >= 0 ? index : items.length - 1
}
