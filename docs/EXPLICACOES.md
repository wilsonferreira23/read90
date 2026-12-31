# Explicações visuais

Uma frase vira outra, com uma ideia por vez. O texto só diz o que a frase não mostra.

## Onde ficam

| Parte | Arquivo |
| --- | --- |
| Conceitos: texto, cena e reconhecimento | `src/content/explain/c01.ts` (dias 1 a 21), `c22.ts` (22 a 45), `c46.ts` (46 a 90 e os que só aparecem quando o erro pede) |
| Escolha do conceito e montagem da explicação | `src/content/explain/index.ts` |
| Quadros, identidade das palavras e níveis | `src/domain/explain.ts` |
| Tela e movimento | `src/renderer/explain.tsx` |
| Registro do que foi visto | tabela `explanations` (migração 9) |

## Criar uma explicação

Acrescente um item ao arquivo do dia. Não é preciso mexer em tela, exercício ou banco.

```ts
{ id: 'article.an', days: [3], when: /\b(?<t>[Aa]n) (?<c>[A-Za-z]+)/,
  ask: 'Fale em voz alta a palavra seguinte. O primeiro som é de vogal?',
  note: '`$c` começa com som de vogal. Por isso, usamos `an`.',
  show: ['I have a phone.', 'I have a_ {old} phone.', 'I have a{n} <o>ld phone.'],
  lines: ['{a} book = um livro', '{an} <a>pple = uma maçã'],
  again: 'Fale em voz alta: `an apple`. O `n` separa as duas vogais.' }
```

- `when` reconhece o conceito na frase certa. O grupo `t` é a forma ensinada e `c`, a palavra que decide a forma.
- `over` restringe a explicação às formas erradas que ela explica. `moved` vale só quando a palavra estava fora do lugar.
- `ask` é a pista: aponta o que olhar, sem dizer a resposta. Ela aparece também em traduções, antes de existir frase: só fale de palavra que falta ou sobra se o conceito ocorre apenas em questão de corrigir.
- `note` e `again` têm até 15 palavras. `$t`, `$c` e `$b` são a forma, a pista e a forma básica na frase da pessoa.
- `show` tem um quadro por item. `{azul}` é o que muda, `<pista>` é o porquê e `_` é a lacuna. Onde a forma errada apareceria, use a lacuna.
- `lines` mostra exemplos lado a lado, como `inglês = português`. São a segunda abordagem, em “Ainda não entendi”.
- `draw` acrescenta uma linha do tempo. O desenho de lugar não se declara: `PLACES`, em `index.ts`, o escolhe pela própria frase, e “on the bus” fica sem desenho.

## O que a correção mostra

A cena acontece na frase da questão, sem exemplo separado:

| Situação | Começo da cena |
| --- | --- |
| Completar ou escolher | A frase com um traço só onde falta: `She has two box_.` A opção errada fica na folha e não entra na cena |
| Frase que a pessoa escreveu, ou frase com erro do enunciado | A frase com o erro, por meio segundo |
| Resposta igual ao último quadro de `show` | A demonstração do conceito, como em a/an |

`show` também aparece no exemplo antes da prática e em “Ainda não entendi”.

## Escrita livre com várias partes

Quem marca “Ainda não sei”, ou erra sem uma frase que dê para corrigir, vê a resposta ligada ao pedido, uma parte por vez. `src/content/explain/pieces.ts` diz qual trecho da resposta cumpre cada parte:

```ts
'd3-t1': 'a printer | four chairs | an old computer',
```

Um trecho por item de `f`, na mesma ordem, copiado da primeira resposta de `x`. `-` marca uma regra sobre o texto inteiro, que não tem trecho. Os conceitos do dia destacam as formas dentro de cada trecho.

Resposta de até 16 palavras vira cena. Maior que isso, as partes ficam lado a lado, paradas, com a resposta inteira embaixo: não há tempo de ler um texto longo em cinco segundos.

## Quando não animar

Sem `show`, o exemplo antes da prática e o “Ainda não entendi” são estáticos. Prefira assim quando nada se transforma: sentido de uma palavra, contraste entre duas palavras, escolha de tom ou critério de escrita.

Confira com `node scripts/explicacoes.ts`. O comando recusa texto longo, marca aberta, cena que não termina na frase certa, palavra sem identidade e conceito que não reconhece o próprio exemplo. O mesmo teste roda em `npm run validate:content`.

Ao mudar texto ou cena, suba `EXPLAIN_VERSION` em `src/content/explain/index.ts`. A medição não mistura versões.

## Quanto aparece

| Nível | Quando | O que aparece |
| --- | --- | --- |
| 0 | Acertou sem ajuda e já tinha dois acertos sem ajuda em situações diferentes | Só a confirmação e “Ver explicação” |
| 1 | Já conhece e errou, ou acertou e ainda não domina | A frase com destaque e uma linha |
| 2 | Primeira vez, ou 14 dias sem praticar | A frase se corrigindo, dois exemplos lado a lado ou o desenho, e uma linha |
| 3 | Errou de novo ou pediu outra explicação depois da demonstração | Exemplos lado a lado e outra redação; a cena fica em “Ainda não entendi” |
| 4 | “Ainda não entendi” pela segunda vez | O professor recebe o erro e os anteriores |

Ver uma explicação nunca conta como acerto e não muda a agenda de revisão. Provas e medições da semana não mostram nada.

## Movimento

Só posição, recorte, opacidade e cor se movem. Cada quadro usa o layout do navegador, então a quebra de linha, o zoom e a largura da janela não têm conta própria. A troca dura 380 ms: a forma antiga sobe enquanto a nova entra por baixo, no mesmo espaço, e o resto da linha desliza junto. A frase nunca aparece com um buraco; o que falta é marcado com um traço. A cena inteira dura até 5 s e meio. A frase com erro fica parada só meio segundo, porque já foi lida na resposta. “Pular animação” e “Continuar” funcionam a qualquer momento. Com movimento reduzido, o começo e o fim aparecem parados, com o mesmo texto; a frase com erro não aparece. O leitor de tela recebe “Antes” e “Depois” ou, quando há erro, “Frase com erro” e “Frase certa”.

## Gravar uma cena

`READ90_GRAVAR=<pasta> node --test --test-name-pattern="^1-a-an" tests/e2e/explicacoes.test.ts` grava claro e noite em mp4. O teste avança o relógio da tela 1/30 s por quadro, então o ritmo do vídeo é o do app mesmo com o Mac ocupado. Precisa do `ffmpeg` no PATH.
