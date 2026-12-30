import pfNotice from "@/data/police/pf-agent-2025.json";
import pfQuestionData from "@/data/police/questions.json";
import prfNotice from "@/data/police/prf-2021.json";
import prfQuestionData from "@/data/police/prf-questions.json";
import targetData from "@/data/police/exam-targets.json";
import cpnuNotice from "@/data/cpnu/bloco-5-2025.json";
import { cpnuQuestions } from "@/data/cpnu/questions";
import { oabFirstNotice } from "@/data/oab-first/notice";
import { oabFirstQuestions } from "@/data/oab-first/questions";
import { newNotices, newExamTopicWeights, type NewNotice } from "@/data/concursos-2026/notices";
import { expansionQuestions } from "@/data/concursos-2026/content";

export type PoliceQuestion = {
  id: string; type: string; statement: string; options?: Record<string, string>; correctAnswer: boolean | string; explanation: string;
  decisionPoint: string; misconception: string; subjectId: string; topicIds: string[];
  subtopicIds?: string[]; skills: string[]; difficulty: number; isOfficial: boolean; validationStatus: string;
  source: { kind: string; label?: string; basis: string; url: string; document: string; year?: number; board?: string; page?: number; article?: string; legalVersion?: string; retrievedAt: string };
};

export type PoliceNotice = typeof prfNotice;
export const OAB_FIRST_TARGET_ID = "oab-48-first-phase-2027";
export const OAB_FIRST_TRACK_ID = "oab-first-phase";
const oabFirstTarget = {
  id: OAB_FIRST_TARGET_ID, trackId: OAB_FIRST_TRACK_ID, mode: "notice", careerId: "oab-exam",
  institutionId: "cfoab", positionId: "oab-first-phase-candidate", noticeId: oabFirstNotice.id,
  boardId: "fgv", label: "OAB · 1ª fase · 48º EOU", status: "active",
  knowledgeNodeIds: oabFirstNotice.knowledgeTree.flatMap((subject) => subject.topics.map((topic) => topic.id)),
};
const expansionTargets = newNotices.map((notice) => ({
  id: notice.targetId, trackId: notice.trackId, mode: "notice", careerId: notice.stageId === "courts" ? "judiciary" : "public-administration",
  institutionId: notice.institutionId, positionId: notice.positionId, noticeId: notice.id,
  label: `${notice.institution} · ${notice.position}`, status: notice.status,
  knowledgeNodeIds: notice.knowledgeTree.flatMap((subject) => subject.topics.map((topic) => topic.id)),
}));
export const policeTargets = {
  ...targetData,
  boards: [...targetData.boards, ...(targetData.boards.some((board) => board.id === "fcc") ? [] : [{ id: "fcc", name: "Fundação Carlos Chagas", scoringStrategies: ["standard_multiple_choice"] }])],
  institutions: [...targetData.institutions, { id: "prefeitura-sede-nova", name: "Prefeitura de Sede Nova/RS", scope: "municipal" }, { id: "prefeitura-ijui", name: "Prefeitura de Ijuí", scope: "municipal" }, { id: "trt4", name: "Tribunal Regional do Trabalho da 4ª Região", scope: "regional" }],
  positions: [...targetData.positions, ...newNotices.map((notice) => ({ id: notice.positionId, name: notice.position, institutionId: notice.institutionId }))],
  targets: [...targetData.targets, oabFirstTarget, ...expansionTargets],
};
export const PF_TARGET_ID = "pf-agent-2025";
export const PF_TRACK_ID = "public-exams-police-pf-agent-2025";
export const PRF_TARGET_ID = "prf-2021";
export const PRF_TRACK_ID = "public-exams-police-prf";
export const CPNU_TARGET_ID = "cpnu2-bloco-5-2025";
export const CPNU_TRACK_ID = "public-exams-cpnu-bloco-5";

type ObjectiveProgram = {
  targetId: string; trackId: string; institutionId: string; positionId: string; boardId: string;
  notice: PoliceNotice; questions: PoliceQuestion[]; expansion?: NewNotice; topicWeights?: Record<string, number>;
};
export const policePrograms: ObjectiveProgram[] = [
  { targetId: PF_TARGET_ID, trackId: PF_TRACK_ID, institutionId: "pf", positionId: "pf-agent", boardId: "cebraspe", notice: pfNotice as unknown as PoliceNotice, questions: pfQuestionData as PoliceQuestion[] },
  { targetId: PRF_TARGET_ID, trackId: PRF_TRACK_ID, institutionId: "prf", positionId: "prf-policial", boardId: "cebraspe", notice: prfNotice, questions: prfQuestionData as PoliceQuestion[] },
  { targetId: CPNU_TARGET_ID, trackId: CPNU_TRACK_ID, institutionId: "cpnu2", positionId: "cpnu2-bloco-5", boardId: "fgv", notice: cpnuNotice as unknown as PoliceNotice, questions: cpnuQuestions as PoliceQuestion[] },
  { targetId: OAB_FIRST_TARGET_ID, trackId: OAB_FIRST_TRACK_ID, institutionId: "cfoab", positionId: "oab-first-phase-candidate", boardId: "fgv", notice: oabFirstNotice as unknown as PoliceNotice, questions: oabFirstQuestions as PoliceQuestion[] },
  ...newNotices.map((notice) => ({
    ...notice, notice: notice as unknown as PoliceNotice, expansion: notice, topicWeights: newExamTopicWeights(notice),
    questions: expansionQuestions.filter((question) => question.trackId === notice.trackId),
  })),
];
export const policeNotice = pfNotice;
export const policeQuestions = policePrograms.flatMap((program) => program.questions);

export function getPoliceProgramByTrackId(trackId: string) { return policePrograms.find((program) => program.trackId === trackId && program.expansion?.status !== "planned") ?? null; }
export function getPoliceProgramByTargetId(targetId: string) { return policePrograms.find((program) => program.targetId === targetId) ?? null; }
export function getPoliceQuestion(id: string) { return policeQuestions.find((question) => question.id === id) ?? null; }
export function publicQuestion(question: PoliceQuestion | null) {
  if (!question) return null;
  const { correctAnswer: _answer, explanation: _explanation, decisionPoint: _decision, misconception: _misconception, ...safe } = question;
  void _answer; void _explanation; void _decision; void _misconception;
  return safe;
}
export function getPoliceSubjectName(subjectId: string, program = policePrograms[0]) { return program.notice.knowledgeTree.find((subject) => subject.id === subjectId)?.name ?? subjectId; }

export function flattenKnowledgeTrees() {
  const nodes = new Map<string, { id: string; parentId: string | null; nodeType: string; name: string; slug: string; metadata: Record<string, unknown>; source: PoliceNotice["source"] }>();
  for (const program of policePrograms) for (const subject of program.notice.knowledgeTree) {
    const sourcePage = "sourcePage" in subject ? subject.sourcePage : null;
    if (!nodes.has(subject.id)) nodes.set(subject.id, { id: subject.id, parentId: null, nodeType: "subject", name: subject.name, slug: subject.id, metadata: { block: subject.block, sourcePage }, source: program.notice.source });
    for (const topic of subject.topics) {
      if (!nodes.has(topic.id)) nodes.set(topic.id, { id: topic.id, parentId: subject.id, nodeType: "topic", name: topic.name, slug: topic.id, metadata: { block: subject.block, sourcePage, legalVersion: "legalVersion" in topic ? topic.legalVersion : null, sourceUrl: "sourceUrl" in topic ? topic.sourceUrl : null, legacyOabSecondTopicIds: "legacyOabSecondTopicIds" in topic ? topic.legacyOabSecondTopicIds : [] }, source: program.notice.source });
      topic.subtopics.forEach((name, index) => { const id = `${topic.id}--${index + 1}`; if (!nodes.has(id)) nodes.set(id, { id, parentId: topic.id, nodeType: "subtopic", name, slug: `${topic.id}-${index + 1}`, metadata: { block: subject.block, sourcePage }, source: program.notice.source }); });
    }
  }
  return [...nodes.values()];
}
