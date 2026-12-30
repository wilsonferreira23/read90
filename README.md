<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/imagens/capa-escuro.png">
  <img src="docs/imagens/capa-claro.png" alt="Read90. Do zero à sua primeira conversa escrita em inglês. A frase cresce em três linhas: She is my friend, from work, not my sister.">
</picture>

Você já tentou aprender inglês e parou no "the book is on the table"? O Read90 começa com uma frase de quatro palavras e, em 90 treinos, vai aumentando até você ler um texto e responder uma mensagem **com as suas palavras**.

Você abre, clica em um botão e treina. O app escolhe o que vem, percebe onde você erra e traz aquilo de volta até você acertar sozinho.

## Como é por dentro

<table>
  <tr>
    <td width="50%"><img src="docs/imagens/hoje.png" alt="Tela Hoje, com as partes do treino do dia e um botão para começar"><br><b>Um botão por dia.</b> Nada de escolher lição.</td>
    <td width="50%"><img src="docs/imagens/conserto.png" alt="Frase She my friend, com um espaço aberto onde falta o verbo"><br><b>Errou? Só a parte errada abre.</b> O que você acertou fica.</td>
  </tr>
  <tr>
    <td><img src="docs/imagens/leitura.png" alt="Texto curto em inglês com uma pergunta em português"><br><b>Histórias, não frases soltas.</b> Clique numa palavra para ver o sentido.</td>
    <td><img src="docs/imagens/jogo.png" alt="Jogo em pixel art em que um robô segue ordens escritas em inglês"><br><b>Um jogo no meio.</b> O robô só obedece se você entender a ordem.</td>
  </tr>
</table>

## O seu primeiro dia

1. **Você responde o que souber.** Não sabe? Clique em "Ainda não sei". O app usa isso para achar o seu ponto de partida.
2. **Aprende as primeiras palavras,** cada uma dentro de uma frase, com áudio.
3. **Lê um texto curto** e responde em português o que entendeu.
4. **Escreve em inglês** e vê o que ajustar.

O treino tem pausas e vai até 1h50. Precisou parar? Feche. Ele volta na mesma questão, com o que você já tinha escrito.

## O que ele faz de diferente

- **Você escreve desde o começo.** Reconhecer a resposta certa numa lista é fácil. Lembrar dela na hora de escrever é o que fica.
- **O erro volta.** No dia seguinte, na semana seguinte, em outra frase.
- **A frase cresce.** Primeiro *She is my friend.* Depois *She is my friend from work.* Você nunca pula de quatro para vinte palavras.
- **Você vê se está aprendendo.** Toda semana há uma medição com frases que nunca apareceram no treino.
- **Sem culpa.** Faltou um dia? Nada zera, ninguém cobra. O próximo treino está esperando.

São 291 textos corridos com perguntas, 174 mensagens para escrever e mais de 1.000 palavras, das mais usadas para as menos usadas.

## Comece

Você precisa de um Mac com Apple Silicon (M1 ou mais novo), macOS 13 ou mais novo e [Node.js 24](https://nodejs.org).

```sh
git clone https://github.com/wilsonferreira23/read90.git
cd read90
npm ci
npm run package:mac
```

Abra o arquivo `.dmg` que apareceu na pasta `release`, arraste o Read90 para Aplicativos e clique em **Começar diagnóstico**.

**Para ter um professor corrigindo seus textos,** ligue a sua conta Claude em Preferências. Sem ela os treinos funcionam, e os textos livres ficam guardados até você conectar. O passo a passo está no [manual](docs/MANUAL.md#configurar-o-claude).

## Perguntas de quem está começando

**Não sei nada de inglês. Serve para mim?**
Serve. As instruções são em português, e os primeiros textos usam frases como "This is my street".

**Vou ficar fluente em 90 dias?**
Não, e desconfie de quem promete. A meta é você conseguir ler e escrever mensagens e textos simples do dia a dia. O app treina leitura e escrita, não conversa falada.

**E se eu não conseguir fazer todo dia?**
Faça quando der. São 90 treinos, não 90 datas.

**Meus textos vão para onde?**
Suas respostas ficam no seu Mac. Só saem para o Claude corrigir, e só depois que você autorizar.

## Para quem quer ver o código

Electron, React e TypeScript, com SQLite no próprio Mac.

| Documento | O que tem |
|---|---|
| [Manual](docs/MANUAL.md) | instalação, backup, dados e comandos de desenvolvimento |
| [Método](docs/METODO.md) | como o treino é montado e o que foi medido |
| [Escada de Frases](docs/ESCADA.md) | a frase que cresce e a medição da semana |
| [Arquitetura](docs/ARQUITETURA.md) | módulos e contratos |
| [Licenças](docs/LICENCAS.md) | fontes, listas de palavras e áudios de terceiros |

O código é de uso pessoal. As meditações em português têm licença que não permite uso comercial.
