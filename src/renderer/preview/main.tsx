// Prévia de desenvolvimento: /preview/?s=<cenário>. Fora do build (só index.html da raiz é entrada).
import { createRoot } from 'react-dom/client'
import { install, scenarios } from '../../../tests/e2e/visual-fixtures.ts'
import { App } from '../App.tsx'
import { applyTheme } from '../theme.ts'
import '../styles.css'

applyTheme()
const name = new URLSearchParams(location.search).get('s') ?? 'hoje-dia17'
const scenario = scenarios[name]
const root = document.getElementById('root')!
if (!scenario) {
  root.innerHTML = `<main class="column page"><ul>${Object.keys(scenarios).map((k) => `<li><a href="?s=${k}">${k}</a></li>`).join('')}</ul></main>`
} else {
  install(scenario)
  createRoot(root).render(<App />)
  void open(scenario.open ?? [])
}

/** Chega à tela pelo mesmo caminho do aluno: clicando nos controles. */
async function open(steps: string[]) {
  for (const step of steps) {
    let el: HTMLElement | null = null
    while (!(el = root.querySelector<HTMLElement>(step))) await new Promise((r) => setTimeout(r, 10))
    el.click()
  }
  document.documentElement.dataset.ready = 'true'
}
