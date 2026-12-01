import { editorialCards } from "./flashcards-editorial.ts";
import { oabFirstEditorial } from "./flashcards-oab-first.ts";
import { oabPenalEditorial } from "./flashcards-oab-penal.ts";
import { pfEditorial } from "./flashcards-pf.ts";
import { expansionCards } from "./concursos-2026/content.ts";
import { activeNewNotices, type NewNotice } from "./concursos-2026/notices.ts";

export type FlashcardType = "concept" | "comparison" | "cloze" | "rule_exception" | "microcase" | "legal_basis" | "formula_nonlegal" | "piece_thesis";

export type FlashcardDefinition = {
  id: string;
  tracks: string[];
  type: FlashcardType;
  disciplineId: string;
  disciplineLabel: string;
  topicId: string;
  topicLabel: string;
  subtopic: string;
  knowledgeKey: string;
  front: string;
  back: string;
  explanation: string;
  source: { label: string; url: string; version: string };
  authoredByUser?: boolean;
};

const planalto = (label: string, url: string) => ({ label, url, version: "texto oficial consultado em 30/11/2026" });
const cf = planalto("Constituição Federal de 1988", "https://www.planalto.gov.br/ccivil_03/constituicao/constituicaocompilado.htm");
const estatutoOab = planalto("Lei nº 8.906/1994 — Estatuto da Advocacia", "https://www.planalto.gov.br/ccivil_03/leis/l8906.htm");
const cp = planalto("Decreto-Lei nº 2.848/1940 — Código Penal", "https://www.planalto.gov.br/ccivil_03/decreto-lei/del2848compilado.htm");
const cpp = planalto("Decreto-Lei nº 3.689/1941 — Código de Processo Penal", "https://www.planalto.gov.br/ccivil_03/decreto-lei/del3689compilado.htm");
const cpc = planalto("Lei nº 13.105/2015 — Código de Processo Civil", "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105.htm");
const ctn = planalto("Lei nº 5.172/1966 — Código Tributário Nacional", "https://www.planalto.gov.br/ccivil_03/leis/l5172compilado.htm");
const cdc = planalto("Lei nº 8.078/1990 — Código de Defesa do Consumidor", "https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm");
const clt = planalto("Decreto-Lei nº 5.452/1943 — CLT", "https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452compilado.htm");
const lei9784 = planalto("Lei nº 9.784/1999 — Processo Administrativo Federal", "https://www.planalto.gov.br/ccivil_03/leis/l9784.htm");
const lei11343 = planalto("Lei nº 11.343/2006 — Lei de Drogas", "https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/lei/l11343.htm");
const editalPf = { label: "Edital PF Policial 2025 atualizado até a retificação nº 4", url: "https://cdn.cebraspe.org.br/concursos/pf_25/arquivos/Ed_1_PF_25_Abertura_Atualizado_ate_ret_4.pdf", version: "certame de referência 2025; consulta em 30/11/2026" };

const originalFlashcards: FlashcardDefinition[] = [
  {
    id: "oab1-ethics-private-acts", tracks: ["oab-first-phase"], type: "rule_exception", disciplineId: "subject-oab-ethics", disciplineLabel: "Ética Profissional", topicId: "oab-advocacy-activity", topicLabel: "Atividade e inscrição na OAB", subtopic: "Atos privativos", knowledgeKey: "oab-advocacy-activity",
    front: "A impetração de habeas corpus é atividade privativa da advocacia?", back: "Não. O art. 1º, § 1º, do Estatuto exclui a impetração de habeas corpus da atividade privativa de advocacia.", explanation: "A exceção evita confundir a capacidade postulatória geral com a tutela urgente da liberdade.", source: estatutoOab,
  },
  {
    id: "oab1-ethics-impediment-incompatibility", tracks: ["oab-first-phase"], type: "comparison", disciplineId: "subject-oab-ethics", disciplineLabel: "Ética Profissional", topicId: "oab-advocacy-duties", topicLabel: "Deveres, sigilo e responsabilidade", subtopic: "Impedimentos e incompatibilidades", knowledgeKey: "oab-advocacy-duties",
    front: "Qual é a diferença essencial entre incompatibilidade e impedimento para a advocacia?", back: "Incompatibilidade gera proibição total do exercício; impedimento gera proibição parcial, limitada às situações previstas em lei.", explanation: "Antes de aplicar a lista legal, identifique se a restrição alcança toda a advocacia ou apenas determinado vínculo ou parte.", source: estatutoOab,
  },
  {
    id: "oab1-constitutional-hc-cloze", tracks: ["oab-first-phase"], type: "cloze", disciplineId: "subject-constitutional", disciplineLabel: "Direito Constitucional", topicId: "const-fundamental-rights", topicLabel: "Direitos e garantias fundamentais", subtopic: "Remédios constitucionais", knowledgeKey: "const-fundamental-rights",
    front: "Complete: conceder-se-á habeas corpus sempre que alguém sofrer ou se achar ameaçado de sofrer _____ em sua liberdade de locomoção, por ilegalidade ou abuso de poder.", back: "violência ou coação", explanation: "A garantia protege a liberdade de locomoção diante de lesão ou ameaça ilegal ou abusiva.", source: cf,
  },
  {
    id: "oab1-civil-null-annullable", tracks: ["oab-first-phase"], type: "comparison", disciplineId: "subject-oab-civil", disciplineLabel: "Direito Civil", topicId: "oab-civil-persons", topicLabel: "Pessoas e fatos jurídicos", subtopic: "Negócio jurídico", knowledgeKey: "oab-civil-persons",
    front: "No plano geral, como diferenciar negócio jurídico nulo de anulável quanto ao interesse protegido?", back: "A nulidade tutela interesse público e decorre de vício mais grave; a anulabilidade protege interesse predominantemente privado e depende de provocação do interessado legitimado.", explanation: "A resposta orienta a análise, mas a consequência concreta deve seguir as hipóteses e os prazos do Código Civil.", source: planalto("Lei nº 10.406/2002 — Código Civil", "https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm"),
  },
  {
    id: "oab1-penal-attempt-cloze", tracks: ["oab-first-phase"], type: "cloze", disciplineId: "subject-penal", disciplineLabel: "Direito Penal", topicId: "penal-typical-fact", topicLabel: "Teoria do crime", subtopic: "Fato típico", knowledgeKey: "penal-typical-fact",
    front: "Complete a redução da tentativa: salvo disposição em contrário, a pena do crime consumado é diminuída de ____ a ____.", back: "um a dois terços", explanation: "A fração concreta varia conforme o iter criminis: quanto mais distante da consumação, maior tende a ser a redução.", source: cp,
  },
  {
    id: "oab1-procedure-chain-microcase", tracks: ["oab-first-phase"], type: "microcase", disciplineId: "subject-process-penal", disciplineLabel: "Processo Penal", topicId: "proc-evidence", topicLabel: "Prova penal", subtopic: "Cadeia de custódia", knowledgeKey: "proc-evidence",
    front: "Um vestígio é recolhido, mas não há registro de quem o transportou ao laboratório. Qual questão probatória deve ser examinada primeiro?", back: "A quebra da cadeia de custódia: deve-se verificar a documentação cronológica do reconhecimento, isolamento, coleta, acondicionamento, transporte e demais etapas do vestígio.", explanation: "A irregularidade não deve ser convertida automaticamente em uma conclusão abstrata; avaliam-se integridade, confiabilidade e repercussão no caso.", source: cpp,
  },
  {
    id: "oab1-admin-annul-revoke", tracks: ["oab-first-phase"], type: "comparison", disciplineId: "subject-administrative", disciplineLabel: "Direito Administrativo", topicId: "adm-acts", topicLabel: "Atos e controle", subtopic: "Anulação e revogação", knowledgeKey: "adm-acts",
    front: "Anulação e revogação do ato administrativo atacam o mesmo problema?", back: "Não. A anulação corrige ilegalidade; a revogação retira ato válido por conveniência e oportunidade, respeitados os limites jurídicos.", explanation: "Pergunte primeiro se há vício de legalidade. Sem vício, a discussão pode ser de mérito administrativo.", source: lei9784,
  },
  {
    id: "oab1-tax-suspension-extinction", tracks: ["oab-first-phase"], type: "comparison", disciplineId: "subject-oab-tax", disciplineLabel: "Direito Tributário", topicId: "oab-tax-credit", topicLabel: "Obrigação e crédito tributário", subtopic: "Suspensão e extinção", knowledgeKey: "oab-tax-credit",
    front: "Qual é a diferença funcional entre suspensão e extinção do crédito tributário?", back: "A suspensão impede temporariamente a exigibilidade; a extinção encerra o crédito por uma das causas legais.", explanation: "Não confunda suspensão da exigibilidade com desaparecimento da obrigação.", source: ctn,
  },
  {
    id: "oab1-consumer-defect-vice", tracks: ["oab-first-phase"], type: "comparison", disciplineId: "subject-oab-consumer", disciplineLabel: "Direito do Consumidor", topicId: "oab-consumer-liability", topicLabel: "Responsabilidade e práticas comerciais", subtopic: "Fato e vício", knowledgeKey: "oab-consumer-liability",
    front: "Vício e fato do produto descrevem a mesma espécie de dano?", back: "Não. Vício envolve inadequação de qualidade ou quantidade do próprio produto ou serviço; fato do produto ou serviço envolve defeito que causa dano ao consumidor ou a terceiro.", explanation: "A distinção direciona os responsáveis, os prazos e a tutela adequada.", source: cdc,
  },
  {
    id: "oab1-labor-employment-elements", tracks: ["oab-first-phase"], type: "concept", disciplineId: "subject-oab-labor", disciplineLabel: "Direito do Trabalho", topicId: "oab-labor-contract", topicLabel: "Contrato de trabalho", subtopic: "Vínculo de emprego", knowledgeKey: "oab-labor-contract",
    front: "Quais elementos devem aparecer conjuntamente na relação de emprego regida pela CLT?", back: "Prestação por pessoa física, pessoalidade, não eventualidade, onerosidade e subordinação jurídica.", explanation: "A ausência de um dos elementos pode afastar o vínculo, conforme os fatos efetivamente provados.", source: clt,
  },
  {
    id: "oab1-cpc-provisional-relief", tracks: ["oab-first-phase"], type: "rule_exception", disciplineId: "subject-oab-civil-procedure", disciplineLabel: "Processo Civil", topicId: "oab-cpc-jurisdiction", topicLabel: "Jurisdição e procedimento", subtopic: "Tutelas provisórias", knowledgeKey: "oab-cpc-jurisdiction",
    front: "Quais são os dois fundamentos da tutela provisória no CPC?", back: "Urgência ou evidência. A tutela de urgência pode ser cautelar ou antecipada, em caráter antecedente ou incidental.", explanation: "Tutela da evidência não exige demonstração de perigo de dano nas hipóteses legais.", source: cpc,
  },

  {
    id: "penal-piece-response-accusation", tracks: ["oab-second-phase-penal"], type: "piece_thesis", disciplineId: "subject-process-penal", disciplineLabel: "Processo Penal", topicId: "procedimentos", topicLabel: "Procedimentos e peças profissionais", subtopic: "Resposta à acusação", knowledgeKey: "identify_piece",
    front: "O acusado foi citado no procedimento comum após o recebimento da denúncia. Qual é a peça defensiva e o fundamento básico?", back: "Resposta à acusação, apresentada em dez dias, com fundamento nos arts. 396 e 396-A do CPP.", explanation: "A peça permite arguir preliminares, oferecer documentos e justificações, especificar provas e arrolar testemunhas.", source: cpp,
  },
  {
    id: "penal-piece-appeal", tracks: ["oab-second-phase-penal"], type: "piece_thesis", disciplineId: "subject-process-penal", disciplineLabel: "Processo Penal", topicId: "recursos", topicLabel: "Recursos e impugnações", subtopic: "Apelação", knowledgeKey: "identify_piece",
    front: "Há sentença condenatória de juiz singular e a defesa foi intimada. Qual é, em regra, o recurso cabível?", back: "Apelação, nos termos do art. 593, I, do CPP; a petição de interposição observa o prazo legal e as razões são dirigidas ao tribunal competente.", explanation: "Antes de escolher a peça, confirme a natureza da decisão e se existe hipótese específica de recurso em sentido estrito.", source: cpp,
  },
  {
    id: "penal-piece-rese-pronunciation", tracks: ["oab-second-phase-penal"], type: "piece_thesis", disciplineId: "subject-process-penal", disciplineLabel: "Processo Penal", topicId: "recursos", topicLabel: "Recursos e impugnações", subtopic: "Recurso em sentido estrito", knowledgeKey: "identify_piece",
    front: "O réu foi pronunciado para julgamento pelo Tribunal do Júri. Qual recurso ataca a pronúncia?", back: "Recurso em sentido estrito, com fundamento no art. 581, IV, do CPP.", explanation: "A identificação do pronunciamento é decisiva: não se trata de sentença condenatória do júri.", source: cpp,
  },
  {
    id: "penal-hc-legal-basis", tracks: ["oab-second-phase-penal"], type: "legal_basis", disciplineId: "subject-constitutional", disciplineLabel: "Constitucional aplicado ao Penal", topicId: "garantias-fundamentais", topicLabel: "Garantias fundamentais", subtopic: "Habeas corpus", knowledgeKey: "recall_legal_basis",
    front: "Qual é a base constitucional e processual mínima para habeas corpus contra coação ilegal à locomoção?", back: "Art. 5º, LXVIII, da Constituição e arts. 647 e seguintes do CPP.", explanation: "O caso deve revelar violência ou coação, atual ou ameaçada, por ilegalidade ou abuso de poder.", source: cf,
  },
  {
    id: "penal-attempt-impossible-crime", tracks: ["oab-second-phase-penal"], type: "comparison", disciplineId: "subject-penal", disciplineLabel: "Direito Penal", topicId: "tipicidade", topicLabel: "Tipicidade e iter criminis", subtopic: "Tentativa e crime impossível", knowledgeKey: "identify_thesis",
    front: "O que separa tentativa punível de crime impossível?", back: "Na tentativa, a consumação não ocorre por circunstâncias alheias à vontade do agente. No crime impossível, a consumação é inviável por ineficácia absoluta do meio ou impropriedade absoluta do objeto.", explanation: "A ineficácia ou impropriedade meramente relativa não basta para afastar a tentativa.", source: cp,
  },
  {
    id: "penal-error-type-prohibition", tracks: ["oab-second-phase-penal"], type: "comparison", disciplineId: "subject-penal", disciplineLabel: "Direito Penal", topicId: "tipicidade", topicLabel: "Tipicidade e iter criminis", subtopic: "Erro", knowledgeKey: "identify_thesis",
    front: "Qual elemento é atingido pelo erro de tipo e qual é atingido pelo erro de proibição?", back: "O erro de tipo recai sobre elemento constitutivo do tipo legal; o erro de proibição recai sobre a consciência da ilicitude do fato.", explanation: "As consequências dependem de ser evitável ou inevitável e não devem ser trocadas entre os institutos.", source: cp,
  },
  {
    id: "penal-emendatio-mutatio", tracks: ["oab-second-phase-penal"], type: "comparison", disciplineId: "subject-process-penal", disciplineLabel: "Processo Penal", topicId: "procedimentos", topicLabel: "Procedimentos e peças profissionais", subtopic: "Correlação entre acusação e sentença", knowledgeKey: "apply_rule_to_facts",
    front: "Emendatio libelli e mutatio libelli se distinguem por qual dado central?", back: "Na emendatio, os fatos narrados permanecem e muda a definição jurídica. Na mutatio, surge elemento ou circunstância fática não contida na acusação, exigindo o procedimento do art. 384 do CPP.", explanation: "Compare sempre a narrativa acusatória com o fato considerado na decisão.", source: cpp,
  },
  {
    id: "penal-summary-acquittal", tracks: ["oab-second-phase-penal"], type: "legal_basis", disciplineId: "subject-process-penal", disciplineLabel: "Processo Penal", topicId: "procedimentos", topicLabel: "Procedimentos e peças profissionais", subtopic: "Absolvição sumária", knowledgeKey: "recall_legal_basis",
    front: "Quais núcleos de tese podem levar à absolvição sumária no procedimento comum após a resposta à acusação?", back: "Excludente manifesta de ilicitude; excludente manifesta de culpabilidade, salvo inimputabilidade; fato evidentemente atípico; ou extinção da punibilidade — art. 397 do CPP.", explanation: "A tese precisa ser ligada aos fatos e acompanhada do pedido correspondente.", source: cpp,
  },
  {
    id: "penal-memorials-stage", tracks: ["oab-second-phase-penal"], type: "microcase", disciplineId: "subject-process-penal", disciplineLabel: "Processo Penal", topicId: "procedimentos", topicLabel: "Procedimentos e peças profissionais", subtopic: "Alegações finais", knowledgeKey: "identify_procedural_stage",
    front: "Encerrada a instrução do procedimento comum, o juiz converte os debates orais em memoriais pela complexidade. Qual ato defensivo deve ser produzido?", back: "Alegações finais por memoriais, no prazo sucessivo de cinco dias, conforme art. 403, § 3º, do CPP.", explanation: "Não confunda a fase final da instrução com resposta à acusação ou recurso.", source: cpp,
  },
  {
    id: "penal-illicit-evidence", tracks: ["oab-second-phase-penal"], type: "rule_exception", disciplineId: "subject-process-penal", disciplineLabel: "Processo Penal", topicId: "provas", topicLabel: "Provas, licitude e valoração", subtopic: "Prova ilícita por derivação", knowledgeKey: "recognize_nullity",
    front: "A prova derivada de prova ilícita é sempre inadmissível?", back: "Não. O CPP ressalva a ausência de nexo causal e a fonte independente, além da disciplina legal aplicável ao caso.", explanation: "A defesa deve demonstrar a origem ilícita e o nexo com a prova derivada; a acusação pode sustentar as exceções legais.", source: cpp,
  },
  {
    id: "penal-private-action-deadline", tracks: ["oab-second-phase-penal"], type: "cloze", disciplineId: "subject-process-penal", disciplineLabel: "Processo Penal", topicId: "acao-penal", topicLabel: "Ação penal e condições de procedibilidade", subtopic: "Decadência", knowledgeKey: "calculate_deadline",
    front: "Complete: salvo disposição em contrário, o direito de queixa ou representação decai em ___ meses do conhecimento da autoria.", back: "O prazo é de seis meses.", explanation: "É prazo decadencial; identifique corretamente o termo inicial previsto no art. 38 do CPP e no art. 103 do CP.", source: cpp,
  },

  {
    id: "pf-admin-decentralization", tracks: ["public-exams-police-pf-agent-2025"], type: "comparison", disciplineId: "subject-administrative", disciplineLabel: "Direito Administrativo", topicId: "adm-organization", topicLabel: "Organização administrativa", subtopic: "Centralização e descentralização", knowledgeKey: "adm-organization",
    front: "Descentralização e desconcentração criam o mesmo tipo de estrutura?", back: "Não. Descentralização distribui competência para outra pessoa jurídica ou delegatário; desconcentração distribui competências internamente, entre órgãos da mesma pessoa jurídica.", explanation: "A presença ou ausência de nova personalidade jurídica é o primeiro critério de distinção.", source: editalPf,
  },
  {
    id: "pf-admin-annul-revoke", tracks: ["public-exams-police-pf-agent-2025"], type: "comparison", disciplineId: "subject-administrative", disciplineLabel: "Direito Administrativo", topicId: "adm-acts", topicLabel: "Ato administrativo", subtopic: "Extinção do ato", knowledgeKey: "adm-acts",
    front: "Em uma assertiva Cebraspe, qual sinal diferencia anulação de revogação?", back: "Ilegalidade aponta para anulação; conveniência e oportunidade sobre ato válido apontam para revogação.", explanation: "A Administração deve anular atos ilegais e pode revogar atos válidos, observados direitos adquiridos e limites legais.", source: lei9784,
  },
  {
    id: "pf-admin-limpe-cloze", tracks: ["public-exams-police-pf-agent-2025"], type: "cloze", disciplineId: "subject-administrative", disciplineLabel: "Direito Administrativo", topicId: "adm-principles", topicLabel: "Regime jurídico-administrativo", subtopic: "Princípios expressos", knowledgeKey: "adm-principles",
    front: "Complete o art. 37, caput: legalidade, impessoalidade, moralidade, _____ e eficiência.", back: "O princípio ausente é a publicidade.", explanation: "O mnemônico LIMPE ajuda a recuperar os princípios expressos, mas a aplicação exige compreender o conteúdo de cada um.", source: cf,
  },
  {
    id: "pf-state-liability-microcase", tracks: ["public-exams-police-pf-agent-2025"], type: "microcase", disciplineId: "subject-administrative", disciplineLabel: "Direito Administrativo", topicId: "adm-state-liability", topicLabel: "Responsabilidade civil do Estado", subtopic: "Ação estatal", knowledgeKey: "adm-state-liability",
    front: "Agente público, nessa qualidade, causa dano a terceiro durante atuação funcional. Qual regra constitucional inicia a análise?", back: "A pessoa jurídica prestadora do serviço responde pelos danos causados por seus agentes, assegurado regresso contra o agente em caso de dolo ou culpa — art. 37, § 6º, da Constituição.", explanation: "A responsabilidade perante o terceiro e a ação regressiva contra o agente têm pressupostos diferentes.", source: cf,
  },
  {
    id: "pf-constitutional-functions", tracks: ["public-exams-police-pf-agent-2025"], type: "legal_basis", disciplineId: "subject-constitutional", disciplineLabel: "Direito Constitucional", topicId: "const-public-security", topicLabel: "Segurança pública", subtopic: "Polícia Federal", knowledgeKey: "const-public-security",
    front: "Qual dispositivo constitucional concentra as funções institucionais da Polícia Federal?", back: "Art. 144, § 1º, da Constituição Federal.", explanation: "O dispositivo abrange apuração de determinadas infrações, prevenção e repressão a ilícitos específicos, polícia marítima, aeroportuária e de fronteiras e polícia judiciária da União.", source: cf,
  },
  {
    id: "pf-penal-time-place", tracks: ["public-exams-police-pf-agent-2025"], type: "comparison", disciplineId: "subject-penal-procedure", disciplineLabel: "Direito Penal e Processual Penal", topicId: "penal-law-application", topicLabel: "Aplicação da lei penal", subtopic: "Tempo e lugar do crime", knowledgeKey: "penal-law-application",
    front: "Quais teorias o Código Penal usa para tempo e lugar do crime?", back: "Tempo: teoria da atividade, momento da ação ou omissão. Lugar: teoria da ubiquidade, local da conduta e também onde o resultado ocorreu ou deveria ocorrer.", explanation: "A banca costuma trocar as teorias entre os arts. 4º e 6º do Código Penal.", source: cp,
  },
  {
    id: "pf-flagrante-comparison", tracks: ["public-exams-police-pf-agent-2025"], type: "comparison", disciplineId: "subject-penal-procedure", disciplineLabel: "Direito Penal e Processual Penal", topicId: "proc-liberty", topicLabel: "Restrição de liberdade", subtopic: "Prisão em flagrante", knowledgeKey: "proc-liberty",
    front: "Como diferenciar flagrante próprio, impróprio e presumido pela sequência dos fatos?", back: "Próprio: cometendo ou acaba de cometer. Impróprio: perseguido logo após em situação que faça presumir autoria. Presumido: encontrado logo depois com instrumentos, armas, objetos ou papéis que façam presumir autoria.", explanation: "As expressões temporais e a existência de perseguição são decisivas.", source: cpp,
  },
  {
    id: "pf-chain-custody-concept", tracks: ["public-exams-police-pf-agent-2025"], type: "concept", disciplineId: "subject-penal-procedure", disciplineLabel: "Direito Penal e Processual Penal", topicId: "proc-evidence", topicLabel: "Prova", subtopic: "Local de crime", knowledgeKey: "proc-evidence",
    front: "O que a cadeia de custódia documenta?", back: "A história cronológica do vestígio coletado em locais ou vítimas, para rastrear sua posse e manuseio desde o reconhecimento até o descarte.", explanation: "O foco é a rastreabilidade do vestígio e a confiabilidade do caminho percorrido.", source: cpp,
  },
  {
    id: "pf-portuguese-crase-formula", tracks: ["public-exams-police-pf-agent-2025"], type: "formula_nonlegal", disciplineId: "subject-portuguese", disciplineLabel: "Língua Portuguesa", topicId: "pt-morphosyntax", topicLabel: "Morfossintaxe do período", subtopic: "Regência e crase", knowledgeKey: "pt-morphosyntax",
    front: "Qual combinação estrutural produz, em regra, o acento grave indicativo de crase?", back: "Preposição a exigida pelo termo regente + artigo feminino a/as ou pronome demonstrativo iniciado por a.", explanation: "O teste estrutural é mais confiável que decorar listas: confirme regência e possibilidade de determinante feminino.", source: editalPf,
  },
  {
    id: "pf-portuguese-adversative", tracks: ["public-exams-police-pf-agent-2025"], type: "concept", disciplineId: "subject-portuguese", disciplineLabel: "Língua Portuguesa", topicId: "pt-cohesion", topicLabel: "Coesão textual", subtopic: "Conectores", knowledgeKey: "pt-cohesion",
    front: "Que relação semântica um conector adversativo introduz entre segmentos?", back: "Contraste ou quebra de expectativa em relação ao segmento anterior.", explanation: "Na reescrita, preserve a relação argumentativa, não apenas uma palavra supostamente equivalente.", source: editalPf,
  },
  {
    id: "pf-drugs-use-trafficking", tracks: ["public-exams-police-pf-agent-2025"], type: "comparison", disciplineId: "subject-special-law", disciplineLabel: "Legislação Especial", topicId: "special-drugs", topicLabel: "Drogas", subtopic: "Lei nº 11.343/2006", knowledgeKey: "special-drugs",
    front: "A quantidade da substância, isoladamente, define porte para consumo ou tráfico?", back: "Não. A natureza e a quantidade são consideradas junto com local, condições da ação, circunstâncias sociais e pessoais, conduta e antecedentes do agente.", explanation: "A classificação exige análise conjunta dos critérios do art. 28, § 2º, sem automatismo por quantidade.", source: lei11343,
  },
  ...editorialCards(oabFirstEditorial),
  ...editorialCards(oabPenalEditorial),
  ...editorialCards(pfEditorial),
];

const coveredTopics = activeNewNotices.map((notice) => ({
  trackId: notice.trackId,
  topics: new Set(notice.knowledgeTree.flatMap((subject) => subject.topics.map((topic) => topic.id))),
}));
export const flashcards: FlashcardDefinition[] = [
  ...originalFlashcards.map((card) => ({
    ...card,
    tracks: [...card.tracks, ...coveredTopics.filter(({ topics }) => card.knowledgeKey === card.topicId && topics.has(card.topicId)).map(({ trackId }) => trackId)],
  })),
  ...expansionCards,
];

export function flashcardsForTrack(trackId: string, notice?: NewNotice) {
  const cards = flashcards.filter((card) => card.tracks.includes(trackId));
  if (!notice) return cards;
  return cards.map((card) => {
    const subject = notice.knowledgeTree.find((entry) => entry.topics.some((topic) => topic.id === card.topicId));
    const topic = subject?.topics.find((entry) => entry.id === card.topicId);
    return subject && topic
      ? { ...card, disciplineId: subject.id, disciplineLabel: subject.name, topicLabel: topic.name }
      : card;
  });
}
