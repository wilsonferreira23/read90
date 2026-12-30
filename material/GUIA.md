# Leitura e escrita em situações reais · especificação de conteúdo v2.2

## Como iniciar um piloto sem esperar o aplicativo inteiro

Entregar primeiro um recorte vertical dos dias 1–7 em perfil de teste. Implementar o restante dos 90 dias em seguida. Seguir §§5.3 e 14.2.1 para o acervo mínimo, a geração e a separação das provas. Usar §11.2 para os pares semanais e as medidas de tempo. Em produção, o primeiro diagnóstico não exige conhecimento prévio. Mostrar uma questão por vez, aceitar “Ainda não sei” e explicar que a prova serve para localizar o ponto de partida. Não imprimir chaves ou relatórios com respostas reservadas antes da aplicação. Um iniciante pode não entender nenhuma das três faixas. Se houver três desistências consecutivas, oferecer “Essas tarefas ainda estão difíceis”. Permitir marcar de uma vez as restantes daquela faixa como desconhecidas, com confirmação e identificação de que foi uma resposta agrupada. Não confundir com falha técnica.

Usar o item de prática do dia 1 após a coleta reservada. Exibir “I'm Kim. I'm a designer.”, explicar em uma linha a construção e ocultar. Dar a tarefa de produção em outra profissão. Se o aluno escrever “I am Luiz. I am teacher.”, reconhecer nome e profissão, ensinar o artigo e pedir reconstrução. Em outra oportunidade, trocar a profissão por uma que exija “an”. Registrar o que foi produzido sem ajuda. Não exigir “an” antes da explicação ou usar erro no artigo para invalidar o nome. Oferecer o encerramento com evidência de uma frase escrita pelo aluno.

## Inventário e regras de importação

| Arquivo | Uso | Restrição |
|---|---|---|
| habilidades.json | 90 objetivos com dependências anteriores e 89 exemplos guiados com tarefa de produção | O último nó encerra a jornada, sem prévia de prova. Os exemplos são ponto de partida para o catálogo extenso do §5.3 |
| sentidos.csv | 24 usos de cinco verbos polissêmicos | Cada sentido tem cartão próprio por modalidade. Não fundir por grafia |
| provas-reservadas.json | 10 formulários originais de 12 itens, com leitura e escrita nas três faixas | 9 marcos e 1 reteste pós-programa. Não são exames certificados |
| casos-reservados.json | 5 grupos de 4 tarefas funcionais de leitura e escrita | Dia 1, 30, 60, 90 e pós-programa. Responder a leitura antes de expor o pedido escrito |
| fontes-externas.json | 9 trechos curtos de páginas públicas, com URL, autoria institucional, tarefa e referência | 8 de prática e 1 reservado. Preservar crédito e link. Não usar como orientação atual de serviço |
| ../qa/calibracao.json | 40 pares contrastivos para verificar se o corretor identifica o alvo expresso | Não enviar expectedTarget ou exemplos pareados à IA |
| ../referencia/ | Funções TypeScript sem dependências de produção e verificações com Node 24 | Complementam, sem substituir, o domínio, os testes de CLI e o app |

**Esquema de entrada.** Os JSON de conteúdo são tabelas de autoria compactas. Importadores explícitos devem gerar os itens completos previstos em contratos/item.schema.json. Validar na compilação do conteúdo. A interface só recebe uma projeção pública sem soluções. Falha de importação deve localizar arquivo, ID e campo. Nos treinos, não expor a dica como se fosse pergunta. Antes de reutilizar um exemplo já apresentado, trocar cenário, pessoa, objeto ou intenção de forma substancial.

1. Para habilidades, mapear day, id, prerequisites, goal e pattern ao grafo. Gerar uma exposição guiada usando practice.model. Em apresentação distinta, usar practice.instructionPt como estímulo de escrita e practice.exampleEn como uma solução privada. A frase de explicação pode conter a resposta. Reservá-la para o feedback. Se a forma não for explicitamente obrigatória, aceitar paráfrase. Exemplo “She is based in Recife” pode atender à intenção de localização sem comprovar uso de lives.
2. Manter o estado de cada nó por leitura e escrita. Se uma tarefa contém três verbos, medir só o alvo primário definido antes do envio. Para verificar os demais, gerar tarefas dirigidas novas. Exemplo do dia 17, separar ir, ver e tomar café em went, saw e had coffee. Os nós de revisão 76, 77 e 89 indicam alternativas padrão e devem ceder ao erro mais relevante do aluno. Dia 90 não possui modelo de prática.
3. Ampliar o vocabulário a partir das próprias passagens, em vez de supor que milhares de palavras já foram catalogadas. Gerar inventário de lema, sentido, construção e exemplos com fonte, modalidade, contexto e contagem de textos distintos. Ordenar primeiro por utilidade na tarefa e recorrência em fontes variadas. Descartar nomes próprios, siglas e falsos padrões. Rotular a frequência como interna ao acervo. Não alegar frequência geral do inglês a partir de um corpus pequeno. Para expansão externa, importar somente listas com origem e licença documentadas. Não contabilizar palavras vistas como dominadas.
4. Em provas, mapear READ para passageEn e WRITE de transformação para stimulus. Usar pt-BR ou value para leitura e en-US para escrita. As perguntas de números e horas aceitam formas naturalmente equivalentes. Cada fato privado recebe um ID e é crítico para a pergunta. Se a tarefa exigir álgebra ou conhecimento externo, reformular antes de congelar o instrumento. Dados de contexto são fictícios. Em composição, extrair e congelar critérios da instrução, separando significado obrigatório e estilo. A resposta sugerida pode conter detalhes opcionais, como valor de exemplo. Nunca exigi-los se o pedido não os fixou. Determinar pontos críticos e erros de sentido antes do primeiro uso. Não permitir ajuste da rubrica após ver a resposta.
5. Casos, reteste e fonte externa final têm duas apresentações vinculadas, com IDs distintos. O segundo pedido pode revelar fatos. Bloquear alterações da resposta de leitura depois de avançar. Na escrita aceitar equivalentes que cumpram integralmente a intenção. Manter as versões de formulário usadas e as rubricas congeladas. Não gerar reavaliação a partir de simples alteração de nomes. Reservar alternativas para falha técnica antes do lançamento.
6. Provas são independentes da prática do aplicativo por separação de material. Os formulários e seus gabaritos foram escritos com assistência de IA. Eles não têm calibração psicométrica externa. A revisão pelo mesmo modelo em outra chamada não constitui consenso de avaliadores independentes. Atribuir nível de confiança à evidência coletada. Correções com contradição ou ambiguidade permanecem inconclusivas.

## Ampliar contato com inglês autêntico

Manter o Mac e o celular no idioma desejado. Uma trajetória inicial leve pode começar depois do primeiro marco. Além dos nove trechos incluídos, o usuário pode acrescentar texto autorizado de documentação, mensagem ou instrução que já queria compreender. Nunca exigir importação. Não ler automaticamente histórico, arquivos privados ou tela. Exigir consentimento específico antes de mandar trechos pessoais ao Claude. Remover do texto de treino dados de pessoas, chaves e identificadores. Armazenar uma cópia do texto usado para tornar a comparação reproduzível quando permitido.

Após o dia 30, oferecer por padrão uma tarefa de material externo por semana usando uma coleção revisada e ampliada no build. O catálogo fornecido não cobre todas as semanas. Completar com material de gêneros diversos e licenças verificadas. Não preencher cota com material sintético rotulado como autêntico. Se faltar uma fonte, usar atividade original identificada e registrar a lacuna no relatório. Mostrar o trecho intacto antes de ajudar, sem simplificar o estímulo usado na medição. Correção e instrução ficam separadas. Recomendação para as versões futuras do acervo, incluir uma nota curta de versão, uma discussão informal autorizada e um manual técnico, além de textos institucionais.

Os excertos incluídos são breves e atribuídos. Verificar direitos e eventuais condições de reprodução antes de comercializar material ou distribuir o aplicativo a terceiros. O cadastro de fontes inclui a página consultada, que pode mudar. A pergunta sempre se refere ao excerto congelado. A fonte do dia 90 não é exposta nas telas de treino.

## Mapa da falha à intervenção

| Observação em duas situações | Pergunta diferencial | Próxima ação |
|---|---|---|
| “Didn't went” | Identifica qual frase ocorreu ontem? Consegue completar “Did she ___?” | Se entende o tempo e erra a forma, ensinar auxiliar + base. Depois trocar go por see |
| Confunde horário antigo e novo | Localiza from e to sem ter de escrever inglês? | Comparar duas mensagens com direções opostas, cobrar confirmação independente |
| Troca “não precisa” por “não pode” | Consegue decidir se a ação é permitida? | Contrastar opção, obrigação e proibição. Medir a consequência em outro domínio |
| Só escreve com modelo | Produz outra intenção depois de ocultar a solução? | Alternar reconstrução curta e mensagem livre com outra finalidade |
| Lê texto pedagógico e falha no original | Falta vocabulário, condição ou estrutura? | Isolar uma frase do original, explicar um obstáculo, testar outra fonte do mesmo gênero |
| Resposta correta por estrutura alternativa | A regra era solicitada explicitamente? | Manter sucesso comunicativo e pedir a forma específica em outro item |
| Queda em uma única família | Acerta dois controles familiares? | Se sim, cuidar da lacuna. Se não, perguntar se precisa de pausa. Sem diagnóstico psicológico |

Guardar observação, hipótese provisória, teste, resultado e intervenção. Não converter isso em rótulo pessoal. Em episódios repetidos, alternar situações. Critério para reduzir ajuda é o desempenho em material diferente.

## Como preparar as comparações da versão 2.2

Cada linha abaixo é um cenário didático para autores. Preparar previamente os formatos A e B para cada alvo e um teste independente que funcione com qualquer atribuição. O sorteio só acontece depois que as quatro opções e as duas verificações estiverem prontas. Os exemplos ilustram um resultado possível do sorteio. Guardar o texto de avaliação fora da apresentação inicial. Ajustar extensão, frequência do vocabulário, exposição anterior e tempo previsto antes de aceitar o par.

| Modalidade e objetivo | Treino do primeiro alvo com A | Treino do segundo alvo com B | Verificações após 7 a 14 dias |
|---|---|---|---|
| WRITE · negar uma ação concluída | Pedir em inglês a mensagem “Ontem eu não enviei o convite”. Alvo SEND | Mostrar “We didn't open the box.”, ocultar e pedir que o aluno diga que não abriu a janela. Alvo OPEN | Em mensagens separadas, avisar ao colega que a equipe não enviou o relatório e informar ao suporte que o cliente não abriu o arquivo. Pedir explicitamente o passado com did e os verbos indicados em português |
| READ · interpretar uma mudança de horário | “The class moved from 2 pm to 4 pm.” Perguntar a nova hora da aula. Alvo FROM…TO | “The tour starts at 6 pm instead of 5 pm.” Pedir os dois horários e como se sabe qual vale. Alvo INSTEAD OF | Em avisos separados, interpretar “The call has changed from 8 am to 10 am.” e “The bus now leaves at 9 am instead of 7 am.” Pedir apenas o horário válido em cada caso, sem destaques |

Em WRITE, aceitar contrações e formas completas, exigir agente, ação, objeto e negação corretos e julgar o verbo na forma base após did. Em READ, aceitar horários equivalentes em português ou formato de 24 horas. Corrigir cada tarefa de acompanhamento com a mesma regra nos dois métodos. Apresentar as tarefas em ordem independente do sorteio de métodos e sem mostrar a avaliação da primeira antes de receber a segunda, para não ensinar a resposta. Se a prática de um alvo ensinar diretamente a solução do seu par, selecionar outro ou invalidar a comparação. Registrar resposta funcional por paráfrase separadamente da evidência da estrutura pedida.

**Uso do tempo.** Exemplo para uma sessão de 70 minutos ativos com saldo experimental inicial de 630 segundos. Reservar 180 segundos para dois testes de acompanhamento, 240 para um par de escrita e 150 para um par de leitura. Restam 60 segundos. Se a atividade favorecida mais curta exigir 90, devolver o tempo ao planejamento habitual. Se faltar material, não criar um par artificial. Não usar o saldo como meta.

**Durante o piloto.** O arquivo qa/comparacoes.csv registra uma linha por marco, modalidade, protocolo e horizonte. Usar frações brutas e segundos no armazenamento. As colunas de diferença e ganho já indicam as unidades de exibição. Deixar células de estimativas vazias se faltar base, registrar o motivo e apresentar o tamanho da amostra. O horizonte de 30 dias permanece descritivo. Não misturar seus resultados à decisão principal. O identificador de uma decisão permite verificar o método escolhido sem expor respostas privadas no arquivo.

## Calibração do corretor

Este é um ensaio de qualidade de produto, sem acesso a provas da jornada. Os pares de qa/calibracao.json avaliam exclusivamente o alvo indicado. Rótulo falso significa que aquele alvo falhou, mesmo que a mensagem seja compreensível. A distinção aparece em casos como “Did he went”. A resposta positiva é um exemplo, não um texto a memorizar.

- Antes de rodar, revisar manualmente as etiquetas e a ambiguidade. Incluir 20 amostras reais anonimizadas de escrita livre quando disponíveis e com autorização, separadas dos pares curtos. Dois leitores competentes em inglês podem adjudicar divergências. Sem essa revisão registrar “referência provisória”. Amostra pequena nunca demonstra precisão geral.
- Separar 60 exemplos de desenvolvimento e 20 de validação. O par inteiro fica na mesma partição. Embaralhar, usar ID opaco e expor ao corretor apenas o pedido, a resposta e o critério expresso, sem rótulo, alternativa, sufixo, dimensão ou posição. Não mostrar os casos reservados a quem ajusta prompts antes do congelamento da versão. O arquivo é local, separação por procedimento, sem alegar sigilo contra o próprio desenvolvedor.
- Executar com consentimento, Sonnet 5.6 médio e o mesmo fluxo da produção. Em mais de uma data se atingir o limite. Registrar quantas corretas foram aceitas, quantas incorretas foram rejeitadas, falsos positivos, falsos negativos, inconclusivos, falhas técnicas, tempo e quantidade de chamadas. Ponderar risco de negar, inverter ou mudar prazo.
- Alvo provisório de lançamento para o conjunto reservado de 20, pelo menos 18 decisões corretas, sem aceitação de inversões críticas e pelo menos 9 das 10 variantes válidas aceitas. Inconclusivos ficam no denominador. Medir consistência repetindo dez itens em ordem diferente. Buscar pelo menos nove decisões estáveis. São critérios de engenharia, não garantias pedagógicas. Sem execução real, AC47 fica não executado. Com falha, manter revisão local ou pendente para a família problemática, corrigir a causa e criar novo conjunto reservado antes da validação seguinte.
- Na análise de latência, registrar duração entre envio, persistência e feedback útil em pelo menos 20 chamadas autorizadas. Apresentar mediana e p95 pelo método do posto mais próximo, tipo de tarefa e taxa de timeout. Se a espera bloquear o fluxo, preparar instruções locais e antecipar exercícios não dependentes. Nunca mostrar uma resposta correta antes de receber parecer válido. Não alternar para outro modelo.

## Piloto com o proprietário

**Primeiro dia.** Registrar desempenho independente, tempo real até escrever a primeira frase, desistências e amostra original. Antes de exibir percentuais, abrir uma evidência legível. Se o aluno ficar preso sem conseguir responder, reduzir a tarefa e permitir treino guiado no mesmo dia.

**Após sete treinos.** Contar quantas aberturas levaram a escrita real, quantas interrupções foram retomadas e quantos erros confirmados de correção ocorreram. Se dois dias forem adiados por carga, rever duração. Se houver erro crítico do avaliador, corrigir a família antes de aumentar dificuldade. Se as respostas fáceis parecem decoradas, priorizar tarefas novas.

**Dias 30, 60 e 90.** Comparar separadamente os quatro casos e as respostas integrais. Exemplos devem demonstrar o que passou a ser possível. Comparar o grau de ajuda e preservar resultados ruins. Se a média subir mas a atuação prática não melhorar em dois marcos, trocar parte do treino por leitura de fontes variadas e escrita com objetivo verificável. Não alterar a prova para refletir a melhoria desejada.

**Fim e retenção.** Resultado desejado interno, pelo menos três dos quatro casos novos com leitura e escrita funcionais sem ajuda, sem erro crítico no caso solicitado pelo aluno como prioritário e confirmação em texto de origem externa. Se a pessoa já começa nesse patamar, demonstrar avanço com tarefas mais exigentes à parte, sem trocar a linha de base. Um mês após o fim, comparar novas situações com as mesmas exigências. O programa continua finalizado. No relatório, diferenciar conclusão, evidência observada e limites. Um piloto individual não permite prometer resultados para outros brasileiros.

O arquivo qa/piloto.csv começa vazio de resultados. Em AC54, anexar os valores observados, texto de exemplo com autorização e decisão tomada em cada marco. Enquanto o piloto não existir, indicar pendente.

## Leituras de referência para as escolhas pedagógicas

- [Rice e Tokowicz, revisão de treino de vocabulário de adultos](https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/abs/review-of-laboratory-studies-of-adult-second-language-vocabulary-training/18F0A5D1FFC829CE05931B2EEE83124A) — distinguir reconhecimento, associação de significado e recuperação.
- [Kim e Webb, meta-análise sobre prática espaçada](https://doi.org/10.1111/lang.12479) — revisar em momentos diferentes e medir atraso, sem derivar um calendário universal.
- [Webb, Uchihara e Yanagisawa, aprendizagem incidental](https://www.cambridge.org/core/journals/language-teaching/article/how-effective-is-second-language-incidental-vocabulary-learning-a-metaanalysis/E38E3468FD2090B1FA3051051DE8E70C) — combinar leitura por interesse com produção e verificação.
- [Yanagisawa, recuperação receptiva e produtiva](https://www.jstage.jst.go.jp/article/katejournal/30/0/30_11/_article/-char/en) — motivação para separar os testes de leitura e escrita. Os limites do estudo impedem inferir o resultado de um programa inteiro.

Estas referências fundamentam decisões gerais. Não validam o código, as metas numéricas, os formulários, os intervalos específicos ou a eficácia do Read90.
