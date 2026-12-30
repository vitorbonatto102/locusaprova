import { Button } from "@/components/ui/button";

const lessons = [
  ["adm-procurement", "Contratação direta", "O hospital precisa de um equipamento e só recebeu uma cotação. Já pode alegar inexigibilidade?",
    "A quantidade de respostas não prova inviabilidade de competição. Investigue o mercado e a existência de outros fornecedores. Na dispensa, identifique a hipótese legal aplicável. Em ambas, confira escolha do contratado e justificativa de preço separadamente.",
    "Lei 14.133, arts. 72, 74 e 75"],
  ["adm-acts", "Parecer sobre licitação", "O órgão perdeu interesse no objeto depois de encerrados os recursos. Há ilegalidade?",
    "Separe duas colunas no papel. Em uma, liste vícios e indique se é possível sanear. Na outra, registre fatos novos que alteram a utilidade da contratação. Vício insanável conduz à anulação. Conveniência e oportunidade exigem fato superveniente comprovado para revogar. Garanta manifestação prévia dos interessados.",
    "Lei 14.133, art. 71"],
  ["sede-fazenda", "Município no polo passivo", "Por que uma apelação e uma impugnação ao cumprimento podem ter os mesmos 30 dias úteis?",
    "Marque quem foi intimado e se o prazo já é próprio da Fazenda. Na apelação comum, parta de 15 dias e dobre. Na impugnação do art. 535, comece pelos 30 expressos e pare. Aplicar a dobra novamente criaria 60 dias sem base legal.",
    "CPC, arts. 183, 219, 535 e 1.003, § 5º"],
  ["sede-lef", "Execução da dívida ativa", "O devedor foi citado e só depois intimado da penhora. Qual ato inicia cada prazo?",
    "Desenhe a sequência CDA → citação → garantia → embargos. A citação abre cinco dias para pagamento ou garantia. Para embargar, localize o depósito, a juntada da prova da fiança ou seguro, ou a intimação da penhora. A partir do marco correspondente, conte 30 dias.",
    "Lei 6.830, arts. 3º, 8º e 16"],
  ["oab-tax-credit", "Cobrança de IPTU", "O devedor parcelou o débito e pede baixa por quitação. Como classificar a situação?",
    "Diferencie cobrar agora, extinguir e excluir. Parcelamento suspende a exigibilidade. Pagamento integral extingue o crédito. Isenção e anistia são hipóteses de exclusão. Refaça a classificação substituindo parcelamento por depósito integral e por remissão.",
    "CTN, arts. 151, 156 e 175"],
  ["sede-controle", "Controle de leis e contas", "Uma lei municipal pode ser objeto de ADI no STF? Quem aprecia as contas anuais do prefeito?",
    "Identifique o objeto, o parâmetro e o órgão. A ADI no STF contra lei municipal não cabe. Estude a representação estadual diante da Constituição estadual. Nas contas anuais, separe o parecer prévio do Tribunal de Contas do julgamento político pela Câmara. Afastar o parecer exige dois terços de seus membros.",
    "CF, arts. 31, 102 e 125"],
  ["sede-bens", "Bens públicos e imóveis", "Uma praça perdeu a destinação pública. Isso basta para permitir usucapião?",
    "Primeiro classifique o bem pelo uso. A desafetação pode torná-lo dominical, mas ele continua público. Alienação depende das exigências legais e usucapião continua vedada. Na compra e venda privada, distinga assinatura da escritura e registro do título.",
    "Código Civil, arts. 98 a 102 e 1.245"],
  ["oab-labor-contract", "Vínculos e direitos trabalhistas", "Que fatos investigar antes de classificar um vínculo de trabalho?",
    "Comece pelo regime jurídico. Em uma empresa privada, procure pessoa física, pessoalidade, não eventualidade, salário e subordinação. Para alterar condições contratuais, examine consentimento e prejuízo. O simples acordo não afasta uma alteração lesiva. Separe esse regime do estatuto municipal.",
    "CLT, arts. 2º, 3º e 468"],
  ["labor-procedure-acts", "Defesa trabalhista", "Se a causa vale 15 salários mínimos e a prefeitura é ré, qual detalhe pode excluir o sumaríssimo?",
    "A presença da administração direta, autárquica ou fundacional exclui o rito mesmo abaixo do limite de 40 salários. No mérito, diferencie negar a existência do crédito e admitir a obrigação alegando pagamento. Quem alega quitação invoca fato extintivo.",
    "CLT, arts. 818 e 852-A"],
  ["penal-special-part", "Crimes funcionais e prova", "Um fiscal exige dinheiro. Outro solicita uma vantagem. Um terceiro se apropria da quantia sob sua guarda. O que muda?",
    "Circule o verbo e procure o vínculo com a função. Exigir aponta para concussão. Solicitar pode configurar corrupção passiva. Apropriar-se de valor na posse funcional aponta para peculato. Em seguida, separe o que foi colhido no inquérito do que se comprovou em juízo.",
    "CP, arts. 312, 316 e 317 · CPP, art. 155"],
  ["sede-ambiente", "Parecer ambiental", "Uma obra de impacto local também pode exigir estudo prévio?",
    "A escala do impacto ajuda a identificar o ente licenciador. A significativa degradação potencial determina a exigência constitucional de estudo prévio com publicidade. Na reparação civil, investigue dano e nexo. A multa administrativa não substitui a recuperação da área.",
    "LC 140, art. 9º · CF, art. 225 · Lei 6.938, art. 14"],
  ["sede-estatuto", "Legislação de Sede Nova", "Onde buscar a competência municipal, a definição de servidor e a estrutura da carreira?",
    "Monte três fichas. Na Lei Orgânica, separe as funções da Câmara e do prefeito. Na Lei 161/1992, compare cargo efetivo, cargo em comissão e função gratificada. Na Lei 2.413/2026, localize no texto vigente o quadro, os requisitos e os anexos aplicáveis ao cargo. Anote o artigo e a data de cada alteração.",
    "Anexo IX · legislação de nível superior"],
  ["sede-regiao", "Conhecimentos gerais", "Como Três Passos e Humaitá entram em momentos diferentes da história local?",
    "Em 1953, o distrito de Sede Nova foi criado e anexado a Três Passos. Em 1988, o novo município foi desmembrado de Humaitá. Em outro eixo, localize Sede Nova no COREDE Celeiro. Para atualidades, relacione uma notícia regional da semana a um indicador do IBGE e identifique o ano de referência.",
    "IBGE · formação administrativa de Três Passos e plano regional do Celeiro"],
  ["pt-morphosyntax", "Português em documentos públicos", "“Os pareceres que chegaram ontem serão revistos.” A revisão abrange todos?",
    "Sem vírgulas, a oração relativa delimita os pareceres. Insira vírgulas em torno de “que chegaram ontem” e releia. Agora a informação se aplica ao grupo inteiro em foco. Na reescrita, confira também sujeito, tempo verbal e relação entre as ideias.",
    "Anexo IX · sintaxe, pontuação e interpretação"],
  ["reasoning-relations", "Matemática e lógica", "Como derrubar a afirmação “Se o pedido é urgente, ele tem prioridade”?",
    "Encontre um pedido urgente sem prioridade. Essa é a única combinação que torna a condicional falsa. Em conjuntos, conte a interseção uma vez. Se 12 pedidos são urgentes, 18 são prioritários e 8 são ambos, há 22 na união e 4 urgentes sem prioridade.",
    "Anexo IX · conjuntos e conectivos"],
];

export function SedeLessons({ startReview }: { startReview: (topic: string) => void }) {
  return <section className="rounded-3xl border bg-white p-5">
    <h2 className="font-display text-2xl font-semibold">Roteiros de estudo</h2>
    <p className="my-3 text-sm leading-6">Responda antes de abrir o comentário. Confira o fundamento e pratique o tema com questões relacionadas.</p>
    <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm leading-6">As cópias da Lei Orgânica e do Estatuto são históricas. Confira as alterações municipais antes de memorizar prazos e vantagens. Para o Plano de Carreira, o material identifica a lei do edital. A redação consolidada ainda precisa de conferência.</p>
    {lessons.map(([topic, title, prompt, lesson, basis]) => <details key={topic} className="border-t py-4">
      <summary className="cursor-pointer font-semibold">{title}<span className="mt-1 block text-sm font-normal leading-6">{prompt}</span></summary>
      <p className="mt-3 text-sm leading-6">{lesson}</p>
      <p className="my-3 text-xs text-[var(--muted-ink)]">{basis}</p>
      <Button variant="outline" onClick={() => startReview(topic)}>Praticar este tema</Button>
    </details>)}
  </section>;
}
