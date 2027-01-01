/*
 * Égide · Registro de Heróis
 * Regras e fórmulas do sistema (copiadas do vault: Status, Poderes, Criando Poderes,
 * Rolagem de Potencial, Fontes de Poder, Estilos, Traços, Magia, Equipamento e Recursos).
 * Tudo o que é número sai daqui: as páginas só mostram.
 */
(function () {
  const LD = (window.LD = window.LD || {});
  LD.byKey = (arr, key) => arr.find((x) => x.key === key);

  /* ---------- Atributos ---------- */
  const ATRIBUTOS = [
    { key: 'FOR', nome: 'Força', desc: 'Golpes corpo a corpo, levantar, quebrar, agarrar.' },
    { key: 'AGI', nome: 'Agilidade', desc: 'Defesa, iniciativa, esquiva, armas de longe.' },
    { key: 'VIG', nome: 'Vigor', desc: 'PV, Resistência, fôlego, veneno, frio, dor.' },
    { key: 'INT', nome: 'Intelecto', desc: 'Ciência, tecnologia, investigação, achar a Brecha.' },
    { key: 'VON', nome: 'Vontade', desc: 'Controle dos poderes, resistir à mente e à Fome.' },
    { key: 'PRE', nome: 'Presença', desc: 'Inspirar, liderar, intimidar, mentir, convencer.' }
  ];
  // A escala de um Atributo depende da Classe: o teto é 5 + Classe, e cada valor usa uma parte da Classe.
  // No teto, o Atributo trabalha na escala da Classe inteira; abaixo dele, numa fração.
  const ESCALA_HUMANA = ['Fraco', 'Comum', 'Bom', 'Treinado', 'Atleta', 'Ápice humano'];
  const ESCALA_CLASSE = ['Humano', 'Ápice', 'Quarteirão', 'Cidade', 'Nação', 'Planeta', 'Estrela', 'Cósmico'];
  const ESCALA_ATRIBUTO = ESCALA_HUMANA;
  // Atributos vão de 0 a 5. Na criação: 8 pontos, no máximo 3 em cada (a Origem pode levar a 4). Teto: 5, sempre.
  // A Classe não aumenta o Atributo: ela aumenta a Potência e a Proteção. Assim o d20 continua decidindo.
  const PONTOS_DE_ATRIBUTO = 8;
  const TETO_CRIACAO = 3;
  const TETO_ATRIBUTO = 5;

  /* ---------- Perícias ----------
   * 42 Perícias, 7 por Atributo. Grau 0 a 5: cada grau custa 1 PT e dá +1 no teste. Teste = d20 + Atributo + Perícia.
   * "efeito" diz o que o site soma sozinho na ficha. */
  const P_ = (key, nome, attr, desc, efeito) => ({ key, nome, attr, desc, efeito: efeito || '' });
  const PERICIAS = [
    // Força
    P_('luta', 'Luta', 'FOR', 'Socos, chutes, briga de rua.', 'Ataque desarmado +1 por grau. Dano: 1d6, mais 1d6 a cada 2 graus.'),
    P_('pesadas', 'Armas Pesadas', 'FOR', 'Martelos, machados, marretas, correntes.', 'Ataque com arma pesada +1 por grau. +1d6 de dano a cada 2 graus.'),
    P_('arremesso', 'Arremesso', 'FOR', 'Facas, bumerangues, granadas, um carro.', 'Ataque de arremesso +1 por grau. +1d6 de dano a cada 2 graus.'),
    P_('agarrar', 'Agarrar', 'FOR', 'Imobilizar, derrubar, escapar.', 'Manobras +1 por grau.'),
    P_('guarda', 'Guarda', 'FOR', 'Bloquear golpes, cobrir quem está ao lado.', 'Bloquear +1 por grau.'),
    P_('atletismo', 'Atletismo', 'FOR', 'Escalar, nadar, saltar.'),
    P_('forca_bruta', 'Força Bruta', 'FOR', 'Arrombar, quebrar, erguer, segurar o que cai.', 'Empurrar +1 m por grau.'),
    // Agilidade
    P_('laminas', 'Lâminas', 'AGI', 'Facas, espadas, lanças.', 'Ataque com lâmina +1 por grau. +1d6 de dano a cada 2 graus.'),
    P_('pontaria', 'Pontaria', 'AGI', 'Armas de fogo e arcos.', 'Ataque à distância +1 por grau. +1d6 de dano a cada 2 graus.'),
    P_('esquiva', 'Esquiva', 'AGI', 'Não estar onde o golpe chega.', 'Defesa e Esquivar +1 por grau.'),
    P_('acrobacia', 'Acrobacia', 'AGI', 'Equilíbrio, quedas, telhados.', 'Reflexos +1 por grau.'),
    P_('furtividade', 'Furtividade', 'AGI', 'Esconder-se, andar sem ruído, seguir alguém.'),
    P_('pilotagem', 'Pilotagem', 'AGI', 'Carros, motos, barcos, perseguições.'),
    P_('prestidigitacao', 'Prestidigitação', 'AGI', 'Bater carteira, fechaduras, truques de mão.'),
    // Vigor
    P_('resiliencia', 'Resiliência', 'VIG', 'Aguentar dor e golpes.', 'Fortitude +1 por grau. PV +3 por grau.'),
    P_('vitalidade', 'Vitalidade', 'VIG', 'Se recuperar rápido.', 'Segundo Fôlego e descanso curto: +2 PV por grau.'),
    P_('imunidade', 'Imunidade', 'VIG', 'Veneno, gás, doença, bebida.', 'Contra veneno, gás e doença: +1 por grau.'),
    P_('folego', 'Fôlego', 'VIG', 'Prender a respiração, aguentar o cansaço.', 'Fôlego +1 rodada por grau. Energia +1 a cada 2 graus (quem não é Arcano).'),
    P_('corrida', 'Corrida', 'VIG', 'Correr rápido e longe, perseguições a pé.', 'Deslocamento +2 m por grau.'),
    P_('aclimatacao', 'Aclimatação', 'VIG', 'Frio, calor, altitude, fundo do mar.', 'Contra o ambiente: +1 por grau.'),
    P_('sobrevivencia', 'Sobrevivência', 'VIG', 'Mato, rua, fome, abrigo.'),
    // Intelecto
    P_('investigacao', 'Investigação', 'INT', 'Pistas, arquivos, deduções.'),
    P_('tatica', 'Tática', 'INT', 'Ler o combate, achar a Brecha, planejar.', 'Ler a Brecha +1 por grau.'),
    P_('conhecimento', 'Conhecimento', 'INT', 'História, leis, ciência, idiomas.'),
    P_('tecnologia', 'Tecnologia', 'INT', 'Máquinas, armaduras, consertar, sabotar.'),
    P_('computacao', 'Computação', 'INT', 'Hackear, redes, câmeras, rastrear sinais.'),
    P_('medicina', 'Medicina', 'INT', 'Primeiros socorros, cirurgia, levantar um Nocauteado.', 'Kit de Cura cura +1 por grau.'),
    P_('ocultismo', 'Ocultismo', 'INT', 'Magia, deuses, rituais.', 'Conjurar +1 por grau.'),
    // Vontade
    P_('percepcao', 'Percepção', 'VON', 'Ver, ouvir, notar a emboscada.', 'Percepção passiva e Iniciativa +1 por grau.'),
    P_('intuicao', 'Intuição', 'VON', 'Sentir a mentira, ler intenções.'),
    P_('rastreio', 'Rastreio', 'VON', 'Seguir trilhas, achar quem sumiu.'),
    P_('concentracao', 'Concentração', 'VON', 'Sustentar poderes, resistir à mente.', 'Mente +1 por grau. Para Arcanos, Energia +1 a cada 2 graus.'),
    P_('coragem', 'Coragem', 'VON', 'Não recuar diante do medo.', 'Contra Medo e Intimidação: +1 por grau.'),
    P_('dominio', 'Domínio do Poder', 'VON', 'Mirar e controlar os próprios poderes.', 'Acerto dos poderes +1 por grau.'),
    P_('adestramento', 'Adestramento', 'VON', 'Animais e criaturas.'),
    // Presença
    P_('persuasao', 'Persuasão', 'PRE', 'Convencer, negociar, inspirar.'),
    P_('enganacao', 'Enganação', 'PRE', 'Mentir, blefar.'),
    P_('disfarce', 'Disfarce', 'PRE', 'Se passar por outra pessoa.'),
    P_('intimidacao', 'Intimidação', 'PRE', 'Ameaçar, interrogar.'),
    P_('lideranca', 'Liderança', 'PRE', 'Comandar, levantar o moral.', 'Ajudar um aliado dá +1 extra por grau.'),
    P_('performance', 'Performance', 'PRE', 'Discurso, arte, distrair.'),
    P_('malandragem', 'Malandragem', 'PRE', 'A rua, o submundo, quem vende o quê.')
  ];
  // Perícias que saíram ou mudaram de nome: a ficha antiga é convertida (fica o maior grau).
  const PERICIAS_ANTIGAS = { ciencia: 'conhecimento' };
  const CARGA_MOCHILA = 25; // kg, sempre
  const GRAUS_PERICIA = ['—', 'Treinado', 'Experiente', 'Especialista', 'Mestre', 'Lenda'];
  const CUSTO_PERICIA = [0, 1, 2, 3, 4, 5]; // total: 1 PT por grau

  /* ---------- Potencial ---------- */
  const FAIXAS = [
    { min: 1, max: 17, nome: 'Faísca', emoji: '✨', classe: 1, pp: 10, pt: 6, det: 1, chance: '17%', preco: '' },
    { min: 18, max: 39, nome: 'Brasa', emoji: '🔸', classe: 2, pp: 13, pt: 4, det: 1, chance: '22%', preco: '' },
    { min: 40, max: 77, nome: 'Chama', emoji: '🔥', classe: 2, pp: 16, pt: 2, det: 0, chance: '38%', preco: '' },
    { min: 78, max: 94, nome: 'Fogueira', emoji: '🏕️', classe: 3, pp: 19, pt: 0, det: 0, chance: '17%', preco: '' },
    { min: 95, max: 99, nome: 'Incêndio', emoji: '🌋', classe: 3, pp: 22, pt: 0, det: 0, chance: '5%', preco: 'Uma segunda Fraqueza.' },
    { min: 100, max: 100, nome: 'Supernova', emoji: '🌟', classe: 4, pp: 25, pt: 0, det: 0, chance: '1%', preco: 'Uma Fraqueza grave, e o Eclipse sente o herói desde o primeiro dia.' }
  ];
  const FE_NO_DESTINO = 2;

  /* ---------- Origens ---------- */
  const ORIGENS = [
    { key: 'desperto', nome: 'Desperto', fonte: 'Um fragmento da estrela', rola: true,
      bonus: { fixo: ['VON'], escolha: 0 }, protecaoFonte: 0,
      vantagem: 'Poderes sempre ligados, sem foco. Uma Assinatura a mais.', limite: 'A meia-noite: falha junto com o fragmento.' },
    { key: 'mitico', nome: 'Mítico', fonte: 'Sangue, bênção ou treino dos deuses', rola: true, piso: 40, teto: 94,
      bonus: { fixo: [], escolha: 1, opcoes: ['FOR', 'PRE'] }, protecaoFonte: 2,
      vantagem: 'Armas e golpes Místicos: em Brecha contra criaturas sobrenaturais.', limite: 'Juramento: quebrar a palavra tira toda a Energia.' },
    { key: 'arcano', nome: 'Arcano', fonte: 'Magia aprendida', rola: true, ptExtra: 2,
      bonus: { fixo: [], escolha: 1, opcoes: ['INT', 'VON'] }, protecaoFonte: 0,
      vantagem: 'Versatilidade: qualquer efeito das escolas que conhece. +2 PT.', limite: 'Conjuração: todo feitiço pede teste, e a falha cobra um Preço.' },
    { key: 'engenhoso', nome: 'Engenhoso', fonte: 'Tecnologia', rola: false,
      bonus: { fixo: ['INT'], escolha: 0 }, protecaoFonte: 0,
      vantagem: 'Preparação: troca e melhora poderes entre edições. PP de Equipamento = 10 + INT × 3, +4 PT.', limite: 'Equipamento: pode ser roubado, quebrado e Desligado.' },
    { key: 'treinado', nome: 'Treinado', fonte: 'O corpo e a mente', rola: false,
      bonus: { fixo: ['AGI'], escolha: 1, opcoes: ['FOR', 'VIG', 'INT', 'VON', 'PRE'] }, protecaoFonte: 0,
      vantagem: 'Ápice: Ler a Brecha como Ação Rápida, +14 PT, 4 de Determinação.', limite: 'Carne e osso: sem Proteção de Fonte e 0 PP na criação. Os PP dos degraus só compram Talentos de Ápice ou equipamento (Falha Removível).' },
    { key: 'visitante', nome: 'Visitante', fonte: 'Outro mundo, outra dimensão', rola: true, somaRolagem: 15,
      bonus: { fixo: [], escolha: 1, opcoes: ['FOR', 'AGI', 'VIG', 'INT', 'VON', 'PRE'] }, protecaoFonte: 3,
      vantagem: 'Corpo de outro mundo: Proteção de Fonte (Classe × 3) e Classe alta.', limite: 'Fraqueza grave e Estranheza (−2 em Persuasão e Enganação com humanos).' }
  ];

  /* ---------- Arquétipos ---------- */
  const ARQUETIPOS = [
    { key: 'pilar', nome: 'O Pilar', papel: 'Linha de frente.', habilidade: 'Inabalável: ao Aguentar, soma o VIG mais uma vez (três no total).' },
    { key: 'farol', nome: 'O Farol', papel: 'Inspira, lidera, cura.', habilidade: 'Palavra de Ordem: uma vez por combate, sem gastar ação, dá Vantagem a um aliado.' },
    { key: 'detetive', nome: 'O Detetive', papel: 'Investiga, descobre, planeja.', habilidade: 'Já Vi Isso: +2 para Ler a Brecha; fora de combate, uma pergunta direta à mestragem por cena.' },
    { key: 'artilheiro', nome: 'O Artilheiro', papel: 'Dano à distância, precisão.', habilidade: 'Na Mosca: Mirar tem 2 de penalidade a menos.' },
    { key: 'veloz', nome: 'O Veloz', papel: 'Mobilidade, resgate.', habilidade: 'Primeiro a Chegar: Resgatar como Ação Rápida, uma vez por rodada.' },
    { key: 'mistico', nome: 'O Místico', papel: 'Conhece o que não é deste mundo.', habilidade: 'Selo: uma vez por combate, Reação: VON + Ocultismo contra um poder de Sombra ou Místico; passou, cancela.' },
    { key: 'proprio', nome: 'Arquétipo próprio', papel: 'Criado com a mestragem.', habilidade: '' }
  ];

  /* ---------- Fraquezas ---------- */
  const FRAQUEZAS = [
    ['Escuridão total', 'Num lugar sem nenhuma luz (apagão, caverna, a escuridão do Eclipse), seus poderes desligam até a luz voltar.', 'leve'],
    ['Juramento', 'Você jurou algo (nunca mentir, nunca recusar um desafio, nunca atacar quem se rendeu). Se quebrar, perde toda a Energia na hora.', 'leve'],
    ['Material', 'Um material te enfraquece (um metal, um cristal, uma pedra da sua terra). Perto dele, perde toda a Proteção e luta como se fosse duas Classes abaixo.', 'grave'],
    ['Metal frio', 'Armas de ferro e aço te ferem mais: o dano delas aumenta pela metade.', 'seria'],
    ['Sobrecarga', 'Forçar demais cobra: depois de usar a Suprema, ou de Intensificar três vezes na mesma luta, você fica Atordoado (perde o próximo turno).', 'leve'],
    ['Rastro', 'Seu poder deixa marca (luz, cheiro, interferência no rádio). Os inimigos sempre sabem onde você está, e é impossível se esconder usando o poder.', 'leve'],
    ['Dependência', 'Você precisa de algo todo dia (um remédio, uma bateria, uma relíquia). Sem isso, −2 em todas as rolagens até conseguir.', 'leve'],
    ['Fonte', 'Seu poder depende de algo do ambiente (sol, água, eletricidade, uma emoção). Sem isso por perto, luta como se fosse uma Classe abaixo.', 'seria'],
    ['Coração mole', 'Se um civil estiver em perigo ao seu alcance, você não consegue ignorar: a ação do turno tem que ser salvá-lo.', 'leve'],
    ['Passado', 'Alguém sabe quem você é e cobra por isso. Uma vez por edição, a mestragem traz essa pessoa para complicar sua vida.', 'leve'],
    ['Descontrole', 'Quando tira 1 no d20 usando um poder, o poder escapa: faz algo que você não queria, e o estrago na cidade aumenta.', 'leve'],
    // As da Origem: entram sozinhas na ficha e não saem.
    ['Carne e osso', 'Você é só humano: ataques à mente (Controle Mental, Medo, Sussurro) contra você rolam com Vantagem.', 'leve', 'treinado'],
    ['Meia-noite', 'Às vezes o fragmento da estrela falha (a mestragem avisa quando): seus poderes desligam até o fim da cena.', 'leve', 'desperto'],
    ['Palavra dada', 'Sua força vem de um juramento aos deuses. Quebrar a palavra dada tira toda a sua Energia.', 'leve', 'mitico'],
    ['Equipamento', 'Seus poderes estão no equipamento: se ele for roubado, quebrado ou desligado, você fica sem eles.', 'leve', 'engenhoso'],
    ['Estranheza', 'Você não é deste mundo e as pessoas sentem: −2 em Persuasão e Enganação com humanos.', 'leve', 'visitante']
  ].map(([nome, efeito, gravidade, origem]) => ({ key: slug(nome), nome, efeito, gravidade, origem: origem || null }));
  // Fraquezas que a ficha tem: a da Origem (fixa) + as escolhidas.
  function fraquezasDe(f) {
    const fixas = FRAQUEZAS.filter((w) => w.origem && w.origem === f.origem).map((w) => Object.assign({ fixa: true }, w));
    return fixas.concat((f.fraquezas || []).filter((w) => !FRAQUEZAS.some((x) => x.origem && x.key === w.key)));
  }
  // O que Traços e Fraquezas mudam em cada Perícia (aparece na ficha e na rolagem).
  const MARCAS_TRACO = {
    mentiroso_ruim: { enganacao: ['des', 'Mentiroso Ruim'] },
    maos_de_ouro: { tecnologia: ['van', 'Mãos de Ouro (sem ferramentas)'] },
    sangue_frio: { coragem: ['van', 'Sangue-Frio (Medo)'], concentracao: ['van', 'Sangue-Frio (Medo)'] },
    memoria: { investigacao: ['van', 'Memória Fotográfica (lembrar)'], conhecimento: ['van', 'Memória Fotográfica (lembrar)'] },
    rosto_comum: { furtividade: ['van', 'Rosto Comum (se misturar)'], disfarce: ['van', 'Rosto Comum (se misturar)'] },
    bom_de_copo: { imunidade: ['van', 'Bom de Copo (venenos ingeridos)'] },
    direcao: { sobrevivencia: ['van', 'Sentido de Direção (nunca se perde)'] },
    maos_leves: {},
    estranheza: { persuasao: ['menos2', 'Estranheza (com humanos)'], enganacao: ['menos2', 'Estranheza (com humanos)'] },
    carne_e_osso: { concentracao: ['nota', 'Carne e osso: Controle Mental e Medo contra você têm Vantagem'], coragem: ['nota', 'Carne e osso: Medo contra você tem Vantagem'] }
  };
  function marcasPericias(f) {
    const ks = (f.qualidades || []).concat(f.defeitos || [], fraquezasDe(f).map((w) => w.key));
    const out = {};
    ks.forEach((k) => Object.entries(MARCAS_TRACO[k] || {}).forEach(([p, m]) => { (out[p] = out[p] || []).push({ tipo: m[0], txt: m[1] }); }));
    return out;
  }
  const GRAVIDADES = [
    { key: 'leve', nome: 'Leve', efeito: 'Atrapalha: −2 nas rolagens, ou perde uma Reação, ou um poder fica um Grau mais fraco.' },
    { key: 'seria', nome: 'Séria', efeito: 'Pesa de verdade: Desvantagem nas rolagens, ou um poder some, ou luta uma Classe abaixo.' },
    { key: 'grave', nome: 'Grave', efeito: 'Derruba: perde a Proteção e luta duas Classes abaixo, ou os poderes desligam, ou outra pessoa te controla.' }
  ];

  /* ---------- Traços ---------- */
  const QUALIDADES = [
    ['ambidestro', 'Ambidestro', 1, 'Sem penalidade com a mão ruim. Com duas armas leves, +1 dado de dano uma vez por rodada.'],
    ['memoria', 'Memória Fotográfica', 1, 'Vantagem para lembrar detalhes, rostos, plantas, números.'],
    ['poliglota', 'Poliglota', 1, 'Fala cinco línguas. Aprende uma nova em um mês.'],
    ['sono_leve', 'Sono Leve', 1, 'Nunca é pego dormindo; não perde a Reação numa emboscada.'],
    ['sangue_frio', 'Sangue-Frio', 1, 'Vantagem em Mente contra Medo.'],
    ['direcao', 'Sentido de Direção', 1, 'Nunca se perde.'],
    ['rosto_comum', 'Rosto Comum', 1, 'Ninguém lembra dele. Vantagem para se misturar e seguir alguém.'],
    ['corredor', 'Corredor', 1, '+5 m de Deslocamento.'],
    ['bom_de_copo', 'Bom de Copo', 1, 'Imune a bebida e Vantagem contra venenos ingeridos.'],
    ['contato', 'Contato', 1, 'Um NPC menor confia no herói. Cada compra, um contato.'],
    ['mergulhador', 'Pulmões de Mergulhador', 1, 'O Fôlego dobra.'],
    ['reflexos_gato', 'Reflexos de Gato', 2, '+2 na Iniciativa. Nunca fica Desequilibrado por queda.'],
    ['duro_de_matar', 'Duro de Matar', 2, '+5 PV, e o Ainda de Pé funciona uma vez a mais por sessão.'],
    ['maos_de_ouro', 'Mãos de Ouro', 2, 'Vantagem em Tecnologia sem ferramentas.'],
    ['heroi_do_povo', 'Herói do Povo', 2, 'Começa com +15 de Reputação com o Povo. Civis de um distrito ajudam sem pedir.'],
    ['rico', 'Rico', 2, 'Começa com US$ 15.000 a mais.'],
    ['sexto_sentido', 'Sexto Sentido', 2, 'Uma vez por cena, age primeiro numa emboscada.'],
    ['treino_militar', 'Treino Militar', 2, '+1 grau de graça em Pontaria (pode passar do teto).'],
    ['fragmento_estavel', 'Fragmento Estável', 3, '(Despertos) A meia-noite dura uma rodada a menos.', 'desperto'],
    ['coracao_antigo', 'Coração Antigo', 3, '(Míticos) Fala com qualquer Vigia como igual.', 'mitico'],
    ['vontade_ferro', 'Vontade de Ferro', 3, 'Sussurro só pesa a partir de 2, e Controlado só acontece com 4.']
  ].map(([key, nome, custo, efeito, origem]) => ({ key, nome, custo, efeito, origem: origem || null }));
  const DEFEITOS = [
    ['medo', 'Medo', 1, 'Diante da coisa: Mente CD 15 ou Desvantagem em tudo até sair dali.'],
    ['divida', 'Dívida', 1, 'Uma vez por edição, alguém vem cobrar.'],
    ['inimigo', 'Inimigo', 1, 'Alguém quer o mal dele e aparece quando menos se espera.'],
    ['distraido', 'Distraído', 1, 'Percepção passiva −3.'],
    ['pavio_curto', 'Pavio Curto', 1, 'Provocado, Mente CD 15 ou ataca quem provocou.'],
    ['mentiroso_ruim', 'Mentiroso Ruim', 1, 'Desvantagem em Enganação.'],
    ['procurado', 'Procurado', 1, 'O DAME tem a ficha dele. Ser identificado sobe o Relógio do Registro.'],
    ['cicatriz_antiga', 'Cicatriz Antiga', 1, '−1 em testes de um Atributo físico em cenas longas.'],
    ['dependente', 'Dependente', 2, 'Alguém que depende do herói: o alvo preferido dos vilões.'],
    ['codigo_rigido', 'Código Rígido', 2, 'Uma regra que nunca quebra, mesmo quando custa caro.'],
    ['fragil', 'Frágil', 2, '−5 PV.'],
    ['fama_ruim', 'Fama Ruim', 2, 'Começa com −15 de Reputação com o Povo.'],
    ['sem_lugar', 'Sem Lugar', 2, 'Sem casa e sem emprego: começa sem dinheiro.']
  ].map(([key, nome, custo, efeito]) => ({ key, nome, custo, efeito }));
  const MAX_DEFEITOS = 2;
  const MAX_PT_DEFEITOS = 4;

  /* ---------- Estilos de Poder ---------- */
  const ESTILOS_PODER = [
    ['tita', 'Titã', 'FOR', 'Força Sobre-humana, Invulnerabilidade, FOR Sobre-humana.', 'Inabalável: não pode ser empurrado nem Derrubado por quem é de Classe igual ou menor.', 'Segurar o Mundo: por uma rodada, aguenta peso da própria Classe +1.'],
    ['velocista', 'Velocista', 'AGI', 'Supervelocidade, Regeneração leve, Sentidos.', 'Primeiro a Chegar: age sempre primeiro na primeira rodada, e o Resgate não gasta a ação.', 'Passo Fora do Tempo: Reação contra um ataque que já acertou: ele erra.'],
    ['energetico', 'Energético', 'VON', 'Rajada, Voo ou Campo de Força, Absorção.', 'Recarga: sempre que recebe dano do tipo da Rajada, ganha 1 Energia.', 'Feixe Contínuo: o ataque seguinte contra o mesmo alvo acerta sozinho.'],
    ['elementalista', 'Elementalista', 'VON', 'Elemento, Adaptação, Voo ou Movimento pelo elemento.', 'Domínio: imune ao próprio elemento, e +2 nos testes de Controle com ele.', 'Mudar o Campo: inimigos na área testam com Desvantagem.'],
    ['construtor', 'Construtor', 'VON', 'Construtos, Campo de Força, Voo.', 'Ferramenta Certa: uma vez por cena, um construto que dá Vantagem num teste.', 'Grande Construção: um construto do tamanho de um prédio por uma rodada.'],
    ['psiquico', 'Psíquico', 'VON', 'Telepatia, Telecinese ou Controle Mental, Sentidos.', 'Mente Aberta: ninguém o pega desprevenido.', 'Ligação: aliados +2 nas Reações até o fim da rodada.'],
    ['metamorfo', 'Metamorfo', 'VIG', 'Metamorfose, Elasticidade ou Crescer, Regeneração.', 'Rosto Nenhum: muda de rosto como Ação Rápida.', 'Forma de Combate: +2 em FOR e Armas Naturais Grau 2 por uma cena.'],
    ['feiticeiro', 'Feiticeiro', 'INT', 'Duas ou três escolas de Magia.', 'Grimório: um feitiço de cada escola não pede teste até o Grau 2.', 'Selo: Reação: contrafeitiço com +4.'],
    ['mitico', 'Mítico', 'FOR', 'Força Sobre-humana, arma mítica (Removível), uma escola.', 'Bênção: os golpes são Místicos.', 'Laço da Verdade: quem o herói toca não consegue mentir.'],
    ['armadurado', 'Armadurado', 'INT', 'Armadura, Rajada, Voo, Sentidos, tudo Removível.', 'Oficina: entre edições, troca até metade dos PP de equipamento.', 'Protocolo: o próximo ataque contra uma ameaça estudada é em Brecha.'],
    ['cosmico', 'Cósmico', 'VON', 'Rajada, Voo, Adaptação (vácuo), Invulnerabilidade.', 'Fora de Escala: uma vez por sessão, um feito de escala duas Classes acima.', 'Radiação: um ataque de poder que tira 2 Energia do alvo.'],
    ['sombrio', 'Sombrio', 'VON', 'Rajada de Sombra, Necromancia, atravessar sombras, Ilusão.', 'Filho da Noite: no escuro, +2 em ataque e em Furtividade.', 'Pavor: ataque que também causa Medo.'],
    ['bestial', 'Bestial', 'AGI', 'Armas Naturais, Sentidos, Regeneração, Movimento Especial.', 'Faro: não pode ser surpreendido e acha qualquer rastro de menos de um dia.', 'Frenesi: dois ataques por uma rodada, com Desvantagem na Defesa.'],
    ['furia', 'Fúria', 'FOR', 'Força Sobre-humana (Limitado), Regeneração, Invulnerabilidade.', 'Quanto Mais Apanho: cada vez que recebe dano, +1 no próximo dano.', 'Explodir: sobe a Fúria uma Classe na hora.'],
    ['imortal', 'Imortal', 'VIG', 'Regeneração alta, Adaptação, um Estilo de Luta forte.', 'Ainda Não: quando cairia a 0 PV, uma vez por cena, fica com Regeneração × 2 PV.', 'Ferida Aberta: ignora uma condição física até o fim da cena.'],
    ['tecnomante', 'Tecnomante', 'INT', 'Controle de Matéria (máquinas), Duplicação (drones), Sentidos.', 'Rede: sabe onde estão as câmeras e drones num quarteirão.', 'Desligar: tecnologia na linha de visão fica Desligada.']
  ].map(([key, nome, attr, nucleo, assinatura, tecnica]) => ({ key, nome, attr, nucleo, assinatura, tecnica }));

  /* ---------- Graus ---------- */
  const GRAUS = [
    null,
    { g: 1, dano: '1d6', alcance: 'Toque, 5 m', area: '1 m', duracao: 'Um instante' },
    { g: 2, dano: '2d6', alcance: '20 m', area: '3 m', duracao: '1 rodada' },
    { g: 3, dano: '3d6', alcance: '50 m', area: '5 m', duracao: '1 minuto' },
    { g: 4, dano: '4d6', alcance: '100 m', area: '10 m', duracao: 'Uma cena' },
    { g: 5, dano: '5d6', alcance: '500 m', area: '20 m', duracao: 'Uma hora' },
    { g: 6, dano: '6d6', alcance: 'Linha de visão', area: '50 m', duracao: 'Um dia' },
    { g: 7, dano: '7d6', alcance: 'Horizonte', area: 'Um quarteirão', duracao: 'Permanente' },
    { g: 8, dano: '8d6', alcance: 'Horizonte', area: 'Mais de um quarteirão', duracao: 'Permanente' }
  ];

  /* ---------- Poderes: catálogo, efeitos básicos e escolas ---------- */
  // tipo: ataque (dano), protecao (Proteção), defesa (Defesa), outro.
  const P = (key, nome, grupo, custo, attrs, efeito, extra) => Object.assign({ key, nome, grupo, custo, attrs, efeito, tipo: 'outro' }, extra);
  const PODERES = [
    P('forca', 'Força Sobre-humana', 'Corpo', 2, ['FOR'], 'Força acima do humano. Ergue e arremessa o que a sua Classe ergue (um carro na Classe 2, um prédio na 3). Nos golpes físicos, +1d6 de dano no Grau 3, +2d6 no 5, +3d6 no 7.'),
    P('atributo', 'Atributo Sobre-humano', 'Corpo', 1, [], 'Um Atributo além do humano. +1 nele a cada 2 Graus (até 5), e ele passa a trabalhar na escala da sua Classe.', { alvoAtributo: true }),
    P('invulnerabilidade', 'Invulnerabilidade', 'Corpo', 2, ['VIG'], 'Pele dura como aço. Proteção = Grau × 5 (até Classe × 5), sempre ligada.', { tipo: 'protecao', protecao: (g, c) => Math.min(g * 5, x5(c)) }),
    P('armadura', 'Armadura', 'Corpo', 2, ['INT'], 'Um traje tecnológico. Proteção = Grau × 4 (até Classe × 5). Pode ser roubado ou quebrado (Removível).', { tipo: 'protecao', protecao: (g, c) => Math.min(g * 4, x5(c)), falhaPadrao: 'removivel' }),
    P('regeneracao', 'Regeneração', 'Corpo', 2, ['VIG'], 'O corpo se cura sozinho. No começo de cada turno, recupera Grau × 2 PV, até Grau × 5 PV por combate (fora de combate, sem limite). Grau 4+: Cicatrizes somem em uma semana.'),
    P('elasticidade', 'Elasticidade', 'Corpo', 2, ['AGI'], 'Estica e torce o corpo. Alcança Grau × 2 m corpo a corpo e soma +Grau para Agarrar e escapar.'),
    P('crescer', 'Crescer / Encolher', 'Corpo', 2, ['FOR', 'AGI'], 'Muda de tamanho. Crescer: +Grau na FOR (até 5) e −Grau/2 na Defesa. Encolher: +Grau na Defesa e em Furtividade.'),
    P('adaptacao', 'Adaptação', 'Corpo', 1, ['VIG'], 'O corpo aguenta o que mataria alguém. Cada Grau escolhe um ambiente que não faz mal: frio, calor, fundo do mar, vácuo, veneno, fome ou sono.'),
    P('armas_naturais', 'Armas Naturais', 'Corpo', 1, ['FOR'], 'Garras, presas ou espinhos. +1d6 de dano a cada 3 Graus (Grau 1: +1d6; 4: +2d6; 7: +3d6); um crítico causa Sangramento.'),
    P('voo', 'Voo', 'Movimento', 2, ['AGI'], 'Voa. Grau 1: 10 m por rodada; cada Grau dobra a velocidade (Grau 4: um carro na estrada; Grau 6: um avião). +1 de Defesa contra quem não voa.'),
    P('velocidade', 'Supervelocidade', 'Movimento', 2, ['AGI'], 'Corre muito rápido. Deslocamento × Grau e +Grau na Iniciativa. Grau 3+: uma ação extra por turno, só para se mover, Resgatar ou Ajudar.', { iniciativa: (g) => g }),
    P('teleporte', 'Teleporte', 'Movimento', 2, ['VON'], 'Some e aparece em outro lugar que veja ou conheça. Alcance pelo Grau (Grau 1: 5 m; 3: 50 m; 5: 500 m). Grau 4+: leva outras pessoas.'),
    P('movimento', 'Movimento Especial', 'Movimento', 1, ['AGI'], 'Um jeito especial de se mover por Grau: andar em paredes, respirar na água, saltar prédios, balançar em cabos, atravessar sombras.'),
    P('intangibilidade', 'Intangibilidade', 'Movimento', 2, ['VON'], 'Fica fantasma: atravessa paredes e golpes. Só dano de Energia, Mental e Místico o atinge. Custa 1 Energia por rodada. Grau 3+: leva alguém junto.'),
    P('rajada', 'Rajada', 'Energia', 2, ['VON', 'AGI'], 'Um disparo à distância (energia, luz, fogo, gelo, raio, som ou sombra). Dano Grau d6 + Atributo + Potência. Alcance pelo Grau (Grau 2: 20 m; 4: 100 m).', { tipo: 'ataque' }),
    P('elemento', 'Elemento', 'Energia', 2, ['VON'], 'Controla um elemento (fogo, água, terra, ar, eletricidade, gelo…). Ataca com Grau d6 de dano, ergue barreiras, molda e move o que já existe.', { tipo: 'ataque' }),
    P('todos_elementos', 'Todos os Elementos', 'Energia', 3, ['VON'], 'Como Elemento, mas com todos eles. Muda de elemento como Ação Rápida.', { tipo: 'ataque' }),
    P('construtos', 'Construtos', 'Energia', 3, ['VON', 'INT'], 'Cria objetos sólidos de energia: paredes, pontes, escudos, armas. Cada construto tem Grau × 5 PV e dura a cena.'),
    P('campo_forca', 'Campo de Força', 'Energia', 2, ['VON'], 'Uma bolha de força em volta de si ou de um aliado. Proteção = Grau × 5 (até Classe × 5) enquanto sustenta (1 Energia por rodada).', { tipo: 'protecao', sustentado: true, protecao: (g, c) => Math.min(g * 5, x5(c)) }),
    P('absorcao', 'Absorção', 'Energia', 2, ['VIG'], 'Absorve um tipo de dano (escolha: fogo, elétrico, físico…). Ignora Grau × 3 desse dano por golpe e ganha 1 Energia cada vez.'),
    P('telepatia', 'Telepatia', 'Mente', 2, ['VON'], 'Lê e fala com mentes. Grau 1: pensamentos de quem toca. Grau 3: qualquer um num quarteirão. Grau 5: uma cidade. Quem resiste usa a Mente.'),
    P('controle_mental', 'Controle Mental', 'Mente', 3, ['VON'], 'Manda em alguém. O alvo testa a Mente contra a CD (10 + Grau); se falhar, fica Controlado. Grau 5+: um grupo. Tem sempre um Preço na história. Contra chefe: a ordem vale só até o fim do próximo turno dele (uma ação); cada nova tentativa na mesma cena dá +2 na CD; ele pode gastar 1 Ambição para quebrar na hora; e ordens que neutralizam de vez (não se mexa, não use poderes, se renda) só dão Desvantagem na próxima ação dele.'),
    P('ilusao', 'Ilusão', 'Mente', 2, ['PRE', 'VON'], 'Cria imagens e sons falsos do tamanho do Grau (Grau 1: um objeto; 3: uma sala; 5: um quarteirão). Quem desconfiar testa Intuição contra a CD.'),
    P('telecinese', 'Telecinese', 'Mente', 3, ['VON'], 'Move coisas e pessoas com a mente, com a força da sua Classe. Arremessa (Grau d6 de dano), segura e defende.', { tipo: 'ataque' }),
    P('sentidos', 'Sentidos', 'Mente', 1, ['VON'], 'Sentidos além do humano. Cada Grau dá um: visão no escuro, visão de raio X, audição a quilômetros, faro de rastreador, sentir mentiras, sentir perigo (nunca é surpreendido) ou ver o invisível.'),
    P('precognicao', 'Precognição', 'Mente', 2, ['VON'], 'Vê lampejos do futuro. Grau vezes por sessão, rerrola um d20 de qualquer pessoa na cena, antes de saber o resultado.'),
    P('metamorfose', 'Metamorfose', 'Matéria', 3, ['VIG', 'PRE'], 'Muda de forma. Grau 2: vira outra pessoa (voz e rosto). Grau 3: um animal. Grau 4+: formas monstruosas, com armas naturais.'),
    P('duplicacao', 'Duplicação', 'Matéria', 2, ['VIG'], 'Cria cópias de si. Grau = número de cópias. Elas agem como Lacaios (somem com qualquer acerto) e duram a cena.'),
    P('invisibilidade', 'Invisibilidade', 'Matéria', 2, ['AGI'], 'Fica invisível. Quem o ataca tem Desvantagem; ele ataca com Vantagem. Em combate, custa 1 Energia por rodada. Grau 3+: leva alguém junto.'),
    P('controle_materia', 'Controle de Matéria', 'Matéria', 3, ['INT'], 'Transforma uma substância em outra (ferro em vidro, pedra em areia). O tamanho vai pelo Grau: Grau 2, objetos pequenos; 4, um carro; 5, um prédio.'),
    P('probabilidade', 'Probabilidade', 'Matéria', 3, ['VON'], 'Mexe na sorte. Grau vezes por cena, dá Vantagem a um aliado ou Desvantagem a um inimigo.'),
    P('drenar', 'Drenar', 'Matéria', 2, ['VON'], 'Um toque que rouba. Tira Grau d6 de PV (e cura a si mesmo) ou Grau de Energia. Grau 4+: copia um poder do alvo por uma cena.', { tipo: 'ataque' }),
    P('animais', 'Animais', 'Matéria', 2, ['PRE'], 'Fala com animais e dá ordens. Grau 2: um animal. Grau 4+: um bando ou enxame, que ataca em área.'),
    P('necromancia', 'Necromancia', 'Matéria', 3, ['VON'], 'O poder sobre os mortos. Fala com eles, ergue ossos e sombras como Lacaios (Grau = quantos). É dano de Sombra.'),
    P('tempo', 'Tempo', 'Cósmico', 4, ['INT'], 'Mexe no tempo. Grau 1: uma ação extra por cena. Grau 2: volta uma rodada, uma vez por sessão. Só com a mestragem.', { cosmico: true }),
    P('realidade', 'Realidade', 'Cósmico', 4, ['VON'], 'Muda o que é real. Grau 1: um pequeno "e se" por sessão. Grau 2: um milagre por arco, com preço. Só com a mestragem.', { cosmico: true }),
    // Efeitos básicos (Criando Poderes)
    P('ataque', 'Ataque', 'Efeito básico', 2, ['VON', 'AGI', 'FOR', 'INT', 'PRE', 'VIG'], 'Grau d6 + atributo + Potência, contra a Defesa (ou área contra Reflexos).', { tipo: 'ataque' }),
    P('defesa', 'Defesa', 'Efeito básico', 2, ['VIG', 'VON', 'AGI', 'INT'], 'Proteção Grau × 5 (teto Classe × 5), ou +Grau/2 de Defesa, ou Absorção Grau × 3.', { tipo: 'protecao', protecao: (g, c) => Math.min(g * 5, x5(c)), modos: true }),
    P('mov_especial', 'Movimento (especial)', 'Efeito básico', 1, ['AGI'], 'Um movimento especial: andar em paredes, nadar como peixe, atravessar sombras.'),
    P('mov_rapido', 'Movimento (rápido)', 'Efeito básico', 2, ['AGI', 'VON'], 'Voo, Supervelocidade ou Teleporte, montado do zero. O Grau dá a velocidade ou o alcance.'),
    P('sentido', 'Sentido', 'Efeito básico', 1, ['VON', 'INT'], 'Um sentido novo por Grau (visão no escuro, raio X, faro…), ou o alcance de um sentido (Grau 3: um quarteirão).'),
    P('controle', 'Controle', 'Efeito básico', 2, ['VON', 'INT', 'PRE'], 'Lento, Agarrado, Derrubado, Desequilibrado, Cego ou Medo, contra Salvaguarda.'),
    P('controle_forte', 'Controle (forte)', 'Efeito básico', 3, ['VON', 'INT', 'PRE'], 'Controlado, Atordoado ou Congelado, contra Salvaguarda.'),
    P('alteracao', 'Alteração', 'Efeito básico', 2, ['VIG', 'FOR', 'AGI'], 'Muda o próprio corpo: +Grau num atributo físico ou +Grau/2 de Defesa.'),
    P('criacao', 'Criação', 'Efeito básico', 3, ['VON', 'INT'], 'Cria objetos ou barreiras com Grau × 5 PV.'),
    P('cura', 'Cura', 'Efeito básico', 2, ['PRE', 'VON', 'INT'], 'Recupera Grau d6 + atributo de PV, ou tira uma condição, num toque.', { tipo: 'cura' }),
    P('suporte', 'Suporte', 'Efeito básico', 2, ['PRE', 'VON'], 'Aliados +Grau/2 em um tipo de rolagem, ou Vantagem num teste por cena por Grau.'),
    P('mente', 'Mente', 'Efeito básico', 2, ['VON', 'PRE'], 'Telepatia, ilusão, empatia, memórias, contra a Mente do alvo.'),
    P('transformacao', 'Transformação', 'Efeito básico', 3, ['INT', 'VON'], 'Muda o que outra coisa é: matéria, forma, estado.'),
    P('realidade_basica', 'Realidade (efeito)', 'Efeito básico', 4, ['VON'], 'Probabilidade, tempo, sorte. Só com a mestragem.', { cosmico: true }),
    // Escolas de Magia
    P('escola_elementar', 'Escola Elementar', 'Magia', 2, ['INT', 'VON'], 'Fogo, gelo, raio, vento, terra.', { escola: true }),
    P('escola_protecao', 'Escola de Proteção', 'Magia', 2, ['INT', 'VON'], 'Escudos, selos, banimento, quebrar maldições.', { escola: true }),
    P('escola_ilusao', 'Escola de Ilusão', 'Magia', 2, ['INT', 'VON'], 'Enganar os sentidos.', { escola: true }),
    P('escola_mente', 'Escola da Mente', 'Magia', 3, ['INT', 'VON'], 'Ler, acalmar, confundir, apagar memórias.', { escola: true }),
    P('escola_vida', 'Escola da Vida', 'Magia', 2, ['INT', 'VON'], 'Curar, purificar, fazer crescer.', { escola: true }),
    P('escola_sombra', 'Escola da Sombra', 'Magia', 2, ['INT', 'VON'], 'Escuridão, medo, os mortos. Atrai a Fome.', { escola: true }),
    P('escola_portais', 'Escola de Portais', 'Magia', 3, ['INT', 'VON'], 'Abrir passagens, invocar, banir.', { escola: true }),
    P('escola_transmutacao', 'Escola de Transmutação', 'Magia', 3, ['INT', 'VON'], 'Mudar o que as coisas são.', { escola: true }),
    P('escola_visao', 'Escola da Visão', 'Magia', 1, ['INT', 'VON'], 'Adivinhar, achar, ver o que está escondido.', { escola: true }),
    P('escola_caos', 'Escola do Caos', 'Magia', 3, ['INT', 'VON'], 'Sorte, probabilidade, o imprevisível.', { escola: true })
  ];
  const GRUPOS_PODER = ['Corpo', 'Movimento', 'Energia', 'Mente', 'Matéria', 'Cósmico', 'Efeito básico', 'Magia'];

  const EXTRAS = [
    ['area', 'Área', 'grau', 1, 'Afeta todos numa área do Grau (Reflexos para metade).'],
    ['seletivo', 'Seletivo', 'fixo', 1, 'Com Área: escolhe quem é afetado.'],
    ['alcance', 'Alcance', 'grau', 1, 'Um efeito de toque passa a ter o alcance do Grau.'],
    ['longo', 'Longo Alcance', 'fixo', 1, 'Alcance como se fosse 2 Graus acima.'],
    ['penetrante', 'Penetrante', 'grau', 1, 'Ignora 5 de Proteção.'],
    ['preciso', 'Preciso', 'grau', 1, '+2 para acertar, ou crítico em 19–20.'],
    ['multiplos', 'Múltiplos Alvos', 'grau', 1, 'Até Grau/2 alvos, cada um com o próprio ataque.'],
    ['condicao', 'Condição', 'grau', 1, 'Um acerto também aplica uma condição (Salvaguarda contra a CD).'],
    ['persistente', 'Persistente', 'grau', 1, 'Dura um Grau de duração a mais sem Sustentar.'],
    ['reacao', 'Reação', 'fixo', 2, 'Pode ser usado como Reação.'],
    ['rapido', 'Rápido', 'fixo', 2, 'Usa como Ação Rápida.'],
    ['afeta_outros', 'Afeta Outros', 'grau', 1, 'Dá o efeito a um aliado tocado.'],
    ['sutil', 'Sutil', 'grau', 1, 'Não deixa rastro visível nem sonoro.'],
    ['intangiveis', 'Afeta Intangíveis', 'grau', 1, 'Acerta fantasmas, intangíveis e Sombras.'],
    ['mistico', 'Místico', 'grau', 1, 'Brecha contra criaturas sobrenaturais. Só Míticos e Arcanos.']
  ].map(([key, nome, tipo, custo, efeito]) => ({ key, nome, tipo, custo, efeito }));
  // Cada Falha devolve 1 PP por Grau. Cada uma cobra de um lugar diferente (Fadiga, ação, Defesa, tempo,
  // controle, objeto, ambiente) e dá uma coisa em troca, para ter razão de escolher uma e não outra.
  const FALHAS = [
    ['cansativo', 'Cansativo', 'Cobra do corpo: cada uso dá +1 Fadiga. Em troca, o poder não gasta Energia em nada (nem Intensificar, Manobra ou Sustentar): o corpo paga no lugar. A Técnica é a exceção: sempre cobra os 4 de Energia.'],
    ['ativacao', 'Ativação', 'Cobra uma Ação Rápida na primeira vez da cena (transformar, armar, acender). Em troca, o primeiro uso depois de ativar tem +2 no teste.'],
    ['limitado', 'Limitado', 'Só funciona numa condição escolhida (à noite, molhado, com raiva, na forma de lobisomem). Em troca, dentro da condição, +2 no teste.'],
    ['incontrolavel', 'Incontrolável', 'Num 1 ou 2 natural, o poder age sozinho (a mestragem escolhe o alvo) e o Estrago sobe 1. Em troca, num 19 ou 20 natural, o efeito sai como se fosse 1 Grau acima (até o Grau máximo da Classe).'],
    ['removivel', 'Removível', 'Vem de um objeto: pode ser tirado, quebrado ou roubado (Desarmar contra o dono). Em troca, pode ser emprestado: um aliado usa no mesmo Grau, com o atributo dele.'],
    ['concentracao', 'Concentração', 'Cobra atenção: manter custa 1 Ação Rápida por rodada (sem Energia), e levar dano pede Concentração CD 10 (ou metade do dano, o que for maior), senão o efeito cai. Em troca, enquanto mantido, não pode ser anulado nem dissipado por outro poder.'],
    ['colateral', 'Efeito Colateral', 'Quando falha (ou num 1 natural), o herói sofre o efeito. Em troca, quando passa por 5 ou mais, o efeito vai além: +1d6 no dano ou +1 rodada de duração.'],
    ['lento', 'Lento', 'Só funciona a cada duas rodadas (precisa carregar). Em troca, cada uso sai carregado: efeito 1 Grau acima (até o Grau máximo da Classe).'],
    ['exposto', 'Exposto', 'Enquanto usa e até o próximo turno, −2 de Defesa. Em troca, nesse tempo, +2 para acertar com o poder.'],
    ['fonte', 'Fonte', 'Precisa de algo do ambiente (luz, água, fogo, metal, um soro). Sem a fonte, age 2 Graus abaixo. Em troca, com a fonte em abundância (incêndio, oceano, ferro-velho), age 1 Grau acima (até o Grau máximo da Classe).']
  ].map(([key, nome, efeito]) => ({ key, nome, efeito }));

  /* ---------- Magia ---------- */
  const TRADICOES = [
    ['estudo', 'Estudo', 'INT', 'ocultismo', '+2 em rituais. Aprende uma escola nova lendo um grimório.', 'Precisa do grimório para feitiços de Grau 3 ou mais.'],
    ['runas', 'Runas', 'INT', 'ocultismo', 'Prepara um feitiço antes da cena e usa como Ação Rápida, sem teste.', 'Preparar leva dez minutos e a Energia já sai na preparação.'],
    ['musica', 'Música', 'PRE', 'ocultismo', 'Suporte, Mente e Cura afetam todos os aliados que ouvem.', 'Silêncio ou mordaça bloqueia.'],
    ['sangue', 'Sangue', 'VIG', 'ocultismo', 'Paga o feitiço em PV (Grau × 3) em vez de Energia.', 'O Preço do Sangue acontece sempre que falha.'],
    ['pacto', 'Pacto', 'VON', 'ocultismo', 'Uma vez por sessão, o patrono paga a Energia de um feitiço.', 'Cada vez, a Dívida cresce.'],
    ['fe', 'Fé', 'PRE', 'ocultismo', 'Vida e Proteção com +2 na conjuração.', 'Um Juramento: quebrar tira a magia até a próxima sessão.'],
    ['cartas', 'Cartas e Sorte', 'VON', 'ocultismo', 'Uma vez por cena, rerrola uma conjuração.', 'Caos é obrigatória como primeira escola.'],
    ['alquimia', 'Alquimia', 'INT', 'conhecimento', 'Feitiços viram poções: até INT por descanso.', 'Sem laboratório, não prepara.'],
    ['dom', 'Dom', 'VON', 'ocultismo', 'Feitiço livre de Grau 2 em vez de 1.', 'Não aprende escola nova sem a mestragem.']
  ].map(([key, nome, attr, pericia, vantagem, limite]) => ({ key, nome, attr, pericia, vantagem, limite }));
  const PRECOS_MAGIA = ['Memória: esquece algo.', 'Sangue: perde Grau × 3 PV.', 'Eco: o Estrago sobe 1.', 'Dívida: alguém do outro lado anota.', 'Apagão: a escola fica bloqueada até o fim da cena.', 'Atenção: algo olha para o Arcano. +1 Sussurro.'];

  /* ---------- Condições, recursos, CDs ---------- */
  const CONDICOES = ['Atordoado', 'Derrubado', 'Agarrado', 'Lento', 'Desequilibrado', 'Marcado', 'Exposto', 'Medo', 'Controlado', 'Queimadura', 'Sangramento', 'Congelado', 'Desligado', 'Apagado', 'Brilhando'];
  const RECURSOS = [
    { n: 0, nome: 'Sem nada', paga: 'Comida do dia.' },
    { n: 1, nome: 'Apertado', paga: 'Ônibus, um lanche, um remédio.' },
    { n: 2, nome: 'Comum', paga: 'Uma moto usada, uma carga de Kit, um mês de aluguel.' },
    { n: 3, nome: 'Confortável', paga: 'Um carro, uma viagem, equipamento tático.' },
    { n: 4, nome: 'Rico', paga: 'Uma casa, um laboratório, subornos pesados.' },
    { n: 5, nome: 'Fortuna', paga: 'Um prédio, um avião, uma empresa.' }
  ];
  const CDS = [{ key: 10, nome: 'Fácil' }, { key: 15, nome: 'Médio' }, { key: 20, nome: 'Difícil' }, { key: 25, nome: 'Heroico' }, { key: 30, nome: 'Lendário' }];
  const FADIGA = ['Descansado', 'Cansado (−2 em Perícias)', 'Exausto (−2 em tudo)', 'Esgotado (−2, metade do Deslocamento, sem Reação)'];
  const KITS_PADRAO = { cura: 0, energia: 0, reerguer: 0, contencao: 0 }; // os Kits vêm da Loja
  const KITS = [
    { key: 'cura', nome: 'Kit de Cura', efeito: '2d6 + Medicina de quem usa, e tira Sangramento.' },
    { key: 'energia', nome: 'Kit de Energia', efeito: '+3 Energia.' },
    { key: 'reerguer', nome: 'Kit de Reerguer', efeito: 'Levanta um Nocauteado com metade do PV.' },
    { key: 'contencao', nome: 'Kit de Contenção', efeito: 'Algemas de supressão para um Desperto.' }
  ];

  function slug(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  }
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : (d || 0); };

  /* =====================================================================
   * Fórmulas
   * ===================================================================== */

  function faixaDe(n) { return FAIXAS.find((f) => n >= f.min && n <= f.max) || null; }

  // O resultado que vale para a tabela, depois do ajuste da Origem.
  function resultadoAjustado(f) {
    const o = LD.byKey(ORIGENS, f.origem);
    let n = Math.floor(num(f.potencial && f.potencial.resultado));
    if (!o || !o.rola || n < 1) return null;
    n = clamp(n, 1, 100);
    if (o.somaRolagem) n = Math.min(100, n + o.somaRolagem);
    if (o.piso) n = clamp(n, o.piso, o.teto);
    return n;
  }

  // O que o Potencial dá: classe, PP, PT extra, Determinação extra, nome do pacote.
  function potencial(f) {
    const o = f.origem;
    if (o === 'treinado') return { nome: 'Ápice', classe: 1, pp: 0, pt: 14, det: 1, grauBonus: 0, rolou: false };
    if (o === 'engenhoso') {
      const lend = !!(f.recursosOpcao === 'lendarios');
      return { nome: lend ? 'Oficina (lendária)' : 'Oficina', classe: 1, pp: 10 + atributos(f, true).INT * 3, pt: 4, det: 0, grauBonus: 0, rolou: false, equipamento: true };
    }
    const n = resultadoAjustado(f);
    const fx = n ? faixaDe(n) : null;
    if (!fx) return { nome: '—', classe: 1, pp: 0, pt: 0, det: 0, grauBonus: 0, rolou: false, pendente: true };
    return {
      nome: fx.nome, emoji: fx.emoji, faixa: fx, resultado: n, classe: 1, pp: fx.pp,
      pt: fx.pt + (o === 'arcano' ? 2 : 0), det: fx.det, grauBonus: ['Incêndio', 'Supernova'].includes(fx.nome) ? 1 : 0, rolou: true, preco: fx.preco
    };
  }

  // A progressão é a Classe: todo herói começa na Classe 1 e sobe um degrau a cada marco da história.
  // 1 → 1,3 → 1,7 → 2 → 2,3 → 2,7 → 3 → 3,3 → 3,7 → 4 (teto para jogadores). Os degraus substituem os níveis.
  const DEGRAUS_CLASSE = [1, 1.3, 1.7, 2, 2.3, 2.7, 3, 3.3, 3.7, 4];
  // Degrau: 1 (Classe 1) a 10 (Classe 4).
  function degrau(f) { return clamp(Math.floor(num(f.ascensao, 0)), 0, DEGRAUS_CLASSE.length - 1) + 1; }
  // Classe do degrau (o que aparece na ficha). Treinados sobem degraus de Ápice.
  function classeDoDegrau(f) { return DEGRAUS_CLASSE[degrau(f) - 1]; }
  // Classe que mede a força bruta (o que ergue, a escala dos Atributos): Treinados ficam na escala humana (Classe 1).
  // A Potência e a Proteção mínima não usam esta conta: seguem o degrau, igual para todas as Origens (01/01/2027).
  function classe(f) { return f.origem === 'treinado' ? 1 : classeDoDegrau(f); }
  // Talentos de Ápice: o que os PP de um Treinado compram. É o humano no limite, não superpoder.
  // Fora da lista, só equipamento (Falha Removível).
  const TALENTOS_APICE = ['atributo', 'sentidos', 'sentido', 'precognicao', 'movimento', 'mov_especial', 'adaptacao', 'defesa', 'armas_naturais', 'controle', 'suporte'];
  function talentoDeApice(p) { return TALENTOS_APICE.includes(p.base) || (p.falhas || []).includes('removivel'); }
  function rotuloClasse(f) { return `${f.origem === 'treinado' ? 'Ápice' : 'Classe'} ${String(classeDoDegrau(f)).replace('.', ',')}`; }
  // Os marcos de cada ganho, em degraus (n = degrau 1..10).
  const MARCOS = { grau5: 3, atributo1: 4, grau6: 6, atributo2: 8, grau7: 9 };
  const fmtClasse = (c) => String(c).replace('.', ',');
  const x5 = (c) => Math.round(c * 5);

  // Atributos finais: 1 + pontos + bônus de Origem + aumentos (níveis 4 e 8) + poderes de Atributo Sobre-humano.
  function atributos(f, semPoderes) {
    const out = {};
    const pts = f.atributos || {};
    const ob = f.origemBonus || [];
    const origem = LD.byKey(ORIGENS, f.origem);
    const fixos = origem ? origem.bonus.fixo : [];
    const aum = f.aumentos || [];
    ATRIBUTOS.forEach(({ key }) => {
      let v = clamp(Math.floor(num(pts[key])), 0, TETO_ATRIBUTO);
      v += fixos.filter((x) => x === key).length;
      v += ob.filter((x) => x === key).length;
      v = Math.min(TETO_CRIACAO, v);   // na criação, nada passa de 3, nem com o bônus da Origem
      v += aum.filter((x) => x === key).length;
      out[key] = Math.min(TETO_ATRIBUTO, v);
    });
    if (!semPoderes) {
      (f.poderes || []).forEach((p) => {
        if (p.base === 'atributo' && p.alvo && out[p.alvo] != null) out[p.alvo] = Math.min(TETO_ATRIBUTO, out[p.alvo] + Math.ceil(num(p.grau, 1) / 2));
      });
    }
    return out;
  }

  function tetoAtributo() { return TETO_ATRIBUTO; }

  // Em que escala um valor de Atributo trabalha, para uma Classe: {classe, nome, pct, teto}.
  function escalaAtributo(v, cls) {
    cls = Math.max(0, num(cls, 1));
    const teto = TETO_ATRIBUTO;
    const ef = Math.max(0, Math.min(7, Math.floor((cls * v) / teto)));
    const nome = ef > 0 ? ESCALA_CLASSE[ef] : ESCALA_HUMANA[Math.max(0, Math.min(5, v))];
    return { classe: ef, nome, pct: Math.round((v / teto) * 100), teto };
  }

  // Quantos poderes a ficha pode ter: 3 na criação, +1 na Classe 2, na 3 e na 4 (6 no máximo).
  function limitePoderes(f) { const n = degrau(f); return 3 + [4, 7, 10].filter((d) => n >= d).length; }

  function grauMaximo(f) {
    const n = degrau(f);
    let g = n >= MARCOS.grau7 ? 7 : n >= MARCOS.grau6 ? 6 : n >= MARCOS.grau5 ? 5 : 4;
    if (potencial(f).grauBonus && g < 8) g += 1;
    return Math.min(g, 8);
  }

  // Custo de um poder montado (catálogo ou efeito básico) com Extras, Falhas e Variações.
  function custoPoder(p) {
    const base = LD.byKey(PODERES, p.base);
    const g = clamp(Math.floor(num(p.grau, 1)), 1, 8);
    let porGrau = base ? base.custo : num(p.custoBase, 2);
    let fixo = 0;
    (p.extras || []).forEach((k) => {
      const x = LD.byKey(EXTRAS, k);
      if (!x) return;
      if (x.tipo === 'grau') porGrau += x.custo; else fixo += x.custo;
    });
    porGrau -= (p.falhas || []).filter((k) => LD.byKey(FALHAS, k)).length;
    porGrau = Math.max(1, porGrau);
    const variacoes = (p.variacoes || []).filter((v) => v && (v.nome || v.efeito)).length;
    // Cada Grau custa o preço do poder × o número do Grau: o 1º custa 1×, o 2º 2×, o 3º 3×…
    const graus = porGrau * g * (g + 1) / 2;
    return { porGrau, graus, proximo: porGrau * (g + 1), fixo, variacoes, total: graus + fixo + variacoes };
  }

  // Grau de uma Perícia, já com os Traços que dão grau de graça.
  function grau(f, key) {
    let g = num((f.pericias || {})[key]);
    if (key === 'pontaria' && hasTraco(f, 'treino_militar')) g += 1;
    return clamp(g, 0, 6);
  }
  // Campanha: Reputação (17/12; Governo e Kael separados em 31/12), Patrulhas (a cada 3, +1 PT), Vínculos, Contatos, Pistas, Consequências, Missões.
  // Povo (barra à parte): −100 supervilão … +100 o ápice de herói da cidade.
  // Mapa: Governo no eixo Y e Kael no eixo X, os dois de −100 (inimigo) a +100 (aliado), independentes um do outro.
  // Ficha no governo: 0 a 100, quanto o governo sabe da pessoa (bom ou ruim).
  const REPUTACAO = [
    { v: -3, min: -100, max: -76, nome: 'Ameaça', efeito: 'O DAME caça. Civis fogem. A polícia atira primeiro.' },
    { v: -2, min: -75, max: -41, nome: 'Perigoso', efeito: 'Manchetes contra. Civis não colaboram.' },
    { v: -1, min: -40, max: -11, nome: 'Suspeito', efeito: 'A polícia pede documentos. Os Registrados vigiam.' },
    { v: 0, min: -10, max: 10, nome: 'Desconhecido', efeito: 'Ninguém sabe quem é.' },
    { v: 1, min: 11, max: 40, nome: 'Promissor', efeito: 'Civis ajudam. A imprensa quer entrevista.' },
    { v: 2, min: 41, max: 75, nome: 'Herói', efeito: 'Portas se abrem. Os Registrados respeitam.' },
    { v: 3, min: 76, max: 100, nome: 'Ícone', efeito: 'A multidão segue. Uma vez por Edição, a cidade faz algo a pedido do herói.' }
  ];
  const REP_GOVERNO = [
    { min: -100, max: -61, nome: 'Inimigo do Estado', efeito: 'O DAME manda equipe, não carta. Quem te ajuda também vira alvo.' },
    { min: -60, max: -21, nome: 'Procurado', efeito: 'Há mandado com a sua descrição. Agente que te vê chama reforço.' },
    { min: -20, max: 20, nome: 'Neutro', efeito: 'O Governo não conta com você, nem contra você.' },
    { min: 21, max: 60, nome: 'Cooperativo', efeito: 'O Governo atende o seu telefone.' },
    { min: 61, max: 100, nome: 'Homem do Governo', efeito: 'O DAME e o EFI te chamam primeiro.' }
  ];
  const REP_KAEL = [
    { min: -100, max: -61, nome: 'Alvo da Kael', efeito: 'A Kael paga caro para você sumir.' },
    { min: -60, max: -21, nome: 'Prejuízo', efeito: 'A Kael sabe quanto você custou e quer cobrar.' },
    { min: -20, max: 20, nome: 'Fora da planilha', efeito: 'A Kael não te trata como aliado nem como problema.' },
    { min: 21, max: 60, nome: 'Simpático à Kael', efeito: 'A Kael te conhece pelo nome e prefere você vivo.' },
    { min: 61, max: 100, nome: 'Ativo da Kael', efeito: 'A Kael abre portas e cobra favores.' }
  ];
  const REP_FICHA = [
    { min: 0, max: 0, nome: 'Sem ficha', efeito: 'O governo não sabe que você existe.' },
    { min: 1, max: 25, nome: 'Um nome numa lista', efeito: 'Uma descrição, um apelido, uma foto ruim.' },
    { min: 26, max: 50, nome: 'Ficha aberta', efeito: 'Têm o seu rosto e o que você faz. Às vezes, o seu nome.' },
    { min: 51, max: 75, nome: 'Vigiado', efeito: 'Sabem onde você dorme. Alguém lê o seu relatório toda semana.' },
    { min: 76, max: 100, nome: 'Prioridade', efeito: 'Existe uma pasta só sua e uma equipe com ordem de te achar.' }
  ];
  const faixa = (lista, v) => lista.find((r) => v >= r.min && v <= r.max) || lista[0];
  const VINCULOS = ['Estranho', 'Conhecido', 'Próximo', 'Íntimo'];
  function campanhaDe(f) {
    const c = f.campanha || {};
    // A reputação mora em campanha.reputacao: número antigo (−3 a +3) ou o mapa { povo, governo, kael, ficha }.
    // Ficha de antes de 31/12 tem um eixo só, `lado` (− Kael, + Governo): positivo vira Governo, negativo vira Kael.
    // (O mapa campanha só aceita 7 chaves nas regras do Firestore, então não dá para criar outra.)
    const r2 = (c.reputacao && typeof c.reputacao === 'object') ? c.reputacao : null;
    const antigo = r2 ? 0 : clamp(Math.floor(num(c.reputacao)), -3, 3);
    const lado = r2 ? num(r2.lado) : 0;
    const eixo = (k, velho) => clamp(Math.round(r2 && r2[k] !== undefined ? num(r2[k]) : Math.max(0, velho)), -100, 100);
    const rep2 = {
      povo: clamp(Math.round(r2 ? num(r2.povo) : antigo * 25), -100, 100),
      governo: eixo('governo', lado),
      kael: eixo('kael', -lado),
      ficha: clamp(Math.round(r2 ? num(r2.ficha) : 0), 0, 100)
    };
    return { reputacao: rep2, rep2, patrulhas: Math.max(0, Math.floor(num(c.patrulhas))),
      vinculos: c.vinculos || [], contatos: c.contatos || [], pistas: c.pistas || [], consequencias: c.consequencias || [], missoes: c.missoes || [] };
  }
  // Reputação que vale: a anotada pela mestragem + os Traços (Herói do Povo +15, Fama Ruim −15, no eixo do Povo).
  function reputacaoDe(f) {
    const k = campanhaDe(f);
    const povo = clamp(k.rep2.povo + (hasTraco(f, 'heroi_do_povo') ? 15 : 0) - (hasTraco(f, 'fama_ruim') ? 15 : 0), -100, 100);
    const t = faixa(REPUTACAO, povo);
    return Object.assign({}, t, { valor: t.v, povo, povoAnotado: k.rep2.povo, governo: k.rep2.governo, kael: k.rep2.kael, ficha: k.rep2.ficha,
      governoFaixa: faixa(REP_GOVERNO, k.rep2.governo), kaelFaixa: faixa(REP_KAEL, k.rep2.kael), fichaFaixa: faixa(REP_FICHA, k.rep2.ficha) });
  }
  const ptDePatrulhas = (f) => Math.floor(campanhaDe(f).patrulhas / 3);

  // Nova Égide: só quem a mestragem marcou fica com o equipamento do Observatório (e mora lá).
  // Quem não é perde o que pegou de graça no Arsenal. Devolve os nomes tirados.
  function tirarDoObservatorio(f) {
    if (f.novaEgide) return [];
    const fora = (f.inventario || []).filter((i) => i.origem === 'observatorio');
    if (fora.length) f.inventario = f.inventario.filter((i) => i.origem !== 'observatorio');
    if (f.vidaCivil && f.vidaCivil.moradia === 'observatorio') f.vidaCivil.moradia = '';
    return fora.map((i) => i.nome);
  }

  // Cada grau de Perícia custa o número dele: o 1º custa 1 PT, o 2º 2, o 3º 3… (grau 4 = 10 PT no total).
  function custoPericia(g) { g = clamp(Math.floor(num(g)), 0, 6); return g * (g + 1) / 2; }
  // Atributo antes dos Aumentos: pontos + bônus da Origem.
  function atributoDeCriacao(f, key) {
    const origem = LD.byKey(ORIGENS, f.origem);
    return num((f.atributos || {})[key]) + (origem ? origem.bonus.fixo : []).filter((x) => x === key).length
      + (f.origemBonus || []).filter((x) => x === key).length;
  }
  // Fichas feitas com a regra antiga: move pontos de Atributo que passavam de 3 com a Origem e baixa
  // as Perícias mais altas até os PT caberem. Devolve true se mudou algo.
  function ajustarRegrasV3(f) {
    let mudou = false;
    const pts = f.atributos = f.atributos || {};
    for (let i = 0; i < 20; i++) {
      const alto = ATRIBUTOS.find((a) => atributoDeCriacao(f, a.key) > TETO_CRIACAO && num(pts[a.key]) > 0);
      if (!alto) break;
      const livres = ATRIBUTOS.filter((a) => atributoDeCriacao(f, a.key) < TETO_CRIACAO);
      if (!livres.length) break;
      const baixo = livres.reduce((m, a) => (atributoDeCriacao(f, a.key) < atributoDeCriacao(f, m.key) ? a : m));
      pts[alto.key] = num(pts[alto.key]) - 1; pts[baixo.key] = num(pts[baixo.key]) + 1; mudou = true;
    }
    const per = f.pericias = f.pericias || {};
    for (let i = 0; i < 60 && calc(f).ptLivres < 0; i++) {
      const [k] = Object.entries(per).sort((a, b) => num(b[1]) - num(a[1]))[0] || [];
      if (!k || num(per[k]) <= 0) break;
      per[k] = num(per[k]) - 1; if (!per[k]) delete per[k]; mudou = true;
    }
    return mudou;
  }
  // Teto do grau: 3 na criação (Treinados 4), +1 na Classe 1,7 e na 2,7.
  function tetoPericia(f) {
    const n = degrau(f);
    return (f.origem === 'treinado' ? 4 : 3) + (n >= MARCOS.grau5 ? 1 : 0) + (n >= MARCOS.grau6 ? 1 : 0);
  }

  function temPoder(f, keys) { return (f.poderes || []).some((p) => keys.includes(p.base)); }

  // Equipado = vai com a pessoa: pesa e vale. Desequipado = fica para trás: não pesa e não pode ser usado.
  // Fichas antigas: arma, proteção e especial seguem a marca "Usando" que já tinham; o resto começa equipado.
  function levando(i) {
    if (i.guardado) return false;
    return !['arma', 'protecao', 'especial'].includes(i.cat) || !!i.equipado;
  }
  function equipar(i, sim) { i.equipado = !!sim; i.guardado = !sim; }
  // Itens do inventário que contam agora (equipados).
  function itensEquipados(f) {
    return (f.inventario || []).filter(levando).map((i) => Object.assign({}, LD.store ? (LD.store.get('itens', i.itemId) || {}) : {}, i));
  }

  /* ---------- Carga ----------
   * Limite de 25 kg para todo mundo. Conta tudo o que está equipado, e os Kits.
   * Não contam: o que está desequipado, veículos e serviços. */
  const SOBRECARGA = { agi: -2, texto: 'Deslocamento pela metade e −2 nos testes de AGI (Esquivar, Reflexos, Iniciativa e Perícias de AGI). Ataques não mudam.' };
  const kg = (n) => (Math.round(num(n) * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' kg';
  const temPeso = (v) => v !== undefined && v !== null && v !== '' && isFinite(Number(v));
  const naMochila = (i) => !['veiculo', 'servico'].includes(i.cat);
  // Sem peso definido: alguns itens se reconhecem pelo nome; o resto usa a média da categoria.
  function pesoPeloNome(i) {
    const achou = (LD.PESO_NOMES || []).find(([re]) => re.test(i.nome || ''));
    return achou ? achou[1] : (LD.PESO_CATEGORIA || {})[i.cat];
  }
  // De onde vem o peso: a própria entrada, a Loja, o catálogo ou a média da categoria (estimado).
  function pesoBase(i) {
    const doc = (i.itemId && LD.store && LD.store.get('itens', i.itemId)) || {};
    const cat = LD.PESOS || {};
    const seed = (i.itemId && LD.seed && LD.byKey && LD.seed.itens.find((x) => x.id === i.itemId)) || {};
    const velho = (LD.PESOS_ANTIGOS || {})[i.itemId];
    const peso = [i.peso, doc.peso].filter((v) => velho === undefined || Number(v) !== velho).concat(cat[i.itemId]).find(temPeso);
    // "por": quantas cargas tem uma compra. Só vale para o que se gasta no catálogo (granadas, bandagens) e para munição.
    // Em item criado à parte, carga é uso, não unidade: o peso é um só, com 1 ou com 14 cargas.
    const gasta = i.itemId && (num(seed.cargas) > 0 || i.cat === 'municao') && i.cat !== 'especial' && !(LD.PESO_FIXO || []).includes(i.itemId);
    const por = gasta ? num(i.pesoCargas) || num(doc.cargas) || num(seed.cargas) : 0;
    return { peso: Math.max(0, num(peso === undefined ? pesoPeloNome(i) : peso)), por, estimado: peso === undefined };
  }
  function pesoItem(i) {
    if (!naMochila(i)) return 0;
    const b = pesoBase(i);
    return b.por ? b.peso * num(i.cargas) / b.por : b.peso;
  }
  function cargaDe(f) {
    const inv = (f.inventario || []).filter(naMochila);
    const soma = (l) => l.reduce((s, i) => s + pesoItem(i), 0);
    const equipado = soma(inv.filter(levando));
    const kits = Object.entries(LD.PESO_KIT || {}).reduce((s, [k, p]) => s + p * num(((f.kits || {})[k] || {}).atual), 0);
    const total = Math.round((equipado + kits) * 100) / 100;
    return { total, equipado, kits, fora: soma(inv.filter((i) => !levando(i))), max: CARGA_MOCHILA, sobre: total > CARGA_MOCHILA, passa: Math.max(0, total - CARGA_MOCHILA) };
  }

  function combinarProtecoes(lista) {
    const v = lista.filter((x) => x > 0).sort((a, b) => b - a);
    if (!v.length) return 0;
    return v[0] + Math.floor((v[1] || 0) / 2);
  }

  /* ---------- Dinheiro (US$) ----------
   * O saldo é derivado: inicial + créditos (salário, mestragem) − gastos.
   * Antes da aprovação, o inicial segue as escolhas da ficha; na aprovação, a mestragem o congela. */
  const DINHEIRO_PARTIDA = [
    { key: 0, nome: 'Sem nada', valor: 50 }, { key: 1, nome: 'Apertado', valor: 500 }, { key: 2, nome: 'Com emprego', valor: 1500 }
  ];
  const SALARIOS = [
    { key: 0, nome: 'Sem renda' }, { key: 150, nome: 'Bico (US$ 150/semana)' }, { key: 400, nome: 'Emprego comum (US$ 400/semana)' },
    { key: 900, nome: 'Bom emprego (US$ 900/semana)' }, { key: 2500, nome: 'Rico (US$ 2.500/semana)' }
  ];
  function dinheiroInicial(f) {
    if (f.aprovada && f.inicialFixo != null) return num(f.inicialFixo);
    if (hasTraco(f, 'sem_lugar')) return 0;
    let v = (DINHEIRO_PARTIDA.find((x) => x.key === num(f.recursos, 1)) || DINHEIRO_PARTIDA[1]).valor;
    if (f.recursosOpcao === 'familia_rica') v = Math.max(v, 10000);
    if (f.recursosOpcao === 'lendarios') v = Math.max(v, 50000);
    if (hasTraco(f, 'rico')) v += 15000;
    return v;
  }
  function dinheiro(f) { return dinheiroInicial(f) + num(f.creditos) - num(f.gastoTotal); }
  // Moradia: o aluguel sai do saldo todo domingo.
  const MORADIAS_TIPOS = [
    { key: 'rua', nome: 'Na rua', aluguel: 0 },
    { key: 'observatorio', nome: 'O Observatório (Nova Égide)', aluguel: 0 },
    { key: 'familia', nome: 'Com a família', aluguel: 0 },
    { key: 'quarto', nome: 'Quarto de pensão', aluguel: 80 },
    { key: 'kitnet', nome: 'Kitnet', aluguel: 150 },
    { key: 'apartamento', nome: 'Apartamento', aluguel: 250 },
    { key: 'apartamento_bom', nome: 'Apartamento bom', aluguel: 500 },
    { key: 'casa', nome: 'Casa', aluguel: 800 },
    { key: 'cobertura', nome: 'Cobertura', aluguel: 2000 }
  ];
  function moradiaDe(f) {
    if (hasTraco(f, 'sem_lugar')) return MORADIAS_TIPOS[0];
    return MORADIAS_TIPOS.find((m) => m.key === ((f.vidaCivil || {}).moradia || '')) || null;
  }
  function aluguelDe(f) { const m = moradiaDe(f); return m ? m.aluguel : 0; }
  // Último domingo (hoje, se for domingo), como 'AAAA-MM-DD'.
  function ultimoDomingo(d) {
    d = d ? new Date(d) : new Date();
    d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - d.getDay());
    return d.toISOString().slice(0, 10);
  }
  // Domingos que ainda não foram cobrados desde 'desde' (exclusive) até o último domingo.
  function domingosPendentes(desde, hoje) {
    const fim = ultimoDomingo(hoje); if (!desde || desde >= fim) return [];
    const out = []; const d = new Date(desde + 'T12:00:00'); d.setDate(d.getDate() + 7);
    while (d.toISOString().slice(0, 10) <= fim && out.length < 52) { out.push(d.toISOString().slice(0, 10)); d.setDate(d.getDate() + 7); }
    return out;
  }
  function salarioDe(f) { return hasTraco(f, 'sem_lugar') ? 0 : num(f.salario); }
  // Salário automático: conta as semanas desde o último pagamento (no máximo 8) e deposita de uma vez.
  function segundaDaSemana(s) {
    const m = /^(\d{4})-W(\d{2})$/.exec(s || ''); if (!m) return null;
    const jan4 = new Date(Date.UTC(+m[1], 0, 4)); const dia = jan4.getUTCDay() || 7;
    return Date.UTC(+m[1], 0, 4) - (dia - 1) * 86400000 + (+m[2] - 1) * 7 * 86400000;
  }
  // Boost no servidor: heróis e anti-heróis recebem o Patrocínio por semana (vilões ganham outros benefícios).
  const BOOST_SEMANA = { 1: 125, 2: 250 };
  function boostSemanal(f) { const b = Math.min(2, Math.max(0, num(f.boosts))); return b && f.alinhamento !== 'vilao' ? BOOST_SEMANA[b] : 0; }
  function ganhoSemanal(f) { return salarioDe(f) + boostSemanal(f); }
  function semanasDeSalario(f) {
    if (!f.aprovada || !ganhoSemanal(f)) return 0;
    const atual = semanaAtual(); if (f.semanaSalario === atual) return 0;
    const a = segundaDaSemana(f.semanaSalario), b = segundaDaSemana(atual);
    if (a == null) return 1;
    return Math.max(1, Math.min(8, Math.round((b - a) / (7 * 86400000))));
  }
  function pagarSalario(x) {
    const n = semanasDeSalario(x); if (!n) return 0;
    const g = ganhoSemanal(x); const motivo = (salarioDe(x) ? 'Salário' : '') + (salarioDe(x) && boostSemanal(x) ? ' + ' : '') + (boostSemanal(x) ? 'Patrocínio (boost)' : '');
    x.semanaSalario = semanaAtual(); x.creditos = num(x.creditos) + g * n;
    x.extrato = (x.extrato || []).concat({ quando: Date.now(), valor: g * n, motivo: n > 1 ? `${motivo} de ${n} semanas` : `${motivo} da semana` }).slice(-80);
    return n;
  }
  // Evento do Ato 2: Loja com 40% de desconto e treinos com Vantagem. Liga e desliga sozinho (horário de Brasília).
  // O bot tem as mesmas datas (rpg/egide_site.py, EVENTO_INICIO e EVENTO_FIM). Mude os dois juntos.
  const EVENTO = { inicio: Date.parse('2026-12-29T18:00:00-03:00'), fim: Date.parse('2027-01-06T00:00:00-03:00'), desconto: 0.4 };
  function eventoAtivo(agora) { agora = agora || Date.now(); return agora >= EVENTO.inicio && agora < EVENTO.fim; }
  function precoLoja(item, agora) { const p = num(item.preco); return eventoAtivo(agora) ? Math.round(p * (1 - EVENTO.desconto)) : p; }
  const fmtUS = (v) => 'US$ ' + Math.round(num(v)).toLocaleString('pt-BR');
  function semanaAtual(d) {
    d = d || new Date();
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dia = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dia);
    const ini = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return `${t.getUTCFullYear()}-W${String(Math.ceil(((t - ini) / 86400000 + 1) / 7)).padStart(2, '0')}`;
  }

  /* ---------- Treinamento ---------- */
  const TREINO_CENA_MIN = 1000;
  const TREINO_INTERVALO = 12 * 3600 * 1000;
  const INTENSIDADES = [
    { key: 'leve', nome: 'Leve', cd: 10, marcas: 1, risco: 'Nenhum. Falhar não machuca.' },
    { key: 'duro', nome: 'Duro', cd: 15, marcas: 2, risco: 'Lesão num 1 natural.' },
    { key: 'extremo', nome: 'Extremo', cd: 20, marcas: 3, risco: '+1 de Fadiga sempre. Lesão num 1 natural ou se falhar por 5 ou mais.' }
  ];
  const LESOES = [
    null,
    { key: 'distensao', nome: 'Distensão', txt: '−2 nos treinos desta área até um descanso longo.' },
    { key: 'distensao', nome: 'Distensão', txt: '−2 nos treinos desta área até um descanso longo.' },
    { key: 'esgotamento', nome: 'Esgotamento', txt: '+1 de Fadiga.' },
    { key: 'esgotamento', nome: 'Esgotamento', txt: '+1 de Fadiga.' },
    { key: 'pancada', nome: 'Pancada feia', txt: 'Perde 2d6 PV.' },
    { key: 'seria', nome: 'Lesão séria', txt: 'Não pode treinar por 3 dias.' }
  ];
  const TUDO = '*';
  const LUGARES_TREINO = [
    { key: '', nome: 'Outro lugar da cidade', areas: [] },
    { key: 'sala_treino', nome: 'Sala de Treino (Observatório)', areas: [TUDO], obs: 'sala-de-treino' },
    { key: 'simulacao', nome: 'Sala de Simulação (Observatório)', areas: [TUDO], obs: 'sala-de-simulacao' },
    { key: 'oficina', nome: 'A Oficina (Observatório)', areas: ['tecnologia', 'conhecimento', 'computacao'], obs: 'a-oficina' },
    { key: 'biblioteca', nome: 'A Biblioteca (Observatório)', areas: ['ocultismo', 'investigacao', 'conhecimento', 'magia'], obs: 'a-biblioteca' },
    { key: 'santuario', nome: 'O Santuário (Observatório)', areas: ['poder', 'dominio', 'concentracao', 'coragem', 'magia', 'intuicao'], obs: 'santuario' },
    { key: 'enfermaria', nome: 'Enfermaria (Observatório)', areas: ['medicina'], obs: 'enfermaria' },
    { key: 'trilha', nome: 'Trilha do Monte Vigia', areas: ['atletismo', 'corrida', 'sobrevivencia', 'aclimatacao', 'rastreio', 'acrobacia', 'folego', 'persuasao'] },
    { key: 'academia', nome: 'Academia do Porto (Vésper)', areas: ['luta', 'guarda', 'atletismo', 'intimidacao', 'agarrar', 'malandragem'] },
    { key: 'clinica', nome: 'Clínica de Rua (Vésper)', areas: ['medicina'] },
    { key: 'quartel', nome: 'Quartel dos Registrados (Lúmen)', areas: [TUDO] },
    { key: 'sede_dame', nome: 'Sede do DAME (Lúmen)', areas: [TUDO] },
    { key: 'patio', nome: 'Pátio de Armas (Hespéria)', areas: [TUDO] },
    { key: 'forja', nome: 'Forja dos Vigias (Hespéria)', areas: ['pesadas', 'laminas', 'arremesso', 'guarda', 'tecnologia'] }
  ];

  /* =====================================================================
   * Reforma do Observatório (aba Observatório)
   * Cada lugar pede dinheiro, um mínimo de ações e um volume de caracteres, somados entre os membros da
   * Nova Égide. Uma ação só conta a partir de OBS_MIN_CHARS caracteres. Consertado = as três metas cheias
   * e os lugares exigidos já consertados (ou a mestragem liberou à mão).
   * ===================================================================== */
  const OBS_MIN_CHARS = 200;
  const OBS_LIMITE_ARSENAL = { base: 4, consertado: 7 };
  const OBSERVATORIO_LOCAIS = [
    { id: 'casa-de-forca', nome: 'Casa de Força', emoji: '⚡', custo: 4000, acoes: 4, chars: 2500,
      estado: 'O gerador do subsolo derreteu os cabos no incêndio. Sem ele, metade do Observatório não liga.',
      beneficio: 'Luz e energia próprias. É exigida pela Caverna, o Hangar, a Cúpula, a Simulação, o Rádio e a Contenção. O Observatório não apaga quando a cidade apaga.' },
    { id: 'o-salao', nome: 'O Salão', emoji: '🛡️', custo: 2500, acoes: 3, chars: 2000,
      estado: 'A mesa redonda resistiu, mas a cúpula de vidro rachou e o chão está coberto de fuligem.',
      beneficio: 'Mesa de planejamento: uma vez por edição, o grupo que se reúne no Salão antes da missão faz um teste de planejamento com Vantagem.' },
    { id: 'santuario', nome: 'O Santuário', emoji: '🕯️', custo: 1500, acoes: 3, chars: 2000,
      estado: 'De pé, com fuligem até o teto e velas derretidas pelo calor.',
      beneficio: 'Volta a ser lugar de treino (+2 em Poder, Domínio, Concentração, Coragem, Magia e Intuição). Cena de Vínculo aqui conta como Cena que importa.', treino: 'santuario' },
    { id: 'a-caverna', nome: 'A Caverna', emoji: '🖥️', custo: 6000, acoes: 5, chars: 3500, requer: ['casa-de-forca'],
      estado: 'Telas apagadas e servidores com fumaça dentro. Parte dos arquivos está no chão, molhada da mangueira.',
      beneficio: 'Os arquivos voltam: Investigação com Vantagem ao pesquisar um Desperto, um vilão ou um caso antigo.' },
    { id: 'o-hangar', nome: 'O Hangar', emoji: '✈️', custo: 12000, acoes: 8, chars: 6000, requer: ['casa-de-forca'],
      estado: 'A porta da encosta emperrou com o calor. A Albatroz está sob a lona, coberta de cinza.',
      beneficio: 'Abre o conserto da Albatroz, a aeronave da Égide original (teste de Tecnologia à parte), e o acesso à caixa-preta da Noite do Eclipse.' },
    { id: 'o-memorial', nome: 'O Memorial', emoji: '🏛️', custo: 1000, acoes: 2, chars: 1500,
      estado: 'A porta trancada segurou o fogo, mas a fumaça entrou. As capas precisam de limpeza.',
      beneficio: 'Uma noite no Memorial: o herói escolhe um símbolo da Égide original para o uniforme e recupera toda a Determinação, uma vez por Arco.' },
    { id: 'os-quartos', nome: 'Os Quartos', emoji: '🛏️', custo: 3000, acoes: 4, chars: 2500,
      estado: 'O corredor da ala oeste queimou. Sobraram quatro quartos com cheiro de fumaça.',
      beneficio: 'Moradia de graça no Observatório, segura contra invasão. Descanso longo aqui recupera 1 de Fadiga a mais.' },
    { id: 'a-cupula', nome: 'A Cúpula', emoji: '🔭', custo: 5000, acoes: 4, chars: 3000, requer: ['casa-de-forca'],
      estado: 'Os gomos de cobre entortaram e o projetor do símbolo está sem lente.',
      beneficio: 'O símbolo da Égide volta a acender nas nuvens. Vigia da Cúpula: Vantagem em Percepção para ver quem sobe o Monte Vigia.' },
    { id: 'sala-de-treino', nome: 'Sala de Treino', emoji: '🏋️', custo: 7000, acoes: 6, chars: 4000,
      estado: 'Não existe mais. Sobrou o piso de concreto e as barras retorcidas.',
      beneficio: 'Volta a ser lugar de treino (+2 em qualquer área). Treinar em dupla e ensaiar Ataques em Equipe.', treino: 'sala_treino' },
    { id: 'sala-de-simulacao', nome: 'Sala de Simulação', emoji: '🎮', custo: 9000, acoes: 6, chars: 4500, requer: ['casa-de-forca'],
      estado: 'Os projetores queimaram. As paredes acolchoadas viraram carvão.',
      beneficio: 'Volta a ser lugar de treino (+2 em qualquer área). Treinar contra a simulação de um vilão já enfrentado dá Vantagem na primeira Reação contra ele.', treino: 'simulacao' },
    { id: 'enfermaria', nome: 'Enfermaria', emoji: '⚕️', custo: 4500, acoes: 4, chars: 3000,
      estado: 'Os leitos ficaram, mas o armário de remédios e a geladeira de sangue se perderam.',
      beneficio: 'Volta a ser lugar de treino (+2 em Medicina). Descanso longo seguro e Kits de Cura reabastecidos uma vez por semana.', treino: 'enfermaria' },
    { id: 'a-oficina', nome: 'A Oficina', emoji: '🔧', custo: 6000, acoes: 5, chars: 3500,
      estado: 'Não existe mais. A armadura do Ferreiro derreteu no canto.',
      beneficio: 'Volta a ser lugar de treino (+2 em Tecnologia, Computação e Conhecimento). Conserto de equipamento sem custo.', treino: 'oficina' },
    { id: 'arsenal', nome: 'O Arsenal', emoji: '🗡️', custo: 5000, acoes: 4, chars: 3000,
      estado: 'Um painel caiu, metade das armas ficou sob os escombros e a munição foi descartada.',
      beneficio: 'Mais opções da Égide: cada membro pode pegar até 7 itens grátis do Observatório na Loja (eram 4).' },
    { id: 'a-cozinha', nome: 'A Cozinha', emoji: '🍳', custo: 2000, acoes: 3, chars: 2000,
      estado: 'O fogão sobreviveu, a despensa não. O refeitório está sem mesas.',
      beneficio: 'Uma pessoa nova no Observatório: Marcus Bell, cozinheiro (38), que ouve tudo o que se fala à mesa. Refeição da casa: −1 de Fadiga no descanso curto.' },
    { id: 'a-biblioteca', nome: 'A Biblioteca', emoji: '📖', custo: 3500, acoes: 4, chars: 3000,
      estado: 'De pé, mas a água da mangueira estragou duas estantes e o arquivo da Tríade está úmido.',
      beneficio: 'Volta a ser lugar de treino (+2 em Ocultismo, Investigação, Conhecimento e Magia). Uma vez por edição, um teste de pesquisa com Vantagem.', treino: 'biblioteca' },
    { id: 'o-radio', nome: 'O Rádio', emoji: '📡', custo: 3000, acoes: 3, chars: 2500, requer: ['casa-de-forca'],
      estado: 'A central da RISE estava aqui: ninguém atendeu na noite do incêndio. O painel queimou.',
      beneficio: 'Uma pessoa nova: Wren Callaway, operadora de rádio (31). A central volta a atender, e a RISE escuta as frequências abertas da polícia.' },
    { id: 'o-terraco', nome: 'O Terraço', emoji: '🌌', custo: 1200, acoes: 2, chars: 1500,
      estado: 'O parapeito caiu num trecho e o chão ficou preto.',
      beneficio: 'Saída rápida para quem voa ou salta. Daqui se vê as duas cidades: Vantagem em Percepção para achar um incêndio, um sinal ou uma luz no céu.' },
    { id: 'a-trilha-do-monte', nome: 'A Trilha e o Portão', emoji: '🥾', custo: 2500, acoes: 3, chars: 2000,
      estado: 'O portão foi arrombado pela Kael e as câmeras da trilha foram cortadas.',
      beneficio: 'Câmeras e alarme na trilha: ninguém chega ao Observatório sem ser visto. Ataques ao Observatório não pegam a RISE de surpresa.' },
    { id: 'a-contencao', nome: 'A Contenção', emoji: '🔒', custo: 5500, acoes: 4, chars: 3000, requer: ['casa-de-forca'],
      estado: 'A cela abriu sozinha quando a energia caiu. A tranca precisa ser refeita.',
      beneficio: 'Uma cela para Desperto capturado, com supressão de poder. Um vilão preso aqui pode ser interrogado com calma.' },
    { id: 'garagem', nome: 'A Garagem', emoji: '🚐', custo: 8000, acoes: 5, chars: 4000,
      estado: 'O teto desabou sobre a van da Égide original. O resto virou sucata.',
      beneficio: 'Veículo especial: a Sentinela, van blindada da Égide original (Proteção 6, +2 em Pilotagem, leva seis pessoas e uma maca).' }
  ];
  function obsDoc(id) {
    const lista = (LD.store && LD.store.list && LD.store.list('observatorio')) || [];
    return lista.find((d) => d.id === id) || null;
  }
  function obsLocal(id) { return OBSERVATORIO_LOCAIS.find((l) => l.id === id) || null; }
  function obsProgresso(local) {
    const d = obsDoc(local.id) || {};
    const validas = (d.acoes || []).filter((a) => num(a.chars) >= OBS_MIN_CHARS);
    const chars = validas.reduce((s, a) => s + num(a.chars), 0);
    const dinheiro = num(d.dinheiro);
    const faltaReq = (local.requer || []).filter((r) => !obsConsertado(r));
    const metas = dinheiro >= local.custo && validas.length >= local.acoes && chars >= local.chars;
    return { doc: d, aberto: !!d.id, dinheiro, acoes: validas.length, chars, metas, faltaReq,
      consertado: !!d.liberado || (metas && !faltaReq.length) };
  }
  function obsConsertado(id) { const l = obsLocal(id); return l ? obsProgresso(l).consertado : false; }
  function limiteArsenalObs() { return obsConsertado('arsenal') ? OBS_LIMITE_ARSENAL.consertado : OBS_LIMITE_ARSENAL.base; }
  // Áreas: as 31 Perícias, mais Poder e Magia.
  function areasTreino() {
    return PERICIAS.map((p) => ({ key: p.key, nome: p.nome, attr: p.attr, pericia: p.key, destino: p.nome }))
      .concat([
        { key: 'poder', nome: 'Poder', attr: 'VON', pericia: 'dominio', destino: 'Domínio do Poder ou Concentração' },
        { key: 'magia', nome: 'Magia', attr: 'INT', pericia: 'ocultismo', destino: 'Ocultismo (Arcanos: ou 1 PP de magia a cada 2 PT)' }
      ]);
  }
  const vale = (lista, area) => lista.includes(TUDO) || lista.includes(area);
  function treinoDe(f) {
    const t = f.treino || {};
    return {
      marcas: t.marcas || {}, ptArea: t.ptArea || {}, ptGanho: num(t.ptGanho), trocas: num(t.trocas), porNivel: t.porNivel || {},
      n: num(t.n), em: num(t.em), semana: t.semana || '', naSemana: num(t.naSemana), distensao: t.distensao || [], bloqueadoAte: num(t.bloqueadoAte), log: t.log || []
    };
  }
  function limiteTreinos(f) { return f.origem === 'treinado' ? 4 : 3; }
  function tetoPTTreino(f) { return f.origem === 'treinado' ? 5 : 3; }
  // O teto de PT de treino soma os degraus: na Classe 2 (degrau 4) cabem 4 × 3 = 12 PT (Treinados: 4 × 5 = 20),
  // e quem não treinou nos degraus anteriores ainda pode ganhar os PT que deixou para trás.
  function tetoPTTreinoAcumulado(f) { return tetoPTTreino(f) * degrau(f); }
  function ptTreinoUsado(t) { return Object.values((t && t.porNivel) || {}).reduce((a, v) => a + num(v), 0); }
  // Pode treinar agora? Devolve {ok, motivo, naSemana, limite}
  function podeTreinar(f, agora) {
    agora = agora || Date.now();
    const t = treinoDe(f); const sem = semanaAtual(new Date(agora));
    const naSemana = t.semana === sem ? t.naSemana : 0; const limite = limiteTreinos(f);
    if (t.bloqueadoAte > agora) return { ok: false, motivo: `Lesão séria: volta a treinar em ${new Date(t.bloqueadoAte).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.`, naSemana, limite };
    if (naSemana >= limite) return { ok: false, motivo: `Já fez os ${limite} treinos desta semana. A semana vira na segunda-feira.`, naSemana, limite };
    if (t.em && agora - t.em < TREINO_INTERVALO) return { ok: false, motivo: `Próximo treino às ${new Date(t.em + TREINO_INTERVALO).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} (12 horas entre treinos).`, naSemana, limite };
    return { ok: true, naSemana, limite };
  }
  // Bônus da rolagem de treino (sem Fadiga/Sussurro, que a ficha aplica).
  function bonusTreino(f, areaKey, lugarKey) {
    const a = areasTreino().find((x) => x.key === areaKey); if (!a) return null;
    const A = atributos(f); const g = grau(f, a.pericia);
    const lugar = LUGARES_TREINO.find((x) => x.key === (lugarKey || '')) || LUGARES_TREINO[0];
    // Lugar do Observatório só dá o +2 depois de consertado (sistema de reforma, aba Observatório).
    const emObras = lugar.obs && !obsConsertado(lugar.obs);
    const bLugar = !emObras && (vale(lugar.areas, areaKey) || vale(lugar.areas, a.pericia)) ? 2 : 0;
    const dist = treinoDe(f).distensao.includes(areaKey) ? -2 : 0;
    return { area: a, attr: A[a.attr], grau: g, pericia: g, lugar: bLugar, distensao: dist, total: A[a.attr] + g + bLugar + dist };
  }
  // Aplica um treino já rolado à ficha x (muta). r = {area, intensidade, lugar, cena, natural, total}
  function aplicarTreino(x, r, agora) {
    agora = agora || Date.now();
    const t = treinoDe(x); const it = INTENSIDADES.find((i) => i.key === r.intensidade);
    const passou = r.total >= it.cd || r.natural === 20;
    let marcas = passou ? it.marcas + (r.natural === 20 ? 1 : 0) : 0;
    const sem = semanaAtual(new Date(agora));
    t.naSemana = (t.semana === sem ? t.naSemana : 0) + 1; t.semana = sem; t.em = agora; t.n += 1;
    t.marcas[r.area] = num(t.marcas[r.area]) + marcas;
    // Marcas viram PT: 5 por PT, até o teto somado dos degraus (as outras ficam guardadas).
    const nivel = String(degrau(x)); const teto = tetoPTTreinoAcumulado(x);
    let novosPT = 0;
    Object.keys(t.marcas).forEach((k) => {
      while (t.marcas[k] >= 5 && ptTreinoUsado(t) < teto && novosPT < 3) {
        t.marcas[k] -= 5; t.porNivel[nivel] = num(t.porNivel[nivel]) + 1; t.ptArea[k] = num(t.ptArea[k]) + 1; t.ptGanho += 1; novosPT += 1;
      }
    });
    // Custos e Lesões
    const m = x.medidores || {};
    let fadiga = 0; let lesao = null; let pvPerdido = 0;
    if (r.intensidade === 'extremo') fadiga += 1;
    const temRisco = (r.intensidade === 'duro' && r.natural === 1) || (r.intensidade === 'extremo' && (r.natural === 1 || (!passou && it.cd - r.total >= 5)));
    if (temRisco) {
      const d6 = r.d6 || (1 + Math.floor(Math.random() * 6)); lesao = Object.assign({ d6 }, LESOES[d6]);
      if (lesao.key === 'distensao' && !t.distensao.includes(r.area)) t.distensao.push(r.area);
      if (lesao.key === 'esgotamento') fadiga += 1;
      if (lesao.key === 'pancada') { pvPerdido = r.pancada || ((1 + Math.floor(Math.random() * 6)) + (1 + Math.floor(Math.random() * 6))); }
      if (lesao.key === 'seria') t.bloqueadoAte = agora + 3 * 86400000;
    }
    if (m && fadiga) m.fadiga = clamp(num(m.fadiga) + fadiga, 0, 3);
    if (m && pvPerdido) m.pv = num(m.pv) - pvPerdido;
    const entrada = { quando: agora, area: r.area, intensidade: r.intensidade, lugar: r.lugar || '', natural: r.natural, dados: r.dados || [r.natural], total: r.total, cd: it.cd, passou, marcas, novosPT, fadiga, lesao: lesao ? `${lesao.nome} (1d6: ${lesao.d6})${pvPerdido ? `: −${pvPerdido} PV` : ''}` : '', cena: String(r.cena || '').slice(0, 4000) };
    t.log = t.log.concat(entrada).slice(-20);
    x.treino = t;
    return entrada;
  }

  // Revogar um treino (só a mestragem): desfaz Marcas, PT, Fadiga, PV da Pancada, Distensão e Lesão Séria
  // daquela entrada, devolve a vaga da semana e tira a entrada do diário. Devolve a entrada revogada (ou null).
  function revogarTreino(x, quando) {
    const t = treinoDe(x); const i = t.log.findIndex((e) => num(e.quando) === num(quando));
    if (i < 0) return null;
    const e = t.log[i];
    // PT que a entrada rendeu: tira primeiro da área treinada, depois das outras; as 5 Marcas de cada PT voltam e saem junto.
    let pt = num(e.novosPT);
    const areas = [e.area].concat(Object.keys(t.ptArea).filter((k) => k !== e.area));
    areas.forEach((k) => {
      while (pt > 0 && num(t.ptArea[k]) > 0) { t.ptArea[k] = num(t.ptArea[k]) - 1; t.marcas[k] = num(t.marcas[k]) + 5; pt -= 1; }
    });
    const tirados = num(e.novosPT) - pt;
    t.ptGanho = Math.max(0, t.ptGanho - tirados);
    // Teto de PT por degrau: devolve a vaga no degrau atual e, se faltar, nos anteriores.
    let vaga = tirados;
    for (let n = degrau(x); n >= 1 && vaga > 0; n--) { const k = String(n); const tira = Math.min(vaga, num(t.porNivel[k])); t.porNivel[k] = num(t.porNivel[k]) - tira; vaga -= tira; }
    t.marcas[e.area] = Math.max(0, num(t.marcas[e.area]) - num(e.marcas));
    // Contagem: um treino a menos (e na semana, se foi nesta semana).
    t.n = Math.max(0, t.n - 1);
    if (semanaAtual(new Date(num(e.quando))) === t.semana) t.naSemana = Math.max(0, t.naSemana - 1);
    // Lesões
    const lesao = String(e.lesao || '');
    const outra = (re) => t.log.some((o, j) => j !== i && o.area === e.area && re.test(String(o.lesao || '')));
    if (/Distens/i.test(lesao) && !outra(/Distens/i)) t.distensao = t.distensao.filter((a) => a !== e.area);
    if (/S[ée]ria/i.test(lesao) && t.bloqueadoAte === num(e.quando) + 3 * 86400000) t.bloqueadoAte = 0;
    const m = x.medidores;
    if (m) {
      if (num(e.fadiga)) m.fadiga = clamp(num(m.fadiga) - num(e.fadiga), 0, 3);
      const pv = /[−-]\s*(\d+)\s*PV/.exec(lesao);
      if (pv) { const max = calc(x).pvMax; m.pv = Math.min(max, num(m.pv) + num(pv[1])); }
    }
    t.log.splice(i, 1);
    // O intervalo de 12 horas passa a contar do treino anterior.
    if (t.em === num(e.quando)) t.em = t.log.length ? num(t.log[t.log.length - 1].quando) : 0;
    x.treino = t;
    return e;
  }

  function recursos(f) {
    if (hasTraco(f, 'sem_lugar')) return 0;
    let r = num(f.recursos, 1);
    if (f.recursosOpcao === 'familia_rica') r = Math.max(r, 3);
    if (f.recursosOpcao === 'lendarios') r = Math.max(r, 4);
    if (hasTraco(f, 'rico')) r += 2;
    r += num(f.recursosMod, 0);
    return clamp(r, 0, 5);
  }

  function hasTraco(f, key) { return (f.qualidades || []).includes(key) || (f.defeitos || []).includes(key); }

  // Tudo o que a ficha calcula, num objeto só.
  function calc(f) {
    const pot = potencial(f);
    const cls = classe(f);
    const clsPot = classeDoDegrau(f);   // Potência e Proteção: o degrau, também para Treinados
    const nivel = degrau(f);
    const A = atributos(f);
    const treinado = f.origem === 'treinado';
    const origem = LD.byKey(ORIGENS, f.origem);
    const G = (k) => grau(f, k);
    const pericia = (k) => G(k);
    const equip = itensEquipados(f);

    // Proteção
    const fontesProt = [];
    const detalheProt = [];
    (f.poderes || []).forEach((p) => {
      const b = LD.byKey(PODERES, p.base);
      if (b && b.protecao && !b.sustentado && (!b.modos || (p.modo || 'protecao') === 'protecao')) {
        const v = b.protecao(num(p.grau, 1), clsPot);
        fontesProt.push(v); detalheProt.push(`${p.nome || b.nome} ${v}`);
      }
    });
    if (origem && origem.protecaoFonte) { const v = Math.round(cls * origem.protecaoFonte); fontesProt.push(v); detalheProt.push(`Fonte ${v}`); }
    equip.forEach((i) => { if (num(i.protecao) > 0) { fontesProt.push(num(i.protecao)); detalheProt.push(`${i.nome} ${num(i.protecao)}`); } });
    const tetoProt = x5(clsPot) + 5;
    const protecaoPoder = Math.min(combinarProtecoes(fontesProt), tetoProt);
    // O corpo aguenta a própria Classe: Proteção mínima = Potência da Classe (Treinados: do Ápice). Poder e armadura valem se forem maiores.
    const protecaoClasse = x5(clsPot);
    const protecao = Math.max(protecaoClasse, protecaoPoder);
    if (protecaoPoder < protecaoClasse) detalheProt.unshift(`${treinado ? 'Ápice' : 'Classe'} ${protecaoClasse}`);

    // Defesa
    const profDef = G('esquiva');
    let bonusDef = 0;
    equip.forEach((i) => { bonusDef += num(i.defesa); });
    (f.poderes || []).forEach((p) => { if (p.base === 'defesa' && p.modo === 'defesa') bonusDef += Math.ceil(num(p.grau, 1) / 2); });
    // Defesa = 10 + Esquiva + bônus. A AGI entra na Reação de Esquivar, não aqui.
    const defesa = 10 + profDef + bonusDef;

    // PV
    let pvMax = 30 + A.VIG * 5 + nivel * 3 + 3 * G('resiliencia');
    if (hasTraco(f, 'duro_de_matar')) pvMax += 5;
    if (hasTraco(f, 'fragil')) pvMax -= 5;
    pvMax += num(f.bonusPV, 0);

    // Energia: o fôlego dos poderes. Vem do Vigor (corpo) ou, para Arcanos, da Vontade.
    const energiaAttr = f.origem === 'arcano' ? 'VON' : 'VIG';
    const energiaMax = 4 + A[energiaAttr] + [MARCOS.grau5, MARCOS.grau6, MARCOS.grau7].filter((n) => nivel >= n).length + Math.floor(G(energiaAttr === 'VON' ? 'concentracao' : 'folego') / 2);
    const alinh = f.alinhamento || 'heroi';
    const recursoNome = alinh === 'vilao' ? 'Ambição' : alinh === 'anti_heroi' ? 'Rancor' : 'Determinação';
    const detMax = recursoNome === 'Determinação' ? 3 + (pot.det || 0) + num((f.bonus || {}).det) : 2 + num((f.bonus || {}).det);

    let iniciativa = A.AGI + G('percepcao');
    (f.poderes || []).forEach((p) => { const b = LD.byKey(PODERES, p.base); if (b && b.iniciativa) iniciativa += b.iniciativa(num(p.grau, 1)); });
    if (hasTraco(f, 'reflexos_gato')) iniciativa += 2;

    let deslocamento = 10 + (hasTraco(f, 'corredor') ? 5 : 0) + 2 * G('corrida');
    const peso = cargaDe(f);
    if (peso.sobre) deslocamento = Math.floor(deslocamento / 2);
    const percepcaoPassiva = 10 + A.VON + pericia('percepcao') - (hasTraco(f, 'distraido') ? 3 : 0);

    // Potência
    const potPoder = x5(clsPot);
    const temForca = temPoder(f, ['forca']);
    // Todo ataque soma a Potência do degrau. No Treinado é técnica: ele acerta onde dói.
    const potGolpe = x5(clsPot);
    const dadosForca = Math.floor(Math.max(0, Math.max(0, ...(f.poderes || []).filter((p) => p.base === 'forca').map((p) => num(p.grau, 1))) - 1) / 2);

    // Pontos
    const porNivel = treinado ? 4 : 2;
    const fe = f.feNoDestino && !(f.potencial || {}).abriuMao && pot.rolou ? FE_NO_DESTINO : 0;
    const defeitosPT = Math.min(MAX_PT_DEFEITOS, (f.defeitos || []).slice(0, MAX_DEFEITOS).reduce((s, k) => s + ((LD.byKey(DEFEITOS, k) || {}).custo || 0), 0));
    const ptTotal = 10 + pot.pt + fe + porNivel * (nivel - 1) + num((f.bonus || {}).pt) + num(f.ptTreino) + treinoDe(f).ptGanho - 2 * treinoDe(f).trocas + defeitosPT + ptDePatrulhas(f);
    const ptPericias = Object.values(f.pericias || {}).reduce((s, g) => s + custoPericia(g), 0);
    const ptEstilos = 0;
    const ptQualidades = (f.qualidades || []).reduce((s, k) => s + ((LD.byKey(QUALIDADES, k) || {}).custo || 0), 0);
    const ptOpcao = f.recursosOpcao === 'familia_rica' ? 2 : f.recursosOpcao === 'lendarios' ? 6 : 0;
    const ptGastos = ptPericias + ptEstilos + ptQualidades + ptOpcao;
    const ppTotal = pot.pp + 4 * (nivel - 1) + num((f.bonus || {}).pp) + treinoDe(f).trocas;   // Treinados: 0 na criação, +4 por degrau
    const ppGastos = (f.poderes || []).reduce((s, p) => s + custoPoder(p).total, 0);

    const profAtaque = 0;
    const profEnergetico = G('dominio');

    const c = {
      pot, protecaoPoder, protecaoClasse, classe: cls, classeDegrau: classeDoDegrau(f), rotuloClasse: rotuloClasse(f), nivel, degrau: nivel, A, protecao, tetoProt, detalheProt, defesa, profDef, bonusDef, pvMax, energiaMax, energiaAttr, detMax, recursoNome,
      resistencia: A.VIG + protecao, potPoder, potGolpe, dadosForca, iniciativa, deslocamento, percepcaoPassiva,
      reflexos: A.AGI + pericia('acrobacia'), fortitude: A.VIG + pericia('resiliencia'), mente: A.VON + pericia('concentracao'),
      esquivar: A.AGI + pericia('esquiva'), brecha: A.INT + pericia('tatica'), kitCura: `2d6+${pericia('medicina')}`, folego: (A.VIG + 1 + G('folego')) * (hasTraco(f, 'mergulhador') ? 2 : 1), bloquear: A.FOR + pericia('guarda'),
      carga: CARGA_MOCHILA, peso, sobrecarregado: peso.sobre, tetoPericia: tetoPericia(f), G, teto: TETO_ATRIBUTO, ptTotal, ptGastos, ptLivres: ptTotal - ptGastos, ptPericias, ptEstilos, ptQualidades, ptOpcao, defeitosPT, fe,
      ppTotal, ppGastos, ppLivres: ppTotal - ppGastos, grauMax: grauMaximo(f), profAtaque, profEnergetico,
      recursos: recursos(f), dinheiro: dinheiro(f), dinheiroInicial: dinheiroInicial(f), equip, pericia
    };
    c.avisos = avisos(f, c);
    return c;
  }

  // Bônus de ataque e dano de um poder, para a ficha e a calculadora.
  function ataquePoder(f, p, c) {
    c = c || calc(f);
    const b = LD.byKey(PODERES, p.base) || {};
    const attr = p.attr || (b.attrs && b.attrs[0]) || 'VON';
    const g = num(p.grau, 1);
    const profi = Math.max(c.profEnergetico, Math.ceil(g / 2));
    const preciso = (p.extras || []).includes('preciso') ? 2 : 0;
    const bonus = c.A[attr] + profi + preciso;
    const danoFixo = c.A[attr] + c.potPoder;
    return { attr, bonus, dados: `${g}d6`, danoFixo, expr: `${g}d6+${danoFixo}`, cd: 10 + g, penetrante: (p.extras || []).includes('penetrante') };
  }

  // Dano mínimo: todo golpe que acerta tira pelo menos um terço do dano rolado (arredondado para cima), mesmo contra Resistência alta.
  function danoFinal(rolado, resistencia) { return Math.max(Math.ceil(Math.max(0, rolado) / 3), rolado - num(resistencia)); }

  // Quantos d6 tem um texto ("2d6" -> 2).
  const d6 = (t) => { const m = String(t || '').match(/(\d+)d6/); return m ? +m[1] : 0; };

  // Todos os ataques da ficha: desarmado, armas em uso e poderes de ataque.
  function ataques(f, c) {
    c = c || calc(f);
    const out = [];
    const extra = (g) => Math.floor(g / 2);
    const todas = (f.inventario || []).filter((i) => i.cat === 'arma' && levando(i))
      .map((i) => Object.assign({}, LD.store ? (LD.store.get('itens', i.itemId) || {}) : {}, i));
    // Só as armas equipadas.
    todas.forEach((w) => {
      const p = LD.byKey(PERICIAS, w.pericia) || LD.byKey(PERICIAS, 'luta');
      const g = c.G(p.key);
      const attr = p.attr;
      let dados, pot;
      if (p.key === 'pontaria' || (p.key === 'arremesso' && w.dadosBase)) { dados = (d6(w.dadosBase) || 1) + extra(g); }
      else { dados = 1 + extra(g) + d6(w.dadosExtra) + c.dadosForca; }
      pot = Math.max(num(w.potencia), c.potGolpe);
      const danoFixo = c.A[attr] + pot + num(w.bonusFixo);
      const mun = w.municaoMax ? ` · ${num(w.municao)}/${num(w.municaoMax)} tiros` : '';
      out.push({ nome: w.nome, sub: `${p.nome} ${g}${mun}`, attr, bonus: c.A[attr] + g, dados: `${dados}d6`, danoFixo, expr: `${dados}d6+${danoFixo}` });
    });
    // Golpe desarmado sempre aparece. Armas Naturais somam +1d6 por Grau.
    const gL = c.G('luta');
    const nat = Math.ceil((f.poderes || []).filter((p) => p.base === 'armas_naturais').reduce((m, p) => Math.max(m, num(p.grau, 1)), 0) / 3);
    const base = 1 + extra(gL) + c.dadosForca; const fixo = c.A.FOR + c.potGolpe;
    const natP = (f.poderes || []).filter((p) => p.base === 'armas_naturais').sort((a, b) => num(b.grau) - num(a.grau))[0];
    if (natP) out.unshift({ nome: natP.nome || 'Armas Naturais', sub: `Luta ${gL} · Grau ${num(natP.grau, 1)} · crítico causa Sangramento`, attr: 'FOR', bonus: c.A.FOR + gL, dados: `${base + nat}d6`, danoFixo: fixo, expr: `${base + nat}d6+${fixo}` });
    out.unshift({ nome: 'Desarmado', sub: `Luta ${gL} · soco, chute`, attr: 'FOR', bonus: c.A.FOR + gL, dados: `${base}d6`, danoFixo: fixo, expr: `${base}d6+${fixo}` });
    // Itens de arremesso com dano (granadas, facas): rolam com Arremesso.
    (f.inventario || []).filter((i) => i.cat !== 'arma' && levando(i) && /\d+d\d+/.test(i.dano || i.dadosBase || '')).forEach((i) => {
      const g = c.G('arremesso');
      out.push({ nome: i.nome, sub: `Arremesso ${g}${i.cargasMax ? ` · ${num(i.cargas)}/${num(i.cargasMax)}` : ''}`, attr: 'AGI', bonus: c.A.AGI + g, expr: i.dano || i.dadosBase, nota: i.propriedades || '' });
    });
    // Poderes: os de dano rolam acerto e dano; os de controle mostram a CD para o alvo resistir.
    const CONTROLE = ['controle', 'controle_forte', 'controle_mental', 'ilusao', 'mente', 'controle_materia', 'telepatia', 'animais', 'necromancia', 'probabilidade', 'tempo'];
    (f.poderes || []).forEach((p) => {
      const b = LD.byKey(PODERES, p.base);
      if (!b) return;
      const linhas = [p].concat((p.variacoes || []).map((v) => Object.assign({}, p, { nome: `${p.nome || b.nome} · ${v.nome}`, grau: v.grau || p.grau, variacoes: [] })));
      linhas.forEach((q) => {
        const a = ataquePoder(f, q, c);
        if (b.tipo === 'ataque') out.push(Object.assign({ nome: q.nome || b.nome, sub: `Poder · Grau ${q.grau}${a.penetrante ? ' · Penetrante' : ''}` }, a));
        else if (CONTROLE.includes(p.base)) out.push({ nome: q.nome || b.nome, sub: `Poder · Grau ${q.grau} · sem rolagem de acerto: o alvo testa contra a CD`, attr: a.attr, bonus: a.bonus, cd: a.cd, expr: '', resiste: true });
      });
    });
    // Feitiços do grimório: dano quando o efeito ataca, CD quando o alvo resiste.
    (f.grimorio || []).forEach((ft) => {
      const x = feitico(f, ft, c); const b = LD.byKey(PODERES, ft.efeito) || {};
      const ataca = b.tipo === 'ataque';
      out.push({ nome: ft.nome || 'Feitiço', sub: `Feitiço · Grau ${x.final} · ${x.custo}`, attr: x.attr, bonus: x.bonus, cd: x.cd, expr: ataca ? `${x.final}d6+${c.A[x.attr] + c.potPoder}` : '' });
    });
    return out;
  }

  // Técnica: a máxima do personagem, ligada a um poder dele (ou ao corpo). Custa 4 de Energia, dá +2 no acerto ou Vantagem,
  // e +3d6 no dano. Na Classe 2,7 evolui para Suprema: 5 de Energia e Grau + 2, uma por cena.
  const TECNICA = { custo: 4, custoSuprema: 5, acerto: 2, dados: 3, degrauSuprema: 6 };
  // O texto aprovado fica guardado: se o jogador mudar a Técnica, ela volta a esperar a mestragem.
  function assinaturaTecnica(t) { t = t || {}; return JSON.stringify([t.nome || '', t.poder || '', t.efeito || '', t.limite || '', t.acerto || 'bonus', t.dano !== false, t.suprema || '']); }
  function golpeFisico(f, c) {
    const media = (e) => { const m = String(e || '').match(/^(\d+)d(\d+)([+-]\d+)?$/); return m ? m[1] * (+m[2] + 1) / 2 + num(m[3]) : 0; };
    return ataques(f, c).filter((a) => a.attr && a.dados && a.nota === undefined && !/^(Poder|Feitiço)/.test(a.sub || ''))
      .sort((a, b) => media(b.expr) - media(a.expr))[0];
  }
  function tecnica(f, c, comoSuprema) {
    const t = f.tecnica || {};
    if (!t.nome) return null;
    c = c || calc(f);
    const temSuprema = degrau(f) >= TECNICA.degrauSuprema;
    const sup = !!(comoSuprema && temSuprema);
    const p = (f.poderes || []).find((x) => x.id === t.poder);
    const b = p ? LD.byKey(PODERES, p.base) || {} : {};
    const g = p ? Math.min(8, num(p.grau, 1) + (sup ? 2 : 0)) : 0;
    const vantagem = t.acerto === 'vantagem';
    const mais = vantagem ? 0 : TECNICA.acerto;
    const out = { nome: t.nome, efeito: t.efeito || '', limite: t.limite || '', suprema: t.suprema || '', temSuprema, ehSuprema: sup, custo: sup ? TECNICA.custoSuprema : TECNICA.custo, vantagem,
      ligada: p ? p.nome || b.nome || 'Poder' : t.poder ? '' : 'Combate físico', semPoder: !!(t.poder && !p), aprovada: !!f.tecnicaOk && f.tecnicaOk === assinaturaTecnica(t) };
    if (out.semPoder) return out;
    if (t.dano !== false) {
      // Poder de corpo ou de movimento bate com o corpo; os outros batem com o próprio poder.
      const corpo = !p || (b.tipo !== 'ataque' && ['Corpo', 'Movimento'].includes(b.grupo));
      const a = corpo ? golpeFisico(f, c) : ataquePoder(f, Object.assign({}, p, { grau: g }), c);
      out.bonus = a.bonus + mais;
      out.expr = `${d6(a.dados) + TECNICA.dados + (corpo && sup ? 2 : 0)}d6+${a.danoFixo}`;
      out.com = corpo ? a.nome : out.ligada;
    } else if (p) { out.cd = 10 + g + mais; }
    return out;
  }

  function avisos(f, c) {
    const out = [];
    const origem = LD.byKey(ORIGENS, f.origem);
    if (!origem) out.push({ passo: 'origem', msg: 'Escolha uma Origem.' });
    if (origem && origem.rola && c.pot.pendente) out.push({ passo: 'origem', msg: 'Role o Potencial aqui no site, no passo Origem e Potencial.' });
    // Atributos
    const pts = f.atributos || {};
    const soma = ATRIBUTOS.reduce((s, a) => s + num(pts[a.key]), 0);
    if (soma !== PONTOS_DE_ATRIBUTO) out.push({ passo: 'atributos', msg: soma < PONTOS_DE_ATRIBUTO ? `Distribua os pontos de Atributo: faltam ${PONTOS_DE_ATRIBUTO - soma} de ${PONTOS_DE_ATRIBUTO}.` : `Pontos de Atributo demais: tire ${soma - PONTOS_DE_ATRIBUTO}.` });
    ATRIBUTOS.forEach((a) => { if (atributoDeCriacao(f, a.key) > TETO_CRIACAO) out.push({ passo: 'atributos', msg: `${a.nome} passa de ${TETO_CRIACAO} com o bônus da Origem: o ponto extra se perde. Mova um ponto para outro Atributo.` }); });
    if (origem && origem.bonus.escolha && (f.origemBonus || []).length < origem.bonus.escolha) out.push({ passo: 'atributos', msg: 'Escolha onde vai o +1 de Atributo da Origem.' });
    const aumPermitidos = [4, 8].filter((n) => c.nivel >= n).length;
    if ((f.aumentos || []).length > aumPermitidos) out.push({ passo: 'atributos', msg: `Aumentos de Atributo demais para a Classe (${aumPermitidos} permitidos).` });
    // Pontos
    if (c.ptLivres < 0) out.push({ passo: 'treino', msg: `Você gastou ${-c.ptLivres} PT a mais do que tem: baixe uma Perícia ou tire uma Qualidade.` });
    if (c.ppLivres < 0) out.push({ passo: 'poderes', msg: `Você gastou ${-c.ppLivres} PP a mais do que tem: baixe um Grau ou tire um poder.` });
    // Poderes
    (f.poderes || []).forEach((p) => {
      const b = LD.byKey(PODERES, p.base);
      const nm = p.nome || (b && b.nome) || 'Poder';
      if (num(p.grau) > c.grauMax) out.push({ passo: 'poderes', msg: `${nm}: Grau ${p.grau} passa do máximo (${c.grauMax}).` });
      if (f.origem === 'treinado' && b && !talentoDeApice(p)) out.push({ passo: 'poderes', msg: `${nm}: Treinados só compram Talentos de Ápice ou equipamento (Falha Removível).` });
      if (b && b.cosmico && num(p.grau) > 2) out.push({ passo: 'poderes', msg: `${nm}: Cósmico só até Grau 2 para jogadores.` });
      if (b && b.cosmico) out.push({ passo: 'poderes', msg: `${nm}: Cósmico precisa da aprovação da mestragem.`, leve: true });
      if (b && b.key === 'controle_mental') out.push({ passo: 'poderes', msg: `${nm}: Controle Mental pede um Preço narrativo.`, leve: true });
      if ((p.extras || []).includes('mistico') && !['mitico', 'arcano'].includes(f.origem)) out.push({ passo: 'poderes', msg: `${nm}: o Extra Místico é só de Míticos e Arcanos.` });
      (p.variacoes || []).forEach((v) => { if (num(v.grau) > num(p.grau)) out.push({ passo: 'poderes', msg: `${nm}: a Variação "${v.nome || '?'}" tem Grau maior que o poder.` }); });
    });
    // Perícias acima do teto
    Object.entries(f.pericias || {}).forEach(([k, g]) => {
      const p = LD.byKey(PERICIAS, k);
      if (p && num(g) > c.tetoPericia) out.push({ passo: 'treino', msg: `${p.nome} passa do grau máximo (${c.tetoPericia}).` });
    });
    if (c.ptLivres > 0) out.push({ passo: 'treino', msg: `Sobram ${c.ptLivres} PT para gastar.`, leve: true });
    if (c.ppLivres > 0) out.push({ passo: 'poderes', msg: `Sobram ${c.ppLivres} PP para gastar.`, leve: true });
    // Traços
    if ((f.defeitos || []).length > MAX_DEFEITOS) out.push({ passo: 'tracos', msg: `No máximo ${MAX_DEFEITOS} Defeitos.` });
    (f.qualidades || []).forEach((k) => { const q = LD.byKey(QUALIDADES, k); if (q && q.origem && q.origem !== f.origem) out.push({ passo: 'tracos', msg: `${q.nome} é só para ${(LD.byKey(ORIGENS, q.origem) || {}).nome}.` }); });
    // Fraquezas (Regra do Preço)
    const fr = fraquezasDe(f);
    if (!fr.length) out.push({ passo: 'tracos', msg: 'Escolha pelo menos uma Fraqueza.' });
    const grav = (x) => x.gravidade || ((LD.byKey(FRAQUEZAS, x.key) || {}).gravidade) || 'leve';
    const temGrave = fr.some((x) => grav(x) === 'grave');
    const temSeria = fr.some((x) => ['seria', 'grave'].includes(grav(x)));
    if ((Math.floor(c.classe) >= 4 || c.pot.nome === 'Supernova' || f.origem === 'visitante') && !temGrave) out.push({ passo: 'tracos', msg: 'Classe 4, Supernova e Visitantes pedem uma Fraqueza grave.' });
    else if (Math.floor(c.classe) === 3 && !temSeria) out.push({ passo: 'tracos', msg: 'Classe 3 pede uma Fraqueza séria (Regra do Preço).' });
    if (c.pot.nome === 'Incêndio' && fr.length < 2) out.push({ passo: 'tracos', msg: 'Incêndio traz uma segunda Fraqueza.' });
    if ((f.poderes || []).length > limitePoderes(f)) out.push({ passo: 'poderes', msg: `No máximo ${limitePoderes(f)} poderes (agora: ${f.poderes.length}).` });
    if (!f.arquetipo) out.push({ passo: 'conceito', msg: 'Escolha um Arquétipo.' });
    if (f.origem === 'arcano' && !f.tradicao) out.push({ passo: 'poderes', msg: 'Arcanos escolhem uma Tradição.' });
    return out;
  }

  // Feitiço do Grimório: Extras sobem o Grau (CD e Energia), Falhas descem (mínimo 1).
  function feitico(f, ft, c) {
    c = c || calc(f);
    const g = clamp(Math.floor(num(ft.grau, 1)), 1, 8);
    const final = Math.max(1, g + (ft.extras || []).length - (ft.falhas || []).length);
    const trad = LD.byKey(TRADICOES, f.tradicao) || { attr: 'INT', pericia: 'ocultismo', key: '' };
    const escola = (f.poderes || []).find((p) => p.id === ft.escolaId) || null;
    let bonus = c.A[trad.attr] + c.pericia(trad.pericia) + (ft.componente ? 2 : 0);
    if (trad.key === 'fe' && escola && ['escola_vida', 'escola_protecao'].includes(escola.base)) bonus += 2;
    const custo = trad.key === 'sangue' ? `${final * 3} PV` : `${final} Energia`;
    return { grau: g, final, cd: 10 + final * 2 + (ft.novo ? 2 : 0), bonus, custo, escola, attr: trad.attr, livre: final <= (trad.key === 'dom' ? 2 : 1) };
  }

  // Os comandos do bot que deixam a ficha de jogo igual à do site.
  function comandosBot(f) {
    const A = atributos(f);
    const c = calc(f);
    const linhas = [`!egide-atributos ${ATRIBUTOS.map((a) => `${a.key} ${A[a.key]}`).join(' ')}`];
    PERICIAS.forEach((p) => { const g = num((f.pericias || {})[p.key]); if (g) linhas.push(`!egide-pericia ${p.nome} ${g}`); });
    if (c.protecao) linhas.push(`!egide-protecao ${c.protecao}`);
    return linhas;
  }

  // Rolagens
  function d(n) { return 1 + Math.floor(Math.random() * n); }
  function rolarD20(modo) {
    const a = d(20), b = d(20);
    if (modo === 'vantagem') return { valor: Math.max(a, b), dados: [a, b] };
    if (modo === 'desvantagem') return { valor: Math.min(a, b), dados: [a, b] };
    return { valor: a, dados: [a] };
  }
  // "3d6+5" -> {total, dados}
  function rolarExpr(expr, critico) {
    const m = String(expr || '').replace(/\s/g, '').match(/^(\d+)d(\d+)([+-]\d+)?$/i);
    if (!m) return null;
    const n = +m[1], lados = +m[2], mod = m[3] ? +m[3] : 0;
    const dados = Array.from({ length: n }, () => d(lados));
    let total = dados.reduce((s, x) => s + x, 0) + mod;
    if (critico) total += n * lados;
    return { total, dados, mod, critico: !!critico };
  }

  LD.ATRIBUTOS = ATRIBUTOS; LD.ESCALA_ATRIBUTO = ESCALA_ATRIBUTO; LD.ESCALA_CLASSE = ESCALA_CLASSE; LD.ESCALA_HUMANA = ESCALA_HUMANA; LD.PONTOS_DE_ATRIBUTO = PONTOS_DE_ATRIBUTO; LD.TETO_CRIACAO = TETO_CRIACAO; LD.TETO_ATRIBUTO = TETO_ATRIBUTO;
  LD.PERICIAS = PERICIAS; LD.GRAUS_PERICIA = GRAUS_PERICIA; LD.CUSTO_PERICIA = CUSTO_PERICIA;
  LD.FAIXAS = FAIXAS; LD.FE_NO_DESTINO = FE_NO_DESTINO; LD.ORIGENS = ORIGENS; LD.ARQUETIPOS = ARQUETIPOS;
  LD.FRAQUEZAS = FRAQUEZAS; LD.PERICIAS_ANTIGAS = PERICIAS_ANTIGAS; LD.CARGA_MOCHILA = CARGA_MOCHILA; LD.GRAVIDADES = GRAVIDADES; LD.QUALIDADES = QUALIDADES; LD.DEFEITOS = DEFEITOS;
  LD.MAX_DEFEITOS = MAX_DEFEITOS; LD.MAX_PT_DEFEITOS = MAX_PT_DEFEITOS;
  LD.ESTILOS_PODER = ESTILOS_PODER; LD.GRAUS = GRAUS; LD.PODERES = PODERES; LD.GRUPOS_PODER = GRUPOS_PODER;
  LD.EXTRAS = EXTRAS; LD.FALHAS = FALHAS; LD.TRADICOES = TRADICOES; LD.PRECOS_MAGIA = PRECOS_MAGIA;
  LD.CONDICOES = CONDICOES; LD.RECURSOS = RECURSOS; LD.CDS = CDS; LD.FADIGA = FADIGA; LD.KITS = KITS; LD.KITS_PADRAO = KITS_PADRAO;
  LD.INTENSIDADES = INTENSIDADES; LD.LUGARES_TREINO = LUGARES_TREINO; LD.OBSERVATORIO_LOCAIS = OBSERVATORIO_LOCAIS; LD.OBS_MIN_CHARS = OBS_MIN_CHARS; LD.TREINO_CENA_MIN = TREINO_CENA_MIN;
  LD.DEGRAUS_CLASSE = DEGRAUS_CLASSE;
  LD.DINHEIRO_PARTIDA = DINHEIRO_PARTIDA; LD.SALARIOS = SALARIOS;
  LD.DEGRAUS_CLASSE = DEGRAUS_CLASSE; LD.MARCOS = MARCOS; LD.TALENTOS_APICE = TALENTOS_APICE;
  LD.MORADIAS_TIPOS = MORADIAS_TIPOS;
  LD.REPUTACAO = REPUTACAO; LD.REP_GOVERNO = REP_GOVERNO; LD.REP_KAEL = REP_KAEL; LD.REP_FICHA = REP_FICHA; LD.VINCULOS = VINCULOS;
  LD.rules = { levando, equipar, pesoItem, pesoBase, cargaDe, kg, naMochila, SOBRECARGA, boostSemanal, ganhoSemanal, semanasDeSalario, pagarSalario, tirarDoObservatorio, campanhaDe, reputacaoDe, ptDePatrulhas, custoPericia, atributoDeCriacao, ajustarRegrasV3, limitePoderes, moradiaDe, aluguelDe, ultimoDomingo, domingosPendentes, salarioDe, fraquezasDe, marcasPericias, degrau, classeDoDegrau, rotuloClasse, areasTreino, treinoDe, podeTreinar, bonusTreino, aplicarTreino, revogarTreino, tetoPTTreino, obsProgresso, obsConsertado, obsLocal, limiteArsenalObs, tetoPTTreinoAcumulado, ptTreinoUsado, valeTreino: vale, dinheiro, dinheiroInicial, fmtUS, EVENTO, eventoAtivo, precoLoja, semanaAtual, fmtClasse, slug, clamp, num, faixaDe, resultadoAjustado, potencial, classe, atributos, grauMaximo, custoPoder, calc, tetoAtributo, escalaAtributo, ataquePoder, ataques, grau, tetoPericia, comandosBot, feitico, rolarD20, rolarExpr, tecnica, assinaturaTecnica, TECNICA, danoFinal, recursos, hasTraco, combinarProtecoes };
})();
