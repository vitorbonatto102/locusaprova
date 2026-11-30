export const OAB_47_TYPE_1_KEY = [
  ..."A B D C C D B B D C C A D C C A D A C B".split(" "),
  ..."A C A C B B A B D C B C C D C D C A D A".split(" "),
  ..."D A D B A D * C A D B B C D B D B B D A".split(" "),
  ..."A C B D D C B B B D A D B A D A B D C A".split(" "),
];

export function scoreOab47Type1(answers) {
  if (!Array.isArray(answers) || answers.length !== 80 || answers.some((answer) => !["A", "B", "C", "D", null].includes(answer))) throw new Error("Folha de respostas inválida");
  const correction = OAB_47_TYPE_1_KEY.map((key, index) => ({ number: index + 1, answer: answers[index], key, annulled: key === "*", correct: key === "*" || answers[index] === key, points: key === "*" || answers[index] === key ? 1 : 0 }));
  return { score: correction.reduce((sum, item) => sum + item.points, 0), maxScore: 80, passed: correction.reduce((sum, item) => sum + item.points, 0) >= 40, correction };
}
