import { StateEffect, StateField } from '@codemirror/state'
import { EditorView, Decoration } from '@codemirror/view'

const mark = StateEffect.define()
const active = Decoration.mark({ class: 'mev-sentence' })
export const voiceField = StateField.define({
  create: () => Decoration.none,
  update(value, tr) {
    if (tr.docChanged) return Decoration.none
    for (const effect of tr.effects) {
      if (!effect.is(mark)) continue
      const item = effect.value
      return item ? Decoration.set([active.range(item.from, item.to)]) : Decoration.none
    }
    return value
  },
  provide: field => EditorView.decorations.from(field)
})

export function highlightEditor(view, item, { paint, scroll }) {
  const effects = [mark.of(paint ? item : undefined)]
  if (scroll && item) effects.push(EditorView.scrollIntoView(item.from, { y: 'center' }))
  view.dispatch({ effects })
}

// The MarkEdit preview extension renders a separate, sometimes full-window,
// document. Use a non-mutating Custom Highlight across inline DOM nodes.
const name = 'markedit-voice'
const compact = text => text.replace(/\s/g, '')
function blockMap(block) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT)
  const points = []
  let text = ''
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    for (let i = 0; i < n.length; i++) {
      if (/\s/.test(n.data[i])) continue
      text += n.data[i]
      points.push([n, i])
    }
  }
  return { text, points }
}

function previewRange(block, items, index, doc) {
  const { text, points } = blockMap(block)
  const first = doc.line(Number(block.dataset.lineFrom) + 1).from
  let start = index
  while (start > 0 && items[start - 1].from >= first) start--
  let cursor = 0
  for (let i = start; i <= index; i++) {
    const needle = compact(items[i].text)
    const at = text.indexOf(needle, cursor)
    if (at === -1) continue
    cursor = at + needle.length
    if (i === index) {
      const range = new Range()
      range.setStart(...points[at])
      const [node, pos] = points[cursor - 1]
      range.setEnd(node, pos + 1)
      return range
    }
  }
}

export function clearPreview() {
  // Invalidate the old range in WebKit before unregistering its name. Leave
  // highlights belonging to search and other extensions alone.
  const highlight = CSS.highlights?.get(name)
  if (highlight) {
    highlight.clear()
    CSS.highlights.delete(name)
  }
}

export function highlightPreview(view, items, index, { paint, scroll }) {
  const item = items[index]
  const pane = document.querySelector('.markdown-body')
  if (!pane || !item) return
  const doc = view.state.doc
  const line = doc.lineAt(item.from).number - 1
  const nodes = pane.querySelectorAll('[data-line-from]')
  let block
  for (const el of nodes) {
    const from = Number(el.dataset.lineFrom)
    if (from > line) break
    if (Number(el.dataset.lineTo ?? from) >= line) block = el
  }
  if (!block) return
  const range = previewRange(block, items, index, doc) ?? document.createRange()
  if (range.collapsed) range.selectNodeContents(block)
  if (paint && CSS.highlights) CSS.highlights.set(name, new Highlight(range))
  if (!scroll || !pane.clientHeight) return
  const rect = range.getBoundingClientRect()
  const parent = pane.getBoundingClientRect()
  const scale = parent.height / pane.offsetHeight || 1
  const delta = (rect.top + rect.bottom) / 2 - parent.top - parent.height * 0.45
  if (Math.abs(delta) > parent.height * 0.21) {
    pane.scrollBy({ top: delta / scale, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
}

export function previewIndex(event, view, items) {
  const block = event.target.closest('[data-line-from]')
  if (!block) return -1
  const doc = view.state.doc
  const start = Number(block.dataset.lineFrom)
  const end = Number(block.dataset.lineTo ?? start)
  if (start >= doc.lines) return -1
  const caret = document.caretRangeFromPoint?.(event.clientX, event.clientY)
  let best = -1
  for (let i = 0; i < items.length; i++) {
    const line = doc.lineAt(items[i].from).number - 1
    if (line < start) continue
    if (line > end) break
    if (best < 0) best = i
    const range = previewRange(block, items, i, doc)
    if (caret && range && range.comparePoint(caret.startContainer, caret.startOffset) <= 0) return i
  }
  return best
}
