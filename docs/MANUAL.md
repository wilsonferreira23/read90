# Manual do Read90

Instalação, dados, backup e desenvolvimento. Para conhecer o app, comece pelo [README](../README.md).

## Instalar

1. Gere o pacote com os comandos abaixo, abra o `.dmg` que aparece em `release/` e arraste o Read90 para Aplicativos.
2. Abra pelo Finder. Não é preciso terminal, servidor nem conta.

O app tem **assinatura local (ad hoc)**: foi feito para o Mac em que foi gerado, não identifica um autor e não é notarizado pela Apple. Em outro Mac, gere o pacote lá mesmo.

**Aviso do macOS na primeira abertura.** No Mac em que o pacote foi gerado, o normal é abrir sem aviso. Se o arquivo passou por download, AirDrop ou mensagem, o macOS pode dizer que não conseguiu verificar o app. Se você sabe de onde ele veio, feche o aviso, abra Ajustes do Sistema, Privacidade e Segurança, e escolha "Abrir Mesmo Assim". Isso libera só o Read90. Não desligue as proteções do sistema.

Para gerar o pacote, você precisa de macOS 13 ou mais novo em Apple Silicon e Node.js 24 ou mais novo:

```sh
npm ci
npm run package:mac
```

O resultado fica em `release/`.

### Atualizar pelo app (2.7.0 em diante)

Com o pacote novo gerado neste Mac (versão maior), copie o `.app` para a pasta `Atualizacao` dos dados do app:

```sh
ditto release/mac-arm64/Read90.app "$HOME/Library/Application Support/Read90/Atualizacao/Read90.app"
```

Volte ao Read90: Hoje e Preferências mostram "Atualizar para a versão X". O app fecha, guarda o banco e o app anterior em `backups/antes-da-atualizacao`, troca e reabre. O botão aparece em qualquer tela, inclusive no meio do treino: o rascunho e o progresso são gravados antes.

### Música de fundo

O app toca, em repetição, o arquivo `Musica/musica.m4a` da pasta de dados (`~/Library/Application Support/Read90`). Ele não vem no pacote e não entra no backup. Sem o arquivo, o controle não aparece.

## Uso diário

1. Abra o Read90. A tela Hoje mostra o treino do dia e a duração.
2. Clique no botão principal e siga até "Por hoje é só". O app escolhe tudo.
3. Feche a janela. Amanhã o próximo treino estará pronto.

- Terminou o treino e quer seguir? O próximo pode ser feito no mesmo dia. O teto de 110 minutos vale para cada treino. Dias sem uso não contam como falta.
- Fechar, pausar, dormir ou perder energia preserva a questão, as pistas e o rascunho. O rascunho é gravado meio segundo depois que você para de digitar e também ao sair.
- O tempo só conta com atividade. Pausa, tela minimizada, sono e espera do Claude ficam fora.
- ⌘ Enter envia. Esc pausa.

## Configurar o Claude

1. Instale o Claude Code pelo [guia oficial](https://code.claude.com/docs/en/setup) e entre com a conta da sua assinatura.
2. No Read90, abra Preferências, depois Avançado, e escolha "Verificar conexão". A verificação não gera consumo.
3. Em Conta Claude, escolha "Usar minha conta Claude", leia o que será enviado e autorize. Sem autorização, nenhuma resposta sai do Mac.
4. O professor é opcional e tem autorização própria, porque envia também um resumo do seu histórico.

O Read90 nunca pede senha, chave de API ou token e não lê as credenciais do Claude Code. Toda chamada pede Sonnet 5.6 com esforço médio.

**"Rota ambígua".** O app só envia quando o login é o da assinatura. Se houver uma chave ou um endereço alternativo no ambiente (`ANTHROPIC_API_KEY`, `ANTHROPIC_BASE_URL` e semelhantes), ele bloqueia o envio. Isso acontece ao abrir o Read90 por um terminal dentro do Claude Code, que passa essas variáveis adiante. Abra pelo Finder.

### Modo local

Sem o Claude, continuam funcionando treinos, revisões, provas, palavras, progresso e exportação. Questões objetivas são corrigidas na hora. Textos livres ficam pendentes, sem nota inventada, até você conectar e autorizar.

### Notícias

Vêm desligadas. Se você ligar em Preferências, Notícias reais, o app baixa textos dos sites listados ali para a leitura extra e não envia seus dados. A versão fácil e "Explicar trecho" usam o Claude e só funcionam com os envios autorizados.

### Custos

- O uso sai da franquia da sua assinatura, a mesma do restante do Claude.
- O Read90 não compra créditos nem ativa uso extra. Se a sua conta tiver uso adicional pago ligado, o excedente pode ser cobrado pela Anthropic. Para evitar isso, confira [as configurações de uso](https://claude.ai/settings/usage) antes de autorizar.
- O limite inicial é de 150 chamadas por dia e pode ser mudado em Preferências, Avançado. É um teto do app, não o saldo do plano, que o app não consegue consultar.

## Seus dados

Tudo fica neste Mac, em `~/Library/Application Support/Read90/`:

| Item | Conteúdo |
|---|---|
| `read90.sqlite` | jornada completa: respostas, notas, revisões, sorteios e filas |
| `backups/` | cópias automáticas após cada treino concluído (as sete mais recentes) e antes de atualizações do banco |
| `preservados/` | cópia de um banco que não pôde ser aberto |

Não há telemetria. Os arquivos não são criptografados: quem acessa sua conta no Mac pode ler as respostas.

### Exportar

O relatório e o CSV de resultados ficam no fim de Evolução. O backup fica em Preferências, Backup. O registro do piloto fica em Preferências, Avançado.

- **Relatório (HTML):** abre em qualquer navegador, sem internet, com suas respostas e os números com amostra.
- **Resultados em CSV:** planilha UTF-8. Um apóstrofo aparece antes de textos que começam com `=`, `+`, `-` ou `@`, para a planilha não os executar como fórmula.
- **Registro do piloto (CSV):** comparação dos formatos de treino, só com contagens e tempos.
- **Backup (ZIP):** a jornada inteira, com manifesto e somas de verificação. **Contém suas respostas em texto claro.** Não contém senha, chave nem sessão do Claude.

### Restaurar e recuperar

1. Em Preferências, Backup, escolha "Restaurar backup" e selecione o ZIP, ou um arquivo de `backups/`.
2. Confira o resumo e confirme. O app guarda antes uma cópia do que você tem hoje.

Um arquivo inválido, alterado ou de versão mais nova é recusado e nada muda. Depois de restaurar, o envio ao Claude e o professor ficam desligados até nova autorização, e a busca de notícias, até você ligar.

Se o banco estiver danificado, sumir ou não puder ser atualizado, o Read90 abre em recuperação e explica o motivo. O original é mantido, e uma jornada vazia nunca é criada no lugar sem a sua confirmação.

Para apagar tudo, feche o app e mova a pasta acima para o Lixo. Isso inclui as cópias automáticas.

## Desenvolvimento

| Comando | O que faz |
|---|---|
| `npm ci` | instala as versões do lockfile |
| `npm run dev` | abre o app com recarga da interface |
| `npm run lint`, `npm run typecheck` | análise estática |
| `npm test`, `npm run test:adaptive` | testes com SQLite real, sem consumo |
| `npm run test:e2e` | compila e testa no Electron real |
| `npm run validate:content` | confere o acervo dos 90 dias |
| `npm run simulate:90` | percorre as jornadas simuladas |
| `npm run build` | compila para `out/` |
| `npm run package:mac` | gera `.app` e `.dmg` em `release/` |
| `node build/icone.mjs` | recria o ícone a partir de `design/logo.svg` |

`npm run dev` usa a mesma pasta de dados do app instalado. Para não mexer na sua jornada, use uma pasta de teste:

```sh
READ90_TEST='{"dataDir":"/caminho/absoluto/teste","now":"2026-03-02T09:00:00-03:00"}' npm run dev
```

`READ90_TEST` aceita `dataDir`, `now` (hora em que o relógio começa) e `claude` (executável falso). O app empacotado ignora essa variável. Para testar o pacote, use `--user-data-dir=/caminho/absoluto`, que só troca a pasta de dados.

Nenhum teste usa a sua assinatura. Versões: Electron 45.8.2 (Node 24.24, SQLite 3.54), electron-builder 26.18.0, React 19.3.1, TypeScript 7.1.2, Vite 8.4.6. A arquitetura está em [ARQUITETURA.md](ARQUITETURA.md), as decisões em [DECISOES.md](DECISOES.md) e as licenças em [LICENCAS.md](LICENCAS.md).

## Limites

- As notas do treino mostram o que você fez aqui. Não são certificado, e o app não indica nível de inglês.
- A correção por IA pode errar. Use "Rever correção" quando discordar.
- Só macOS em Apple Silicon, uma pessoa por conta do Mac, sem sincronização.
- Não há atualização automática. Gere e instale um pacote novo; o banco é copiado antes de ser atualizado.
- Num encerramento forçado, o último rascunho confirmado volta. As letras digitadas no meio segundo final podem se perder.
