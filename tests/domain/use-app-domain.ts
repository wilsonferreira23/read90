// node --import: faz os scripts originais de referencia/ exercitarem o domínio do aplicativo, sem copiar nenhum caso.
import { registerHooks } from 'node:module'

const swap: Record<string, string> = {
  './adaptacao.ts': new URL('../../src/domain/adaptive.ts', import.meta.url).href,
  './motor.ts': new URL('./motor-shim.ts', import.meta.url).href,
}
registerHooks({
  resolve(specifier, context, next) {
    const url = context.parentURL?.includes('/referencia/') ? swap[specifier] : undefined
    if (!url) return next(specifier, context)
    process.stderr.write(`app-domain ${specifier}\n`)
    return { url, format: 'module-typescript', shortCircuit: true }
  },
})
