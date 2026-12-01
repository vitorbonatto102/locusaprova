export const oabPenalEditorial = `
@p tipicidade cp identify_thesis
desistencia|m|Desistência voluntária|art. 15|O réu podia prosseguir na execução, mas voluntariamente parou antes de esgotá-la. Qual tese cabe?|Desistência voluntária, com responsabilidade apenas pelos atos já praticados.
reparacao|m|Arrependimento posterior|art. 16|Após furto sem violência, o agente restitui voluntariamente o bem antes do recebimento da denúncia. Qual benefício cabe?|Redução da pena de um a dois terços por arrependimento posterior.
erro-permissivo|m|Descriminante putativa|art. 20, § 1º|Por erro plenamente justificado, o réu supõe fatos que tornariam sua reação legítima. Qual consequência pode pedir?|Isenção de pena pela descriminante putativa.
erro-culposo|r|Erro de tipo|art. 20, caput|Excluído o dolo por erro sobre elemento do tipo, quando ainda cabe punição?|Quando o fato for punível como crime culposo e houver culpa.
omissao-garante|c|Omissão imprópria|art. 13, § 2º, b|Quem assume contratualmente a responsabilidade de impedir o resultado pode ser garantidor?|Sim. A assunção da responsabilidade pode criar dever de agir, se também puder agir.
causa-superveniente|r|Nexo causal|art. 13, § 1º|Quando causa superveniente relativamente independente exclui a imputação do resultado?|Quando por si só produz o resultado. Os fatos anteriores continuam imputáveis.
@p ilicitude-culpabilidade cp identify_thesis
obrigacao-perigo|r|Estado de necessidade|art. 24, § 1º|Quem tinha dever legal de enfrentar o perigo pode alegar estado de necessidade na forma do art. 24?|Não, em relação ao perigo que tinha o dever legal de enfrentar.
ordem-superior|m|Obediência hierárquica|art. 22|Subordinado cumpre estritamente ordem hierárquica sem ilegalidade manifesta. Quem é punível nas condições legais?|Somente o autor da ordem.
menor|m|Imputabilidade|art. 27|O acusado tinha 17 anos ao agir, mas já era maior ao julgamento. Qual tese cabe?|Inimputabilidade penal pela idade na data do fato, com sujeição à legislação especial.
embriaguez-voluntaria|r|Embriaguez|art. 28, II|Embriaguez voluntária por álcool exclui imputabilidade penal?|Não. A embriaguez voluntária ou culposa não exclui imputabilidade.
embriaguez-acidental|r|Embriaguez|art. 28, § 1º|Embriaguez completa por força maior deixou o agente inteiramente incapaz de entender o ilícito. Qual efeito?|Isenção de pena.
semi-imputavel|r|Semi-imputabilidade|art. 26, parágrafo único|Qual redução pode ser aplicada quando a capacidade de entendimento ou autodeterminação era apenas parcial, nas hipóteses legais?|Redução de um a dois terços.
@p concurso-crimes cp apply_rule_to_facts
material|m|Concurso material|art. 69, caput|O agente pratica dois crimes mediante duas ações independentes. Como se aplicam as penas no concurso material?|As penas privativas de liberdade são somadas.
formal-proprio|m|Concurso formal|art. 70, caput|Um único ato sem desígnios autônomos produz dois crimes. Qual sistema incide no concurso formal próprio?|Aplica-se a pena mais grave, ou uma só se iguais, acrescida de um sexto até metade.
material-benefico|r|Concurso formal|art. 70, parágrafo único|A exasperação no concurso formal pode resultar em pena superior à soma material?|Não. A soma do concurso material funciona como teto.
continuidade|c|Continuidade delitiva|art. 71, caput|A continuidade delitiva comum exige crimes da mesma espécie ou só penas iguais?|Exige crimes da mesma espécie e condições semelhantes que indiquem continuação.
menor-participacao|r|Concurso de pessoas|art. 29, § 1º|Qual redução pode ser pedida pela participação de menor importância?|Diminuição de um sexto a um terço.
elementar|r|Comunicabilidade|art. 30|Qual exceção permite a comunicação de circunstância pessoal entre agentes?|A circunstância pessoal se comunica se for elementar do crime.
ajuste|r|Concurso de pessoas|art. 31|O mero ajuste é punível quando o crime nem chega a ser tentado?|Em regra, não, salvo disposição expressa em contrário.
@p pena cp perform_sentencing_analysis
trifasico|c|Dosimetria|art. 68, caput|Qual é a ordem das três etapas da dosimetria?|Pena-base, agravantes e atenuantes, depois causas de aumento e diminuição.
confissao-fase|l|Atenuantes|arts. 65, III, d, e 68|Em qual fase da dosimetria se considera a atenuante da confissão espontânea?|Na segunda fase.
dominio-etario|l|Atenuantes|art. 65, I|Para a atenuante da menoridade relativa, a idade inferior a 21 anos é aferida em qual momento?|Na data do fato.
regime-oito|l|Regime inicial|art. 33, § 2º, a|Qual regime inicial de reclusão a lei prevê para pena superior a oito anos?|Regime inicialmente fechado.
detencao|r|Regime inicial|art. 33, caput|Quais regimes iniciais são previstos para pena de detenção?|Semiaberto ou aberto, ressalvada a transferência para o fechado quando necessária.
substituicao-culposo|r|Substituição|art. 44, I|O limite de quatro anos para substituição por restritiva vale também para crime culposo?|Não. Para crime culposo, o inciso admite qualquer quantidade de pena, observados os demais requisitos.
reincidencia-prazo|l|Reincidência|art. 64, I|Qual período depurador afasta a reincidência, nas condições legais?|Período superior a cinco anos entre cumprimento ou extinção da pena e a infração posterior.
sursis|r|Suspensão condicional|art. 77, III|Cabe sursis se a substituição por penas restritivas de direitos for indicada e cabível?|Não. A suspensão é subsidiária à substituição.
@p punibilidade cp calculate_deadline
prescricao-faixa|m|Prescrição abstrata|art. 109, V|Sem regra especial, qual prazo prescricional abstrato para crime com pena máxima de dois anos?|Quatro anos.
permanente|l|Termo inicial|art. 111, III|Quando começa a prescrição antes do trânsito em julgado no crime permanente?|Na data em que cessa a permanência.
tentativa-marco|l|Termo inicial|art. 111, II|Na tentativa, qual é o marco inicial prescricional antes do trânsito em julgado?|O dia em que cessa a atividade criminosa.
recebimento|m|Interrupção|art. 117, I|O mero oferecimento da denúncia já interrompe a prescrição pelo inciso I?|Não. O marco legal é o recebimento da denúncia ou queixa.
@p punibilidade cp derive_legal_consequence
retroativa|r|Prescrição retroativa|art. 110, § 1º|A prescrição retroativa pela pena aplicada pode ter termo inicial anterior à denúncia ou queixa?|Não. A lei veda termo inicial anterior à denúncia ou queixa.
lei-abolicao|m|Abolitio criminis|art. 2º, caput|Lei posterior deixa de considerar crime a conduta de condenado definitivo. O que cessa?|A execução e os efeitos penais da condenação.
perdao-aceito|r|Perdão do ofendido|art. 106, III|O perdão do ofendido produz efeito contra querelado que o recusa?|Não. O perdão recusado não produz efeito.
@p acao-penal cpp identify_thesis
retrata|r|Representação|art. 25|Em regra, até que marco processual a representação pode ser retratada pelo CPP?|Até o oferecimento da denúncia.
representacao-morte|l|Representação|art. 24, § 1º|Com a morte do ofendido, quem pode sucedê-lo no direito de representação?|Cônjuge, ascendente, descendente ou irmão.
procuracao|l|Queixa-crime|art. 44|Que poderes a procuração deve conter para oferecer queixa-crime por procurador?|Poderes especiais, com as indicações legais sobre querelante e fato criminoso.
indivisibilidade|m|Ação privada|arts. 48 e 49|O querelante renuncia voluntariamente ao direito de queixa contra um dos coautores. Qual efeito em relação aos demais?|A renúncia em relação a um estende-se aos demais.
perempcao|m|Perempção|art. 60, I|Em ação exclusivamente privada, querelante deixa de promover andamento por 30 dias seguidos. Qual instituto pode incidir?|Perempção da ação penal.
subsidiaria|p|Ação privada subsidiária|art. 29|O Ministério Público fica inerte além do prazo para denúncia. Qual iniciativa pode caber à vítima?|Queixa subsidiária da ação penal pública.
@p provas cpp apply_rule_to_facts
contradita|l|Prova testemunhal|art. 214|Em qual momento se contradita a testemunha pelos motivos do art. 214?|Antes de iniciado seu depoimento.
interrogatorio|r|Interrogatório|art. 186, parágrafo único|O silêncio do acusado pode ser interpretado em prejuízo de sua defesa?|Não. O silêncio não importa confissão nem pode prejudicar a defesa.
confissao-divisivel|c|Confissão|art. 200|Quais duas características a lei atribui à confissão no processo penal?|É divisível e retratável.
assistente-perito|r|Perícia|art. 159, § 1º|Na falta de perito oficial, quantas pessoas idôneas devem realizar o exame pericial?|Duas, com diploma superior e habilitação técnica relacionada ao exame, preferencialmente.
busca-pessoal|m|Busca pessoal|art. 244|Sem mandado, fundada suspeita de posse de objeto que constitua corpo de delito pode autorizar qual diligência?|Busca pessoal, desde que haja a fundada suspeita exigida pelo CPP.
@p nulidades cpp recognize_nullity
prejuizo|c|Regime das nulidades|art. 563|Qual requisito de consequência orienta o reconhecimento de nulidade no CPP?|Prejuízo para a acusação ou para a defesa.
causa-propria|r|Legitimidade|art. 565|Pode a parte arguir nulidade para a qual ela própria concorreu?|Não. A parte não pode alegar nulidade a que deu causa ou para a qual concorreu.
citacao-comparecimento|m|Saneamento|art. 570|O réu comparece antes da consumação do ato apesar de vício de citação. O vício pode ser sanado?|Sim. O comparecimento tempestivo pode saná-lo, preservada a proteção contra prejuízo.
incompetencia|r|Incompetência|art. 567|Quais atos a incompetência anula, segundo a regra do CPP?|Somente os atos decisórios.
interdependencia|c|Efeitos da nulidade|art. 573, § 1º|A declaração de nulidade atinge atos posteriores sem relação com o ato viciado?|Não. Alcança os atos que dele dependam diretamente ou sejam sua consequência.
@p procedimentos cpp identify_piece
citacao-edital|m|Revelia|art. 366|Citado por edital, o réu não comparece nem constitui advogado. Que suspensão a defesa pode sustentar?|Suspensão do processo e do curso do prazo prescricional.
escritas-complexidade|p|Memoriais|art. 403, § 3º|Diante de causa complexa, o juiz substitui debates orais por escritos. Quais manifestações cabem?|Alegações finais por memoriais, em prazos sucessivos de cinco dias.
defesa-juri|p|Júri|art. 406, caput e § 3º|Após citação na primeira fase do júri, qual resposta e qual prazo a lei prevê?|Resposta escrita em dez dias.
impronuncia|m|Júri|art. 414, caput|Na primeira fase do júri, faltam indícios suficientes de autoria. Qual decisão a defesa deve pedir?|Impronúncia.
desclassificacao|m|Júri|art. 419|Na primeira fase, o juiz se convence da existência apenas de crime estranho à competência do júri. O que faz?|Desclassifica e remete os autos ao juízo competente.
absolvicao-juri|r|Júri|art. 415, IV e parágrafo único|A inimputabilidade do caput do art. 26 do CP só pode levar à absolvição sumária no júri em qual condição?|Quando é a única tese defensiva.
@p procedimentos cpp formulate_request
limite-testemunha|l|Resposta à acusação|art. 401, caput|No rito ordinário, qual o limite geral de testemunhas da defesa para a instrução?|Oito testemunhas.
rejeicao-inicial|p|Juízo de admissibilidade|art. 395, III|Qual pedido cabe no juízo de admissibilidade se falta justa causa para a ação penal?|Rejeição da denúncia ou queixa.
insuficiencia|p|Pedido absolutório|art. 386, VII|Qual inciso fundamenta absolvição por prova insuficiente para condenar?|Art. 386, VII, do CPP.
fato-atipico|p|Pedido absolutório|art. 386, III|Ao final da instrução, qual fundamento legal se pede se o fato provado não constitui infração penal?|Absolvição pelo art. 386, III, do CPP.
mutatio-limites|m|Correlação|art. 384, § 4º|Após aditamento por elemento novo, a sentença pode se afastar dos termos do aditamento?|Não. A sentença fica adstrita aos termos do aditamento.
@p recursos cpp identify_piece
rejeicao-rese|p|Recurso em sentido estrito|art. 581, I|No procedimento comum, denúncia foi rejeitada. Qual recurso pode usar a acusação?|Recurso em sentido estrito.
impronuncia-apelacao|p|Apelação no júri|art. 416|Qual recurso cabe contra impronúncia no procedimento do júri?|Apelação, assim como contra absolvição sumária nessa fase.
novo-juri|p|Apelação no júri|art. 593, III, d, e § 3º|Qual resultado o tribunal determina ao acolher apelação por veredicto manifestamente contrário à prova dos autos?|Novo julgamento pelo júri, vedada segunda apelação pelo mesmo motivo.
carta-testemunhavel|p|Carta testemunhável|arts. 639 e 640|Sem meio específico, qual instrumento cabe contra decisão que denega recurso em sentido estrito?|Carta testemunhável.
revisao|p|Revisão criminal|art. 621, III|Após trânsito da condenação, emerge prova nova de inocência. Qual ação pode rescindir o julgado?|Revisão criminal.
infringentes|p|Embargos infringentes|art. 609, parágrafo único|Qual recurso pode impugnar, no tribunal, decisão de segunda instância não unânime desfavorável ao réu na parte divergente?|Embargos infringentes e de nulidade, conforme a natureza da divergência.
@p recursos cpp calculate_deadline
apelacao-prazo|l|Apelação|art. 593, caput|Qual é o prazo ordinário para interpor apelação penal sob o CPP?|Cinco dias.
rese-prazo|l|Recurso em sentido estrito|art. 586, caput|Qual é o prazo ordinário de interposição do recurso em sentido estrito?|Cinco dias, ressalvada a hipótese especial da lista de jurados.
declaracao-prazo|l|Embargos de declaração|art. 619|Quanto tempo há para embargar acórdão criminal por omissão pelo CPP?|Dois dias contados da publicação.
@p recursos cpp formulate_request
reformatio|r|Proibição de agravamento|art. 617|Em apelação exclusiva da defesa, o tribunal pode agravar a pena?|Não. É vedado agravar a pena nesse cenário.
extensivo|r|Efeito extensivo|art. 580|Quando o resultado favorável do recurso de corréu aproveita aos demais?|Quando se funda em motivos que não sejam exclusivamente pessoais.
@p beneficios-negociais cpp apply_rule_to_facts
anpp-minima|l|ANPP|art. 28-A, caput e § 1º|Qual é o limite da pena mínima para ANPP após considerar causas aplicáveis de aumento e diminuição?|Pena mínima inferior a quatro anos.
anpp-recusa|p|ANPP|art. 28-A, § 14|Diante de recusa do MP em propor ANPP, qual providência pode requerer o investigado?|Remessa dos autos ao órgão superior do Ministério Público.
anpp-cumprimento|m|ANPP|art. 28-A, § 13|Cumprido integralmente o acordo de não persecução penal, qual decisão judicial cabe?|Decretação da extinção da punibilidade.
anpp-reincidencia|r|ANPP|art. 28-A, § 2º, II|Em regra, a reincidência do investigado impede o ANPP?|Sim. A reincidência constitui hipótese legal de vedação.
anpp-violencia|r|ANPP|art. 28-A, caput|Infração cometida com grave ameaça atende ao critério objetivo para ANPP?|Não. O fato deve ter sido cometido sem violência ou grave ameaça.
@p cumprimento-pena lep apply_rule_to_facts
remicao-estudo|l|Remição|art. 126, § 1º, I|Quantas horas de estudo permitem remir um dia de pena e como devem ser distribuídas?|Doze horas de frequência escolar, distribuídas em pelo menos três dias.
remicao-trabalho|l|Remição|art. 126, § 1º, II|Quantos dias de trabalho permitem remir um dia de pena?|Três dias de trabalho.
remicao-falta|r|Remição|art. 127|Após falta grave, qual o limite de revogação do tempo remido?|Até um terço do tempo remido, observada a decisão judicial.
agravo-exec|p|Agravo em execução|art. 197|Qual recurso cabe contra decisão do juízo da execução penal?|Agravo em execução, sem efeito suspensivo pela regra legal.
saida-medica|d|Permissão de saída|arts. 120 e 121|Qual modalidade com escolta permite ao preso sair para tratamento médico?|Permissão de saída, pelo tempo necessário à finalidade.
desvio|c|Excesso ou desvio|art. 185|Quando há excesso ou desvio de execução penal?|Quando algum ato vai além dos limites da sentença, da lei ou do regulamento.
@p garantias-fundamentais cf recall_legal_basis
contraditorio|l|Contraditório|art. 5º, LV|Que garantias fundamentam o direito de responder à acusação e produzir defesa em processo penal?|Contraditório e ampla defesa, com meios e recursos a ela inerentes.
juiz-natural|l|Juiz natural|art. 5º, LIII|Que garantia impede processar ou sentenciar alguém perante autoridade incompetente?|A garantia do juiz natural.
prova-vedada|l|Prova ilícita|art. 5º, LVI|Qual a consequência constitucional para prova obtida por meio ilícito?|É inadmissível no processo.
prisao-ilegal|p|Liberdade|art. 5º, LXV|Qual providência imediata cabe quando a prisão é ilegal desde sua origem?|Relaxamento da prisão pela autoridade judiciária.
estado-inocencia|l|Presunção de inocência|art. 5º, LVII|Qual marco constitucional encerra a regra de que ninguém será considerado culpado?|O trânsito em julgado de sentença penal condenatória.
preso-familia|l|Defesa da pessoa presa|art. 5º, LXIII|Além de ser informado do silêncio, a que assistência o preso tem direito constitucional?|Assistência da família e de advogado.
`;
