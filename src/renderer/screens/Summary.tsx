import { useEffect, useState } from 'react'
import type { SummaryView } from '../../shared/api.ts'
import { Disclosure } from '../controls.tsx'
import { Bar, Title, minutes, plural } from '../ui.tsx'

/** A barra sai de ontem e chega a hoje. */
function Advance({ ordinal }: { ordinal: number }) {
  const [at, setAt] = useState(ordinal - 1)
  useEffect(() => {
    const t = setTimeout(() => setAt(ordinal), 200)
    return () => clearTimeout(t)
  }, [ordinal])
  return <div className="advance"><Bar value={at} max={90} label="Posição na jornada de 90 treinos" /></div>
}

export function SummaryPanel({ summary: s }: { summary: SummaryView }) {
  return (
    <>
      {s.ordinal > 0 && <Advance ordinal={s.ordinal} />}
      <Title>{s.title}</Title>
      <p className="lead">{s.subtitle}</p>
      <p className="study">{s.highlight}</p>
      {s.words.length > 0 && (
        <div className="won">
          <h2>{plural(s.words.length, 'palavra nova', 'palavras novas')}</h2>
          <ul>{s.words.map((w, i) => <li key={w.en + w.pt} style={{ animationDelay: `${300 + i * 60}ms` }}><b lang="en-US">{w.en}</b> {w.pt}</li>)}</ul>
        </div>
      )}
      {/* Recolhido: o que foi aprendido vem antes dos números, e o botão cabe na janela. */}
      <Disclosure title="Números do treino" className="numbers"><dl className="facts">
        <div><dt>Tempo ativo</dt><dd>{minutes(s.activeMinutes)}</dd></div>
        <div><dt>Pausas</dt><dd>{minutes(s.breakMinutes)}</dd></div>
        <div>
          <dt>Acertos de primeira, sem ajuda{s.provisional && ' (provisório)'}</dt>
          <dd>{s.independent.n ? `${s.independent.hit} de ${s.independent.n}` : '—'}</dd>
        </div>
        {s.unknownCount > 0 && <div><dt>Marcadas “Ainda não sei”</dt><dd>{s.unknownCount}</dd></div>}
        {s.pendingCount > 0 && <div><dt>Aguardando correção</dt><dd>{plural(s.pendingCount, 'resposta', 'respostas')}</dd></div>}
      </dl></Disclosure>
      {s.nextReview && <p className="note">{s.nextReview}</p>}
    </>
  )
}
