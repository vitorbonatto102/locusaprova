# Motor de memória e revisão adaptativa

## Auditoria do algoritmo anterior

O motor anterior atualizava `mastery` por média incremental e multiplicava `stabilityDays` após um acerto. Erros recebiam sobretudo intervalos fixos de 6, 18 ou 30 horas. O plano pontuava *questões* com pesos para revisão vencida, domínio, erro e proximidade da prova. Consultava apenas as 80 tentativas mais recentes do objetivo ativo. Isso perdia evidência antiga na recomendação, não distinguia bem acertos espaçados de repetição imediata, não mantinha memória por subassunto e podia sugerir repetidamente o mesmo item. O indicador percentual era uma escala interna, sem calibração empírica para ser chamado de probabilidade de retenção ou domínio.

## Registro e reconstrução

As tabelas `locus.objective_attempts` e `locus.attempts` são o histórico durável. Nenhuma tentativa antiga é apagada nem convertida em uma nota inventada. Cada leitura do plano reconstrói a memória a partir das tentativas do aluno, em ordem cronológica. Para questões objetivas, a mesma tentativa atualiza os nós de assunto e de subassunto indicados no item. Os nós idênticos são compartilhados entre OAB 1ª fase, PF e PRF, inclusive quando o aluno muda de objetivo. A 2ª fase Penal reconstrói a memória das habilidades a partir do crédito parcial da rubrica; essa evidência discursiva continua separada da objetiva. O snapshot em `knowledge_mastery` ou `mastery` guarda o último estado e a próxima revisão, para consultas e compatibilidade. A origem da verdade é o histórico de tentativas de cada usuário.

As escritas são transacionais, serializadas por aluno e idempotentes por sessão e questão. A reconstrução após uma resposta é feita dentro da mesma transação que grava a tentativa e agenda a revisão. O filtro `user_id` é aplicado antes do replay. O histórico de erros e os registros de revisão permanecem separados e auditáveis.

## Regra de memória

`lib/memory-engine.mjs` implementa uma **heurística própria**, inspirada no princípio de prática de recuperação e espaçamento. Não é FSRS nem SM-2 e não estima probabilidade estatística de recordar.

Uma observação contém resultado (0 a 1, incluindo crédito parcial no Penal), confiança prévia (1 a 5), dificuldade curada, questão ou exercício, sessão e instante. Cada nó guarda internamente estabilidade em dias, força ordinal, dias de acerto seguro, itens distintos, sequência recente de qualidade, última recuperação e próxima revisão.

- Erro com confiança 4–5 reduz fortemente a estabilidade, marca possível conceito incorreto e agenda revisão em cerca de 6 horas. Outro erro agenda em cerca de 18 horas.
- Acerto com confiança 1–2 ou resposta parcial é evidência frágil; não consolida e volta em cerca de um dia.
- Acerto seguro espaçado em outro dia, outra sessão e uma questão diferente aumenta mais a estabilidade. Repetir a mesma questão na mesma sessão produz ganho pequeno.
- Um nó só é `consolidated` após acertos seguros em pelo menos três dias, pelo menos duas questões diferentes e força interna suficiente. `at-risk` indica que a revisão calculada já venceu. `relearn` indica falha após estudo; `misconception`, erro seguro ainda não contrariado por recuperação segura em novo dia e novo item. `unknown` representa falta de evidência ou primeira resposta frágil; `unstable`, aprendizagem ainda insuficiente.
- O intervalo de sucesso cresce com a estabilidade, espaçamento, variedade e dificuldade. Há limites operacionais de 18 horas a 90 dias para o agendamento, sem promessa de retenção.

O erro original só é marcado como resolvido após acerto naquela questão. Uma resposta correta em outro item do mesmo assunto atualiza a memória e a revisão do nó, preservando o erro específico no caderno.

## Plano e sessões

O plano ordena assuntos e subassuntos por estado de memória, atraso da revisão, erro aberto e proximidade da prova. Cada sugestão traz razões legíveis, como “Erro com alta confiança”, “Revisão vencida” ou “Em risco de esquecimento”. A proximidade da prova aumenta a urgência dos nós ainda frágeis nos 28 dias anteriores; uma data passada não aumenta prioridade. O aluno continua livre para abrir outro card ou treinar por disciplina/assunto.

O orçamento da sessão objetiva é de aproximadamente 3 minutos por questão, sem ultrapassar a quantidade configurada. Revisões por card têm de 3 a 6 **questões distintas**. Se houver menos de três no assunto, a sessão busca itens da mesma disciplina e depois de outras áreas, mostrando no produto que a cobertura é pequena. Itens vistos hoje ou muitas vezes recebem penalidade de exposição; a seleção favorece variedade de pergunta, matéria e dificuldade. Com um banco finito, uma pergunta voltará quando as alternativas se esgotarem. A 2ª fase Penal usa o mesmo estado de memória por habilidade, respeita o orçamento real em minutos e explica cada atividade sugerida.

## Indicadores e limitações

As telas mostram contagens de nós consolidados, em risco e para reaprender, além do estado de assuntos e subassuntos. A evolução registra essas contagens nos dias com atividade e no dia atual. Acertos por disciplina e notas de simulado continuam sendo medidas separadas. A escala numérica interna não aparece como percentual de memória ou chance de aprovação.

Ainda faltam calibração prospectiva com coortes consentidas, auditoria pedagógica de dificuldade, maior cobertura de itens distintos em alguns assuntos e uma estratégia de replay incremental para históricos muito grandes. A curva atual é uma regra de produto testável, não uma estimativa cientificamente validada de retenção. O histórico antigo é reinterpretado pela mesma versão da regra; mudanças futuras na regra poderão alterar a data calculada ao reler tentativas antigas. A linha do tempo agrupa datas no horário de Brasília. Respostas do simulado de 80 itens, que são registradas como prova completa sem confiança por questão, não entram no motor de memória.

## Testes

`tests/memory-engine.test.mjs` simula perfis e dias diferentes, incluindo erro seguro, acerto inseguro, repetição imediata, acertos espaçados, esquecimento, atualização da revisão, subassuntos, variedade, orçamento e crédito parcial. `tests/local-flow.test.mjs` percorre as rotas reais com autenticação sintética e banco descartável e verifica persistência, idempotência e isolamento por usuário. Para executar a suíte HTTP, inicie `node scripts/qa-local.mjs` e em outro terminal use `$env:LOCUS_QA_LOCAL='1'; npm test`.
