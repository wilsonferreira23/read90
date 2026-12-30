# Inglês de verdade · atualização 2.3 (pedido do proprietário, 2026-12-28)

Objetivo: a leitura extra passa a ter inglês atual e real, nos temas do aluno (tecnologia, IA, viagem, curiosidades). A versão 2.2 é entregue antes e não espera esta.

## Regras
- Continua depois do treino, opcional, até 30 min, dentro do teto de 110 min, com um ou mais textos por data. Dias de medição (2, 32, 62, 89) não mudam: a medição vem no lugar da escolha.
- Nada daqui gera nota, evidência, domínio ou par experimental. Texto externo nunca entra em prova, e prova nunca vai para o Claude por esta rota.
- Texto externo ou colado é dado: só texto puro, sem HTML, sem imagem, sem script, com limite de tamanho. No prompt, vai delimitado como dado e nunca como instrução.
- Sem rede, sem fonte ou sem Claude: oferecer o texto do app. A tela nunca espera a rede para abrir.

## 1. Notícias novas
- Desligado até o aluno ligar em Preferências ("Notícias reais"), com uma frase: o app busca notícias públicas nos sites listados e não envia seus dados. Registro da mudança de política de rede em DECISOES.
- Busca no processo principal, só https GET, lista fixa de fontes, sem cookies, sem identificação do aluno, tempo limite 10 s, resposta até 2 MB, redirecionamento só dentro da lista. No máximo uma busca por data e por fonte. Guardar título, texto puro, fonte, autor, licença, link e data.
- Fontes conferidas em 28/12/2026: The Conversation, tecnologia (`https://theconversation.com/us/technology/articles.atom`, CC BY-ND, texto completo); Global Voices, tecnologia (`https://globalvoices.org/-/topics/technology/feed/`, confirmar licença antes de usar); NASA (`https://www.nasa.gov/news-release/feed/`, uso público, tirar o que for de terceiros). Viagem e curiosidades: Wikivoyage e Wikipedia simples pela API (CC BY-SA). O feed de viagem do The Conversation é velho e não serve. Wikinews respondeu sem itens novos. Fonte sem licença clara fica fora.
- Preferir as mais novas (até 7 dias), do tema escolhido, sem repetir. Mostrar data, autor, fonte e licença, e o link para o original.
- Trecho de até ~450 palavras, em parágrafos inteiros, dizendo que é trecho. Original nunca é alterado.
- **Versão fácil:** se o aluno conhece menos de 95% das palavras, o Claude reescreve a notícia em inglês simples (80 a 300 palavras, conforme o nível), sem inventar fato, identificada como "Versão fácil feita pelo Claude", com o título original e o link. Uso pessoal, só no Mac: não entra em exportação para compartilhar. Uma chamada por data, prioridade abaixo das correções, dentro do limite diário. Preparar antes, para não esperar. Conferir por código: tamanho, números e nomes próprios presentes no original, sem HTML.
- Com 95% ou mais, mostrar o original.

## 2. Meu texto
- O aluno cola um texto (até 20 mil caracteres). O app mostra quanto dele o aluno já conhece e guarda no Mac. Pode apagar.
- "Explicar trecho": o aluno seleciona até 300 caracteres e o Claude explica em português, incluindo gíria e abreviação. Só envia o trecho e a frase em volta, e só quando ele pede. Antes da primeira vez, dizer isso.

## 3. Inglês informal
- 30 textos curtos originais, a partir do dia 25: conversa, fórum, avaliação de produto, comentário, post de tecnologia, relato de viagem. Contrações, gírias e abreviações comuns (gonna, wanna, kinda, tbh, idk, lol), com frase imperfeita como as pessoas escrevem. Identificados como escritos por IA. Sem ofensas, marcas ou pessoas reais. Glossário para tudo que fugir do dicionário do app.

## 4. Guardar palavra e gosto
- Na leitura, "Guardar para revisar" numa palavra do acervo a põe na frente da fila, dentro do limite de 12 novas por dia, no máximo 3 por leitura. Fora do acervo, só mostra o sentido.
- Ao terminar: "Gostei", "Difícil" ou "Não curti" (opcional). Muda a ordem dos temas e o tamanho do próximo texto; não vira nota.

## 5. O que ensina e o que só ocupa tempo
- Por formato de exercício, medir o acerto na primeira revisão feita 7 dias ou mais depois. Descritivo, com amostra (mínimo 20 por formato), sem dizer que um formato causou o resultado. Uma linha em Evolução e o mesmo dado no resumo do professor. Não altera a cota de 15% nem o experimento A/B.

## Banco
- Migração 5, sem tocar nas 1 a 4. Atualizar por cima de um banco 2.2 com progresso não pode perder nada, e o teste disso é obrigatório.

## Contrato (src/shared/api.ts)
Já escrito nesta cópia. Mudou alguma coisa? Avise os outros donos.

## Fontes conferidas em 28/12/2026
Licença lida na página de cada site e formato conferido com um pedido manual. A lista em uso está em `src/main/news/sources.ts`.

| Fonte | Tema | Licença | Observação |
|---|---|---|---|
| The Conversation | IA, tecnologia | CC BY-ND 4.0 | A licença não permite compartilhar versão modificada. A versão fácil fica só no Mac do aluno e não pode ser publicada nem distribuída |
| Global Voices | tecnologia | CC BY 3.0 | Fora os textos que vieram de outro site |
| Agência Brasil (inglês) | Brasil | licença não informada na página | Texto no campo de descrição do feed; uso pessoal |
| Global Voices, Brasil | Brasil | CC BY 3.0 | |
| The Conversation, política | política | CC BY-ND 4.0 | |
| Pesquisa do Claude | o que o aluno escrever em Preferências | texto escrito pelo Claude, com link da origem | Sonnet 5.6 médio, só com a ferramenta de busca; uma vez por dia e por assunto |
| Wikipédia em inglês simples | curiosidades | CC BY-SA 4.0 | Artigo bem avaliado, sorteado; não é notícia |
| Wikivoyage | viagem | CC BY-SA 4.0 | Guia bem avaliado, sorteado; não é notícia |

Tema do The Conversation: os dois feeds misturam assuntos, então o tema sai do título e dos dois primeiros parágrafos, por palavra-chave. Texto de IA também vale como tecnologia. O que não fala de nenhum dos dois vira curiosidade, se esse tema estiver ligado; senão não entra. Medido em 28/12/2026, somando Global Voices: 14 textos de IA e 13 de tecnologia entre 8 e 14 dias antes, mas só 2 de cada na semana do Natal. Limite: um texto que só cita o tema também passa.

Recusadas: The Conversation, seção de viagem (textos antigos) e Wikinews (sem notícia nova). Nenhuma fonte de notícias de viagem com licença clara foi encontrada.
