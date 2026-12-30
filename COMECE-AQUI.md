# Read90 · 2.2

Abra a pasta extraída Read90 no Claude Code e cole o conteúdo de PROMPT-CLAUDE-CODE.md. O projeto é para Mac com Apple Silicon. A interface aprovada está em design/inicio-aprovado.png. Para evitar conhecer as respostas antes do diagnóstico, não leia os arquivos reservados da pasta material como aluno.

## O que existe hoje

Este pacote reúne o PRD, o guia pedagógico, materiais de partida, questões de avaliação, contratos de dados e funções TypeScript executáveis. O aplicativo instalável ainda precisa ser construído pelo Claude Code. O desenvolvimento deve completar o banco de prática, importar o material, integrar o Claude, implementar a interface, testar o Mac e produzir os artefatos. A síntese do plano fica no PRD e os arquivos de autoria acompanham o ZIP.

## O que mudou na versão 2.2

- O Read90 pode comparar duas maneiras de praticar, em até 15% do tempo ativo planejado. Depois de 7 a 14 dias, verifica o que você consegue fazer em uma situação nova. Leitura e escrita têm resultados separados.
- O app mantém o treino habitual até ter evidências suficientes. Se o desempenho piorar ou a evidência deixar de ser confiável, o treino volta ao formato anterior. Você pode desligar a comparação em Preferências.
- A meta de 10% se refere a acertos independentes por hora nas atividades comparadas. É uma hipótese para testar durante o uso. O aplicativo mantém a rotina mesmo que os dados sejam inconclusivos.
- Os §§8.4–8.7 e 11.3 explicam as regras e os exemplos. O §13.5 detalha como persistir e recuperar o histórico.

## O que continua igual

- A geração de exercícios parte dos erros concretos e do plano local. A primeira questão abre mesmo com o Claude indisponível. Provas ficam separadas da geração. Em Evolução, a comparação semanal usa respostas reais e a velocidade é acompanhada da compreensão.
- A sessão regular tem 70 minutos ativos e uma pausa de 5. Quando houver disponibilidade, a intensiva usa 95 minutos e duas pausas. O teto continua em duas horas de agenda planejada. É possível dividir a sessão ou preservar a rotina com uma visita curta de manutenção. O programa conta 90 sessões, de modo que pausas e manutenção podem alongar o calendário.
- O desempenho em textos novos orienta a semana seguinte. Um acerto após ver a resposta não prova autonomia. Os quatro casos dos marcos 1, 30, 60 e 90 acrescentam tarefas completas à nota dos exercícios. Há um reteste opcional 30 dias depois do fim.
- O uso pessoal pelo Claude Code continua configurado exclusivamente para Sonnet 5.6 médio. Login, limite da assinatura, latência, qualidade do corretor e funcionamento no Finder precisam ser verificados no ambiente real.
- A matriz de 76 requisitos é uma lista de trabalho. A coluna de resultados começa vazia de aprovações. Os testes do código de referência são separados.

## Verificação do pacote

Na pasta Read90, com Node 24, estes comandos funcionam sem rede ou assinatura.

```sh
node referencia/verificar.mjs
node referencia/testar-adaptacao.mjs
node referencia/simular-politica.mjs
```

Os resultados esperados ficam em qa/resultado-referencia.txt e qa/simulacoes-politica.json. O arquivo qa/comparacoes.csv é um modelo vazio para dados do piloto. Consulte material/GUIA.md para instruções de autoria e avaliação. Os arquivos de texto usam UTF-8. Os testes das funções de referência não cobrem a integração com o Mac, o Claude ou o desempenho de um aluno real.
