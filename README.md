<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagens/capa-escuro.png">
  <img src="docs/imagens/capa-claro.png" alt="Read90. Do zero à sua primeira conversa escrita em inglês. A frase cresce em três linhas: She is my friend, from work, not my sister.">
</picture>

**Você não é ruim de inglês. Só passou tempo demais marcando a resposta certa e tempo de menos escrevendo a sua.**

O Read90 é um app para Mac que ensina brasileiros a ler e escrever em inglês, em 90 treinos. Tudo é explicado em português. Dá para começar do zero.

Você escreve desde o começo. A primeira frase tem quatro palavras e cresce um pedaço por vez, até virar uma mensagem. Você abre, aperta um botão e o app monta o treino.

## A frase cresce

Três degraus de um dos primeiros treinos: "She is my friend", depois "from work", depois "not my sister". Você vê só o português e escreve a frase inteira de novo. Palavra nova vem traduzida.

| Treino | Uma frase que você escreve |
|---|---|
| 2 | She is my friend. |
| 8 | I work in the morning and study English at night. |
| 12 | Who is she and what does she want to know? |
| 18 | I didn't see your message yesterday because I worked late. |

## O que o Read90 faz

| Quando | O que acontece |
|---|---|
| **Você abre o app** | O treino já vem montado, a partir do que você errou e acertou. |
| **Você erra uma frase** | Em muitos exercícios, só o pedaço errado abre para você consertar. |
| **O Claude aponta um ajuste num texto seu** | Ele volta como exercício 1 a 3 dias depois, e outra vez pelo menos 7 dias depois, em outra frase. Precisa caber no tempo do treino. |
| **Você lê um texto** | Ele volta: primeiro com áudio, depois sem ajuda. A partir do treino 8, você pode ter que contar em inglês o que leu. |
| **Passa uma semana** | Uma medição curta, sem ajuda, com frases que não aparecem no treino. |
| **Chegam os treinos 30, 60 e 90** | Você lê um texto novo, responde perguntas e escreve uma resposta em inglês. |
| **Você some uns dias** | O app continua do treino em que você parou. |

## Dá uma olhada

<table>
  <tr>
    <td width="50%"><img src="docs/imagens/hoje.png" alt="Tela Hoje, com as partes do treino do dia e um botão para começar"><br><b>Um botão.</b> O treino do dia já está montado.</td>
    <td width="50%"><img src="docs/imagens/conserto.png" alt="Frase She my friend, com um espaço aberto onde falta o verbo"><br><b>Errou? Conserta só o pedaço errado.</b> O resto já é seu.</td>
  </tr>
  <tr>
    <td><img src="docs/imagens/leitura.png" alt="Texto curto em inglês com uma pergunta em português"><br><b>Histórias com graça.</b> O Tank é enorme e tem medo de chapéu.</td>
    <td><img src="docs/imagens/jogo.png" alt="Jogo em pixel art em que um robô cumpre ordens escritas em inglês"><br><b>Joguinho no meio do treino.</b> Você escreve a ordem em inglês e o robô cumpre.</td>
  </tr>
</table>

## Também tem

- **Notícias do que você curte.** Escreva "programação", "IA" ou "futebol" e leia sobre isso em inglês. Vem desligado e usa a sua conta Claude.
- **Tire dúvidas em português.** Na correção, no exemplo e nas palavras. Nunca antes de você responder. Usa a sua conta Claude.
- **Pausa de verdade.** Há intervalos no treino, e um deles traz uma meditação curta, em português.
- **Fechou no meio?** O app guarda até a frase que você estava escrevendo.

## Como ele decide o que você estuda

- **Cada pergunta diz o que mede.** Só a pergunta que depende daquela habilidade conta para ela. Leitura e escrita são contadas em separado.
- **Acertar uma vez não basta.** Uma habilidade só conta como independente depois de acertos sem ajuda, em frases diferentes e em dias diferentes. Para contar como retida, precisa de mais um, pelo menos 7 dias depois.
- **A revisão tem data.** O app usa o [FSRS-6](https://github.com/open-spaced-repetition/ts-fsrs) para marcar quando cada habilidade e cada palavra voltam, mirando 90% de chance de você lembrar. Os parâmetros são os padrão: ele não é ajustado a cada pessoa.
- **O que está mais perto de ser esquecido vem primeiro.**
- **A correção por IA foi testada com exemplos inventados.** Em 104 respostas, nenhuma das 52 erradas passou e 50 das 52 certas foram aceitas. O gabarito ainda não passou por um revisor independente. Detalhes na [auditoria](docs/AUDITORIA-2.11.md#calibração-com-o-claude-real).

Essas regras ainda não foram medidas com alunos de verdade. O resto está no [método](docs/METODO.md) e na [escada de frases](docs/ESCADA.md).

## Do que você precisa

- Mac com chip Apple (M1 ou mais novo) e macOS 13 ou mais novo.
- [Node.js 24](https://nodejs.org) ou mais novo, para montar o app. Ainda não há instalador pronto para baixar.
- Opcional: uma assinatura do Claude e o [Claude Code](https://code.claude.com/docs/en/setup) instalado. É o que corrige os textos livres. Sem isso, os treinos e as questões de marcar funcionam, e os textos livres ficam esperando correção, sem nota.

## Instalar

No Terminal:

```sh
git clone https://github.com/wilsonferreira23/read90.git
cd read90
npm ci
npm run package:mac
```

Abra o `.dmg` que aparece na pasta `release`, arraste o Read90 para Aplicativos e aperte **Começar diagnóstico**.

**O app não é assinado nem verificado pela Apple.** A assinatura é local. Montado no seu próprio Mac, o normal é abrir sem aviso. Se o macOS bloquear e você souber de onde veio o arquivo, vá em Ajustes do Sistema, Privacidade e Segurança, e escolha "Abrir Mesmo Assim".

Para ligar a correção, entre no Claude Code com a sua conta e autorize em Preferências. O [manual](docs/MANUAL.md#configurar-o-claude) mostra como. O app não pede senha nem chave de API.

## Perguntas rápidas

**Nunca estudei inglês. Consigo?**
O app foi feito para começar do zero.

**Onde eu chego em 90 treinos?**
O objetivo é ler textos e escrever as suas próprias mensagens. Não há promessa de nível, e o app não dá certificado. Falar e ouvir ficam fora.

**Quanto tempo por dia?**
De 1h15 a 2h, já com as pausas. Só tem meia hora? Faça meia hora e continue depois.

**Meus textos ficam onde?**
No seu Mac, sem criptografia. Se você autorizar o Claude, o que precisa de correção ou explicação é enviado a ele. O professor é uma opção separada e envia também um resumo do seu histórico. O app não tem telemetria.

## Código e licenças

O código do app é de uso pessoal (UNLICENSED). Bibliotecas, lista de palavras e gravações têm licenças próprias, em [LICENCAS.md](docs/LICENCAS.md).

Mais sobre o projeto: [manual](docs/MANUAL.md) e [arquitetura](docs/ARQUITETURA.md).
