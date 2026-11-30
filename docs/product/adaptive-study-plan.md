# Plano adaptativo até a prova

## Objetivo

O plano transforma o estado persistente de memória da trilha ativa em uma agenda executável. Ele não mantém uma grade editorial fixa: a semana é materializada novamente quando o aluno abre o calendário, altera a rotina, conclui uma atividade ou produz nova evidência em questões e revisões.

## Entradas

- objetivo ativo e suas particularidades de prova;
- data da prova;
- minutos disponíveis por dia;
- dias da semana disponíveis;
- nível declarado de preparação;
- prioridades produzidas pelo motor de memória: estado por assunto, erros, revisões vencidas, confiança e histórico;
- atividades concluídas, pendentes e adicionadas manualmente.

Configuração e atividades são isoladas por `user_id` e `track_id`. Trocar de objetivo mantém tanto o histórico de aprendizagem quanto o plano já configurado de cada trilha.

## Geração da semana

O servidor ordena os focos pela prioridade calculada pelo motor existente. Em seguida, divide o orçamento diário entre três ou mais tipos de atividade, respeitando um mínimo operacional de dez minutos por item:

- construção: conteúdo novo, questões, recuperação e consulta à fonte;
- intensificação, nos 28 dias finais: mais questões, recuperação e simulados;
- consolidação, nos 14 dias finais: sem conteúdo novo, com revisões e simulado periódico;
- reta final, nos três dias finais: recuperação, questões e consulta ativa à fonte.

OAB 2ª fase Penal adiciona escrita manual de peça em dias específicos. As demais trilhas usam o formato de simulado adequado ao seu tipo de prova. A justificativa de cada card vem do foco de memória selecionado ou da função pedagógica da atividade.

## Persistência e reprogramação

`study_plan_settings` guarda a rotina por usuário e trilha. `study_plan_activities` guarda data, tipo, foco, motivo, duração estimada e real, origem, estado e conclusão.

Atividades adaptativas usam identificadores determinísticos por usuário, trilha, data e posição. Isso torna a abertura repetida da mesma semana idempotente. Conclusões nunca são sobrescritas. Quando a disponibilidade muda, versões adaptativas futuras são substituídas no próximo cálculo, mas conclusões e atividades externas permanecem. Uma atividade de dia anterior ainda pendente é transferida para as próximas datas disponíveis. O comando **Adiar** também escolhe o próximo dia permitido antes da prova.

Atividades externas podem representar estudo em livro, aula, legislação, escrita manual ou consulta ao Vade Mecum. Elas entram no mesmo calendário e progresso, mas não criam evidência automática de domínio; o aluno precisa concluir a atividade e o motor de memória continua usando respostas e revisões como evidência cognitiva.

## Interface

O dashboard mostra um resumo do plano de hoje. A tela completa contém:

- fase e distância até a prova;
- calendário semanal responsivo;
- cards com tipo, foco, motivo e tempo;
- progresso por atividades concluídas;
- prioridades atuais do motor de memória;
- edição de disponibilidade e inclusão de atividade externa.

## Limitações atuais

- a duração é uma estimativa declarada, não um cronômetro automático;
- concluir uma atividade externa não altera domínio sem uma recuperação verificável;
- feriados e indisponibilidades excepcionais ainda devem ser representados mudando os dias disponíveis ou adiando cards;
- o plano não promete probabilidade de aprovação e não exibe precisão de retenção não calibrada;
- o balanceamento usa a relevância disponível no catálogo atual; bancos pequenos limitam a variedade de questões.

## Validação

Os testes unitários verificam disponibilidade, orçamento diário, reta final, atividade manual da segunda fase e contabilização do progresso. O fluxo HTTP descartável cobre configuração, materialização, conclusão, atividade externa, recálculo da rotina, persistência após novo login e isolamento entre usuários.
