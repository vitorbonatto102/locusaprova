# Locus

Plataforma adaptativa para provas. O aluno escolhe o objetivo; o sistema organiza o que estudar hoje a partir do edital, do domínio observado, dos erros e das revisões. As trilhas ativas são OAB 1ª fase, OAB 2ª fase Penal, PF Agente 2025, PRF (referência 2021) e CPNU 2 Bloco 5 (referência 2025).

## O que está implementado

- painel diário e sessões curtas adaptativas;
- agenda diária recalculada, leitura ativa e treinos por habilidade;
- modos `Não Confunda`, construção de peça com redução de ajuda e correção por componentes;
- diagnóstico, mapa de domínio, radar histórico, caderno de erros e biblioteca;
- simulado real de 5 horas com escolha entre 20 provas, enunciados, editor, cronômetro, correção lado a lado e histórico;
- persistência Postgres de tentativas, domínio, agenda e erros;
- corpus de 20 exames oficiais (XXVII ao 46º), 20 peças, 80 questões, 100 unidades e 398 critérios oficiais atomizados;
- 77 unidades de tese normalizadas: 20 curadas e 57 geradas a partir dos padrões oficiais;
- interface opcional de provedor de IA, desativada por padrão e sem dependência para correção;
- duas ferramentas WebMCP: iniciar treino e consultar resumo de domínio.
- onboarding genérico OAB/Concursos, com carreira policial e PF Agente 2025;
- edital PF 2025 estruturado em 10 disciplinas, com 5 aprofundadas nesta versão;
- diagnóstico policial de 20 itens autorais, confiança, estratégia Cebraspe e retomada automática;
- árvore de conhecimento reutilizável entre PF e PC-RS, com domínio independente da prova;
- mapa do edital, caderno de erros e revisão antecipada de certezas erradas.
- CPNU 2 Bloco 5 — Administração: onboarding, diagnóstico, mapa do edital, questões FGV de cinco alternativas, cards de revisão ativa, erros e estudo recomendado.
- OAB 1ª fase: diagnóstico, mapa de disciplinas, cards de revisão, treinos de múltipla escolha, estudo adaptativo, caderno de erros, dashboard e simulado histórico de 80 questões.
- plano adaptativo até a prova para todas as trilhas ativas, com calendário semanal, disponibilidade editável, atividades externas, reprogramação de pendências e reta final de consolidação.

## OAB — 1ª fase

O [edital do 48º Exame de Ordem](https://s.oab.org.br/arquivos/2026/09/fb43fb37-838e-4d33-a863-99fa1f98b921.pdf), datado de 21/09/2026, prevê prova objetiva em **10/01/2027**, das 13h às 18h, em data provável. São **80 questões de quatro alternativas**, 1 ponto por acerto, **5 horas** e aprovação na objetiva com **40 pontos**. No mínimo 15% das questões abordam, em conjunto, Estatuto/Ética da OAB, Direitos Humanos e Filosofia do Direito. O calendário pode ser alterado pela OAB/FGV.

O edital enumera as áreas da objetiva, **mas seu Anexo II detalha apenas o programa da 2ª fase**. Por isso, a árvore abaixo é uma **curadoria inicial**, ancorada no item 3.1 do edital, nas [Diretrizes Curriculares do Direito](https://portal.mec.gov.br/docman/dezembro-2018-pdf/104111-rces005-18/file) e em provas oficiais, sem atribuir ao edital uma lista detalhada que ele não contém. Ela cobre **20 disciplinas, 40 assuntos e 120 subassuntos**:

Ética Profissional; Direito Constitucional; Direito Civil; Processo Civil; Direito Penal; Processo Penal; Direito do Trabalho; Processo do Trabalho; Direito Administrativo; Direito Tributário; Direito Empresarial; Direitos Humanos; Direito Internacional; Direito da Criança e do Adolescente; Direito Ambiental; Direito do Consumidor; Filosofia do Direito; Direito Previdenciário; Direito Eleitoral; Direito Financeiro.

O banco inicial tem **33 questões de quatro alternativas**: **1 oficial FGV**, **4 adaptadas** de questões oficiais e **28 autorais**, identificadas individualmente. Cada item guarda origem, exame/ano quando aplicável, disciplina, assunto, subassunto, habilidade, dificuldade, gabarito, explicação e fonte. A legislação vinculada a tópicos e questões traz URL e referência de versão em 18/11/2026. O banco ainda é pequeno; o mapa distingue claramente assuntos sem exercícios suficientes. Cards de revisão abrem de 3 a 6 questões distintas; quando o assunto tem pouca cobertura, completam a sessão com itens da disciplina ou de outras áreas. O aluno pode escolher qualquer assunto com questões. Treino por disciplina/assunto, aleatório, erradas, revisão do dia, 10 e 20 questões reutilizam tentativas, domínio, confiança e revisão espaçada das trilhas objetivas. **10 IDs de assunto** já existiam em PF/PRF/CPNU (direitos fundamentais, teoria do crime, crimes em espécie, prova e liberdade no processo penal, princípios e atos administrativos, direitos humanos internacional/constitucional e orçamento); **30 IDs são novos**. Há **4 vínculos explícitos** com tópicos do grafo da OAB 2ª fase Penal, relativos a tipicidade, ilicitude/culpabilidade, prova e garantias fundamentais. A trilha discursiva da 2ª fase mantém seu próprio domínio e não é convertida automaticamente em domínio objetivo.

Foram conferidas as [provas tipo 1 do 46º](https://oab.fgv.br/arq/649/561671_ADVOGADO%20OAB(CNS01)%20Tipo%201.pdf) e [47º](https://oab.fgv.br/arq/650/566837_ADVOGADO%20OAB(CNS01)%20Tipo%201.pdf) exames, com [gabarito definitivo do 46º](https://oab.fgv.br/arq/649/103500_oab261_gabarito_definitivo.pdf) e [do 47º](https://oab.fgv.br/arq/650/480420_gabarito%20definitivo%20(1).pdf). Nesta amostra de **duas provas**, inscrição/atuação na advocacia aparece em 46º Q3 e 47º Q2; limitações ao exercício aparecem em 46º Q2 e 47º Q5. São recorrências observadas, **não frequências estatísticas nem previsão de cobrança**. A prioridade pedagógica também considera a regra oficial de pelo menos 15% para o conjunto Estatuto/Ética, Direitos Humanos e Filosofia. Nenhum item veio de plataforma concorrente.

O simulado completo usa o **caderno oficial do 47º Exame, tipo 1**, aberto por link na interface, e uma folha de respostas de 80 itens com cronômetro de cinco horas. O rascunho em andamento fica no navegador, separado por conta, para permitir retomada após recarga. O servidor corrige pelo **gabarito definitivo** e salva o resultado no histórico. A questão **47 foi anulada**: recebe 1 ponto para todos, inclusive resposta em branco, conforme a regra do edital. A projeção diagnóstica do dashboard extrapola apenas uma amostra curta e **não garante aprovação**. Não há simulado autoral de 80 enunciados nem cobertura integral dos 40 assuntos no banco inicial.

### Auditoria de 30/11/2026

As 27 questões iniciais tinham 20 disciplinas e 21 dos 40 assuntos com prática. A revisão conferiu alternativas, gabaritos, explicações, legislação de referência, classificação e duplicidades de enunciado. A Q3 oficial e a adaptação da Q4 do 47º EOU foram confrontadas com caderno e gabarito definitivo. Cinco referências específicas substituem links genéricos do tópico, incluindo competência trabalhista, seguridade, voto facultativo, orçamento e sigilo. O item de tratados agora delimita a Convenção de Viena de 1969 e os itens de direitos sociais e orçamento receberam alternativas mais plausíveis. Os 27 IDs e as letras corretas foram preservados.

Entraram três adaptações, 46º tipo 1 Q2 e Q4 e 47º tipo 1 Q1, sobre limites ao exercício, conflitos entre sócios e responsabilidade do titular. A presença de questões sobre enquadramento profissional e sociedades nos dois cadernos orientou a escolha. Outras três questões autorais abordam consultoria sem procuração e dois problemas de prova penal. A adaptação da Q1 do 47º EOU muda a ordem das opções: o gabarito oficial é A e a resposta da adaptação é C. O banco ainda cobre 21 assuntos. A ampliação aprofundou tópicos já presentes e aumentou de três para cinco os assuntos com três ou mais questões. A amostra curta mantém concentração de gabaritos em A e questões introdutórias em várias disciplinas.

A fila objetiva usa tentativas das últimas três semanas, com maior peso para as mais recentes, e distingue erros de acertos com baixa confiança. A proximidade da prova aumenta a prioridade de lacunas nos 28 dias anteriores à data do perfil ou à data de referência da OAB. O painel exibe os motivos e usa o último simulado para mostrar a distância da meta de 40 pontos, quando disponível. A projeção diagnóstica usa a sessão concluída mesmo após novas tentativas.

### Motor de memória por assunto e subassunto

O motor reconstrói o estado a partir de todas as tentativas persistidas do aluno. Acertos em dias, sessões e itens diferentes aumentam a estabilidade; acertos inseguros ou parciais não consolidam; erros com alta confiança antecipam a revisão. O plano diário classifica os nós como consolidados, em risco, instáveis ou para reaprender, mostra os motivos das sugestões e respeita os minutos disponíveis. A OAB 2ª fase Penal usa crédito parcial por habilidade e mantém essa evidência separada da objetiva. O indicador numérico interno não é exibido como probabilidade ou percentual de retenção. Consulte [algoritmo, dados, auditoria e limitações](docs/product/adaptive-study-engine.md).

### Plano adaptativo até a prova

O aluno informa data, minutos por dia, dias disponíveis e nível de preparação. A plataforma cria a semana usando o estado de memória por assunto, intercala conteúdo novo, questões, revisões e simulados e muda o mix nas fases de intensificação, consolidação e reta final. Dias não concluídos são distribuídos na próxima janela disponível; alterações de rotina substituem apenas atividades futuras, sem apagar conclusões, tentativas ou domínio. A segunda fase Penal inclui escrita manual e consulta ao Vade Mecum, e qualquer trilha aceita atividades externas registradas pelo aluno. O plano fica separado por usuário e objetivo. Veja [regras, persistência e limitações](docs/product/adaptive-study-plan.md).

### QA com banco descartável

Execute a aplicação real com um Postgres descartável em memória e uma simulação local do Supabase Auth. Em um terminal:

```powershell
npm install --prefix ./tmp/qa-runtime --no-package-lock --no-audit --no-fund @electric-sql/pglite @electric-sql/pglite-socket
node scripts/qa-local.mjs
```

Em outro terminal:

```powershell
$env:LOCUS_QA_LOCAL = "1"
npm test
npx tsc --noEmit
npm run lint
npm run build
```

A suíte HTTP usa contas sintéticas, valida recarga e retorno após novo login, e verifica envios concorrentes, revisão antecipada, reabertura só para consulta, simulados e isolamento por trilha. O cadastro com e-mail de confirmação e o provedor de produção precisam de uma verificação independente do simulador local.

## CPNU 2 — Bloco 5 Administração

O **CPNU 2 (2025) é um certame de referência**, não uma inscrição aberta. Nesta fase, só o Bloco 5 é ativável; os demais oito blocos não foram implementados. O [Anexo V retificado](https://conhecimento.fgv.br/sites/default/files/concursos/cpnu2_anexo_blocotematico5_8aret.pdf) mapeia conhecimentos gerais e cinco eixos específicos em **10 áreas, 29 tópicos e 84 subtópicos**. Desses tópicos, **6 reutilizam IDs de conhecimento presentes em PF/PRF** (direitos fundamentais, ética/valores, governança ética, princípios e organização administrativos, licitações/contratos); **23 são novos**. Domínio de PF/PRF nesses IDs é mantido ao trocar de objetivo. O histórico da OAB também é preservado, mas suas competências de peça/discursiva não são convertidas automaticamente em domínio de tópico do CPNU.

O banco inicial tem **15 questões de múltipla escolha**: **3 oficiais FGV** da prova objetiva tipo 1 (questões 27, 29 e 30, conferidas no gabarito definitivo retificado) e **12 autorais**, identificadas individualmente. Cada item traz tópico, subtópico, habilidade, fonte, ano, banca, dificuldade e origem. Há exercícios ativos em cinco tópicos; o restante do edital está mapeado, mas ainda não tem treino próprio. Cards só aparecem para tópicos com pelo menos três exercícios, abrindo sessões de 3 a 6 itens. A fila diária pondera domínio, revisões vencidas, erros e confiança, dificuldade, repetição recente e alternância de áreas.

Esta é uma verticalização editorial inicial: alguns subitens do edital foram agrupados em subtópicos de estudo, sem granularidade 1:1 com todos os subitens numerados. O fluxo autenticado completo ainda precisa de verificação manual na interface após implantação.

A prova objetiva oficial teve **90 questões (30 gerais e 60 específicas)**, cinco alternativas e cinco horas de duração; o edital prevê eliminação para menos de 36 acertos nos cargos de nível superior. Os pesos dos cinco eixos variam por cargo/especialidade e ainda não são simulados. O bloco somou **1.172 vagas, das quais 1.000 eram cadastro de reserva**, conforme o Anexo V. A etapa discursiva de duas questões está descrita, mas **não há treino ou correção discursiva nesta fase**.

Fontes primárias: [página FGV do CPNU 2](https://conhecimento.fgv.br/cpnu2), [edital geral retificado](https://conhecimento.fgv.br/sites/default/files/concursos/edital_concurso-publico-nacional-unificado-2_8aret_21.11.25.pdf), [Anexo V](https://conhecimento.fgv.br/sites/default/files/concursos/cpnu2_anexo_blocotematico5_8aret.pdf), [prova objetiva tipo 1](https://conhecimento.fgv.br/sites/default/files/concursos/b5501.pdf), [gabarito definitivo retificado](https://conhecimento.fgv.br/sites/default/files/concursos/cpnu_gabarito_oficial_definitivo_retificado_21.11.2025.pdf) e [prova discursiva](https://conhecimento.fgv.br/sites/default/files/concursos/bloco-tematico-5-administracao-bl5-tipo-1.pdf). Nenhum item foi extraído de plataforma de questões.

## Executar

Requer Node.js 22.13 ou superior.

Para usar o aplicativo com dados e login, configure `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` em `.env.local` e aplique as migrações Postgres antes de iniciar. Veja [login, Supabase e preservação do progresso](docs/architecture/vercel-postgres-migration.md). O build não exige um banco conectado.

```bash
npm install
npm run dev
```

Abra `http://localhost:5173` para ver a apresentação pública da Locus. Depois do login, a área de estudos fica em `http://localhost:5173/estudar`. Para validar tudo:

```bash
npm run validate:data
npm test
npm run lint
npm run build
```

Para gerar uma nova migração após alterar `db/schema.ts`:

```bash
npm run db:generate
```

## Ingestão FGV

O manifesto já está em `data/fgv-penal-exams.json`. A rotina não publica conteúdo automaticamente.

```bash
npm run ingest:fgv
npm run ingest:fgv -- --download
```

Com `--download`, os PDFs oficiais são verificados pelo cabeçalho, gravados em `data/raw/fgv` e acompanhados por manifesto SHA-256. Os binários são ignorados pelo Git; metadados e fontes permanecem versionados.

## Ingestão de editais e provas objetivas

As rotinas produzem candidatos para revisão e nunca publicam automaticamente:

```bash
npm run ingest:notice -- caminho/edital.pdf https://fonte.oficial/edital.pdf
npm run ingest:exam -- caminho/prova.pdf caminho/gabarito.json https://fonte.oficial/prova.pdf
npm run seed:police
```

## Arquitetura

- `app/locus-app.tsx`: aplicação navegável e jornada de treino;
- `app/api/attempts`: correção, persistência e reagendamento;
- `app/api/progress`: agregados de domínio, erros e tentativas;
- `app/api/daily-plan`: montagem da fila diária por habilidade;
- `app/api/study-plan`: configuração, materialização semanal e atualização das atividades até a prova;
- `app/api/simulations`: correção e histórico de simulados completos;
- `data/exam-units.json`: corpus completo e rastreável de 100 unidades;
- `data/knowledge-graph.json`: relações tese ↔ prova ↔ habilidade ↔ fundamento;
- `lib/learning.mjs`: avaliador, classificador, scheduler e interleaving;
- `lib/adaptive-engine.mjs`: domínio genérico, agenda objetiva, Cebraspe e sobreposição de editais;
- `data/police/`: edital PF, objetivos policiais e banco inicial auditável;
- `data/cpnu/`: Anexo V verticalizado e banco inicial do Bloco 5;
- `db/schema.ts`: modelo Drizzle/Postgres;
- `data/`: catálogo editorial auditável;
- `docs/`: pesquisa, proveniência e decisões de produto.

O sistema usa avaliação determinística como fonte da verdade. Uma futura IA só pode explicar feedback já ancorado na rubrica; ela não altera pontuação, base legal ou proveniência.

## Documentação

- [Padrões FGV](docs/research/fgv-penal-patterns.md)
- [Ciência da aprendizagem](docs/research/learning-science.md)
- [Metodologia dos dados](docs/research/data-methodology.md)
- [Modelo pedagógico do produto](docs/product-learning-model.md)
- [Proveniência e controle editorial](docs/data-provenance.md)
- [Plano de generalização](docs/architecture/generalization-plan.md)
- [Pesquisa PF Agente 2025](docs/research/pf-agent-2025.md)
- [Motor adaptativo genérico](docs/product/adaptive-study-engine.md)
- [Plano adaptativo até a prova](docs/product/adaptive-study-plan.md)
- [Jornada policial](docs/product/police-track.md)

## Limites editoriais

Os 20 padrões têm enunciado, gabarito, proveniência e estrutura de treino. Em 85 unidades a tabela oficial fracionada soma exatamente 5,00 ou 1,25; dez delas foram também verificadas visualmente contra o PDF. Em 15 unidades antigas, o documento oficial não traz tabela fracionada: o total é preservado e os componentes pedagógicos permanecem explicitamente sem pontuação oficial. Frequência histórica é observação, nunca previsão.
