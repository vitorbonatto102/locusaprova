import { activeNewNotices, ijuiEdital, localSources, fccEdital, sedeTrack } from "./notices.ts";
import { sedeCases, sedeReferences } from "./sede-nova.ts";
import type { FlashcardDefinition } from "../flashcards.ts";

const planalto = "https://www.planalto.gov.br/ccivil_03/";
const sources: Record<string, [string, string]> = {
  ...sedeReferences,
  cf: ["Constituição Federal", planalto + "constituicao/constituicaocompilado.htm"],
  clt: ["CLT", planalto + "decreto-lei/del5452compilado.htm"],
  servidor: ["Lei 8.112/1990", planalto + "leis/l8112cons.htm"],
  adm: ["Lei 9.784/1999", planalto + "leis/l9784.htm"],
  lic: ["Lei 14.133/2021", planalto + "_ato2019-2022/2021/lei/l14133.htm"],
  lai: ["Lei 12.527/2011", planalto + "_ato2011-2014/2011/lei/l12527.htm"],
  lgpd: ["Lei 13.709/2018", planalto + "_ato2015-2018/2018/lei/l13709.htm"],
  usuario: ["Lei 13.460/2017", planalto + "_ato2015-2018/2017/lei/l13460.htm"],
  temporario: ["Lei 8.745/1993", planalto + "leis/l8745cons.htm"],
  lindb: ["LINDB", planalto + "decreto-lei/del4657compilado.htm"],
  financas: ["Lei 4.320/1964", planalto + "leis/l4320.htm"],
  cad: ["Convenção Americana sobre Direitos Humanos", planalto + "decreto/d0678.htm"],
  pje: ["Lei 11.419/2006", planalto + "_ato2004-2006/2006/lei/l11419.htm"],
  carreiraFederal: ["Lei 11.416/2006", planalto + "_ato2004-2006/2006/lei/l11416.htm"],
  srp: ["Decreto Federal 11.462/2023", planalto + "_ato2023-2026/2023/decreto/d11462.htm"],
  improbidade: ["Lei 8.429/1992", planalto + "leis/l8429.htm"],
  org: ["Lei Orgânica de Ijuí · Câmara Municipal", localSources.organica],
  est: ["Lei Municipal 3.871/2001 · Câmara Municipal", localSources.estatuto],
  car: ["Promoção horizontal · Prefeitura de Ijuí", localSources.carreira],
  disp: ["Decreto Municipal 9.031/2025 · texto do ato", localSources.dispensa],
  rpps: ["Legislação · PREVIJUÍ", localSources.previjui],
  edital: ["Edital de Ijuí consolidado · FUNDATEC", ijuiEdital],
  fcc: ["Edital TRT-4 01/2026 · FCC", fccEdital],
  ibge: ["Ijuí · Cidades e Estados · IBGE", "https://www.ibge.gov.br/cidades-e-estados/rs/ijui.html"],
  excel: ["Visão geral de fórmulas · Microsoft", "https://support.microsoft.com/pt-br/excel/get-started/overview-of-formulas-in-excel"],
  red: ["Manual de Redação da Presidência da República, 3ª ed.", "https://portaldalegislacao-classico.presidencia.gov.br/assets/docs/manual-de-redacao.pdf"],
  enap: ["Gestão de Materiais · Enap", "https://repositorio.enap.gov.br/bitstream/1/2259/1/Apostila_Gest%C3%A3o%20de%20Materiais.pdf"],
  pls: ["Resolução CNJ 400/2021", "https://atos.cnj.jus.br/files/original1235542021061860cc932a97838.pdf"],
  assedio: ["Resolução CNJ 351/2020, texto compilado", "https://atos.cnj.jus.br/atos/detalhar/3557"],
  etica: ["Código de Conduta e Valores Éticos · TRT-4", "https://www.trt4.jus.br/portais/documento-ato/1063133/4573.pdf"],
  regimento: ["Regimento Interno · TRT-4", "https://www.trt4.jus.br/portais/media/503422050/REGIMENTO%20INTERNO%20-%20VERS%C3%83O%20EDIT%C3%81VEL%20RA%2023-2025%20republica%C3%A7%C3%A3o%20erro%20material.pdf"],
};

// Cada linha traz um caso autoral, seguido de uma resposta correta e distratores.
// Escopo: i (Ijuí), t (TRT-4) ou a (ambos). A explicação resolve o caso e cita o fundamento.
const cases = `
a|coesao|pt-cohesion|red|cap. III, conjunções|A equipe concluiu a conferência; portanto, liberou o lote. Que relação liga as orações?|Conclusão|Concessão|Condição|Alternância|Adição|O segundo segmento apresenta a liberação como conclusão extraída da conferência.
a|concordancia|pt-morphosyntax|red|cap. III, concordância verbal|A recepção precisa registrar que dois avisos já ocorreram. Qual redação segue a norma-padrão?|Houve dois avisos.|Houveram dois avisos.|Haviam ocorrido dois aviso.|Ocorreu dois avisos.|Existiu dois avisos.|Haver, no sentido de existir, fica no singular. Existir e ocorrer, com sujeito plural, flexionam.
a|comparacao|pt-rewriting|red|cap. III, comparação|Qual redação torna claro que se comparam dois prazos de entrega?|O prazo de março foi menor que o de abril.|O prazo de março foi menor que abril.|Março foi menor que o prazo de abril.|O prazo de março foi menor onde abril.|O prazo menor foi março do que abril.|O artigo em “o de abril” recupera a palavra “prazo” e mantém a equivalência dos termos.
a|percentual|rlm-ratio-percent|edital|programa de Matemática; cálculo demonstrado|Uma repartição reduziu de 250 para 200 o total de atendimentos pendentes. Qual foi a redução percentual?|20%|25%|40%|50%|80%|A diferença de 50 deve ser dividida pela base inicial de 250, o que resulta em 0,20.
a|fracao|math-arithmetic|edital|programa de Matemática; cálculo demonstrado|Um setor concluiu 2/3 de um lote pela manhã e mais 1/6 do total à tarde. Que fração do lote ainda resta?|1/6|1/3|1/2|5/6|2/9|A fração concluída é 4/6 + 1/6 = 5/6. Resta o complemento, 1/6.
t|mediana|rlm-statistics|fcc|programa de Matemática; cálculo demonstrado|Cinco atendimentos duraram 4, 9, 5, 7 e 15 minutos. Qual foi a mediana?|7 minutos|8 minutos|9 minutos|5 minutos|15 minutos|Em ordem crescente, 4, 5, 7, 9, 15. A mediana é o valor central.
i|media-ponderada|rlm-statistics|edital|programa de Matemática; cálculo demonstrado|Um posto fez 10 atendimentos na segunda, em média de 4 minutos, e 30 na terça, em média de 8 minutos. Qual foi a média por atendimento nos dois dias?|7 minutos.|6 minutos.|8 minutos.|12 minutos.||O total estimado foi 10 × 4 + 30 × 8 = 280 minutos em 40 atendimentos. A média é 7 minutos.
a|entidade|adm-organization|cf|art. 37, XIX|O ente público quer instituir uma autarquia. Qual providência tem efeito constitutivo?|Lei específica que a crie.|Decreto de organização administrativa.|Portaria que designe a direção.|Lei genérica que apenas autorize a criação.|Deliberação do conselho de uma estatal.|A autarquia é criada diretamente por lei específica. O regime autorizativo é o de outras entidades listadas no dispositivo.
a|motivacao|adm-acts|adm|art. 50, I e II|Autoridade federal impõe sanção administrativa. O que deve constar da motivação?|Fatos e fundamentos jurídicos pertinentes.|Apenas o nome da autoridade.|Somente a conclusão.|Apenas o número do processo.|Uma justificativa genérica aplicável a qualquer caso.|A motivação identifica as razões de fato e de direito da sanção.
a|lindb|admin-procedure-lindb|lindb|art. 20|Órgão de controle decide com base em valores jurídicos abstratos. O que a LINDB exige considerar?|Consequências práticas da decisão.|Apenas o valor abstrato invocado.|Só a opinião dos destinatários.|Exclusivamente o custo imediato.|Somente os precedentes internos.|O art. 20 veda decidir com base em valores abstratos sem considerar as consequências práticas.
a|premissa|adm-procurement|lic|art. 74, caput|Em contratação regida pela Lei 14.133, a equipe comprova inviabilidade de competição. Qual hipótese deve examinar?|Inexigibilidade.|Pregão.|Leilão.|Concurso.|Dispensa obrigatória pelo mero valor.|A competição inviável caracteriza inexigibilidade. Eventual contratação direta continua sujeita à instrução legal.
a|pregao|adm-procurement|lic|art. 29|O órgão quer adquirir cadeiras comuns com especificações objetivas de mercado. Qual modalidade deve adotar, em regra?|Pregão.|Concurso.|Leilão.|Diálogo competitivo.|Convite.|Pregão é a modalidade aplicável a bens e serviços comuns nas condições do art. 29.
a|fiscal|public-procurement-details|lic|art. 117, §§ 1º e 2º|O fiscal detecta atraso na entrega contratual. O que cabe fazer primeiro no âmbito de suas atribuições?|Registrar a ocorrência e adotar ou encaminhar as providências pertinentes.|Prorrogar informalmente o contrato.|Apagar o histórico após a entrega.|Rescindir unilateralmente sem exame de competência.|Esperar o encerramento para comunicar qualquer fato.|O fiscal anota as ocorrências em registro próprio e comunica tempestivamente o que ultrapassa sua competência.
a|processo|cpnu-processes|fcc|Anexo II; aplicação do conceito de gestão por processos|Diversas unidades solicitam a mesma informação do usuário. Qual medida ajuda a localizar as duplicações?|Mapear o fluxo e a passagem de informações entre unidades.|Aumentar a quantidade de formulários.|Redigir missão nova sem estudar o fluxo.|Comprar equipamentos antes de conhecer os passos.|Mudar o nome das unidades.|O mapeamento explicita as etapas, os responsáveis e as transferências, permitindo identificar retrabalho.
a|indicador|cpnu-strategy|fcc|Anexo II; aplicação do conceito de indicador|O órgão quer medir demora no atendimento. Qual indicador está diretamente ligado ao objetivo?|Tempo entre a chegada do usuário e o início do atendimento.|Número de tipos de cadeiras.|Quantidade de salas pintadas.|Área total da sede.|Número de feriados locais.|O intervalo entre chegada e começo mede a espera, a dimensão que se quer reduzir.
a|estrutura|management-organization|fcc|Anexo II; aplicação do conceito de departamentalização|Um órgão agrupa as equipes em finanças, compras e recursos humanos. Que critério predomina?|Função.|Território.|Perfil de usuário.|Produto.|Projeto temporário.|As unidades são agrupadas pela especialidade do trabalho, característica da departamentalização funcional.
i|populacao|current-affairs-regional|ibge|Censo Demográfico 2022, painel Ijuí|Um relatório precisa usar a população de Ijuí no Censo de 2022, em vez da estimativa anual. Qual valor deve indicar?|84.780 habitantes.|87.849 habitantes.|688.982 habitantes.|123.050 habitantes.|A série do IBGE registra 84.780 moradores no Censo 2022. População estimada, área e densidade são indicadores distintos.
i|equacao|rlm-equations-functions|edital|programa de Matemática; cálculo demonstrado|Três caixas iguais e cinco pastas avulsas contêm juntas 41 pastas. Quantas pastas há por caixa?|12|10|11|15||A equação é 3x + 5 = 41, logo x = 36/3 = 12.
i|planilha|it-operating-tools|excel|referências absolutas|Ao copiar uma fórmula para outra linha ou coluna, qual referência conserva linha e coluna da célula B2?|$B$2|B2|B$2|$B2||O cifrão nos dois elementos torna absolutos a coluna e o número da linha.
i|soma|it-operating-tools|excel|intervalo de células|Qual fórmula soma todas as células de B2 até B6, incluindo as duas extremidades?|=SOMA(B2:B6)|=SOMA(B2;B6)|=MÉDIA(B2:B6)|=SOMA(B2+B6)||Os dois-pontos formam um intervalo contínuo. Separar as referências soma apenas as duas células indicadas.
i|emenda|ijui-organica|org|art. 25|Proposta de emenda à Lei Orgânica de Ijuí chegou ao Plenário. Qual aprovação é exigida?|Dois terços dos vereadores em cada um de dois turnos.|Maioria simples em turno único.|Maioria absoluta em turno único.|Três quintos em cada turno.||A Câmara informa dois turnos, com intervalo de dez dias, e votos de dois terços em ambos.
i|organica|ijui-organica|org|títulos II e III|Um servidor consulta a Lei Orgânica para identificar quais Poderes organizam o Município de Ijuí. Quais encontra?|Executivo e Legislativo.|Executivo e Judiciário.|Legislativo e Judiciário.|Executivo, Legislativo e Judiciário.||O Município se organiza em Executivo e Legislativo. A Lei Orgânica detalha suas competências.
i|regime|ijui-estatuto|est|arts. 1º e 2º|Uma pessoa é investida em cargo público de autarquia municipal de Ijuí. Qual regime prevê a Lei 3.871/2001?|Estatutário.|Celetista por definição.|Temporário por definição.|Comissionado por definição.||A Lei abrange a administração direta, autarquias e fundações públicas do município.
i|cargo|ijui-estatuto|est|art. 3º|O órgão precisa instituir cargo público com atribuições próprias. Qual é a exigência do Estatuto?|Criação por lei, com denominação própria e número certo.|Criação por memorando da chefia.|Criação automática pela abertura de vaga.|Criação por contrato com o servidor.||O cargo municipal é criado por lei, em número certo e com denominação e atribuições próprias.
i|promocao|ijui-carreira|car|guia municipal de promoção horizontal 2026|Um servidor consulta o procedimento de promoção horizontal previsto no Plano de Carreira. Quais critérios o Município indica?|Merecimento e antiguidade.|Sorteio e escolaridade.|Idade e livre escolha.|Apenas tempo de residência no município.||O Município aplica o Plano de Carreira no procedimento de promoção horizontal por merecimento e antiguidade.
i|quadro|ijui-cargos|edital|Anexo V, Legislação Municipal, nível médio e técnico|Qual norma do edital deve ser consultada para o quadro de cargos efetivos da Administração Direta do Executivo?|Lei Municipal 7.540/2024 e alterações.|LC Municipal 7.774/2025.|Lei Federal 8.745/1993.|Decreto Municipal 9.031/2025.||O programa separa o quadro de cargos, os benefícios previdenciários, a contratação temporária federal e a dispensa eletrônica municipal.
i|custeio|ijui-rpps-funding|rpps|ementa da Lei 7.773/2025|O assessor deve consultar a norma que reestruturou o PREVIJUÍ e dispõe sobre o custeio. Qual é?|Lei Municipal 7.773/2025.|LC Municipal 7.774/2025.|Lei Federal 9.784/1999.|Lei Municipal 3.871/2001.||A Lei 7.773/2025 trata da reestruturação do instituto e do plano de custeio.
i|beneficios|ijui-rpps-benefits|rpps|ementa da LC 7.774/2025|A unidade de pessoal busca a lei do plano de benefícios previdenciários dos servidores efetivos de Ijuí. Qual é?|LC Municipal 7.774/2025.|Lei Municipal 7.773/2025.|Lei Municipal 7.540/2024.|Lei Municipal 2.669/1991.||A LC 7.774/2025 disciplina o plano de benefícios; a Lei 7.773/2025 trata do custeio e da estrutura do PREVIJUÍ.
i|dispensa|ijui-dispensa|disp|art. 25|O fornecedor consulta o prazo de lances de uma dispensa eletrônica municipal. Qual referência de horário vale?|Horário de Brasília.|Horário do domicílio do fornecedor.|Horário UTC.|Horário do servidor que cadastrou o aviso.||O decreto toma o horário de Brasília como referência para divulgação, lances, contagem e registros.
i|inventario|materials-stock|enap|capítulo sobre inventário físico|O estoque no sistema diverge do material na prateleira. Qual procedimento apura a diferença?|Contagem física e conciliação com os registros.|Atualizar o sistema sem conferir a prateleira.|Fazer pedido novo sem conferir registros.|Trocar somente as etiquetas.||O inventário físico permite confrontar as quantidades existentes com os registros e investigar diferenças.
i|giro|cpnu-assets|enap|indicadores de estoque|Um item teve consumo de 120 unidades e estoque médio de 30 no período. Qual foi o giro?|4 vezes.|0,25 vez.|30 vezes.|150 vezes.||O giro é o consumo do período dividido pelo estoque médio. Aqui, 120/30 = 4.
i|pedido-lai|cpnu-lai-lgpd|lai|art. 10, § 3º|O protocolo exige que o cidadão explique por que quer uma informação de interesse público. A exigência é válida?|Não. É vedado exigir os motivos do pedido.|Sim, se o pedido for eletrônico.|Sim, em toda solicitação escrita.|Sim, se o requerente não for servidor.||Identificação e especificação do pedido são distintas de motivação, que não pode ser exigida.
i|resposta-usuario|cpnu-citizen-service|usuario|art. 16|Em regra, em quanto tempo a ouvidoria encaminha a decisão administrativa final ao usuário?|30 dias, prorrogáveis uma vez por igual período, justificadamente.|10 dias sem prorrogação.|15 dias com prorrogações sucessivas.|60 dias sem justificativa.||O prazo é de 30 dias. Admite-se prorrogação justificada, uma única vez e por igual período.
i|contratacao|public-hiring-and-srp|temporario|art. 3º, caput|Em contratação temporária federal sujeita à regra geral, que meio de recrutamento prevê a Lei 8.745/1993?|Processo seletivo simplificado com ampla divulgação.|Concurso de provas e títulos obrigatório.|Nomeação efetiva pelo prazo do contrato.|Convite a critério de cada chefia.||A regra geral é seleção simplificada divulgada, dispensado concurso público, observadas as exceções legais.
i|empenho|oab-finance-control|financas|arts. 58 e 60|Antes de realizar despesa pública, qual ato cria a obrigação de pagamento, pendente ou não de condição?|Empenho.|Liquidação.|Pagamento.|Arrecadação.||Empenho antecede a despesa. A liquidação verifica o direito do credor e o pagamento é posterior.
i|oficio|pt-official-writing|red|cap. II, padrão ofício|No padrão ofício, qual campo sintetiza o conteúdo do expediente?|Assunto.|Vocativo.|Fecho.|Número de página.||O campo Assunto resume o conteúdo que será tratado no documento.
t|logica|reasoning-relations|fcc|Anexo II; inferência dedutiva demonstrada|Todos os processos revisados receberam carimbo. O processo X não tem carimbo. Qual conclusão decorre das premissas?|X não foi revisado.|X foi revisado duas vezes.|Todo processo carimbado foi revisado.|Nenhum processo recebeu carimbo.|X certamente será revisado amanhã.|A falta da condição necessária (carimbo) exclui a revisão pela contrapositiva.
t|variacao|statistics-dispersion|fcc|Anexo II; cálculo demonstrado|Os tempos de espera em minutos foram 6, 8, 11 e 19. Qual a amplitude?|13 minutos.|11 minutos.|12 minutos.|17 minutos.|44 minutos.|A amplitude é máximo menos mínimo: 19 − 6 = 13.
t|sustentabilidade|judiciary-sustainability|pls|arts. 5º e 6º|O tribunal quer monitorar consumo e compras sustentáveis de forma institucional. Qual instrumento da Resolução CNJ 400 deve usar?|Plano de Logística Sustentável.|Plano diretor municipal.|Regimento do Legislativo.|Relatório da folha de pagamento.|Código de Processo Civil.|O PLS organiza objetivos, responsabilidades, indicadores e metas de sustentabilidade no órgão.
t|etica|trt4-ethics|etica|art. 1º, I e II, Anexo Único|Um servidor afirma que o Código de Conduta do TRT-4 substitui os demais deveres legais. Qual avaliação é correta?|O código estabelece padrões éticos sem afastar deveres legais ou regulamentares.|O código revoga os deveres legais de servidores.|O código só vale se reproduzido nos contratos de trabalho.|O código trata apenas de prazos judiciais.|O código se aplica exclusivamente a visitantes.|O código complementa as regras legais e regulamentares e orienta os padrões éticos institucionais.
t|assedio|judiciary-harassment|assedio|Anexo II, acolhimento|Em relato de assédio, qual conduta é coerente com o acolhimento humanizado?|Escutar ativamente e respeitar necessidades do caso.|Exigir que a pessoa faça o relato em reunião pública.|Divulgar a identidade no mural da unidade.|Usar linguagem exclusivamente jurídica.|Impedir acompanhante em todos os casos.|O protocolo inclui escuta ativa, atendimento individualizado e linguagem acessível.
t|convencao|human-rights-universal|cad|arts. 44 e 61|Pessoa deseja apresentar petição individual por violação da Convenção Americana. A qual órgão do sistema pode encaminhá-la?|Comissão Interamericana de Direitos Humanos.|Corte Interamericana, diretamente.|Tribunal Penal Internacional.|Corte Internacional de Justiça.|Conselho de Segurança da ONU.|O art. 44 permite petições individuais à Comissão. A submissão contenciosa à Corte segue o art. 61.
t|judiciario|constitutional-judiciary|cf|art. 111|Quais órgãos constituem a Justiça do Trabalho segundo a Constituição?|TST, TRTs e juízes do trabalho.|STF, STJ e juízes federais.|CNJ, TSE e juízes do trabalho.|TRFs, TREs e juízes estaduais.|TST, STJ e tribunais militares.|O art. 111 enumera TST, TRTs e juízes do trabalho.
t|cnj|constitutional-judiciary|cf|art. 103-B, § 4º|Requerente pretende que o CNJ controle a atuação administrativa de tribunal. A atribuição é compatível com a Constituição?|Sim. É uma atribuição constitucional do CNJ.|Não. O CNJ apenas julga recursos eleitorais.|Não. Só o STJ exerce esse controle.|Não. A atribuição é exclusiva do Congresso.|Sim, mas apenas em tribunais estaduais.|O CNJ controla a atuação administrativa e financeira do Judiciário e o cumprimento dos deveres funcionais dos juízes.
t|posse|adm-public-agents|servidor|arts. 13, § 1º, e 15, § 1º|Publicada a nomeação de servidor federal, qual é, em regra, o prazo de posse contado da publicação?|30 dias.|15 dias.|5 dias.|45 dias.|60 dias.|A Lei 8.112 estabelece 30 dias para a posse. O prazo de exercício após a posse é distinto.
t|alteracao|labor-contract-effects|clt|art. 468, caput|Empregado concorda com alteração contratual que comprovadamente lhe traz prejuízo. Pela regra geral da CLT, a alteração é válida?|Não. A concordância não basta quando há prejuízo direto ou indireto.|Sim. O consentimento sempre basta.|Sim, se houver aviso de 24 horas.|Sim, se a chefia aprovar.|Sim, desde que escrita em duas vias.|A regra geral exige consentimento mútuo e ausência de prejuízo ao empregado.
t|jornada|oab-labor-contract|clt|art. 59, § 1º|Em hora extra ordinária sem adicional convencional superior, qual o adicional mínimo legal?|50% da hora normal.|20% da hora normal.|25% da hora normal.|40% da hora normal.|100% da hora normal.|O adicional mínimo da hora extra ordinária é de metade do valor da hora normal.
t|ferias|oab-labor-protection|clt|art. 134, § 3º|A empresa pretende iniciar férias no dia imediatamente anterior ao repouso semanal remunerado. Pode?|Não. Os dois dias anteriores ao repouso são vedados.|Sim, com anuência verbal.|Sim, quando as férias têm 30 dias.|Sim, se o repouso é aos domingos.|Não, mas apenas se também houver feriado.|A vedação se aplica aos dois dias anteriores a feriado ou repouso semanal remunerado.
t|territorial|oab-labor-process|clt|art. 651, caput|O empregado prestava serviços em Pelotas e foi contratado em Porto Alegre. Pela regra geral, qual local orienta a competência territorial?|Pelotas, local da prestação de serviços.|Porto Alegre, apenas por ser o local da contratação.|O domicílio atual do advogado.|A capital do estado em qualquer hipótese.|Qualquer cidade escolhida pelo empregador.|Em regra, a competência territorial é determinada pelo local da prestação do serviço, ressalvadas as hipóteses legais.
t|ordinario|oab-labor-appeals|clt|art. 895, I|Uma Vara do Trabalho profere sentença definitiva de mérito. Qual recurso cabe ordinariamente ao TRT?|Recurso ordinário.|Agravo de petição.|Apelação do CPC.|Recurso de revista diretamente ao TRT.|Agravo interno contra decisão da Vara.|A CLT prevê recurso ordinário para decisões definitivas ou terminativas das Varas.
t|pje|labor-procedure-acts|pje|art. 3º, caput e parágrafo único|Em prazo para peticionamento eletrônico, quando o ato é tido por realizado?|No dia e hora de envio ao sistema, com protocolo eletrônico.|Na primeira leitura pela secretaria.|Na impressão do documento pelo juiz.|Na publicação do despacho seguinte.|No dia em que o advogado abriu o editor.|A lei toma por referência o envio ao sistema do Judiciário, comprovado pelo protocolo.
i|reconducao|ijui-estatuto|est|art. 28, § 1º, b|Servidor estável de Ijuí deve retornar ao cargo anterior porque o antigo ocupante do cargo atual foi reintegrado. Qual é a forma de retorno do servidor estável?|Recondução.|Readaptação.|Reversão.|Nomeação.||A recondução devolve o servidor estável ao cargo anterior. A reintegração, neste caso, é a do antigo ocupante.
i|probatorio|ijui-estatuto|est|art. 26, caput|Servidor ingressa em exercício em cargo efetivo de Ijuí. Quanto dura o estágio probatório previsto no Estatuto?|36 meses.|12 meses.|18 meses.|24 meses.||O artigo prevê 36 meses de avaliação de aptidão, capacidade e desempenho.
i|gratificada|ijui-estatuto|est|art. 86|Chefia propõe ao servidor exercer simultaneamente uma função gratificada e um cargo em comissão. Que regra o Estatuto estabelece?|A função gratificada não é cumulativa com cargo em comissão.|A cumulação é obrigatória ao servidor efetivo.|A cumulação é livre com autorização verbal.|A cumulação é obrigatória após o estágio.||A designação para função gratificada é expressa e o art. 86 veda a cumulação indicada.
i|turnos|ijui-organica|org|art. 25|A Câmara discute uma emenda em primeiro turno. Qual intervalo a Lei Orgânica indica entre os dois turnos?|Dez dias.|Dois dias.|Cinco dias.|Trinta dias.||A tramitação de emenda exige dois turnos separados por dez dias.
i|ata-srp|public-hiring-and-srp|srp|art. 21|Em registro de preços federal, preço registrado obriga a Administração a contratar a quantidade estimada?|Não. A existência do registro não obriga a contratação.|Sim, toda a quantidade deve ser contratada de imediato.|Sim, assim que o fornecedor emitir orçamento.|Sim, se houver mais de um fornecedor registrado.||A existência de preços registrados estabelece compromisso nas condições da ata, sem obrigar a Administração a contratar.
i|finalidade-lgpd|cpnu-lai-lgpd|lgpd|art. 23, caput|Prefeitura pretende tratar dados no exercício de atribuição legal de serviço público. A que finalidade o tratamento deve atender?|À finalidade pública e à persecução do interesse público.|Ao interesse comercial de quem opera o sistema.|A qualquer finalidade escolhida depois da coleta.|Ao interesse pessoal de quem tem acesso aos registros.||O art. 23 vincula o tratamento público à finalidade pública e às competências ou atribuições legais.
i|liquidacao|oab-finance-control|financas|art. 63|O município recebeu os materiais e confere a nota fiscal e o comprovante de entrega para apurar o valor devido. Qual é a etapa da despesa?|Liquidação.|Empenho.|Arrecadação.|Previsão da receita.||A liquidação verifica o direito do credor com base nos documentos comprobatórios e apura o valor exato a pagar.
t|corregedoria|trt4-regimento|regimento|competências do Corregedor Regional, inciso X|É necessário instituir regime de exceção em uma Vara do Trabalho do TRT-4. A quem o Regimento atribui essa providência?|Ao Corregedor Regional.|Ao Ministério Público do Trabalho.|Ao Advogado-Geral da União.|Ao Presidente da Câmara Municipal.|Ao chefe da secretaria da Vara.|O Regimento dá ao Corregedor Regional a atribuição de instituir e regular esse regime em Vara do Trabalho.
t|carreira-federal|trt-federal-personnel|carreiraFederal|arts. 2º e 3º|Em qual carreira do Judiciário da União se enquadram atribuições de suporte técnico e administrativo previstas no art. 3º?|Técnico Judiciário.|Analista Judiciário.|Auxiliar Judiciário.|Auditor Federal de Controle Externo.|Procurador do Trabalho.|As atribuições de suporte técnico e administrativo correspondem à carreira de Técnico Judiciário.
t|dolo-improbidade|adm-improbity|improbidade|art. 1º, §§ 1º a 3º|Um agente praticou conduta meramente culposa. A culpa, por si só, basta para tipificar improbidade pela redação atual da lei?|Não. As hipóteses tipificadas exigem conduta dolosa.|Sim, sempre que houver inconveniência administrativa.|Sim, desde que haja representação escrita.|Sim, se a conduta resultar em ato nulo.|Sim, apenas porque foi exercida função pública.|A lei exige dolo para tipificar atos de improbidade. A eventual existência de outro ilícito é questão distinta.
t|convencao-coletiva|labor-collective-safety|clt|art. 611, caput e § 1º|Dois sindicatos, profissional e econômico, firmam condições aplicáveis às respectivas categorias. Qual instrumento foi celebrado?|Convenção coletiva de trabalho.|Acordo individual de trabalho.|Acordo coletivo firmado por uma empresa.|Contrato de experiência.|Regulamento unilateral do empregador.|A convenção é celebrada entre sindicatos de categorias econômicas e profissionais. O acordo coletivo pode ser firmado entre sindicato profissional e empresa.
t|embargos|oab-labor-appeals|clt|art. 884, caput|Garantida a execução trabalhista, qual prazo a CLT dá ao executado para apresentar embargos?|Cinco dias.|Dois dias.|Oito dias.|Dez dias.|Quinze dias.|O prazo legal é de cinco dias para os embargos do executado, após garantia da execução ou penhora dos bens.
t|publicidade|adm-principles|cf|art. 37, § 1º|Campanha institucional do Tribunal é proposta com imagem que caracteriza promoção pessoal da autoridade. A Constituição a admite?|Não. Publicidade institucional não pode caracterizar promoção pessoal.|Sim, se houver autorização da autoridade retratada.|Sim, se a campanha for publicada apenas em rede social.|Sim, em qualquer campanha de utilidade pública.|Sim, se a imagem constar apenas no fim da campanha.|A publicidade de atos e programas públicos deve ter função educativa, informativa ou de orientação social.
t|tratados|human-rights-constitution|cf|art. 5º, § 3º|Tratado de direitos humanos recebeu três quintos dos votos em cada Casa, em dois turnos. Qual posição assume?|Equivale a emenda constitucional.|Equivale sempre a lei ordinária.|Equivale a resolução interna do tribunal.|Tem natureza de ato administrativo local.|Equivale a medida provisória sem vigência imediata.|A forma qualificada de aprovação prevista no art. 5º, § 3º, torna o tratado equivalente às emendas constitucionais.
`;

const reusable = new Set(["coesao", "concordancia", "comparacao", "percentual", "fracao", "media-ponderada", "entidade", "premissa", "pregao", "fiscal", "publicidade", "alteracao", "jornada", "ferias", "territorial", "ordinario", "convencao-coletiva", "embargos"]);
export const expansionQuestions = activeNewNotices.flatMap((notice) => {
  const municipal = notice.boardId === "fundatec";
  const sede = notice.trackId === sedeTrack;
  const rows = sede ? sedeCases.trim() + "\n" + cases.trim() : cases.trim();
  return rows.split("\n").flatMap((row, index) => {
    const [scope, slug, topicId, sourceId, article, statement, right, ...tail] = row.split("|");
    if (sede ? scope !== "s" && !reusable.has(slug) : scope !== "a" && scope !== (municipal ? "i" : "t")) return [];
    const explanation = tail.pop()!;
    const subject = notice.knowledgeTree.find((entry) => entry.topics.some((node) => node.id === topicId));
    if (!subject) throw new Error(`Questão sem vínculo: ${slug}`);
    const choices = tail.filter(Boolean).slice(0, notice.objectiveExam.options - 1);
    const answerIndex = sede ? [...slug].reduce((hash, letter) => (hash * 31 + letter.charCodeAt(0)) >>> 0, 0) % 4 : index % notice.objectiveExam.options;
    choices.splice(answerIndex, 0, right);
    const [document, url] = sourceId === "edital" ? sources[sede ? "sn" : municipal ? "edital" : "fcc"] : sources[sourceId];
    return [{
      id: `${notice.targetId}-${slug}`, trackId: notice.trackId, type: "multiple_choice", statement,
      options: Object.fromEntries(choices.map((choice, i) => ["ABCDE"[i], choice])), correctAnswer: "ABCDE"[answerIndex],
      explanation, decisionPoint: article, misconception: sede ? explanation.split(/(?<=\.) (?=[A-ZÀ-Ú])/).at(-1)! : "Compare as condições do caso com a regra ou o cálculo indicado.",
      subjectId: subject.id, topicIds: [topicId], skills: ["apply_rule_to_facts"], difficulty: 2,
      isOfficial: false, validationStatus: "editorial_reviewed",
      source: { kind: "authored", label: "Questão autoral", document, url, basis: article, article, retrievedAt: notice.retrievedAt, legalVersion: "Referência do edital 01/2026" },
    }];
  });
});

const cards = `
i|ijui-organica|org|art. 25|Quem promulga uma emenda aprovada à Lei Orgânica de Ijuí?|A Mesa Diretora da Câmara Municipal.
i|ijui-organica|org|art. 25|A Lei Orgânica de Ijuí pode ser emendada durante intervenção municipal?|Não. O art. 25 impede emenda nesse período.
i|ijui-estatuto|est|art. 2º|Quem é servidor público para fins da Lei 3.871/2001?|A pessoa legalmente investida em cargo público.
i|ijui-carreira|car|guia municipal de promoção horizontal 2026|Qual é o ano correto da Lei 2.669, que instituiu o Plano de Carreira de Ijuí?|1991, conforme a identificação da lei pela Prefeitura de Ijuí.
i|ijui-cargos|edital|Anexo V, nível médio e técnico|Que objeto distingue a Lei 7.540/2024 da Lei 3.871/2001?|A primeira consolida o quadro de cargos efetivos da Administração Direta do Executivo; a segunda estabelece o regime jurídico municipal.
i|ijui-rpps-funding|rpps|Lei 7.773/2025, ementa|A Lei 7.773/2025 trata apenas da estrutura do PREVIJUÍ?|Também dispõe sobre o plano de custeio do RPPS dos servidores efetivos.
i|ijui-rpps-benefits|rpps|LC 7.774/2025, ementa|O plano de benefícios da LC 7.774/2025 pertence a qual regime?|Ao regime próprio de previdência dos servidores públicos efetivos de Ijuí.
i|ijui-dispensa|disp|art. 26|No Sistema de Dispensa Eletrônica de Ijuí, quais propriedades dos dados devem ser asseguradas pelo decreto?|Sigilo e integridade dos dados e informações.
i|current-affairs-regional|ibge|painel municipal, código IBGE|Qual é o código de Ijuí na identificação municipal do IBGE?|4310207.
i|it-operating-tools|excel|referências relativas e mistas|Em uma fórmula do Excel, qual parte da referência B$2 pode mudar quando a fórmula é copiada?|A coluna B pode mudar. A linha 2 permanece fixa.
i|materials-stock|enap|indicadores relacionados a estoque|Que dados entram no cálculo do giro de estoque de um item?|O consumo no período e o estoque médio do item nesse mesmo período.
i|pt-official-writing|red|cap. II, fechos|No padrão ofício, que fecho é indicado para comunicação a autoridade hierarquicamente superior?|Respeitosamente.
i|cpnu-lai-lgpd|lgpd|art. 6º, III|Qual princípio da LGPD exige limitar o tratamento aos dados pertinentes e não excessivos?|Necessidade.
i|public-hiring-and-srp|temporario|art. 1º|Qual motivo constitucional fundamenta a contratação temporária regulada pela Lei 8.745/1993?|Atender a necessidade temporária de excepcional interesse público.
a|adm-procurement|lic|art. 28, § 2º|Podem ser combinadas duas modalidades licitatórias da Lei 14.133 para formar uma modalidade híbrida?|Não. A lei proíbe combinar modalidades ou criar modalidades novas.
a|public-procurement-details|lic|art. 17, § 1º|Quais condições permitem antecipar a habilitação em relação às propostas e ao julgamento?|Ato motivado que explicite os benefícios e previsão expressa no edital.
a|public-procurement-details|lic|art. 117, § 2º|O que o fiscal faz quando a ocorrência contratual exige providência além de sua competência?|Informa os superiores em tempo hábil para que adotem a providência.
a|admin-procedure-lindb|lindb|art. 21|Ao invalidar ato administrativo, o que a decisão deve indicar expressamente?|As consequências jurídicas e administrativas da invalidação.
a|rlm-ratio-percent|edital|programa de Matemática; propriedade multiplicativa demonstrável|Qual fator multiplica um valor após desconto de 15%?|0,85, porque resta 85% do valor inicial.
t|constitutional-judiciary|cf|art. 114, VI|Quem julga ações de indenização por dano decorrente da relação de trabalho, na regra constitucional?|A Justiça do Trabalho.
t|judiciary-sustainability|pls|cap. II|O que significa PLS na política de sustentabilidade do Judiciário?|Plano de Logística Sustentável.
t|judiciary-harassment|assedio|Anexo II|Que prática de escuta faz parte do acolhimento de quem noticia assédio no Judiciário?|Escuta ativa, com atenção às particularidades do caso.
t|trt4-ethics|etica|art. 1º, Anexo Único|O código de conduta do TRT-4 afasta os deveres legais de quem tem vínculo com o Tribunal?|Não. Seus padrões convivem com os demais deveres legais e regulamentares.
t|labor-contract-effects|clt|art. 448|Qual o efeito da mudança na propriedade da empresa sobre os contratos de trabalho existentes?|A mudança não afeta os contratos dos empregados.
t|labor-collective-safety|clt|art. 611, § 1º|Uma empresa e sindicato profissional pactuam condições de trabalho para a empresa. Como se chama o instrumento?|Acordo coletivo de trabalho.
t|labor-procedure-acts|clt|art. 769|Quando o direito processual comum pode atuar como fonte subsidiária no processo do trabalho?|Em caso de omissão, desde que compatível com as normas processuais trabalhistas.
t|labor-procedure-acts|pje|art. 3º, parágrafo único|Até que horário pode ser transmitida petição eletrônica no último dia do prazo?|Até as 24 horas do último dia, observada a regra legal sobre o envio ao sistema.
t|statistics-dispersion|fcc|Anexo II; definição de amplitude|Que operação calcula a amplitude de uma distribuição de dados?|Subtrair o menor valor do maior.
t|reasoning-relations|fcc|Anexo II; raciocínio dedutivo|Qual é a contrapositiva de “se P, então Q”?|Se não Q, então não P.
i|ijui-estatuto|est|art. 28, § 1º|Quais fatos podem levar à recondução do servidor estável no Estatuto de Ijuí?|Inabilitação no exercício de outro cargo efetivo, nas condições legais, ou reintegração do anterior ocupante.
i|ijui-estatuto|est|art. 26, caput|Quem avalia a aptidão do servidor de Ijuí em estágio probatório?|Comissão especial designada para esse fim, composta por três servidores estáveis.
i|ijui-estatuto|est|art. 4º|Como são organizados os cargos efetivos municipais para fins de provimento?|Em planos de carreira específicos para a Administração Direta, autarquias e fundações públicas.
i|public-hiring-and-srp|srp|art. 22|Qual a validade inicial da ata federal de registro de preços sob o Decreto 11.462/2023?|Um ano, contado do primeiro dia útil após a divulgação no PNCP, prorrogável por igual período se o preço permanecer vantajoso.
t|trt-federal-personnel|carreiraFederal|art. 2º|Quais são as três carreiras dos quadros de pessoal do Judiciário da União previstas na Lei 11.416/2006?|Analista Judiciário, Técnico Judiciário e Auxiliar Judiciário.
t|adm-improbity|improbidade|art. 1º, § 2º|A mera voluntariedade do agente basta para caracterizar o dolo de improbidade?|Não. Exige vontade livre e consciente de alcançar o resultado ilícito tipificado.
t|trt4-regimento|regimento|competências do Corregedor Regional|Quem fiscaliza a assiduidade e diligência de juízes e servidores, conforme a seção do Regimento dedicada à Corregedoria?|O Corregedor Regional do TRT-4, no âmbito de suas atribuições.
`;

export const expansionCards: FlashcardDefinition[] = cards.trim().split("\n").map((row, index) => {
  const [scope, topicId, sourceId, reference, front, back] = row.split("|");
  const notices = activeNewNotices.filter((notice) => notice.trackId !== sedeTrack && (scope === "a" || scope === (notice.boardId === "fcc" ? "t" : "i")));
  const notice = notices[0];
  const subject = notice.knowledgeTree.find((entry) => entry.topics.some((node) => node.id === topicId));
  const node = subject?.topics.find((entry) => entry.id === topicId);
  if (!subject || !node) throw new Error(`Flashcard sem vínculo: ${topicId}`);
  const [label, url] = sourceId === "edital" && notice.boardId === "fcc" ? sources.fcc : sources[sourceId];
  return {
    id: `concursos-2026-${index + 1}`,
    tracks: notices.map((entry) => entry.trackId), type: "concept", disciplineId: subject.id, disciplineLabel: subject.name,
    topicId, topicLabel: node.name, subtopic: reference, knowledgeKey: topicId, front, back,
    explanation: `Fundamentação: ${reference}.`, source: { label, url, version: "Cartão autoral · referência do edital 01/2026" },
  };
});

const sede = activeNewNotices.find((notice) => notice.trackId === sedeTrack)!;
for (const question of expansionQuestions.filter((entry) => entry.trackId === sedeTrack)) {
  const subject = sede.knowledgeTree.find((item) => item.id === question.subjectId)!;
  const node = subject.topics.find((item) => item.id === question.topicIds[0])!;
  // Só perguntas que fazem sentido sem alternativas servem para recuperação livre.
  if (!question.statement.endsWith("?") || question.statement.length > 220 || /Qual (trecho|redação|conversão)|Quais verbos|Negue|Complete |Qual elemento seria/.test(question.statement)) continue;
  expansionCards.push({
    id: "concursos-2026-" + question.id, tracks: [sedeTrack], type: "microcase",
    disciplineId: subject.id, disciplineLabel: subject.name, topicId: node.id, knowledgeKey: node.id, topicLabel: node.name,
    subtopic: question.source.article, front: question.statement, back: question.options[question.correctAnswer].length < 4 ? question.explanation : question.options[question.correctAnswer],
    explanation: question.explanation, source: { label: question.source.document, url: question.source.url, version: question.source.article },
  });
}
