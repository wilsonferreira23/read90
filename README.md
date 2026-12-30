<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagens/capa-escuro.png">
  <img src="docs/imagens/capa-claro.png" alt="Read90. Do zero à sua primeira conversa escrita em inglês. A frase cresce em três linhas: She is my friend, from work, not my sister.">
</picture>

**Você não é ruim de inglês. Só passou tempo demais marcando a resposta certa e tempo de menos escrevendo a sua.**

No Read90 você escreve desde o primeiro dia. Começa com quatro palavras. A frase cresce um pedacinho por vez e, quando você percebe, está respondendo uma mensagem inteira em inglês, sem copiar de ninguém.

Tem preguiça de estudar? Perfeito. Você abre, aperta um botão e o app decide o resto.

## Olha a diferença em 18 dias

Estas são frases que o app te pede para escrever, sozinho:

| Dia | O que você escreve |
|---|---|
| 2 | She is my friend. |
| 8 | I work in the morning and study English at night. |
| 12 | Who is she and what does she want to know? |
| 18 | I didn't see your message yesterday because I worked late. |

E ainda faltam 72.

## Por que o Read90 e não os outros?

| | Apps de tocar na resposta | Só o ChatGPT | **Read90** |
|---|---|---|---|
| **O que você faz** | escolhe entre opções prontas | conversa, se souber o que pedir | **escreve com as suas palavras** |
| **Quem decide o estudo** | a trilha do app | você | **o app, pelo que você erra e acerta** |
| **Quando você erra** | repete a questão e segue | corrige, e a conversa acaba ali | **o erro volta dias depois, em outra frase, até você acertar sozinho** |
| **Como sabe que melhorou** | pontos e ofensiva | ele não mede | **uma medição por semana, com frases que você nunca viu** |
| **Se você some três dias** | perde a ofensiva | nada acontece | **continua de onde parou, sem castigo** |

## Dá uma olhada

<table>
  <tr>
    <td width="50%"><img src="docs/imagens/hoje.png" alt="Tela Hoje, com as partes do treino do dia e um botão para começar"><br><b>Um botão.</b> O treino do dia já está montado.</td>
    <td width="50%"><img src="docs/imagens/conserto.png" alt="Frase She my friend, com um espaço aberto onde falta o verbo"><br><b>Errou? Conserta só o pedaço errado.</b> O resto já é seu.</td>
  </tr>
  <tr>
    <td><img src="docs/imagens/leitura.png" alt="Texto curto em inglês com uma pergunta em português"><br><b>Histórias com graça.</b> O Tank é enorme e tem medo de chapéu.</td>
    <td><img src="docs/imagens/jogo.png" alt="Jogo em pixel art em que um robô segue ordens escritas em inglês"><br><b>Joguinho no meio do treino.</b> O robô só anda se você entender a ordem.</td>
  </tr>
</table>

## Feito para você voltar amanhã

- **Notícias do que você curte.** Escreva "programação", "IA" ou "futebol" e leia sobre isso em inglês, no seu nível.
- **Travou? Pergunte.** Dá para tirar a dúvida ali na tela, em português, sem sair do treino.
- **Pausa de verdade.** O intervalo tem meditação curta, em português.
- **Fechou no meio? Tranquilo.** O app guarda até a frase que você estava escrevendo.

## Bora começar

O Read90 roda no Mac com chip Apple (M1 em diante).

<details>
<summary><b>Instalar no meu Mac</b></summary>
<br>

Instale o [Node.js 24](https://nodejs.org), abra o Terminal e cole:

```sh
git clone https://github.com/wilsonferreira23/read90.git
cd read90
npm ci
npm run package:mac
```

Abra o `.dmg` que apareceu na pasta `release`, arraste o Read90 para Aplicativos e aperte **Começar diagnóstico**.

Para a IA corrigir seus textos, tirar dúvidas e buscar notícias, conecte a sua conta Claude em Preferências. O [manual](docs/MANUAL.md#configurar-o-claude) mostra como.

</details>

## Perguntas rápidas

**Nunca estudei inglês. Consigo?**
Sim, ele foi feito para começar do zero. Tudo é explicado em português.

**Onde eu chego em 90 treinos?**
O objetivo é você ler textos simples e escrever suas próprias mensagens em inglês. O foco é leitura e escrita. Falar fica para depois.

**Quanto tempo por dia?**
De 1h15 a 2h, já com as pausas. Só tem meia hora hoje? Faça meia hora: o treino continua de onde você parou.

**Meus textos ficam onde?**
No seu Mac. A IA só lê o que você autorizar.

---

Quer ver como funciona por baixo? [Manual](docs/MANUAL.md), [método](docs/METODO.md), [arquitetura](docs/ARQUITETURA.md) e [licenças](docs/LICENCAS.md).
