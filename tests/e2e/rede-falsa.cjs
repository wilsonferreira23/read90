// Rede simulada do processo principal: carregada com -r antes do app, responde só com o que está em READ90_REDE e registra cada pedido. Nada sai do Mac.
const { appendFileSync, readFileSync } = require('node:fs')
const { join } = require('node:path')
globalThis.fetch = async (url) => {
  const dir = process.env.READ90_REDE
  appendFileSync(join(dir, 'pedidos.txt'), `${url}\n`)
  const body = JSON.parse(readFileSync(join(dir, 'respostas.json'), 'utf8'))[String(url)]
  return body ? new Response(body, { headers: { 'content-type': 'application/atom+xml' } }) : new Response('', { status: 404 })
}
