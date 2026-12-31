import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FocusEvent, KeyboardEvent } from 'react'
import { Button, Speak } from '../ui.tsx'

export const composing = (e: KeyboardEvent) => e.nativeEvent.isComposing || e.keyCode === 229

/** O mesmo texto volta onde estava entre perguntas e correções. */
let kept = { text: '', top: 0 }

/** Palavras clicáveis; no teclado, um único ponto de Tab e setas para percorrer. */
export function Passage({ text, scroll = false, onWord, busy = false, hint, onSave, onExcerpt, listen = false, learned, evidence = null }: {
  text: string; scroll?: boolean; busy?: boolean; hint: string
  /** Busca o sentido, mostrado junto da palavra; null quando falhou. */
  onWord: ((word: string) => Promise<{ word: string; notePt: string } | null>) | null
  /** Guarda a palavra mostrada e devolve o que aconteceu; null quando falhou. */
  onSave?: (word: string) => Promise<string | null>
  /** Trecho selecionado com o mouse ou com Shift e setas. */
  onExcerpt?: (text: string) => void
  /** Sem ajuda de sentido, mas com o trecho selecionado em voz alta. */
  listen?: boolean
  /** Formas sublinhadas na primeira vez em que aparecem. */
  learned?: string[]
  /** Trecho que responde à pergunta, sublinhado. */
  evidence?: string | null
}) {
  const [at, setAt] = useState(-1)
  const [near, setNear] = useState<{ index: number; word: string; notePt: string } | null>(null)
  const asked = useRef(-1)
  const box = useRef<HTMLDivElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const [excerpt, setExcerpt] = useState<{ text: string; end: number } | null>(null)
  const from = useRef(-1)
  const dragging = useRef(false)
  const selecting = !!onExcerpt || listen
  useLayoutEffect(() => { if (scroll && kept.text === text) box.current!.scrollTop = kept.top }, [scroll, text])

  useEffect(() => {
    if (!selecting) return
    const read = () => {
      const sel = getSelection(), el = box.current
      if (dragging.current) return
      if (!sel || sel.isCollapsed || !el?.contains(sel.anchorNode)) {
        from.current = -1
        return setExcerpt(null)
      }
      const range = sel.getRangeAt(0)
      const last = [...el.querySelectorAll<HTMLElement>('[data-w]')].findLast((w) => range.intersectsNode(w))
      if (!last) return setExcerpt(null)
      // Clique triplo no último parágrafo termina fora do texto: recua até a última palavra.
      if (!el.contains(sel.focusNode)) return sel.setBaseAndExtent(sel.anchorNode!, sel.anchorOffset, last.firstChild!, last.textContent!.length)
      asked.current = -1
      setNear(null)
      // Palavra cortada pela seleção vai inteira.
      const cut = (node: Node, a: number, b?: number) => (node.parentElement?.dataset.w ? node.textContent!.slice(a, b) : '')
      const head = cut(range.startContainer, 0, range.startOffset), tail = range.endOffset ? cut(range.endContainer, range.endOffset) : ''
      setExcerpt({ text: `${head}${sel.toString()}${tail}`.replace(/\s+/g, ' ').trim(), end: Number(last.dataset.w) })
    }
    const up = () => { if (dragging.current) { dragging.current = false; read() } }
    document.addEventListener('selectionchange', read)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    return () => {
      document.removeEventListener('selectionchange', read)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }, [selecting])
  useEffect(() => {
    const p = evidence && [...box.current!.children].find((x) => x.textContent!.includes(evidence))
    if (!p) return
    let at = p.textContent!.indexOf(evidence)
    const range = document.createRange(), nodes = document.createTreeWalker(p, NodeFilter.SHOW_TEXT)
    for (let left = at + evidence.length, set = false; nodes.nextNode();) {
      const t = nodes.currentNode, size = t.textContent!.length
      if (!set && at < size) { range.setStart(t, at); set = true }
      if (left <= size) { range.setEnd(t, left); break }
      at -= size; left -= size
    }
    CSS.highlights.set('evidence', new Highlight(range))
    const b = box.current!, r = range.getBoundingClientRect(), v = b.getBoundingClientRect()
    // Texto que rola: o trecho sobe para a parte visível.
    if (scroll && (r.top < v.top || r.bottom > v.bottom)) b.scrollTop += r.top - v.top - 32
    return () => { CSS.highlights.delete('evidence') }
  }, [evidence, text])
  let n = 0
  const paragraphs = text.split(/\n+/).map((p) => p.split(/([\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*)/u).map((part, i) => ({ part, index: i % 2 ? n++ : -1 })))
  const mine = new Set<number>(), left = new Set(learned)
  for (const { part, index } of paragraphs.flat()) if (index >= 0 && left.delete(part.toLowerCase().replace(/['’]s?$/, ''))) mine.add(index)
  const clear = () => { asked.current = -1; setNear(null); setExcerpt(null) }
  // O foco pode ir do texto para o botão ao lado da palavra e voltar.
  const blur = (e: FocusEvent) => { if (e.relatedTarget !== box.current && !pop.current?.contains(e.relatedTarget)) clear() }
  const select = (a: number, b: number) => {
    const word = (i: number) => box.current!.querySelector(`[data-w="${i}"]`)!.firstChild!
    const [first, last] = [word(a), word(b)]
    getSelection()!.setBaseAndExtent(first, a <= b ? 0 : first.textContent!.length, last, a <= b ? last.textContent!.length : 0)
  }
  const pick = async (i: number) => {
    const word = box.current?.querySelector(`[data-w="${i}"]`)?.textContent
    if (!word || !onWord || busy) return
    asked.current = i
    setNear(null)
    setSaved(null)
    const r = await onWord(word)
    // Só a última palavra escolhida conta: uma resposta atrasada não aparece na palavra errada.
    if (r && asked.current === i) setNear({ index: i, ...r })
  }
  const keys = (e: KeyboardEvent) => {
    if (!(onWord || selecting) || composing(e) || e.metaKey || e.ctrlKey) return
    if (e.key === 'Escape' && (near || excerpt)) {
      e.stopPropagation()
      box.current?.focus()
      getSelection()?.removeAllRanges()
      clear()
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const next = Math.max(0, Math.min(n - 1, at + (e.key === 'ArrowRight' ? 1 : -1)))
      setAt(next)
      if (selecting && e.shiftKey) {
        if (from.current < 0) from.current = Math.max(0, at)
        select(from.current, next)
      } else if (selecting) {
        from.current = -1
        getSelection()?.removeAllRanges()
      }
      box.current?.querySelector(`[data-w="${next}"]`)?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter' && at >= 0) {
      e.preventDefault()
      void pick(at)
    }
  }
  return (
    <>
      <div ref={box} className={`passage ${scroll ? 'scrolls' : ''} ${onWord ? 'lookup' : ''}`} lang="en-US" role="group" aria-label={onWord ? 'Texto em inglês. Setas escolhem uma palavra, Enter mostra o significado.' : 'Texto em inglês'}
        tabIndex={onWord || scroll || selecting ? 0 : undefined} onKeyDown={keys} onBlur={blur} onPointerDown={() => { dragging.current = selecting }}
        onScroll={scroll ? (e) => { kept = { text, top: e.currentTarget.scrollTop } } : undefined}
        onClick={(e) => {
          const i = (e.target as HTMLElement).dataset.w
          if (!getSelection()?.isCollapsed) return
          if (!i) clear()
          else { setAt(Number(i)); void pick(Number(i)) }
        }}>
        {paragraphs.map((p, i) => (
          <p key={i}>{p.map(({ part, index }, j) => (index < 0 ? part : <span key={j} data-w={index} className={`${mine.has(index) ? 'mine ' : ''}${index === near?.index ? 'on' : index === excerpt?.end ? 'end' : index === at ? 'at' : ''}` || undefined}>{part}</span>))}</p>
        ))}
      </div>
      {(near || excerpt) && (
        // O clique no botão não desfaz a seleção.
        <div ref={pop} className="near" onBlur={blur} onMouseDown={(e) => e.preventDefault()} onKeyDown={(e) => { if (e.key === 'Escape') keys(e) }}>
          {near && <div className="said"><p aria-hidden="true"><b lang="en-US">{near.word}</b> {near.notePt}</p><Speak text={near.word} /></div>}
          {near && onSave && (saved ? <p className="note">{saved}</p> : <Button onClick={() => {
            const { index } = near
            box.current?.focus()
            void onSave(near.word).then((s) => { if (asked.current === index) setSaved(s) })
          }}>Guardar para revisar</Button>)}
          {excerpt && (excerpt.text.length > 300 ? <p className="note">Selecione até 300 caracteres.</p>
            : <div className="said">{onExcerpt && <Button onClick={() => { box.current?.focus(); onExcerpt(excerpt.text) }}>Explicar trecho</Button>}<Speak text={excerpt.text} /></div>)}
        </div>
      )}
      <span className="sr" role="status">{excerpt ? <>Trecho selecionado: <span lang="en-US">{excerpt.text}</span></> : near ? <><span lang="en-US">{near.word}</span>: {near.notePt}{saved && ` ${saved}`}</> : at >= 0 ? <span lang="en-US">{paragraphs.flat().find((w) => w.index === at)?.part}</span> : null}</span>
      {(onWord || listen) && <p className="hint">{hint}</p>}
    </>
  )
}
