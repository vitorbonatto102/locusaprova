import { oabFirstNotice } from "../oab-first/notice.ts";
import pf from "../police/pf-agent-2025.json" with { type: "json" };
import prf from "../police/prf-2021.json" with { type: "json" };
import cpnu from "../cpnu/bloco-5-2025.json" with { type: "json" };

export const ijuiTrack = "public-exams-ijui-assessor-2026";
export const trtTrack = "public-exams-trt4-tecnico-2026";
export const ijuiPortal = "https://www.fundatec.org.br/portal/concursos/index_concursos.php?concurso=1120";
export const ijuiEdital = "https://concursos-publicacoes.s3.amazonaws.com/1120/publico/edital_abertura/edital_abertura_11206af76f56916fb.pdf";
export const fccPortal = "https://www.concursosfcc.com.br/concursos/trt4r125/index.html";
export const fccEdital = "https://www.concursosfcc.com.br/concursos/trt4r125/trt4r125_edital_de_abertura_21_10_26__1___1__publicar.pdf";
export const localSources = {
  organica: "https://www.camaraijui.rs.gov.br/pagina/32/lei-organica-e-regimento-interno",
  estatuto: "https://www.camaraijui.rs.gov.br/public/admin/globalarq/conta-publica/arquivo/8sobdPd.pdf",
  carreira: "https://ijui.rs.gov.br/public/pagina/73/promocao-horizontal-merecimento-e-antiguidade/sub-pagina/471/",
  cargos: "https://www.camaraijui.rs.gov.br/legislacao",
  previjui: "https://www.previjui.ijui.rs.gov.br/legislacao",
  dispensa: "https://leis.org/21vt6",
};

type Topic = { id: string; name: string; subtopics: string[]; sourceUrl?: string };
const existing = [...pf.knowledgeTree, ...prf.knowledgeTree, ...cpnu.knowledgeTree, ...oabFirstNotice.knowledgeTree].flatMap((subject) => subject.topics as Topic[]);
function shared(...ids: string[]) {
  return ids.map((id) => {
    const found = existing.find((entry) => entry.id === id);
    if (!found) throw new Error(`Nó compartilhado inexistente: ${id}`);
    return found;
  });
}
const topic = (id: string, name: string, subtopics: string[], sourceUrl?: string): Topic => ({ id, name, subtopics, sourceUrl });
const subject = (id: string, name: string, block: string, sourcePage: number, topics: Topic[]) => ({ id, name, block, sourcePage, topics });
const pt = (block: string, page: number, officialWriting = false) => subject("subject-portuguese", "Língua Portuguesa", block, page, [
  ...shared("pt-interpretation", "pt-text-types", "pt-cohesion", "pt-morphosyntax", "pt-rewriting"),
  topic("pt-lexicon-orthography", "Léxico, ortografia e estilística", ["Semântica, variação linguística e figuras", "Grafia, hífen, acentuação e formação de palavras", "Fonologia e relações entre som e grafia"]),
  ...(officialWriting ? shared("pt-official-writing") : []),
]);
const math = (block: string, page: number, municipal = false) => subject("subject-reasoning", municipal ? "Matemática" : "Matemática e Raciocínio Lógico", block, page, [
  topic("math-arithmetic", "Aritmética", ["Inteiros e racionais, divisibilidade, frações e potências"]),
  ...shared("rlm-ratio-percent"),
  ...(municipal
    ? [...shared("rlm-sets", "rlm-equations-functions", "rlm-sequences", "rlm-geometry", "rlm-statistics"),
      topic("math-interest", "Matemática financeira", ["Sistema monetário e juros simples"]),
      topic("math-trigonometry", "Trigonometria e relações métricas", ["Triângulo retângulo, semelhança, Pitágoras e Tales"]),
      topic("math-combinatorics", "Análise combinatória", ["Contagem, arranjos e combinações"])]
    : [...shared("rlm-sequences", "rlm-statistics"), topic("reasoning-relations", "Raciocínio lógico", ["Relações, deduções e validade de conclusões", "Orientação espacial e temporal"]), topic("statistics-dispersion", "Estatística descritiva: dispersão", ["Amplitude, desvio médio, variância e desvio padrão", "Histograma, setores, infográficos e tabelas"])]),
]);
const purchasing = [
  ...shared("adm-procurement"),
  topic("public-procurement-details", "Procedimentos e execução da contratação", ["Planejamento, agentes, fases e publicidade", "Critérios, instrumentos auxiliares e publicidade", "Compras, obras, alienações e regimes", "Recursos, sanções e crimes", "Fiscalização, alterações, reajuste e extinção"]),
];
const admin = (block: string, page: number, federal = false) => subject("subject-administrative", "Direito Administrativo", block, page, [
  ...shared("adm-principles", "adm-organization", "adm-powers", "adm-acts", "adm-control", "adm-state-liability"),
  topic("admin-procedure-lindb", "Processo administrativo e LINDB", ["Lei 9.784/1999", "Decisão pública e segurança jurídica (arts. 20–30)"]),
  ...purchasing,
  ...(federal ? [...shared("adm-public-agents", "special-abuse-authority"), topic("trt-federal-personnel", "Carreiras e regime disciplinar", ["Lei 11.416/2006", "Regime disciplinar, greve e emprego público"]), topic("adm-improbity", "Improbidade administrativa", ["Lei 8.429/1992 e alterações"])] : []),
]);
const constitution = (block: string, page: number, tribunal = false) => subject("subject-constitutional", "Direito Constitucional", block, page, [
  ...shared("const-fundamental-rights", "oab-const-structure", "const-executive"),
  ...(tribunal ? [topic("constitutional-judiciary", "Poder Judiciário e funções essenciais", ["STF, STJ, CNJ e CSJT", "TST, TRTs e juízes do trabalho", "Ministério Público, advocacias e Defensoria"]), topic("constitutional-norms", "Aplicabilidade e eficácia constitucional", ["Eficácia plena, contida e limitada", "Princípios fundamentais"])]
    : [...shared("const-social-order"), topic("constitutional-fundamentals", "Princípios fundamentais e organização dos Poderes", ["CF, arts. 1º a 4º", "CF, arts. 44 a 135"])]),
]);
const management = (block: string, page: number, extended = false) => subject("subject-public-management", "Administração Pública", block, page, [
  ...shared("cpnu-strategy", "cpnu-processes", "cpnu-projects", "cpnu-people"),
  topic("management-organization", "Estrutura e comportamento organizacional", ["Teorias, estruturas e departamentalização", "Motivação, cultura, clima, comunicação e equipes", "Decisão, redes, contratos e qualidade", ...(extended ? ["Diagnóstico, inovação e mudança organizacional", "Planejamento de pessoal e avaliação da gestão pública"] : [])]),
]);
const labor = (page: number) => subject("subject-oab-labor", "Direito do Trabalho", "specific", page, [
  ...shared("oab-labor-contract", "oab-labor-protection"),
  topic("labor-contract-effects", "Efeitos do contrato de trabalho", ["Alteração, suspensão, interrupção e teletrabalho", "Grupo econômico, poderes do empregador e sucessão", "Justa causa, rescisão indireta e aviso-prévio"]),
  topic("labor-collective-safety", "Proteção, prescrição e direito coletivo", ["FGTS, prescrição, dano e proteção do trabalho", "Saúde, insalubridade, periculosidade, menor e gestante", "Acordos, convenções e conciliação prévia", "Precedentes, súmulas e reforma trabalhista"]),
]);
const laborProcedure = (page: number) => subject("subject-oab-labor-procedure", "Processo do Trabalho", "specific", page, [
  ...shared("oab-labor-process", "oab-labor-appeals"),
  topic("labor-procedure-acts", "Atos processuais e dissídios individuais", ["Organização e auxiliares da Justiça do Trabalho", "Custas, honorários, representação e justiça gratuita", "Procedimentos ordinário e sumaríssimo, revelia e confissão", "CPC subsidiário e processo judicial eletrônico"]),
]);
const transparency = subject("subject-public-service-rights", "Transparência, dados e atendimento", "specific", 148, [
  ...shared("cpnu-lai-lgpd", "cpnu-citizen-service", "cpnu-communication", "ethics-values"),
  topic("public-service-routines", "Ouvidoria e rotinas secretariais", ["Lei 13.460/2017 e ouvidorias", "Técnicas secretariais e reuniões"]),
]);
const budget = (page: number) => subject("subject-oab-finance", "Direito Financeiro e Orçamento", "specific", page, shared("cpnu-budget", "oab-finance-control"));

const ijuiTree = [
  pt("language", 104),
  subject("subject-current-affairs", "Atualidades", "language", 105, [topic("current-affairs-regional", "Ijuí, Rio Grande do Sul e Brasil", ["História, geografia, cultura, símbolos e patrimônio", "Território, regionalização, ambiente e economia"]), topic("current-affairs-global", "Atualidades nacionais e internacionais", ["Política, sociedade, ciência, saúde, cultura e economia", "Ambiente, migração, Darién e fronteiras"])]),
  math("technology-math", 106, true),
  subject("subject-informatics", "Informática", "technology-math", 105, [
    ...shared("it-operating-tools", "it-internet-intranet", "it-cloud", "it-security"),
    topic("office-it-files", "Documentos eletrônicos", ["PDF, DOCX, XLSX e CSV", "Compatibilidade, compartilhamento e conversão"]),
  ]),
  subject("subject-ijui-law", "Legislação Municipal de Ijuí", "municipal", 104, [
    topic("ijui-organica", "Lei Orgânica de Ijuí", ["Organização municipal", "Competências e Poderes", "Tributação, orçamento e ordem social"], localSources.organica),
    topic("ijui-estatuto", "Regime Jurídico — Lei 3.871/2001", ["Provimento e vacância", "Direitos e vantagens", "Deveres e disciplina"], localSources.estatuto),
    topic("ijui-carreira", "Plano de Carreira — Lei 2.669/1991", ["Carreira e referências", "Promoção horizontal por mérito e antiguidade"], localSources.carreira),
    topic("ijui-cargos", "Quadro de cargos — Lei 7.540/2024 e alterações", ["Cargos efetivos, atribuições e padrões"], localSources.cargos),
    topic("ijui-rpps-funding", "PREVIJUÍ e custeio — Lei 7.773/2025", ["Instituto, filiação e custeio"], localSources.previjui),
    topic("ijui-rpps-benefits", "Plano de benefícios — LC 7.774/2025", ["Benefícios, segurados e dependentes"], localSources.previjui),
  ]),
  constitution("specific", 148), admin("specific", 147), management("specific", 148), transparency, budget(148),
  subject("subject-ijui-office", "Rotinas administrativas e materiais", "specific", 148, [
    ...shared("pt-official-writing"),
    ...shared("cpnu-assets"),
    topic("materials-stock", "Rotinas de almoxarifado e logística", ["Compras, estoque, almoxarifado e inventário", "Logística e segurança na área de materiais"]),
    topic("ijui-dispensa", "Dispensa eletrônica de Ijuí", ["Decreto Municipal 9.031/2025"], localSources.dispensa),
    topic("public-hiring-and-srp", "Contratações, concursos e registro de preços", ["Lei 8.745/1993 e seleção simplificada", "Decretos 9.739/2019 e 11.211/2022", "Decreto 11.462/2023"]),
    ...shared("oab-social-security-system"),
  ]),
];
const trtGeneral = (page: number) => [
  pt("general", page, true), math("general", page),
  subject("subject-trt4-rules", "Noções de Legislação", "general", page, [
    topic("trt4-regimento", "Regimento Interno do TRT-4", ["Organização e competência", "RA 31/2026 e Assento Regimental 04/2026"]),
    topic("trt4-ethics", "Código de Conduta e Valores Éticos", ["Portaria GP.TRT4 4.573/2023 com alterações da 2.808/2025"]),
    topic("judiciary-sustainability", "Sustentabilidade no Judiciário", ["Resolução CNJ 400/2021 e Plano de Logística Sustentável"]),
    topic("judiciary-harassment", "Prevenção de assédio, violência e discriminação", ["Resolução CNJ 351/2020", "Resolução CSJT 360/2023"]),
  ]),
  subject("subject-human-rights", "Noções de Direitos Humanos", "general", page, [
    ...shared("human-rights-universal", "human-rights-constitution"),
    topic("human-rights-judiciary", "Direitos humanos e atuação judicial", ["Controle de convencionalidade e colisões", "ONU, pactos, convenções e Estatuto de Roma", "Grupos vulneráveis, equidade e protocolos (CNJ 492/2023 e CSJT 368/2023)"]),
  ]),
];
const trtTech = [...trtGeneral(62), constitution("specific", 88, true), admin("specific", 88, true), management("specific", 89), labor(89), laborProcedure(89)];
const judicial = [
  ...trtGeneral(60), constitution("specific", 64, true), admin("specific", 65, true), { ...transparency, sourcePage: 66 },
  labor(66), laborProcedure(67),
  subject("subject-oab-civil", "Direito Civil", "specific", 69, [...shared("oab-civil-persons", "oab-civil-obligations"), topic("civil-property-family-succession", "Coisas, família e sucessões", ["Posse, propriedade, direitos reais e vizinhança", "Casamento, filiação, união estável e regimes de bens", "Herança, testamento, inventário e partilha"])]),
  subject("subject-oab-civil-procedure", "Direito Processual Civil", "specific", 70, [...shared("oab-cpc-jurisdiction", "oab-cpc-appeals"), topic("civil-procedure-trial", "Processo de conhecimento e procedimentos especiais", ["Inicial, contestação, reconvenção, provas e audiência", "Execução, embargos, rescisória e procedimentos especiais", "Ações coletivas, juizados e mediação"])]),
];
const administrative = [
  ...trtGeneral(60),
  subject("subject-constitutional", "Noções de Direito Constitucional", "specific", 70, [...shared("const-fundamental-rights", "oab-const-structure"), topic("constitutional-norms", "Aplicabilidade e eficácia constitucional", ["Vigência, eficácia, interpretação e princípios fundamentais"])]),
  admin("specific", 71, true), { ...transparency, sourcePage: 71 }, budget(71),
  subject("subject-public-accounting", "MCASP", "specific", 71, [topic("public-accounting-mcasp", "MCASP, 11ª edição", ["Procedimentos contábeis orçamentários (Parte I)", "Demonstrações contábeis do setor público (Parte V)"])]),
  { ...management("specific", 71, true), name: "Noções de Gestão de Pessoas" },
];

export type ExamBlock = { id: string; label: string; items: number; weight: number; minimumCorrect?: number };
const ijuiBlocks: ExamBlock[] = [
  { id: "language", label: "Atualidades / Língua Portuguesa", items: 20, weight: 0.7, minimumCorrect: 1 },
  { id: "municipal", label: "Legislação Municipal", items: 15, weight: 0.8, minimumCorrect: 1 },
  { id: "technology-math", label: "Informática / Matemática", items: 10, weight: 2, minimumCorrect: 1 },
  { id: "specific", label: "Legislação e Conhecimentos Específicos", items: 30, weight: 1.8, minimumCorrect: 15 },
];
const fccBlocks: ExamBlock[] = [{ id: "general", label: "Conhecimentos Gerais", items: 30, weight: 1 }, { id: "specific", label: "Conhecimentos Específicos", items: 30, weight: 2 }];
const fccWriting = { format: "Redação", minimumLines: 20, maximumLines: 30, maximumScore: 10, minimumScore: 6, reservedMinimumScore: 4.8,
  prompt: "Como equilibrar a ampliação de serviços públicos digitais com o acesso das pessoas que enfrentam barreiras tecnológicas?",
  criteria: ["Desenvolva uma tese própria e mantenha o recorte temático.", "Trate criticamente os argumentos e conecte introdução, desenvolvimento e conclusão.", "Revise coesão, vocabulário e norma-padrão."],
};
const fccCase = { ...fccWriting, format: "Estudo de caso", prompt: "Uma empregada ajuíza reclamação no local em que prestou serviços. A reclamada sustenta que a demanda deveria tramitar na sede da empresa. Analise a competência territorial e ressalve hipóteses legais.", criteria: ["Identifique a regra do art. 651 da CLT.", "Aplique a regra aos fatos e diferencie as exceções legais.", "Apresente conclusão fundamentada."] };
const commonFcc = {
  board: "FCC", boardId: "fcc", examDate: "2027-01-31", publishedAt: "2026-10-22", institutionId: "trt4", institution: "Tribunal Regional do Trabalho da 4ª Região",
  links: [{ label: "Edital 01/2026 · FCC", url: fccEdital }, { label: "Página do concurso · FCC", url: fccPortal }],
  objectiveExam: { totalItems: 60, options: 5, durationMinutes: 240, minimumTotalScore: 6, reservedMinimumScore: 4.8, maximumScore: 10, blocks: fccBlocks, scoring: { correct: 1, incorrect: 0, blank: 0 }, scoringStrategy: "standard_multiple_choice" },
};
const definitions = [
  { trackId: ijuiTrack, targetId: "ijui-assessor-2026", positionId: "ijui-assessor", position: "Assessor Administrativo",
    institutionId: "prefeitura-ijui", institution: "Prefeitura de Ijuí", board: "FUNDATEC", boardId: "fundatec", stageId: "municipal",
    examDate: "2026-12-20", publishedAt: "2026-10-23", status: "active", code: "64", tree: ijuiTree, writing: null,
    version: "Edital 01/2026 consolidado em 13/11/2026 · Rev04",
    links: [{ label: "Edital consolidado · FUNDATEC", url: ijuiEdital }, { label: "Retificações e comunicados · FUNDATEC", url: ijuiPortal }],
    objectiveExam: { totalItems: 75, options: 4, durationMinutes: 300, minimumTotalScore: 50, maximumScore: 100, blocks: ijuiBlocks, scoring: { correct: 1, incorrect: 0, blank: 0 }, scoringStrategy: "standard_multiple_choice" },
  },
  { ...commonFcc, trackId: trtTrack, targetId: "trt4-tecnico-2026", positionId: "trt4-tecnico", position: "Técnico Judiciário — Área Administrativa", stageId: "courts", code: "19", status: "active", tree: trtTech, writing: fccWriting, version: "Edital 01/2026 · capítulos 10, 12, 14 e Anexo II" },
  { ...commonFcc, trackId: "public-exams-trt4-analista-jud-2026", targetId: "trt4-analista-jud-2026", positionId: "trt4-analista-jud", position: "Analista Judiciário — Área Judiciária", stageId: "courts", code: "01", status: "planned", tree: judicial, writing: fccCase, version: "Edital 01/2026 · capítulos 10, 12, 13 e Anexo II" },
  { ...commonFcc, trackId: "public-exams-trt4-analista-adm-2026", targetId: "trt4-analista-adm-2026", positionId: "trt4-analista-adm", position: "Analista Judiciário — Área Administrativa", stageId: "courts", code: "03", status: "planned", tree: administrative, writing: fccWriting, version: "Edital 01/2026 · capítulos 10, 12, 14 e Anexo II" },
] as const;
export const newNotices = definitions.map(({ tree, objectiveExam, ...item }) => ({
  ...item,
  id: `${item.targetId}-edital-01`,
  title: `Edital 01/2026 — ${item.institution} — ${item.position}`,
  referenceLabel: `${item.institution} · ${item.board} · Edital 01/2026`,
  year: 2026, retrievedAt: "2026-11-30", objectiveExam,
  source: { sourceUrl: item.links[0].url, sourceDocument: item.version, publisher: item.board, validationStatus: "verified" },
  knowledgeTree: tree.map((entry) => ({ ...entry, type: "subject" })),
  subjectsInNotice: tree.map(({ name, block, sourcePage }) => ({ name, block, sourcePage, contentStatus: "mapped" })),
  stages: [{ name: "Prova objetiva", character: "eliminatória e classificatória" }, ...(item.writing ? [{ name: item.writing.format, character: "eliminatória e classificatória" }] : [])],
  discursiveExam: item.writing,
}));
export type NewNotice = typeof newNotices[number];
export const activeNewNotices = newNotices.filter((notice) => notice.status === "active");
export const getNewNotice = (trackId: string) => newNotices.find((notice) => notice.trackId === trackId);

export function newExamTopicWeights(notice?: NewNotice) {
  if (!notice) return undefined;
  const points = (id: string) => {
    const block = notice.objectiveExam.blocks.find((entry) => entry.id === id)!;
    return block.items * block.weight;
  };
  const lowest = Math.min(...notice.objectiveExam.blocks.map((block) => points(block.id)));
  const highest = Math.max(...notice.objectiveExam.blocks.map((block) => points(block.id)));
  return Object.fromEntries(notice.knowledgeTree.flatMap((entry) => entry.topics.map((node) => [node.id, 1 + (points(entry.block) - lowest) / (highest - lowest)])));
}

export function newExamAnswerPoints(notice: NewNotice, subjectId: string) {
  const subject = notice.knowledgeTree.find((entry) => entry.id === subjectId);
  const block = notice.objectiveExam.blocks.find((entry) => entry.id === subject?.block);
  if (!block) throw new Error(`Componente sem regra de pontuação: ${subjectId}`);
  if (notice.boardId === "fundatec") return block.weight;
  return 10 * block.weight / (block.items * notice.objectiveExam.blocks.reduce((sum, entry) => sum + entry.weight, 0));
}
