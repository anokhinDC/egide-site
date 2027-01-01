/*
 * Égide · Fichas
 * Lista, criação passo a passo (com orçamento de PT, PP e Atributos ao lado), ficha de jogo,
 * inventário e história.
 */
(function () {
  // Imagem por link só de sites conhecidos (a mesma lista do Content-Security-Policy do index.html):
  // um link de site desconhecido pode ser um "image logger" que pega o IP de quem abre a ficha.
  const HOSTS_IMAGEM = ['cdn.discordapp.com', 'media.discordapp.net', 'images-ext-1.discordapp.net', 'images-ext-2.discordapp.net', 'i.imgur.com', 'i.ibb.co', 'i.pinimg.com', '*.googleusercontent.com', 'upload.wikimedia.org', 'media.tenor.com', '*.giphy.com', 'cdn.donmai.us', 'wimg.rule34.xxx', '*.rule34.xxx', 'pbs.twimg.com', 'i.redd.it', 'preview.redd.it', 'static.wikia.nocookie.net', 'files.catbox.moe'];
  const AVISO_LINK = 'Use imagem enviada do computador ou link do Discord, Imgur, Pinterest, Tenor, Giphy, Reddit, Twitter ou Wikimedia.';
  function linkDeImagemOk(v) {
    try {
      const u = new URL(v);
      if (u.protocol !== 'https:') return false;
      return HOSTS_IMAGEM.some((h) => h.startsWith('*.') ? u.host.endsWith(h.slice(1)) : u.host === h);
    } catch (e) { return false; }
  }

  const LD = window.LD;
  const { keep, esc, sinal, field, input, textarea, select, checkbox, stepper, bindSteppers, pips, classeTag } = LD.ui;
  const R = LD.rules;
  const num = R.num;

  const PASSOS = [
    { key: 'conceito', nome: 'Conceito' },
    { key: 'origem', nome: 'Origem e Potencial' },
    { key: 'atributos', nome: 'Atributos' },
    { key: 'poderes', nome: 'Poderes' },
    { key: 'treino', nome: 'Perícias' },
    { key: 'tracos', nome: 'Traços e Fraquezas' },
    { key: 'civil', nome: 'Vida civil' }
  ];
  const MORADIAS = ['Bairro Jardim, Lúmen', 'Avenida das Nações, Lúmen', 'Vila Esperança, Lúmen', 'Morro do Sino, Vésper', 'Distrito Velho, Vésper', 'O Observatório'];

  const st = { filtro: 'minhas', busca: '', aba: {}, passo: {}, modo: 'normal', cd: '', alvoDef: '' };

  /* ---------- Modelo ---------- */
  function normalizar(f) {
    const d = {
      nome: '', codinome: '', conceito: '', simbolo: '', retrato: '', alinhamento: 'heroi', nivel: 1,
      origem: '', origem2: '', origemBonus: [], aumentos: [], atributos: {}, potencial: { resultado: '', rolagens: 1 }, feNoDestino: true,
      arquetipo: '', arquetipoProprio: { nome: '', habilidade: '' }, estiloPoder: '', assinatura2: '', tradicao: '',
      poderes: [], tecnica: { nome: '', poder: '', efeito: '', limite: '', acerto: 'bonus', dano: true, suprema: '' }, grimorio: [], pericias: {}, estilos: {}, qualidades: [], defeitos: [], fraquezas: [],
      recursos: 1, recursosOpcao: '', creditos: 0, gastoTotal: 0, salario: 0, semanaSalario: '', extrato: [], inicialFixo: null, vidaCivil: { emprego: '', mora: '', identidadeSecreta: true, quemSabe: '' },
      perda: '', historia: '', aparencia: '', notas: '', inventario: [], kits: null, novaEgide: false,
      medidores: null, compras: [], campanha: { reputacao: 0, patrulhas: 0, vinculos: [], contatos: [], pistas: [], consequencias: [], missoes: [] }, bonus: { pt: 0, pp: 0, det: 0 }, ptTreino: 0, ascensao: 0, bonusPV: 0, aprovada: false
    };
    Object.keys(d).forEach((k) => { if (f[k] === undefined || f[k] === null) f[k] = JSON.parse(JSON.stringify(d[k])); });
    f.vidaCivil = Object.assign({}, d.vidaCivil, f.vidaCivil);
    f.bonus = Object.assign({ pt: 0, pp: 0, det: 0 }, f.bonus);
    f.potencial = Object.assign({ resultado: '', rolagens: 1 }, f.potencial);
    f.campanha = Object.assign({ reputacao: 0, patrulhas: 0, vinculos: [], contatos: [], pistas: [], consequencias: [], missoes: [] }, f.campanha);
    f.nsfw = Object.assign({ galeria: [], respostas: {}, marcas: {}, atributos: {}, qualidades: [], fracos: [], detalhes: {}, bonusPS: 0 }, f.nsfw);
    if (f.adulto && (f.adulto.fetiches || f.adulto.limites)) { f.nsfw.respostas.fetiches = f.nsfw.respostas.fetiches || f.adulto.fetiches || ''; f.nsfw.respostas.limites = f.nsfw.respostas.limites || f.adulto.limites || ''; delete f.adulto; }
    if (R.hasTraco(f, 'sem_lugar') && f.recursosOpcao === 'familia_rica') f.recursosOpcao = '';
    Object.entries(LD.PERICIAS_ANTIGAS).forEach(([velha, nova]) => { if (f.pericias[velha] != null) { f.pericias[nova] = Math.max(num(f.pericias[nova]), num(f.pericias[velha])); delete f.pericias[velha]; } });
    if (!f.regras_v3) { R.ajustarRegrasV3(f); f.regras_v3 = true; }
    // A Nova Égide passou a ser marcada só pela mestragem: as fichas antigas começam fora.
    if (!f.novaEgide_v2) { f.novaEgide = false; f.novaEgide_v2 = true; }
    R.tirarDoObservatorio(f);
    f.fraquezas = f.fraquezas.filter((w) => !LD.FRAQUEZAS.some((x) => x.origem && x.key === w.key));
    // Armas de fogo antigas ganham o pente cheio de munição letal.
    f.inventario.forEach((it) => { const cap = LD.MUNICAO && LD.MUNICAO[it.itemId]; if (cap && it.municaoMax == null) { it.municao = cap; it.municaoMax = cap; it.municaoTipo = 'letal'; } });
    if (!f.kits) f.kits = Object.fromEntries(LD.KITS.map((k) => [k.key, { atual: LD.KITS_PADRAO[k.key], max: LD.KITS_PADRAO[k.key] }]));
    const c = R.calc(f);
    if (f.kits.pulso && !f.kits.energia) { f.kits.energia = f.kits.pulso; delete f.kits.pulso; }
    if (!f.kits.energia) f.kits.energia = { atual: 0, max: 0 };
    if (!f.medidores) f.medidores = { pv: c.pvMax, energia: c.energiaMax, det: c.detMax, fadiga: 0, sussurro: 0, condicoes: [] };
    if (f.medidores.energia === undefined) f.medidores.energia = f.medidores.pulso !== undefined ? f.medidores.pulso : c.energiaMax;
    const m = f.medidores;
    m.condicoes = m.condicoes || [];
    // Antes da aprovação a ficha está sendo montada: PV, Energia e Determinação ficam sempre cheios.
    if (!f.aprovada) { m.pv = c.pvMax; m.energia = c.energiaMax; m.det = c.detMax; }
    m.pv = R.clamp(num(m.pv, c.pvMax), -c.pvMax, c.pvMax);
    m.energia = R.clamp(num(m.energia, c.energiaMax), 0, c.energiaMax);
    m.det = R.clamp(num(m.det, c.detMax), 0, Math.max(5, c.detMax));
    return f;
  }
  const clone = (x) => JSON.parse(JSON.stringify(x));
  function ficha(id) { const f = LD.store.get('personagens', id); return f ? normalizar(clone(f)) : null; }
  function mudar(id, fn, opts) {
    const f = ficha(id);
    if (!f) return Promise.resolve();
    const saldo = (x) => { const c = R.calc(x); return { PT: c.ptLivres, PP: c.ppLivres, Atributos: LD.PONTOS_DE_ATRIBUTO - LD.ATRIBUTOS.reduce((s, a) => s + num((x.atributos || {})[a.key]), 0) }; };
    // A Rolagem de Potencial não passa pelo saldo: o dado pode dar menos PT/PP do que a pessoa já gastou.
    const antes = (LD.store.isMaster() || (opts && opts.semSaldo)) ? null : saldo(JSON.parse(JSON.stringify(f)));
    fn(f);
    if (antes) {
      const depois = saldo(f);
      const estourou = Object.keys(depois).find((k) => depois[k] < 0 && depois[k] < antes[k]);
      if (estourou) {
        LD.ui.toast(`Sem ${estourou} suficientes: sobram ${Math.max(0, antes[estourou])}.`, 'erro');
        if (LD.app && LD.app.render) LD.app.render();
        return Promise.resolve();
      }
    }
    R.tirarDoObservatorio(f);
    return LD.store.save('personagens', f);
  }
  // Apagar: a dona da ficha ou a mestragem, aprovada ou não.
  function podeApagar(f) { return LD.store.isMaster() || LD.store.state.local || (f.ownerId && f.ownerId === LD.store.uid()); }
  function apagarFicha(f, depois) {
    if (!LD.ui.confirmar(`Apagar a ficha de ${titulo(f)}? Tudo some: poderes, inventário, dinheiro, treino e campanha. Não tem volta.`)) return;
    LD.store.remove('personagens', f.id).then(() => { LD.ui.toast(`${titulo(f)} foi apagada.`); if (depois) depois(); })
      .catch(() => LD.ui.toast('Não consegui apagar. Confira se você é a dona da ficha.', 'erro'));
  }
  function podeEditar(f) { return LD.store.canEdit('personagens', LD.store.get('personagens', f.id)); }
  // Registros antigos da Narradora aparecem só como "Narrador".
  function quemMostra(q) { return /Narradora \(Claude\)/.test(q || '') ? 'Narrador' : q; }
  function travado(f) { return f.aprovada && !LD.store.isMaster(); }
  const titulo = (f) => String(f.codinome || f.nome || 'Herói sem nome').trim() || 'Herói sem nome';
  // Busca sem acento e sem diferença de maiúsculas.
  const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  function novaFicha() {
    const f = normalizar({ nome: '', codinome: '' });
    f.medidores = null;
    LD.store.save('personagens', normalizar(f)).then((s) => {
      st.aba[s.id] = 'construcao'; st.passo[s.id] = 'conceito';
      location.hash = '#/ficha/' + s.id;
    });
  }

  /* =====================================================================
   * Lista
   * ===================================================================== */
  function renderLista(main) {
    const todos = LD.store.list('personagens').map((x) => normalizar(clone(x)));
    // Fichas da regra antiga: a mestragem grava o ajuste (Atributos até 3 com a Origem, Perícias com custo novo).
    if (LD.store.isMaster()) LD.store.list('personagens').filter((x) => !x.regras_v3 || !x.novaEgide_v2).forEach((x) => { LD.store.acao('Automático: ficha convertida para as regras novas (ao abrir a lista de Fichas)'); LD.store.save('personagens', normalizar(clone(x))); });
    const meu = LD.store.uid();
    // Salário cai sozinho: quem pode editar a ficha grava o depósito das semanas que faltam.
    LD.store.list('personagens').filter((x) => (LD.store.isMaster() || x.ownerId === meu) && R.semanasDeSalario(x))
      .forEach((x) => { const y = clone(x); R.pagarSalario(y); LD.store.acao('Automático: salário das semanas em atraso'); LD.store.save('personagens', y); });
    // Arquivadas: fichas sem nenhuma atividade (PV, treino, edição) há mais de 7 dias.
    // Voltam sozinhas para "Todas" quando alguém mexe nelas ou treina.
    const ativas = todos.filter((x) => !arquivada(x));
    const arquivadas = todos.filter(arquivada);
    const base = LD.store.state.local ? todos
      : st.filtro === 'minhas' ? todos.filter((x) => x.ownerId === meu)
      : st.filtro === 'arquivadas' ? arquivadas : ativas;
    const lista = base
      .sort((a, b) => titulo(a).localeCompare(titulo(b), 'pt-BR', { sensitivity: 'base', numeric: true }));
    const filtrar = () => {
      const q = semAcento(st.busca);
      return q ? lista.filter((x) => semAcento([x.codinome, x.nome, x.jogador].join(' ')).includes(q)) : lista;
    };
    const grade = () => {
      const vis = filtrar();
      if (!lista.length && st.filtro === 'arquivadas') return '<div class="empty">Nenhuma ficha arquivada: todas tiveram atividade nos últimos 7 dias.</div>';
      if (!lista.length && st.filtro === 'todas') return '<div class="empty">Nenhuma ficha com atividade nos últimos 7 dias. Veja em Arquivadas.</div>';
      if (!lista.length) return `<div class="empty">Nenhum herói ainda.<br><button class="btn" data-novo style="margin-top:14px">Criar o primeiro</button></div>`;
      return vis.length ? `<div class="grid cards">${vis.map(cardFicha).join('')}</div>` : `<div class="empty">Nenhum herói com “${esc(st.busca)}”.</div>`;
    };
    main.innerHTML = `
      <div class="page-head">
        <div>
          <div class="eyebrow">Os heróis de Aldória</div>
          <h1>Fichas</h1>
        </div>
        <button class="btn-primary" data-novo>＋ Novo herói</button>
      </div>
      <div class="fichas-filtros">
        ${LD.store.state.local ? '' : `<div class="chips">
          <button class="chip ${st.filtro === 'minhas' ? 'on' : ''}" data-f="minhas">Minhas</button>
          <button class="chip ${st.filtro === 'todas' ? 'on' : ''}" data-f="todas">Todas · ${ativas.length}</button>
          <button class="chip ${st.filtro === 'arquivadas' ? 'on' : ''}" data-f="arquivadas" title="Sem PV, treino ou edição há mais de 7 dias">Arquivadas · ${arquivadas.length}</button></div>`}
        <input type="search" class="busca-fichas" data-busca placeholder="🔍 Buscar por nome, codinome ou jogador" value="${esc(st.busca || '')}" aria-label="Buscar personagem">
      </div>
      <div data-grade>${grade()}</div>`;
    const ligarGrade = () => {
      main.querySelectorAll('[data-novo]').forEach((b) => b.addEventListener('click', novaFicha));
      main.querySelectorAll('[data-abrir]').forEach((b) => b.addEventListener('click', () => { location.hash = '#/ficha/' + b.dataset.abrir; }));
      main.querySelectorAll('[data-apagar-lista]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        const fx = ficha(b.dataset.apagarLista); if (fx) apagarFicha(fx, () => renderLista(main));
      }));
    };
    main.querySelector('[data-busca]').addEventListener('input', (e) => {
      st.busca = e.target.value;
      main.querySelector('[data-grade]').innerHTML = grade();
      ligarGrade();
    });
    ligarGrade();
    main.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { st.filtro = b.dataset.f; renderLista(main); }));
  }

  const SETE_DIAS = 7 * 24 * 60 * 60 * 1000;
  function atividade(f) { return Math.max(Number(f.ativoEm) || 0, Number((f.treino || {}).em) || 0); }
  function arquivada(f) { return Date.now() - atividade(f) > SETE_DIAS; }

  function cardFicha(f) {
    const c = R.calc(f);
    const o = LD.byKey(LD.ORIGENS, f.origem);
    const pend = c.avisos.filter((a) => !a.leve).length;
    return `<article class="card hero-card" data-abrir="${esc(f.id)}" tabindex="0">
      <div class="hc-band"></div>
      <div class="hc-top">
        <div class="hc-sym">${f.retrato ? `<img src="${esc(f.retrato)}" alt="">` : esc(f.simbolo || (titulo(f)[0] || '?'))}</div>
        <div>
          <div class="card-title">${esc(titulo(f))}</div>
          <div class="muted small">${esc(o ? o.nome : 'Sem Origem')} · ${esc(c.rotuloClasse)}</div>
        </div>
      </div>
      <div class="card-foot">
        ${classeTag(c.classe)}
        ${num(f.boosts) ? `<span class="tag gold" title="O dono deu ${num(f.boosts)} boost(s) no servidor">${'💎'.repeat(Math.min(2, num(f.boosts)))} Booster</span>` : ''}
        ${f.aprovada ? '<span class="tag ok">✓ Aprovada</span>' : pend ? `<span class="tag warn">Falta ${pend}</span>` : '<span class="tag gold">Pronta</span>'}
        ${LD.store.isMaster() && tecnicaPendente(f) ? '<span class="tag warn" title="Falta aprovar a Técnica">Técnica nova</span>' : ''}
        ${podeApagar(f) ? `<button class="btn sm plain danger hc-del" data-apagar-lista="${esc(f.id)}" title="Apagar ficha">🗑</button>` : ''}
      </div>
    </article>`;
  }

  // Aprovar: congela o dinheiro inicial, enche os medidores e começa a contar o aluguel.
  function aprovar(x) {
    const c = R.calc(x);
    x.inicialFixo = R.dinheiroInicial(x); x.aprovada = true;
    x.medidores = Object.assign(x.medidores || {}, { pv: c.pvMax, energia: c.energiaMax, det: c.detMax });
    x.aluguelAte = R.ultimoDomingo();
  }
  // Cobra os domingos de aluguel que passaram (uma vez por domingo).
  function cobrarAluguel(f) {
    if (!f.aprovada) return;
    const pend = R.domingosPendentes(f.aluguelAte || R.ultimoDomingo(), new Date());
    if (!pend.length) return;
    mudar(f.id, (x) => {
      const valor = R.aluguelDe(x);
      const nome = (R.moradiaDe(x) || {}).nome || 'Moradia';
      R.domingosPendentes(x.aluguelAte || R.ultimoDomingo(), new Date()).forEach((dom) => {
        if (valor > 0) {
          x.gastoTotal = num(x.gastoTotal) + valor;
          x.extrato = (x.extrato || []).concat({ quando: new Date(dom + 'T12:00:00').getTime(), valor: -valor, motivo: `Aluguel · ${nome}` }).slice(-80);
        }
        x.aluguelAte = dom;
      });
    });
  }

  /* =====================================================================
   * Ficha
   * ===================================================================== */
  function renderFicha(main, id) {
    LD.store.need('alteracoes');
    const f = ficha(id);
    if (!f) { main.innerHTML = '<div class="empty">Ficha não encontrada. <a href="#/fichas">Voltar</a></div>'; return; }
    const c = R.calc(f);
    const editar = podeEditar(f);
    const ultAlt = (LD.store.list('alteracoes') || []).filter((a) => a.fichaId === f.id).sort((a, b) => b.quando - a.quando)[0];
    st.ultAlt = ultAlt ? `Última mudança: ${quemMostra(ultAlt.quem)}, ${new Date(ultAlt.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} (${ultAlt.mudancas.slice(0, 2).join('; ')})` : '';
    if (editar && !st.aluguelVisto) { st.aluguelVisto = {}; }
    if (editar && f.aprovada && !st.aluguelVisto[id]) { st.aluguelVisto[id] = true; cobrarAluguel(f); }
    if (editar && R.semanasDeSalario(f)) { const y = clone(LD.store.get('personagens', id) || f); if (R.pagarSalario(y)) { LD.store.acao('Automático: salário das semanas em atraso'); LD.store.save('personagens', y); } }
    if (!st.aba[id]) st.aba[id] = c.avisos.some((a) => !a.leve) && editar && !f.aprovada ? 'construcao' : 'jogar';
    const aba = st.aba[id];
    const o = LD.byKey(LD.ORIGENS, f.origem);
    const arq = LD.byKey(LD.ARQUETIPOS, f.arquetipo);

    main.innerHTML = `
      <a href="#/fichas" class="back">← Fichas</a>
      <header class="char-head">
        <div class="portrait">${f.retrato ? `<img src="${esc(f.retrato)}" alt="">` : `<span class="initial">${esc(f.simbolo || (titulo(f)[0] || '?'))}</span>`}
          <div class="lvl">${f.origem === 'treinado' ? 'Ápice' : 'Classe'} <b>${R.fmtClasse(c.classeDegrau)}</b></div></div>
        <div class="ch-main">
          <div class="eyebrow">${esc(o ? o.nome : 'Sem Origem')}${arq ? ' · ' + esc(f.arquetipo === 'proprio' ? f.arquetipoProprio.nome || 'Arquétipo próprio' : arq.nome) : ''}</div>
          <h1>${esc(titulo(f))}</h1>
          <div class="ch-sub">${esc([f.codinome && f.nome ? f.nome : '', f.conceito || ''].filter(Boolean).join(' · '))}</div>
          ${(() => { const pv = f.medidores.pv, pct = Math.max(0, Math.min(100, pv / c.pvMax * 100)); const [est, cl] = estadoSaude(pv, c.pvMax); return `
          <div class="hp-head" title="${est}"><span class="hp-l">PV</span><div class="bar hp ${pct <= 25 ? 'low' : pct <= 50 ? 'mid' : ''}"><i style="width:${pct}%"></i></div><b>${pv}<small>/${c.pvMax}</small></b><span class="tag ${cl}">${est}</span></div>`; })()}
          <div class="card-meta" style="margin-top:14px">
            ${c.pot.rolou || ['treinado', 'engenhoso'].includes(f.origem) ? `<span class="tag gold">${esc(c.pot.emoji || '◆')} ${esc(c.pot.nome)}</span>` : '<span class="tag warn">Potencial pendente</span>'}
            <span class="tag classe c${Math.floor(c.classeDegrau)}">Degrau ${c.degrau} de 10</span>
            ${num(f.boosts) ? `<span class="tag gold" title="O dono deu ${num(f.boosts)} boost(s) no servidor">${'💎'.repeat(Math.min(2, num(f.boosts)))} Booster</span>` : ''}
            ${f.aprovada ? '<span class="tag ok">✓ Aprovada</span>' : ''}
          </div>
          <div class="ch-actions">
            <button class="btn" data-bot>Comandos do bot</button>
            ${LD.store.isMaster() ? `<button class="btn" data-aprovar>${f.aprovada ? 'Tirar aprovação' : 'Aprovar ficha'}</button>` : ''}
            ${editar ? '<button class="btn plain" data-dup>Duplicar</button>' : ''}
            ${podeApagar(f) ? '<button class="btn plain danger" data-apagar>🗑 Apagar ficha</button>' : ''}
          </div>
        </div>
      </header>
      <nav class="tabs">
        ${[['jogar', 'Jogar'], ['construcao', 'Construção'], ['treino', 'Treino'], ['inventario', 'Inventário'], ['historia', 'História'], ['campanha', 'Campanha'], ['nsfw', 'NSFW'], ['alteracoes', 'Alterações']].map(([k, n]) =>
          `<button class="${aba === k ? 'on' : ''}" data-aba="${k}">${n}${k === 'construcao' && c.avisos.filter((a) => !a.leve).length ? ` <sup class="badge">${c.avisos.filter((a) => !a.leve).length}</sup>` : ''}</button>`).join('')}
      </nav>
      <section data-corpo></section>`;

    const corpo = main.querySelector('[data-corpo]');
    if (aba === 'jogar') renderJogar(corpo, f, c, editar);
    else if (aba === 'construcao') renderConstrucao(corpo, f, c, editar);
    else if (aba === 'treino') renderTreino(corpo, f, c);
    else if (aba === 'inventario') renderInventario(corpo, f, c, editar);
    else if (aba === 'alteracoes') renderAlteracoes(corpo, f);
    else if (aba === 'nsfw') renderNsfw(corpo, f, editar);
    else if (aba === 'campanha') renderCampanha(corpo, f, c);
    else renderHistoria(corpo, f, c, editar);

    main.querySelectorAll('[data-aba]').forEach((b) => b.addEventListener('click', () => { st.aba[id] = b.dataset.aba; renderFicha(main, id); }));
    const irC = main.querySelector('[data-ir-construcao]'); if (irC) irC.addEventListener('click', () => { st.aba[id] = 'construcao'; renderFicha(main, id); });
    main.querySelector('[data-bot]').addEventListener('click', () => abrirComandos(f));
    const ap = main.querySelector('[data-aprovar]');
    if (ap) ap.addEventListener('click', () => mudar(id, (x) => {
      if (!x.aprovada) { aprovar(x); } else { x.aprovada = false; }
    }));
    const dup = main.querySelector('[data-dup]');
    if (dup) dup.addEventListener('click', () => {
      const novo = clone(f); delete novo.id; delete novo.ownerId; delete novo.ownerName; novo.aprovada = false; novo.codinome = (novo.codinome || novo.nome) + ' (cópia)';
      if (!LD.store.isMaster()) Object.assign(novo, { nivel: 1, bonus: { pt: 0, pp: 0, det: 0 }, ptTreino: 0, ascensao: 0, bonusPV: 0, treino: {}, creditos: 0, gastoTotal: 0, salario: 0, semanaSalario: '', extrato: [], inicialFixo: null, potencial: { resultado: '', rolagens: 1 }, feNoDestino: true });
      LD.store.save('personagens', novo).then((s) => { location.hash = '#/ficha/' + s.id; });
    });
    const apg = main.querySelector('[data-apagar]');
    if (apg) apg.addEventListener('click', () => {
      apagarFicha(f, () => { location.hash = '#/fichas'; });
    });
  }

  function abrirComandos(f) {
    const linhas = R.comandosBot(f);
    LD.ui.openDrawer({
      eyebrow: 'Discord', title: 'Comandos do bot',
      body: `<p class="paper-2">Depois de <code>!egide-ficha-criar ${esc(titulo(f))}</code>, cole estes comandos no canal do bot, um por mensagem. Eles deixam a ficha de jogo do Discord com os mesmos números do site.</p>
        <pre class="code" data-cmd>${esc(linhas.join('\n'))}</pre>
        <p class="muted small">PT e PP extras (Traços, treino, bônus) a mestragem acerta com <code>!egide-bonus</code>.</p>`,
      foot: '<button class="btn-primary" data-copiar>Copiar tudo</button>',
      onMount: (el) => el.querySelector('[data-copiar]').addEventListener('click', () => LD.ui.copiar(linhas.join('\n')))
    });
  }

  /* ---------- Marcas de Traços e Fraquezas nas Perícias ---------- */
  function marcaTag(lista) {
    if (!lista || !lista.length) return '';
    const rot = { des: 'Desv.', van: 'Vant.', menos2: '−2', nota: '!' };
    return lista.map((m) => ` <span class="tag mk mk-${m.tipo}" title="${esc(m.txt)}">${rot[m.tipo]}</span>`).join('');
  }

  /* ---------- Penalidades das rolagens ---------- */
  function penalidade(f, tipo, attr) {
    const m = f.medidores;
    let p = 0; const motivos = [];
    if (m.fadiga >= 2) { p -= 2; motivos.push('Fadiga'); } else if (m.fadiga === 1 && tipo === 'pericia') { p -= 2; motivos.push('Cansado'); }
    let sus = m.sussurro;
    if (R.hasTraco(f, 'vontade_ferro')) sus = Math.max(0, sus - 1);
    if (sus > 0) { p -= sus; motivos.push('Sussurro'); }
    // Acima de 25 kg: −2 em todo teste de AGI (os ataques não passam o atributo, então não mudam).
    if (attr === 'AGI' && R.cargaDe(f).sobre) { p += R.SOBRECARGA.agi; motivos.push('Sobrecarregado'); }
    return { p, motivos };
  }
  function rolar(f, rotulo, bonus, tipo, extraCd, attr) {
    const pen = penalidade(f, tipo, attr);
    const cd = extraCd === false ? null : extraCd != null ? extraCd : st.cd ? Number(st.cd) : null;
    return LD.ui.rolarTeste(`${titulo(f)} · ${rotulo}${pen.motivos.length ? ` (${pen.motivos.join(', ')})` : ''}`, bonus + pen.p, { modo: st.modo, cd });
  }

  /* =====================================================================
   * Jogar
   * ===================================================================== */
  function estadoSaude(pv, max) {
    if (pv <= 0) return ['Nocauteado', 'bad'];
    if (pv <= max / 4) return ['Por um Fio', 'bad'];
    if (pv <= max / 2) return ['Ferido', 'warn'];
    return ['Inteiro', 'ok'];
  }

  function renderJogar(el, f, c, editar) {
    const marcas = R.marcasPericias(f);
    const fraqs = R.fraquezasDe(f);
    const fraqJogo = fraqs.length ? `<details class="more" ${keep('fraq-' + f.id)}><summary>Fraquezas (${fraqs.length})</summary><ul class="small fraq-jogo">${fraqs.map((w) => `<li><b>${esc(w.nome)}</b>${w.fixa ? ' <span class="tag">Origem</span>' : ''}: ${esc(((w.key && LD.byKey(LD.FRAQUEZAS, w.key)) || w).efeito || '')}</li>`).join('')}</ul></details>` : '';
    const m = f.medidores;
    const [estado, cls] = estadoSaude(m.pv, c.pvMax);
    const pct = Math.max(0, Math.min(100, m.pv / c.pvMax * 100));
    const ataques = R.ataques(f, c);
    const treinadas = LD.PERICIAS.filter((p) => num(f.pericias[p.key]));
    const outras = LD.PERICIAS.filter((p) => !num(f.pericias[p.key]));
    const kits = LD.KITS.filter((k) => (f.kits[k.key] || {}).max);

    el.innerHTML = `
      ${!f.aprovada && c.avisos.some((a) => !a.leve) ? `<div class="falta"><b>Ficha incompleta:</b> falta${c.avisos.filter((a) => !a.leve).length > 1 ? 'm' : ''} ${c.avisos.filter((a) => !a.leve).length}. <button class="link" data-ir-construcao>Ver o que falta →</button></div>` : ''}
      ${st.ultAlt ? `<div class="muted tiny" style="margin:0 0 6px">${esc(st.ultAlt)}</div>` : ''}
      <div class="play-top">
        <div class="meter">
          <div class="meter-h"><span class="caps">Vida (PV)</span><span class="tag ${cls}">${estado}</span></div>
          <div class="v">${m.pv}<small> / ${c.pvMax}</small></div>
          <div class="bar hp ${pct <= 25 ? 'low' : pct <= 50 ? 'mid' : ''}"><i style="width:${pct}%"></i></div>
          ${editar ? `<div class="meter-c"><input type="number" data-qtd="pv" value="5" min="1" aria-label="Quanto">
            <button class="btn hit" data-pv="-1">Dano</button><button class="btn heal" data-pv="1">Curar</button><button class="btn plain" data-folego title="Ação Rápida, uma vez por combate">Segundo Fôlego +${c.A.VIG + c.degrau + 2 * c.G('vitalidade')}</button></div>` : ''}
        </div>
        <div class="meter">
          <div class="meter-h"><span class="caps">Energia</span><span class="muted tiny">vem do ${c.energiaAttr === 'VON' ? 'Vontade' : 'Vigor'}</span></div>
          <div class="v">${m.energia}<small> / ${c.energiaMax}</small></div>
          ${editar ? `<div class="meter-c">${stepper('energia', m.energia, 0, c.energiaMax)}</div>` : pips(c.energiaMax, m.energia)}
        </div>
        <div class="meter">
          <div class="meter-h"><span class="caps">${esc(c.recursoNome)}</span></div>
          <div class="v">${m.det}<small> / ${c.detMax}</small></div>
          ${editar ? `<div class="meter-c">${stepper('det', m.det, 0, 5)}</div>` : pips(Math.max(c.detMax, m.det), m.det, 'gold')}
        </div>
        <div class="meter fadiga-m ${m.fadiga ? 'on' : ''}">
          <div class="meter-h"><span class="caps">Fadiga</span><span class="tag ${m.fadiga >= 2 ? 'bad' : m.fadiga ? 'warn' : ''}">${esc((LD.FADIGA[Math.min(m.fadiga, LD.FADIGA.length - 1)] || '').split(' (')[0])}</span></div>
          <div class="v">${m.fadiga}<small> / 3</small></div>
          <small class="muted">${m.fadiga ? esc(((LD.FADIGA[Math.min(m.fadiga, LD.FADIGA.length - 1)] || '').match(/\((.*)\)/) || [])[1] || '') + '.' : 'Sem penalidade.'} No 3, mais uma derruba.</small>
          ${editar ? `<div class="meter-c">${stepper('fadiga', m.fadiga, 0, 3)}</div>` : pips(3, m.fadiga, 'bad')}
        </div>
      </div>

      <div class="strip">
        <div class="grp"><span class="caps">Rolar com</span><div class="chips">${[['normal', 'Normal'], ['vantagem', 'Vantagem'], ['desvantagem', 'Desvantagem']].map(([k, n]) => `<button class="chip ${st.modo === k ? 'on' : ''}" data-modo="${k}">${n}</button>`).join('')}</div></div>
        <label class="inline">Contra CD <input type="number" min="0" max="60" data-cd value="${esc(st.cd)}" placeholder="—" style="width:64px"></label>
        ${m.sussurro || m.condicoes.length || c.sobrecarregado ? `<div class="grp cond-row">
          ${c.sobrecarregado ? `<span class="cond on" title="${esc(R.SOBRECARGA.texto)}">Sobrecarregado · ${esc(R.kg(c.peso.total))} de ${c.carga} kg</span>` : ''}
          ${m.sussurro ? `<span class="cond on">Sussurro ${m.sussurro}</span>` : ''}
          ${m.condicoes.map((k) => `<button class="cond on ${k === 'Brilhando' ? 'good' : ''}" data-cond="${esc(k)}" title="Tirar" ${editar ? '' : 'disabled'}>${esc(k)} ×</button>`).join('')}
        </div>` : ''}
      </div>

      <div class="grid two">
        <div>
          <div class="subsect"><span>Ataques</span></div>
          <div class="atk-list">${ataques.map((a, i) => `
            <div class="atk">
              <div class="atk-n">${esc(a.nome)}${a.sub ? `<div class="muted tiny">${esc(a.sub)}</div>` : ''}</div>
              ${a.resiste ? '' : `<button class="roll" data-atk="${i}" title="Rolar o ataque">Acerto ${sinal(a.bonus)}</button>`}
              ${a.expr ? `<button class="roll dmg ${st.critico === `${f.id}:${i}` ? 'armed' : ''}" data-dano="${i}" title="Rolar o dano">${st.critico === `${f.id}:${i}` ? 'Crítico!' : 'Dano ' + esc(a.expr)}</button>` : ''}
              ${a.cd ? `<span class="tag" title="Quem usa não rola. O alvo rola a Salvaguarda (Mente, Reflexos...) contra esta CD: 10 + Grau.">${a.resiste ? 'Alvo resiste · ' : ''}CD ${a.cd}</span>` : ''}
            </div>`).join('')}</div>
        </div>
        <div>
          <div class="subsect"><span>Defesa</span></div>
          <div class="big3">
            <div><span class="caps">Defesa</span><b>${c.defesa}</b></div>
            <div><span class="caps">Resistência</span><b>${c.resistencia}</b></div>
            <div class="rollable" data-rolar="ini" title="Rolar Iniciativa"><span class="caps">Iniciativa ⚄</span><b>${sinal(c.iniciativa)}</b></div>
          </div>
          <div class="btn-row">
            <button class="btn" data-rolar="ref">⚄ Reflexos ${sinal(c.reflexos)}</button>
            <button class="btn" data-rolar="for">⚄ Fortitude ${sinal(c.fortitude)}</button>
            <button class="btn" data-rolar="men">⚄ Mente ${sinal(c.mente)}</button>
          </div>
          <div class="btn-row">
            <button class="btn" data-rolar="esq">⚄ Esquivar ${sinal(c.esquivar)}</button>
            <button class="btn" data-rolar="blo">⚄ Bloquear ${sinal(c.bloquear)}</button>
          </div>
          ${fraqJogo}
          <details class="more" ${keep('numeros')}><summary>Todos os números</summary>
            <div class="stat-grid">
              ${stat('Defesa', c.defesa, `10 + Esquiva ${c.profDef}${c.bonusDef ? ` ${sinal(c.bonusDef)} equip.` : ''}`)}
              ${stat('Resistência', c.resistencia, `VIG ${c.A.VIG} + Proteção ${c.protecao}${c.detalheProt.length ? ` (${c.detalheProt.join(', ')})` : ''}`)}
              ${stat('Potência', c.potGolpe, 'soma em todo dano')}
              ${stat('Percepção passiva', c.percepcaoPassiva, '10 + VON + Percepção')}
              ${stat('Deslocamento', c.deslocamento + ' m', c.sobrecarregado ? 'metade: sobrecarregado' : 'por rodada')}
              ${stat('Carga', `${R.kg(c.peso.total).replace(' kg', '')} / ${c.carga} kg`, c.sobrecarregado ? 'sobrecarregado' : 'tudo o que leva')}
              ${stat('Dinheiro', R.fmtUS(c.dinheiro), R.ganhoSemanal(f) ? `${R.fmtUS(R.ganhoSemanal(f))}/semana${R.boostSemanal(f) ? ` (💎 ${R.fmtUS(R.boostSemanal(f))} de boost)` : ''}` : (num(f.boosts) ? `💎 ${num(f.boosts)} boost${num(f.boosts) > 1 ? 's' : ''}` : 'sem salário'))}
              ${c.protecaoPoder <= 5 ? stat('Evasão', '✓', 'Ainda de Pé e Evasão valem') : ''}
            </div>
          </details>
        </div>
      </div>

      <div class="subsect"><span>Atributos</span></div>
      <div class="attr-play">
        ${LD.ATRIBUTOS.map((a) => `<button class="ap-attr" data-attr="${a.key}" title="${esc(a.nome)}: ${esc(a.desc)} Clique para rolar."><span class="caps">${esc(a.nome)}</span><b>${c.A[a.key]}</b><small>${esc(R.escalaAtributo(c.A[a.key], c.classe).nome)}</small></button>`).join('')}
      </div>
      <div class="per-chips">
        ${treinadas.map((p) => `<button class="ap-per tr" data-per="${p.key}" title="${esc(p.desc)}">${esc(p.nome)} <b>${sinal(c.A[p.attr] + R.grau(f, p.key))}</b>${marcaTag(marcas[p.key])}</button>`).join('') || '<span class="muted small">Nenhuma Perícia treinada.</span>'}
      </div>
      <details class="more" ${keep('outras-' + f.id)}><summary>Outras Perícias</summary><div class="per-chips">
        ${outras.map((p) => `<button class="ap-per" data-per="${p.key}" title="${esc(p.desc)}">${esc(p.nome)} <b>${sinal(c.A[p.attr])}</b>${marcaTag(marcas[p.key])}</button>`).join('')}
      </div></details>

      ${blocoTecnica(f, c, editar)}

      ${f.poderes.length ? `<div class="subsect"><span>Poderes</span></div>
        <div class="pow-play">${f.poderes.map((p) => poderResumo(f, p, c)).join('')}</div>
        <details class="more"><summary>Quanto custa em Energia</summary><p class="small">Intensificar (+2d6 no dano) 1 · Manobra de Estilo 2 · Façanha de Poder 2 · Técnica 4 · Suprema 5 · Sustentar 1 por rodada.</p></details>` : ''}

      ${f.grimorio.length ? `<div class="subsect"><span>Grimório</span></div>
        <div class="atk-list">${f.grimorio.map((ft, i) => { const x = R.feitico(f, ft, c); return `
          <div class="atk">
            <div class="atk-n">${esc(ft.nome || 'Feitiço')} <span class="tag">${esc(x.custo)}</span></div>
            <button class="roll" data-conj="${i}">${x.livre ? 'Lançar (livre)' : `Conjurar ${sinal(x.bonus)} vs ${x.cd}`}</button>
          </div>`; }).join('')}</div>` : ''}

      ${kits.length ? `<div class="subsect"><span>Kits</span></div>
      <div class="kit-row">${kits.map((k) => { const kk = f.kits[k.key]; return `
        <div class="kit ${kk.atual ? '' : 'off'}" title="${esc(k.efeito)}">
          <span class="kit-n">${esc(k.nome.replace('Kit de ', ''))}</span> ${pips(kk.max, kk.atual)}
          ${editar && kk.atual ? `<button class="btn" data-kit="${k.key}" data-d="-1">Usar</button>` : ''}
        </div>`; }).join('')}</div>` : ''}

      ${editar ? `<details class="more" ${keep('cond-' + f.id)}><summary>Condições e Sussurro</summary>
        <div class="row" style="margin-bottom:12px">
          <div class="field"><label>Sussurro · ${m.sussurro ? `−${m.sussurro} em tudo` : 'em silêncio'}</label>${stepper('sussurro', m.sussurro, 0, 3)}</div>
        </div>
        <div class="cond-row">${LD.CONDICOES.map((k) => `<button class="cond ${m.condicoes.includes(k) ? 'on' : ''} ${k === 'Brilhando' ? 'good' : ''}" data-cond="${esc(k)}">${esc(k)}</button>`).join('')}</div>
      </details>` : ''}
    `;

    el.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => { st.modo = b.dataset.modo; renderJogar(el, f, c, editar); }));
    el.querySelector('[data-cd]').addEventListener('change', (e) => { st.cd = e.target.value; });
    const qtd = () => Math.max(1, num((el.querySelector('[data-qtd="pv"]') || {}).value, 1));
    el.querySelectorAll('[data-pv]').forEach((b) => b.addEventListener('click', () => mudarPV(f.id, num(b.dataset.pv) * qtd())));
    const fol = el.querySelector('[data-folego]');
    if (fol) fol.addEventListener('click', () => mudarPV(f.id, c.A.VIG + c.degrau + 2 * c.G('vitalidade'), 'Segundo Fôlego'));
    bindSteppers(el, (k, v) => mudar(f.id, (x) => { x.medidores[k] = v; }));
    el.querySelectorAll('[data-descanso]').forEach((b) => b.addEventListener('click', () => descansar(f.id, b.dataset.descanso)));
    el.querySelectorAll('button[data-cond]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => {
      const k = b.dataset.cond; const arr = x.medidores.condicoes;
      x.medidores.condicoes = arr.includes(k) ? arr.filter((y) => y !== k) : arr.concat(k);
    })));
    const rolagens = { esq: ['Esquivar', c.esquivar, 'pericia', 'AGI'], blo: ['Bloquear', c.bloquear, 'pericia'], ini: ['Iniciativa', c.iniciativa, 'atributo', 'AGI'], ref: ['Reflexos', c.reflexos, 'salva', 'AGI'], for: ['Fortitude', c.fortitude, 'salva'], men: ['Mente', c.mente, 'salva'] };
    el.querySelectorAll('[data-rolar]').forEach((b) => b.addEventListener('click', () => { const r = rolagens[b.dataset.rolar]; rolar(f, r[0], r[1], r[2], b.dataset.rolar === 'ini' ? false : undefined, r[3]); }));
    el.querySelectorAll('[data-attr]').forEach((b) => b.addEventListener('click', () => rolar(f, (LD.byKey(LD.ATRIBUTOS, b.dataset.attr) || {}).nome, c.A[b.dataset.attr], 'atributo', undefined, b.dataset.attr)));
    el.querySelectorAll('[data-per]').forEach((b) => b.addEventListener('click', () => {
      const p = LD.byKey(LD.PERICIAS, b.dataset.per);
      const mk = (marcas[p.key] || []);
      const modo = mk.some((m) => m.tipo === 'des') ? 'desvantagem' : null;
      if (modo) { const antes = st.modo; st.modo = modo; rolar(f, `${p.nome} (${mk.map((m) => m.txt).join(', ')})`, c.A[p.attr] + R.grau(f, p.key), 'pericia', undefined, p.attr); st.modo = antes; return; }
      rolar(f, p.nome, c.A[p.attr] + R.grau(f, p.key), 'pericia', undefined, p.attr);
    }));
    el.querySelectorAll('[data-atk]').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.atk; const a = ataques[i];
      const r = rolar(f, 'Ataque · ' + a.nome, a.bonus, 'ataque');
      if (r.natural === 20) { st.critico = `${f.id}:${i}`; LD.ui.toast('20 natural: crítico! O próximo dano sai no máximo. +1 Energia.'); renderJogar(el, f, c, editar); }
    }));
    el.querySelectorAll('[data-dano]').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.dano; const a = ataques[i];
      const crit = st.critico === `${f.id}:${i}`;
      LD.ui.rolarDano('Dano · ' + a.nome, a.expr, crit);
      if (crit) { st.critico = null; renderJogar(el, f, c, editar); }
    }));
    ligarTecnica(el, f, c);
    el.querySelectorAll('[data-conj]').forEach((b) => b.addEventListener('click', () => {
      const ft = f.grimorio[+b.dataset.conj]; const x = R.feitico(f, ft, c);
      if (x.livre) { LD.ui.registrarRolagem({ titulo: `${titulo(f)} · ${ft.nome}`, total: '✓', detalhe: 'Feitiço livre: sem teste e sem Energia.' }); return; }
      const r = rolar(f, 'Conjurar · ' + (ft.nome || 'feitiço'), x.bonus, 'pericia', x.cd);
      if (!r.passou || r.natural === 1) {
        const vezes = r.natural === 1 ? 2 : 1;
        for (let i = 0; i < vezes; i++) { const d6 = 1 + Math.floor(Math.random() * 6); LD.ui.registrarRolagem({ titulo: 'O Preço (1d6)', total: d6, detalhe: LD.PRECOS_MAGIA[d6 - 1] + (ft.precoProprio ? ' · ' + ft.precoProprio : ''), classe: 'bad' }); }
      }
    }));
    el.querySelectorAll('[data-kit]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => {
      const k = x.kits[b.dataset.kit] || (x.kits[b.dataset.kit] = { atual: 0, max: 0 });
      k.atual = Math.max(0, k.atual + num(b.dataset.d)); k.max = Math.max(k.max, k.atual);
    })));
    el.querySelectorAll('[data-podatk]').forEach((b) => b.addEventListener('click', () => {
      const p = f.poderes.find((x) => x.id === b.dataset.podatk); const a = R.ataquePoder(f, p, c);
      LD.ui.rolarDano('Cura · ' + (p.nome || ''), `${p.grau}d6+${c.A[a.attr]}`);
    }));
  }

  /* ---------- Técnica: a máxima do personagem ---------- */
  function tecnicaPendente(f) { return !!((f.tecnica || {}).nome && f.tecnicaOk !== R.assinaturaTecnica(f.tecnica)); }
  function linhaTecnica(x, forma) {
    return `<div class="atk">
      <div class="atk-n">${forma === 'suprema' ? 'Forma Suprema' : 'Técnica'}<div class="muted tiny">${x.expr ? `${esc(x.com)} · +${R.TECNICA.dados}d6 no dano` : 'sem dano'}${forma === 'suprema' ? ' · Grau + 2 · uma por cena' : ''}</div></div>
      <button class="btn-primary small-btn" data-tec-usar="${forma}">Usar (−${x.custo} Energia)</button>
      ${x.expr ? `<button class="roll" data-tec-ac="${forma}">Acerto ${sinal(x.bonus)}${x.vantagem ? ' com Vantagem' : ''}</button>
        <button class="roll dmg ${st.critico === `${x.fichaId}:tec` ? 'armed' : ''}" data-tec-dano="${forma}">${st.critico === `${x.fichaId}:tec` ? 'Crítico!' : `Dano ${esc(x.expr)}`}</button>` : ''}
      ${x.cd ? `<span class="tag" title="Se o alvo puder resistir, ele testa contra esta CD.">CD ${x.cd}${x.vantagem ? ' · alvo com Desvantagem' : ''}</span>` : ''}
    </div>`;
  }
  function blocoTecnica(f, c, editar, construindo) {
    const x = R.tecnica(f, c);
    const mestre = LD.store.isMaster();
    const bt = editar ? `<button class="btn" data-tec-editar>${x ? 'Editar Técnica' : '＋ Criar Técnica'}</button>` : '';
    if (!x) return editar ? `<div class="subsect"><span>Técnica</span></div><p class="muted small">A máxima do personagem: distorce um poder para fazer algo que só ele consegue. 4 de Energia.</p><div class="btn-row">${bt}</div>` : '';
    x.fichaId = f.id;
    const s = x.temSuprema ? R.tecnica(f, c, true) : null; if (s) s.fichaId = f.id;
    return `<div class="subsect"><span>Técnica</span><span class="tag ${x.aprovada ? 'ok' : 'warn'}">${x.aprovada ? '✓ Aprovada' : 'Esperando a mestragem'}</span></div>
      <div class="sig panel">
        <div><b>${esc(x.nome)}</b> <span class="muted small">${x.semPoder ? 'o poder ligado saiu da ficha: escolha outro' : esc(x.ligada)}</span></div>
        ${x.efeito ? `<div><span class="caps">Efeito</span> ${esc(x.efeito)}</div>` : ''}
        ${x.limite ? `<div><span class="caps">Limite</span> ${esc(x.limite)}</div>` : ''}
        ${x.temSuprema && x.suprema ? `<div><span class="caps">Suprema</span> ${esc(x.suprema)}</div>` : ''}
      </div>
      ${x.aprovada && editar && !construindo && !x.semPoder ? `<div class="atk-list">${linhaTecnica(x, 'tecnica')}${s && s.suprema ? linhaTecnica(s, 'suprema') : ''}</div>` : ''}
      <div class="btn-row">${bt}${mestre && !x.aprovada && !x.semPoder ? '<button class="btn-primary" data-tec-aprovar>Aprovar Técnica</button>' : ''}</div>`;
  }
  function ligarTecnica(el, f, c) {
    const pega = (forma) => R.tecnica(f, c, forma === 'suprema');
    el.querySelectorAll('[data-tec-editar]').forEach((b) => b.addEventListener('click', () => editarTecnica(f)));
    el.querySelectorAll('[data-tec-aprovar]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => { x.tecnicaOk = R.assinaturaTecnica(x.tecnica); })));
    el.querySelectorAll('[data-tec-usar]').forEach((b) => b.addEventListener('click', () => {
      const forma = b.dataset.tecUsar; const x = pega(forma); const m = f.medidores;
      if (m.energia < x.custo) { LD.ui.toast(`Falta Energia: a ${forma === 'suprema' ? 'Suprema' : 'Técnica'} custa ${x.custo} e você tem ${m.energia}.`, 'erro'); return; }
      if (forma === 'suprema' && m.supremaUsada) { LD.ui.toast('A Suprema já foi usada nesta cena. Descanse para usar de novo.', 'erro'); return; }
      LD.ui.registrarRolagem({ titulo: `${titulo(f)} · ${x.nome}`, total: `−${x.custo}`, detalhe: `Energia ${m.energia} → ${m.energia - x.custo}${x.cd ? ` · CD ${x.cd}` : ''}` });
      mudar(f.id, (y) => { y.medidores.energia = Math.max(0, num(y.medidores.energia) - x.custo); if (forma === 'suprema') y.medidores.supremaUsada = true; });
    }));
    el.querySelectorAll('[data-tec-ac]').forEach((b) => b.addEventListener('click', () => {
      const x = pega(b.dataset.tecAc); const antes = st.modo;
      // Vantagem e Desvantagem se anulam.
      if (x.vantagem) st.modo = antes === 'desvantagem' ? 'normal' : 'vantagem';
      const r = rolar(f, 'Técnica · ' + x.nome, x.bonus, 'ataque'); st.modo = antes;
      if (r.natural === 20) { st.critico = `${f.id}:tec`; LD.ui.toast('20 natural: crítico! O próximo dano sai no máximo. +1 Energia.'); renderJogar(el, f, c, true); }
    }));
    el.querySelectorAll('[data-tec-dano]').forEach((b) => b.addEventListener('click', () => {
      const x = pega(b.dataset.tecDano); const crit = st.critico === `${f.id}:tec`;
      LD.ui.rolarDano(`Técnica · ${x.nome}`, x.expr, crit);
      if (crit) { st.critico = null; renderJogar(el, f, c, true); }
    }));
  }
  function editarTecnica(f) {
    const t = Object.assign({ acerto: 'bonus', dano: true }, f.tecnica);
    const opcoes = [{ key: '', nome: 'Combate físico (corpo ou arma)' }].concat(f.poderes.map((p) => ({ key: p.id, nome: p.nome || (LD.byKey(LD.PODERES, p.base) || {}).nome || 'Poder' })));
    const { field, input, textarea, select, checkbox } = LD.ui;
    LD.ui.openDrawer({
      eyebrow: titulo(f), title: t.nome ? 'Editar Técnica' : 'Criar Técnica',
      body: `<div class="caption">Uma por personagem. Ela muda <b>o que</b> o poder consegue fazer, por um momento. 4 de Energia, +3d6 no dano. A mestragem aprova; se você mudar o texto, ela aprova de novo.</div>
        ${field('Nome', input('nome', t.nome, 'maxlength="60"'))}
        ${field('Ligada a', select('poder', opcoes, t.poder || ''))}
        ${field('O que ela faz', textarea('efeito', t.efeito, 'rows="4" maxlength="600"'), 'O que ninguém mais consegue fazer com esse mesmo poder?')}
        ${field('Limite', textarea('limite', t.limite, 'rows="2" maxlength="300"'), 'O que ela cobra, ou quando não funciona.')}
        ${field('No acerto', select('acerto', [{ key: 'bonus', nome: '+2 no acerto' }, { key: 'vantagem', nome: 'Vantagem' }], t.acerto), 'Sem dano: CD +2, ou o alvo resiste com Desvantagem.')}
        ${checkbox('dano', t.dano !== false, 'Causa dano')}
        ${R.degrau(f) >= R.TECNICA.degrauSuprema ? field('Suprema: como ela evolui', textarea('suprema', t.suprema, 'rows="3" maxlength="600"'), '5 de Energia, Grau + 2, uma por cena.') : ''}`,
      foot: '<button class="btn-primary" data-tec-salvar>Salvar</button>',
      onMount: (d) => d.querySelector('[data-tec-salvar]').addEventListener('click', () => {
        const v = LD.ui.readForm(d);
        ['nome', 'efeito', 'limite', 'suprema'].forEach((k) => { v[k] = String(v[k] === undefined ? t[k] || '' : v[k]).trim(); });
        if (!v.nome || !v.efeito || !v.limite) { LD.ui.toast('Preencha nome, efeito e limite.', 'erro'); return; }
        const igual = LD.store.list('personagens').find((o) => o.id !== f.id && o.tecnica && LD.rules.slug(o.tecnica.nome || '') === LD.rules.slug(v.nome));
        if (igual) { LD.ui.toast(`Já existe uma Técnica com esse nome (${titulo(igual)}). Toda Técnica é única.`, 'erro'); return; }
        mudar(f.id, (x) => { x.tecnica = { nome: v.nome, poder: v.poder || '', efeito: v.efeito, limite: v.limite, acerto: v.acerto, dano: !!v.dano, suprema: v.suprema }; });
        LD.ui.closeDrawer(); LD.ui.toast('Técnica salva. Falta a mestragem aprovar.');
      })
    });
  }

  function stat(nome, valor, sub) {
    return `<div class="stat"><span class="caps">${esc(nome)}</span><b>${esc(valor)}</b><small>${esc(sub || '')}</small></div>`;
  }

  // Como o poder é usado: sempre ligado (passivo), sustentado (custa Energia por rodada) ou uma ação.
  const PASSIVOS = ['forca', 'atributo', 'invulnerabilidade', 'armadura', 'regeneracao', 'elasticidade', 'adaptacao', 'armas_naturais', 'voo', 'velocidade', 'movimento', 'sentidos', 'sentido', 'mov_especial', 'mov_rapido', 'absorcao', 'alteracao'];
  const SUSTENTADOS = ['campo_forca', 'intangibilidade', 'invisibilidade'];
  // Poderes que o alvo resiste com uma Salvaguarda (aí a CD importa).
  const RESISTE = ['controle_mental', 'ilusao', 'telepatia', 'controle', 'controle_forte', 'mente', 'transformacao', 'controle_materia'];
  function usoPoder(p, b) {
    if (SUSTENTADOS.includes(p.base) || b.sustentado) return 'sustentado';
    if (PASSIVOS.includes(p.base) || (b.protecao && b.tipo === 'protecao')) return 'passivo';
    if (p.pronto && LD.byKey(LD.PRONTOS || [], p.pronto) && LD.byKey(LD.PRONTOS, p.pronto).passivo) return 'passivo';
    return 'acao';
  }
  function poderResumo(f, p, c, acoes) {
    const b = LD.byKey(LD.PODERES, p.base) || {};
    const g = LD.GRAUS[R.clamp(num(p.grau, 1), 1, 8)];
    const a = R.ataquePoder(f, p, c);
    const extras = (p.extras || []).map((k) => (LD.byKey(LD.EXTRAS, k) || {}).nome).filter(Boolean);
    const falhas = (p.falhas || []).map((k) => (LD.byKey(LD.FALHAS, k) || {}).nome).filter(Boolean);
    const ef = p.pronto ? LD.efeitoPronto(p.pronto, p.grau) : null;
    const destaque = b.tipo === 'ataque' ? `Dano ${a.expr}` : b.tipo === 'cura' ? `Cura ${p.grau}d6+${c.A[a.attr]}` : b.protecao && (!b.modos || (p.modo || 'protecao') === 'protecao') ? `Proteção ${b.protecao(num(p.grau, 1), c.classe)}` : p.alvo ? `+${Math.ceil(num(p.grau, 1) / 2)} ${p.alvo}` : `Grau ${p.grau}`;
    const html = `<details class="pow" ${keep('pow-' + p.id)}>
      <summary><span class="pow-name">${esc(p.nome || b.nome || 'Poder')} <span class="grau-n">${p.grau}</span></span>${ef && /^Grau/.test(destaque) ? '' : `<span class="tag ice">${esc(destaque)}</span>`}${acoes ? `<span class="tag gold">${R.custoPoder(p).total} PP</span>` : ''}</summary>
      <div class="pow-body">
        ${ef ? `<div class="caption" style="margin:0"><b>Grau ${p.grau}:</b> ${esc(ef.agora)}${ef.proximo ? `<br><span class="small"><b>Grau ${num(p.grau) + 1}:</b> ${esc(ef.proximo)}</span>` : ''}</div>` : ''}
        ${p.descritor && !ef ? `<div class="italic">${esc(p.descritor)}</div>` : ''}
        ${ef ? '' : `<div>${esc(b.nome || '')} ${p.grau}: ${esc(b.efeito || '')}</div>`}
        <div class="facts">${usoPoder(p, b) === 'passivo' ? '<span class="fact">Uso<b>Sempre ligado</b></span>' : usoPoder(p, b) === 'sustentado' ? '<span class="fact">Uso<b>1 Energia por rodada</b></span>' : '<span class="fact">Uso<b>Ação</b></span>'}${usoPoder(p, b) === 'passivo' || (ef && b.tipo !== 'ataque') ? '' : `<span class="fact">Alcance<b>${esc(g.alcance)}</b></span>${(p.extras || []).includes('area') ? `<span class="fact">Área<b>${esc(g.area)}</b></span>` : ''}`}${b.tipo === 'ataque' ? `<span class="fact">Acerto<b>${sinal(a.bonus)}</b></span>` : ''}${RESISTE.includes(p.base) || (b.tipo === 'ataque' && (p.extras || []).includes('area')) ? `<span class="fact" title="O número que o alvo precisa tirar para resistir">CD para resistir<b>${a.cd}</b></span>` : ''}${acoes ? `<span class="fact" title="Pago uma vez, ao montar a ficha">Preço na ficha<b>${R.custoPoder(p).total} PP</b></span>` : ''}</div>
        ${extras.length || falhas.length ? `<div class="facts">${extras.map((x) => `<span class="tag ok">+ ${esc(x)}</span>`).join('')}${falhas.map((x) => `<span class="tag warn">− ${esc(x)}</span>`).join('')}</div>` : ''}
        ${(p.variacoes || []).length ? `<div><span class="caps">Variações</span> ${(p.variacoes || []).map((v) => esc(`${v.nome} (Grau ${v.grau || p.grau})`)).join(' · ')}</div>` : ''}
        ${b.tipo === 'cura' && !acoes ? `<div><button class="roll dmg" data-podatk="${esc(p.id)}">Curar ${p.grau}d6+${c.A[a.attr]}</button></div>` : ''}
      </div>
    </details>`;
    return acoes ? `<div class="pow-wrap">${html}<div class="pow-act">${acoes}</div></div>` : html;
  }

  function mudarPV(id, delta, motivo) {
    return mudar(id, (x) => {
      const c = R.calc(x); const m = x.medidores;
      const antes = m.pv;
      m.pv = R.clamp(m.pv + delta, delta < 0 ? -c.pvMax : -c.pvMax, c.pvMax);
      // Ainda de Pé: Proteção 5 ou menos, um golpe de mais da metade direto para 0
      if (delta < 0 && c.protecaoPoder <= 5 && antes > c.pvMax / 2 && m.pv <= 0 && !m.aindaDePe) {
        m.pv = 1; m.aindaDePe = true; LD.ui.toast('Ainda de Pé: fica com 1 PV, Por um Fio.');
      }
      if (m.pv <= c.pvMax / 4 && m.pv > 0 && antes > c.pvMax / 4 && !m.reservaUsada) {
        m.reservaUsada = true; m.energia = Math.min(c.energiaMax, m.energia + 2); LD.ui.toast('Última Reserva: +2 Energia.');
      }
      if (m.pv < 0) m.pv = 0;
      if (motivo) LD.ui.toast(`${motivo}: +${delta} PV.`);
    });
  }

  function descansar(id, tipo) {
    return mudar(id, (x) => {
      const c = R.calc(x); const m = x.medidores;
      if (tipo === 'curto') {
        m.pv = Math.min(c.pvMax, m.pv + Math.floor(c.pvMax / 4) + 2 * c.G('vitalidade'));
        m.energia = Math.max(m.energia, Math.floor(c.energiaMax / 2));
        m.fadiga = Math.max(0, m.fadiga - 1); m.supremaUsada = false;
      } else if (tipo === 'longo' || tipo === 'seguro') {
        m.pv = c.pvMax; m.energia = c.energiaMax;
        if (tipo === 'seguro') {
          m.fadiga = 0; m.sussurro = Math.max(0, m.sussurro - 1);
          Object.values(x.kits).forEach((k) => { k.atual = k.max; });
        } else m.fadiga = Math.max(0, m.fadiga - 1);
        m.aindaDePe = false; m.reservaUsada = false; m.supremaUsada = false;
        if (x.treino && (x.treino.distensao || []).length) x.treino.distensao = [];
      } else if (tipo === 'sessao') {
        m.det = c.detMax; m.aindaDePe = false; m.reservaUsada = false; m.supremaUsada = false;
      }
      LD.ui.toast({ curto: 'Descanso curto.', longo: 'Descanso longo.', seguro: 'Descanso em lugar seguro: Kits reabastecidos.', sessao: `Nova sessão: ${c.recursoNome} cheia.` }[tipo]);
    });
  }

  /* =====================================================================
   * Construção
   * ===================================================================== */
  function renderConstrucao(el, f, c, editar) {
    // Passo desconhecido volta para o primeiro: sem isto a tela quebrava e os botões paravam.
    const passo = PASSOS.some((p) => p.key === st.passo[f.id]) ? st.passo[f.id] : 'conceito';
    const avisosPorPasso = {};
    c.avisos.forEach((a) => { if (!a.leve) avisosPorPasso[a.passo] = (avisosPorPasso[a.passo] || 0) + 1; });
    const somaAttr = LD.ATRIBUTOS.reduce((s, a) => s + num(f.atributos[a.key]), 0);
    el.innerHTML = `
      ${(() => {
        const pend = c.avisos.filter((a) => !a.leve).slice().sort((a, b) => PASSOS.findIndex((p) => p.key === a.passo) - PASSOS.findIndex((p) => p.key === b.passo));
        const nomeP = (k) => { const i = PASSOS.findIndex((p) => p.key === k); return i > -1 ? `${i + 1}. ${PASSOS[i].nome}` : ''; };
        if (f.aprovada) return '';
        if (!pend.length) return `<div class="falta ok"><b>Ficha completa.</b> Agora é só pedir a aprovação à mestragem.${c.avisos.some((a) => a.leve) ? ` <span class="muted small">(Opcional: ${esc(c.avisos.filter((a) => a.leve).map((a) => a.msg).join(' · '))})</span>` : ''}</div>`;
        return `<div class="falta"><div class="falta-h"><b>Para terminar a ficha, falta${pend.length > 1 ? 'm' : ''} ${pend.length} ${pend.length > 1 ? 'coisas' : 'coisa'}:</b></div>
          <ol>${pend.map((a) => `<li><button class="link" data-passo="${a.passo}"><span class="falta-p">${esc(nomeP(a.passo))}</span> ${esc(a.msg)}</button></li>`).join('')}</ol>
          <div class="muted small">Clique num item para ir ao passo. Depois, peça a aprovação à mestragem.</div></div>`;
      })()}
      <div class="build">
        <div class="build-main">
          <ol class="steps-nav">${PASSOS.map((p, i) => `
            <li class="${p.key === passo ? 'on' : ''} ${avisosPorPasso[p.key] ? 'pend' : 'done'}"><button data-passo="${p.key}"><span class="n">${i + 1}</span>${esc(p.nome)}</button></li>`).join('')}</ol>
          <div class="step-body ${editar ? '' : 'ro'}" data-step></div>
          <div class="step-nav">
            ${PASSOS.findIndex((p) => p.key === passo) > 0 ? '<button class="btn plain" data-prev>← Anterior</button>' : '<span></span>'}
            ${PASSOS.findIndex((p) => p.key === passo) < PASSOS.length - 1 ? '<button class="btn-primary" data-next>Próximo →</button>' : '<button class="btn-primary" data-fim>Ir para a ficha de jogo</button>'}
          </div>
        </div>
        <aside class="budget panel framed">
          <div class="eyebrow">Pontos para gastar</div>
          ${orc('Atributos', somaAttr, LD.PONTOS_DE_ATRIBUTO)}
          ${orc('Poder (PP)', c.ppGastos, c.ppTotal)}
          ${orc('Treino (PT)', c.ptGastos, c.ptTotal)}
          <details class="more" ${keep('numfi')}><summary>Números da ficha</summary><ul class="mini">
            <li><span>PV</span><b>${c.pvMax}</b></li><li><span>Defesa</span><b>${c.defesa}</b></li>
            <li><span>Resistência</span><b>${c.resistencia}</b></li><li><span>Energia</span><b>${c.energiaMax}</b></li>
            <li><span>${esc(c.recursoNome)}</span><b>${c.detMax}</b></li><li><span>Grau máx.</span><b>${c.grauMax}</b></li>
          </ul></details>
        </aside>
      </div>`;
    const body = el.querySelector('[data-step]');
    ({ conceito: passoConceito, origem: passoOrigem, atributos: passoAtributos, poderes: passoPoderes, treino: passoTreino, tracos: passoTracos, civil: passoCivil })[passo](body, f, c);
    if (!editar) body.querySelectorAll('input,select,textarea,button').forEach((x) => { x.disabled = true; });

    const ir = (k) => { st.passo[f.id] = k; renderConstrucao(el, ficha(f.id), R.calc(ficha(f.id)), editar); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    el.querySelectorAll('[data-passo]').forEach((b) => b.addEventListener('click', () => ir(b.dataset.passo)));
    const i = PASSOS.findIndex((p) => p.key === passo);
    const prev = el.querySelector('[data-prev]'); if (prev) prev.addEventListener('click', () => ir(PASSOS[i - 1].key));
    const next = el.querySelector('[data-next]'); if (next) next.addEventListener('click', () => ir(PASSOS[i + 1].key));
    const fim = el.querySelector('[data-fim]'); if (fim) fim.addEventListener('click', () => { st.aba[f.id] = 'jogar'; LD.app.render(); window.scrollTo(0, 0); });
  }

  function orc(nome, gasto, total) {
    const livre = total - gasto;
    const pct = total > 0 ? Math.min(100, (gasto / total) * 100) : 0;
    return `<div class="orc ${livre < 0 ? 'bad' : livre === 0 ? 'ok' : ''}">
      <div class="orc-h"><span>${esc(nome)}</span><b>${livre}</b><small>de ${total}</small></div>
      <div class="bar"><i style="width:${pct}%"></i></div></div>`;
  }

  // Liga inputs/selects/textarea com name="caminho" a mudanças na ficha (no change).
  function bindCampos(el, f, extra) {
    el.querySelectorAll('[name]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const v = inp.type === 'checkbox' ? inp.checked : inp.type === 'number' ? (inp.value === '' ? '' : Number(inp.value)) : inp.value;
        mudar(f.id, (x) => {
          const path = inp.name.split('.');
          let o = x; path.slice(0, -1).forEach((p) => { o[p] = o[p] || {}; o = o[p]; });
          o[path[path.length - 1]] = v;
          if (extra) extra(x, inp.name, v);
        });
      });
    });
  }

  /* ---------- 1. Conceito ---------- */
  // Reduz a imagem para caber na ficha (lado maior 480 px, JPEG).
  function reduzirImagem(arq, ladoMax) {
    return new Promise((ok, erro) => {
      const leitor = new FileReader();
      leitor.onerror = erro;
      leitor.onload = () => {
        const img = new Image(); img.onerror = erro;
        img.onload = () => {
          const lado = ladoMax || 480; const esc2 = Math.min(1, lado / Math.max(img.width, img.height));
          const cv = document.createElement('canvas'); cv.width = Math.round(img.width * esc2); cv.height = Math.round(img.height * esc2);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          ok(cv.toDataURL('image/jpeg', ladoMax ? 0.74 : 0.82));
        };
        img.src = leitor.result;
      };
      leitor.readAsDataURL(arq);
    });
  }
  function passoConceito(el, f) {
    const mestre = LD.store.isMaster();
    el.innerHTML = `
      <h2>Conceito</h2>
      <div class="row">
        ${field('Nome de herói', input('codinome', f.codinome, 'class="big" placeholder="Faísca"'))}
        ${field('Nome civil', input('nome', f.nome, 'placeholder="Joana Prates"'))}
        ${field('Símbolo', input('simbolo', f.simbolo, 'maxlength="4" placeholder="⚡"'), 'Um emoji ou uma letra.')}
      </div>
      ${field('Conceito em uma frase', input('conceito', f.conceito, 'placeholder="Entregadora de bicicleta que brilha quando está com raiva."'))}
      ${field('Usuário do Discord', input('discord', f.discord || '', 'maxlength="40" placeholder="seu_usuario" autocomplete="off"'), 'O seu nome de usuário no Discord, sem @. Com ele, <code>!egide-vincular</code> liga esta ficha a você e <code>!treino</code> rola com os seus números.')}
      <div class="retrato-box">
        <div class="retrato-prev">${f.retrato ? `<img src="${esc(f.retrato)}" alt="Retrato">` : '<span>Sem imagem</span>'}</div>
        <div class="retrato-ctl">
          <label class="caps">Imagem do personagem</label>
          <label class="btn">Enviar imagem<input type="file" accept="image/*" data-retrato-file hidden></label>
          ${f.retrato ? '<button class="btn plain danger" data-retrato-tirar>Tirar</button>' : ''}
          <input data-retrato-url placeholder="ou cole um link (https://…)" value="${esc(f.retrato && !f.retrato.startsWith('data:') ? f.retrato : '')}">
        </div>
      </div>
      <details class="more"><summary>Alinhamento</summary><div class="row">
        ${field('Alinhamento', select('alinhamento', [{ key: 'heroi', nome: 'Herói' }, { key: 'anti_heroi', nome: 'Anti-herói (Rancor)' }, { key: 'vilao', nome: 'Vilão (Ambição)' }], f.alinhamento))}
      </div></details>
      <div class="subsect"><span>Arquétipo</span></div>
      <div class="pick-grid">${LD.ARQUETIPOS.map((a) => `
        <button class="pick ${f.arquetipo === a.key ? 'on' : ''}" data-arq="${a.key}">
          <b>${esc(a.nome)}</b><span class="muted small">${esc(a.papel)}</span>
        </button>`).join('')}</div>
      ${f.arquetipo && f.arquetipo !== 'proprio' ? `<div class="caption"><b>${esc(LD.byKey(LD.ARQUETIPOS, f.arquetipo).nome)}:</b> ${esc(LD.byKey(LD.ARQUETIPOS, f.arquetipo).habilidade)}</div>` : ''}
      ${f.arquetipo === 'proprio' ? `<div class="row" style="margin-top:14px">
        ${field('Nome do Arquétipo', input('arquetipoProprio.nome', f.arquetipoProprio.nome, 'placeholder="O Fantasma"'))}
        ${field('Habilidade', input('arquetipoProprio.habilidade', f.arquetipoProprio.habilidade, 'placeholder="Começa toda luta escondido: o primeiro ataque tem Vantagem."'))}
      </div>` : ''}`;
    bindCampos(el, f);
    const fileIn = el.querySelector('[data-retrato-file]');
    if (fileIn) fileIn.addEventListener('change', () => { const arq = fileIn.files[0]; if (arq) reduzirImagem(arq).then((url) => mudar(f.id, (x) => { x.retrato = url; })).catch(() => LD.ui.toast('Não deu para ler a imagem.', 'erro')); });
    const urlIn = el.querySelector('[data-retrato-url]');
    if (urlIn) urlIn.addEventListener('change', () => { const v = urlIn.value.trim(); if (!v || linkDeImagemOk(v)) mudar(f.id, (x) => { x.retrato = v; }); else LD.ui.toast(AVISO_LINK, 'erro'); });
    const tirar = el.querySelector('[data-retrato-tirar]');
    if (tirar) tirar.addEventListener('click', () => mudar(f.id, (x) => { x.retrato = ''; }));
    el.querySelectorAll('[data-arq]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => { x.arquetipo = b.dataset.arq; })));
  }

  /* ---------- 2. Origem e Potencial ---------- */
  function passoOrigem(el, f, c) {
    const trava = travado(f);
    const o = LD.byKey(LD.ORIGENS, f.origem);
    const adj = R.resultadoAjustado(f);
    el.innerHTML = `
      <h2>Origem e Potencial</h2>
      ${trava ? '<p class="lead"><b class="warn">Ficha aprovada: Origem e Potencial só a mestragem muda.</b></p>' : ''}
      <div class="pick-grid three">${LD.ORIGENS.map((x) => `
        <button class="pick ${f.origem === x.key ? 'on' : ''}" data-origem="${x.key}" ${trava ? 'disabled' : ''}>
          <b>${esc(x.nome)}</b><span class="muted small">${esc(x.fonte)}</span>
        </button>`).join('')}</div>
      ${o ? `<div class="caption"><b>Forte:</b> ${esc(o.vantagem)}<br><b>Paga:</b> ${esc(o.limite)}</div>` : ''}
      ${o ? `<details class="more"><summary>Origem híbrida (opcional)</summary><div class="row">
        ${field('Segunda Origem', select('origem2', [{ key: '', nome: 'Nenhuma' }].concat(LD.ORIGENS.filter((x) => x.key !== f.origem && x.key !== 'visitante' && f.origem !== 'visitante').map((x) => ({ key: x.key, nome: x.nome }))), f.origem2, trava ? 'disabled' : ''), 'A segunda Origem dá só o limite, e abre os poderes daquele tipo.')}
      </div></details>` : ''}
      <div class="subsect"><span>Potencial</span></div>
      ${!o ? '<p class="muted">Escolha a Origem primeiro.</p>' : o.rola ? `
        <div class="pot-box panel">
          ${blocoRolagem(f, c, o, adj, trava)}
        </div>
        <details class="ref"><summary>Ver a tabela de Potencial</summary><table class="tbl pot-tbl"><thead><tr><th>Resultado</th><th>Potencial</th><th>Chance</th><th>PP</th><th>PT extra</th><th>Preço</th></tr></thead><tbody>
        ${LD.FAIXAS.map((x) => `<tr class="${c.pot.faixa === x ? 'hi' : ''}"><td>${String(x.min).padStart(2, '0')}–${x.max}</td><td>${x.emoji} ${esc(x.nome)}</td><td>${x.chance}</td><td>${x.pp}</td><td>${x.pt ? '+' + x.pt : '—'}</td><td class="small">${esc(x.preco || '—')}</td></tr>`).join('')}
        </tbody></table></details>
        ${o.key === 'mitico' ? '<p class="muted small">Linhagem: abaixo de 40 vira 40 (Chama); acima de 94 vira 94 (Fogueira).</p>' : ''}
        ${o.key === 'visitante' ? '<p class="muted small">Visitante: +15 no resultado (máximo 100). Fraqueza grave obrigatória.</p>' : ''}
        ${o.key === 'arcano' ? '<p class="muted small">Dom: os PP viram magia (escolas) e o Arcano ganha +2 PT. </p>' : ''}
      ` : o.key === 'treinado' ? `
        <div class="pot-box panel"><div class="pot-name">◆ Ápice</div>
        <p>0 PP, +14 PT, Determinação 4 por sessão, Perícias até grau 4 na criação, e Lê a Brecha como Ação Rápida.</p></div>
      ` : `
        <div class="pot-box panel"><div class="pot-name">◆ Oficina</div>
        <p>PP de Equipamento = 10 + INT × 3 (<b>${c.pot.pp}</b> agora), +4 PT. Todo poder é Removível.</p>
        ${checkbox('lendarios', f.recursosOpcao === 'lendarios', 'Oficina lendária: troca 6 PT por US$ 50.000 iniciais', trava ? 'disabled data-skip' : 'data-skip')}</div>
      `}`;
    el.querySelectorAll('[data-origem]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => {
      x.origem = b.dataset.origem; x.origemBonus = [];
      if (x.origem2 === x.origem) x.origem2 = '';
      if (x.origem !== 'engenhoso' && x.recursosOpcao === 'lendarios') x.recursosOpcao = '';
      if (x.origem !== 'treinado' && x.recursosOpcao === 'familia_rica') x.recursosOpcao = '';
    })));
    el.querySelectorAll('[name]').forEach((inp) => {
      if (inp.dataset.skip !== undefined || inp.name === 'lendarios') return;
      inp.addEventListener('change', () => mudar(f.id, (x) => {
        if (inp.name === 'potencial.resultado') x.potencial.resultado = inp.value === '' ? '' : R.clamp(Math.floor(num(inp.value)), 1, 100);
        else if (inp.name === 'feNoDestino') x.feNoDestino = inp.checked;
        else if (inp.name === 'origem2') x.origem2 = inp.value;
      }));
    });
    const lend = el.querySelector('[name="lendarios"]');
    if (lend) lend.addEventListener('change', () => mudar(f.id, (x) => { x.recursosOpcao = lend.checked ? 'lendarios' : ''; }));
    const rolar = el.querySelector('[data-pot-rolar]');
    if (rolar) rolar.addEventListener('click', () => rolarPotencial(f));
    const herdar = el.querySelector('[data-pot-herdar]');
    if (herdar) herdar.addEventListener('click', () => herdarPotencial(f));
    const ficar = el.querySelector('[data-pot-ficar]');
    if (ficar) ficar.addEventListener('click', () => {
      if (!LD.ui.confirmar('Ficar com este resultado? A Rolagem de Potencial fecha aqui, e você ganha Fé no Destino (+' + LD.FE_NO_DESTINO + ' PT).')) return;
      const L = livros[f.ownerId];
      if (!L || L.fichaId !== f.id) { LD.ui.toast('Não achei o registro da sua rolagem. Recarregue a página.', 'erro'); return; }
      LD.store.acao('Ficou com a primeira Rolagem de Potencial (Fé no Destino)');
      const x = ficha(f.id); x.potencial = Object.assign({}, x.potencial, { fechado: true }); x.feNoDestino = true;
      const novoL = Object.assign({}, L, { fechado: true });
      LD.store.salvarPotencial(x, novoL).then(() => { livros[f.ownerId] = novoL; });
    });
    const abrir = el.querySelector('[data-pot-abrir]');
    if (abrir) abrir.addEventListener('click', () => {
      if (!LD.ui.confirmar('Abrir mão desta rolagem? A segunda vale de qualquer jeito, mesmo se for pior, e a Fé no Destino some para sempre, mesmo se você trocar de Origem ou criar outra ficha.')) return;
      rolarPotencial(f);
    });
    const zerar = el.querySelector('[data-pot-zerar]');
    if (zerar) zerar.addEventListener('click', () => {
      if (!LD.ui.confirmar('Liberar nova rolagem de Potencial? O resultado desta ficha e o registro da pessoa são apagados. Ela poderá rolar de novo (até 2 vezes) e a Fé no Destino volta.' + (f.aprovada ? ' Esta ficha está aprovada: tire a aprovação para a pessoa conseguir rolar.' : ''))) return;
      LD.store.acao('Mestragem zerou a Rolagem de Potencial');
      const x = ficha(f.id); x.potencial = { resultado: '', rolagens: 1 }; x.feNoDestino = true;
      LD.store.salvarPotencial(x, 'apagar').then(() => { livros[f.ownerId] = null; LD.ui.toast('Nova rolagem de Potencial liberada.'); LD.app.render(); }).catch(() => {});
    });
  }

  // Livro de rolagens de cada pessoa (egide_potencial/{uid}), lido uma vez e guardado aqui.
  const livros = {};
  const livrosVistos = {};
  function livroDe(f) {
    const dono = f.ownerId;
    if (!dono || LD.store.state.local) return null;
    if (dono in livros) {
      // Ficha sem rolagem, mas com registro guardado: a mestragem pode ter liberado outra. Confere uma vez por mudança da ficha.
      const visto = `${f.id}:${f.updatedAt || 0}`;
      if (livros[dono] && !((f.potencial || {}).dados || []).length && livrosVistos[dono] !== visto) {
        livrosVistos[dono] = visto;
        const antes = livros[dono];
        LD.store.livroPotencial(dono).then((L) => {
          if (livros[dono] !== antes || JSON.stringify(L) === JSON.stringify(antes)) return;
          livros[dono] = L; if (LD.app && LD.app.render) LD.app.render();
        }).catch(() => {});
      }
      return livros[dono];
    }
    livros[dono] = undefined;
    LD.store.livroPotencial(dono).then((L) => { livros[dono] = L; if (LD.app && LD.app.render) LD.app.render(); })
      .catch(() => { livros[dono] = null; });
    return undefined;
  }

  // 1d100 justo (sem viés de módulo), com o gerador de números do navegador.
  function d100() {
    const buf = new Uint32Array(1);
    const lim = Math.floor(0x100000000 / 100) * 100;
    do { crypto.getRandomValues(buf); } while (buf[0] >= lim);
    return 1 + (buf[0] % 100);
  }
  // No máximo 2 rolagens POR PESSOA. Rolar a segunda é abrir mão da primeira (e da Fé no Destino, para sempre).
  function rolarPotencial(f) {
    const x = ficha(f.id);
    const dados = (x.potencial && x.potencial.dados) || [];
    if (dados.length >= 2 || (x.potencial && x.potencial.fechado)) return;
    const L = livros[x.ownerId];
    if (L === undefined && !LD.store.state.local) { LD.ui.toast('Ainda carregando o seu registro de rolagens. Tente de novo em um segundo.'); return; }
    if (!dados.length && L) { LD.ui.toast('Você já rolou o Potencial antes. Use o resultado que já saiu.', 'erro'); return; }
    if (dados.length === 1 && (!L || L.fichaId !== x.id) && !LD.store.state.local) { LD.ui.toast('Não achei o registro da sua rolagem. Recarregue a página.', 'erro'); return; }
    const a = d100();
    const segunda = dados.length === 1;
    LD.ui.registrarRolagem({ titulo: segunda ? 'Potencial · 2ª rolagem (a que vale)' : 'Potencial · 1ª rolagem', total: a, detalhe: `1d100 [${a}]` });
    LD.store.acao(segunda ? `Abriu mão da 1ª rolagem (${dados[0]}) e rolou o Potencial de novo: 1d100 [${a}]` : `Rolou o Potencial no site: 1d100 [${a}]`);
    const p = { resultado: a, rolagens: dados.length + 1, dados: dados.concat([a]), site: true };
    if (segunda) { p.abriuMao = true; p.fechado = true; x.feNoDestino = false; }
    x.potencial = p;
    const novoL = { dados: p.dados, fichaId: x.id, abriuMao: !!segunda, fechado: !!segunda };
    LD.store.salvarPotencial(x, novoL).then(() => { livros[x.ownerId] = novoL; });
  }
  // Ficha nova de quem já rolou (e apagou a ficha antiga): só pode usar o mesmo resultado.
  function herdarPotencial(f) {
    const x = ficha(f.id);
    const L = livros[x.ownerId];
    if (!L) return;
    const ult = L.dados[L.dados.length - 1];
    LD.store.acao(`Usou o Potencial já rolado antes (${L.dados.join(' → ')})`);
    x.potencial = { resultado: ult, rolagens: L.dados.length, dados: L.dados.slice(), site: true, abriuMao: !!L.abriuMao, fechado: !!L.fechado };
    if (L.abriuMao) x.feNoDestino = false;
    const novoL = Object.assign({}, L, { fichaId: x.id });
    LD.store.salvarPotencial(x, novoL).then(() => { livros[x.ownerId] = novoL; });
  }

  function blocoRolagem(f, c, o, adj, trava) {
    const p = f.potencial || {};
    const dados = p.dados || [];
    const mestre = LD.store.isMaster();
    const antigo = !dados.length && p.resultado !== '' && p.resultado != null;
    const L = livroDe(f);
    const saida = c.pot.rolou ? `<div class="pot-name">${esc(c.pot.emoji)} ${esc(c.pot.nome)}</div><div class="small">Resultado ${adj}${adj !== num(p.resultado) ? ` (ajustado pela Origem: ${o.somaRolagem ? '+15' : 'Linhagem'})` : ''} · ${c.pot.pp} PP · +${c.pot.pt} PT${c.pot.det ? ' · +1 Determinação' : ''}</div>${c.pot.preco ? `<div class="warn small">Preço: ${esc(c.pot.preco)}</div>` : ''}` : '<div class="muted italic">Sem resultado ainda.</div>';
    const historico = dados.length ? `<div class="small muted">Rolagens no site: ${dados.map((d, i) => (dados.length === 2 && i === 0) ? `<s>${d}</s>` : `<b>${d}</b>`).join(' → ')}${p.abriuMao ? ' · abriu mão da primeira' : ''}</div>` : '';
    let acoes = '';
    if (trava) acoes = '<p class="muted small">Ficha aprovada: o Potencial está fechado.</p>';
    else if (antigo) acoes = '<p class="muted small">Resultado antigo, do bot. Para rolar no site, peça à mestragem para zerar.</p>';
    else if (!dados.length && L === undefined && !LD.store.state.local) acoes = '<p class="muted small">Conferindo o seu registro de rolagens…</p>';
    else if (!dados.length && L && LD.store.get('personagens', L.fichaId) && L.fichaId !== f.id) acoes = `<p class="warn small">Você já rolou o Potencial na ficha <b>${esc(titulo(LD.store.get('personagens', L.fichaId)))}</b> (${L.dados.join(' → ')}). Cada pessoa rola uma vez. Para outro personagem, peça à mestragem.</p>`;
    else if (!dados.length && L) acoes = `<p class="small">Você já rolou o Potencial antes, numa ficha que foi apagada: <b>${L.dados.join(' → ')}</b>${L.abriuMao ? ' (abriu mão da primeira; sem Fé no Destino)' : ''}. A ficha nova usa o mesmo resultado.</p><button class="btn-primary" data-pot-herdar>Usar o resultado ${L.dados[L.dados.length - 1]}</button>`;
    else if (!dados.length) acoes = '<button class="btn-primary" data-pot-rolar>🎲 Rolar o Potencial (1d100)</button><p class="muted small">Cada pessoa rola no máximo 2 vezes, mesmo apagando a ficha e criando outra. Ficar com a primeira dá Fé no Destino (+' + LD.FE_NO_DESTINO + ' PT). Rolar de novo é abrir mão dela para sempre, e a segunda vale mesmo se for pior.</p>';
    else if (dados.length === 1 && !p.fechado) acoes = '<div class="btn-row"><button class="btn-primary" data-pot-ficar>Ficar com este (Fé no Destino +' + LD.FE_NO_DESTINO + ' PT)</button><button class="btn" data-pot-abrir>Abrir mão e rolar de novo</button></div>';
    else acoes = `<p class="small">${p.abriuMao ? '<b>Rolagem final.</b> Fé no Destino perdida para sempre.' : '<b>Rolagem final.</b> Fé no Destino: +' + LD.FE_NO_DESTINO + ' PT.'}</p>`;
    const doMestre = mestre ? `<details class="more"><summary>Mestragem: corrigir à mão</summary><div class="row">
        ${field('Resultado (só a mestragem)', input('potencial.resultado', p.resultado, 'type="number" min="1" max="100"'), 'Para corrigir à mão.')}
      </div>${checkbox('feNoDestino', f.feNoDestino && !p.abriuMao, 'Fé no Destino (+' + LD.FE_NO_DESTINO + ' PT)', '')}
      </details><div class="btn-row"><button class="btn" data-pot-zerar>🎲 Mestragem: liberar nova rolagem</button></div>` : '';
    return `<div class="row"><div class="pot-out">${saida}${historico}</div></div>${acoes}${doMestre}`;
  }

  /* ---------- 3. Atributos ---------- */
  function passoAtributos(el, f, c) {
    const o = LD.byKey(LD.ORIGENS, f.origem);
    const cap = R.tetoAtributo(f);
    const soma = LD.ATRIBUTOS.reduce((s, a) => s + num(f.atributos[a.key]), 0);
    const livres = LD.PONTOS_DE_ATRIBUTO - soma;
    const base = R.atributos(f, true);
    const aumPermitidos = [LD.MARCOS.atributo1, LD.MARCOS.atributo2].filter((n) => c.degrau >= n).length;
    el.innerHTML = `
      <h2>Atributos</h2>
      <p class="lead"><b>${LD.PONTOS_DE_ATRIBUTO} pontos</b> · até <b>${LD.TETO_CRIACAO}</b> em cada, já contando o +1 da Origem · teto <b>${cap}</b></p>
      <div class="points"><b>${livres}</b><span class="caps">pontos livres</span></div>
      <div class="attr-list">${LD.ATRIBUTOS.map((a) => {
        const p = num(f.atributos[a.key]);
        const fin = c.A[a.key];
        const bonus = base[a.key] - p;
        const daOrigem = R.atributoDeCriacao(f, a.key) - p;
        return `<div class="attr">
          <i class="dia"></i>
          <div title="${esc(a.desc)}"><div class="name">${esc(a.nome)}<small>${a.key}</small></div></div>
          ${stepper(a.key, p, travado(f) ? p : 0, Math.max(p, Math.min(LD.TETO_CRIACAO - daOrigem, p + Math.max(0, livres))))}
          <div class="val">${fin}${bonus ? `<small class="ok"> +${bonus}</small>` : ''}${fin !== base[a.key] ? '<small class="gold"> poder</small>' : ''}<div class="tiny muted">${(() => { const e = R.escalaAtributo(fin, c.classe); return esc(e.nome) + (e.classe ? ` · ${e.pct}% da Classe` : ''); })()}</div></div>
        </div>`;
      }).join('')}</div>
      ${o ? `<div class="subsect"><span>Bônus da Origem</span></div>
        <p class="muted">${esc(o.nome)}: ${o.bonus.fixo.length ? '+1 ' + o.bonus.fixo.join(', +1 ') : ''}${o.bonus.fixo.length && o.bonus.escolha ? ' e ' : ''}${o.bonus.escolha ? `+1 em ${o.bonus.opcoes.length === 6 ? 'qualquer um' : o.bonus.opcoes.join(' ou ')}` : ''}.</p>
        ${o.bonus.escolha ? `<div class="chips">${o.bonus.opcoes.map((k) => `<button class="chip ${f.origemBonus.includes(k) ? 'on' : ''}" data-ob="${k}">+1 ${k}</button>`).join('')}</div>` : ''}` : ''}
      ${aumPermitidos ? `<div class="subsect"><span>Aumentos pela Classe</span></div>
        <p class="muted">+1 num Atributo na Classe 2 e na 3,3 (até o teto, ${cap}). Você tem ${aumPermitidos}.</p>
        ${Array.from({ length: aumPermitidos }, (_, i) => `<label class="inline">Aumento ${i + 1} ${select('aum' + i, [{ key: '', nome: '—' }].concat(LD.ATRIBUTOS.map((a) => ({ key: a.key, nome: a.nome }))), f.aumentos[i] || '', 'data-aum="' + i + '"' + (travado(f) && f.aumentos[i] ? ' disabled' : ''))}</label>`).join(' ')}` : ''}
      <details class="ref"><summary>O que cada número significa na Classe ${R.fmtClasse(c.classe)}</summary>
        <table class="tbl"><thead><tr><th>Valor</th><th>Escala</th><th>Quanto da Classe</th></tr></thead><tbody>
        ${Array.from({ length: cap + 1 }, (_, i) => i).map((v) => { const e = R.escalaAtributo(v, c.classe); return `<tr class="${LD.ATRIBUTOS.some((a) => c.A[a.key] === v) ? 'hi' : ''}"><td>${v}</td><td>${esc(e.classe ? `${e.nome} (Classe ${e.classe})` : `Humano · ${e.nome}`)}</td><td>${e.pct}%</td></tr>`; }).join('')}
        </tbody></table></details>`;
    bindSteppers(el, (k, v) => mudar(f.id, (x) => { x.atributos[k] = v; }));
    el.querySelectorAll('[data-ob]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => {
      const k = b.dataset.ob; const n = o.bonus.escolha;
      if (x.origemBonus.includes(k)) x.origemBonus = x.origemBonus.filter((y) => y !== k);
      else x.origemBonus = x.origemBonus.concat(k).slice(-n);
    })));
    el.querySelectorAll('[data-aum]').forEach((s) => s.addEventListener('change', () => mudar(f.id, (x) => {
      const arr = x.aumentos.slice(); arr[+s.dataset.aum] = s.value; x.aumentos = arr.filter(Boolean);
    })));
  }

  /* ---------- 4. Poderes ---------- */
  function passoPoderes(el, f, c) {
    const ep = LD.byKey(LD.ESTILOS_PODER, f.estiloPoder);
    const temEscola = f.poderes.some((p) => (LD.byKey(LD.PODERES, p.base) || {}).escola);
    const treinado = f.origem === 'treinado';
    el.innerHTML = `
      <h2>Poderes</h2>
      <p class="lead"><b>${c.ppTotal} PP</b> · Grau máximo <b>${c.grauMax}</b></p>
      ${treinado ? `<p class="muted small">Treinados começam com 0 PP e ganham 4 a cada degrau de Ápice. Eles compram <b>Talentos de Ápice</b> (${LD.TALENTOS_APICE.map((k) => esc((LD.byKey(LD.PODERES, k) || {}).nome)).join(', ')}) ou equipamento (Falha Removível).</p>` : ''}
      <div class="row">
        ${field('Estilo de Poder', select('estiloPoder', [{ key: '', nome: 'Nenhum' }].concat(LD.ESTILOS_PODER.map((x) => ({ key: x.key, nome: x.nome }))), f.estiloPoder), 'Grátis.')}
        ${f.origem === 'desperto' ? field('Segunda Assinatura (Desperto)', select('assinatura2', [{ key: '', nome: '—' }].concat(LD.ESTILOS_PODER.filter((x) => x.key !== f.estiloPoder).map((x) => ({ key: x.key, nome: x.nome }))), f.assinatura2)) : ''}
        ${f.origem === 'arcano' || temEscola ? field('Tradição mágica', select('tradicao', [{ key: '', nome: '—' }].concat(LD.TRADICOES.map((x) => ({ key: x.key, nome: `${x.nome} (${x.attr})` }))), f.tradicao)) : ''}
      </div>
      ${ep ? `<div class="sig panel"><div><span class="caps">Núcleo</span> ${esc(ep.nucleo)}</div><div><span class="caps">Assinatura</span> ${esc(ep.assinatura)}</div><div><span class="caps">Manobra (2 Energia)</span> ${esc(ep.tecnica)}</div>
        ${f.assinatura2 ? `<div><span class="caps">2ª Assinatura</span> ${esc((LD.byKey(LD.ESTILOS_PODER, f.assinatura2) || {}).assinatura || '')}</div>` : ''}</div>` : ''}
      ${f.tradicao ? (() => { const t = LD.byKey(LD.TRADICOES, f.tradicao); return `<div class="sig panel"><div><span class="caps">Conjura com</span> ${t.attr} + ${(LD.byKey(LD.PERICIAS, t.pericia) || {}).nome || 'Ocultismo'}</div><div><span class="caps">Vantagem</span> ${esc(t.vantagem)}</div><div><span class="caps">Limite</span> ${esc(t.limite)}</div></div>`; })() : ''}

      ${blocoTecnica(f, c, true, true)}

      <div class="subsect"><span>Poderes da ficha</span><span class="tag ${f.poderes.length >= R.limitePoderes(f) ? 'warn' : ''}">${f.poderes.length} / ${R.limitePoderes(f)} poderes</span><span class="tag gold">${c.ppGastos} / ${c.ppTotal} PP</span></div>
      <div class="pow-play">${f.poderes.map((p) => poderResumo(f, p, c, `${num(p.grau) < c.grauMax ? `<button class="btn-primary small-btn" data-sobe="${esc(p.id)}" ${R.custoPoder(p).proximo > c.ppLivres ? 'disabled title="Faltam PP"' : ''}>Aprimorar (+${R.custoPoder(p).proximo} PP)</button>` : '<span class="tag">Grau máximo</span>'}${travado(f) ? '' : `<button class="btn" data-editp="${esc(p.id)}">Editar</button>`}<button class="btn plain" data-libp="${esc(p.id)}">Pôr na biblioteca</button>${travado(f) ? '' : `<button class="btn plain danger" data-rmp="${esc(p.id)}">Tirar</button>`}`)).join('') || '<div class="empty small-empty">Nenhum poder ainda.</div>'}</div>
      ${(() => {
        if (c.ppLivres <= 0) return '';
        const sobe = f.poderes.filter((p) => num(p.grau) < c.grauMax && R.custoPoder(p).proximo <= c.ppLivres && !(LD.byKey(LD.PODERES, p.base) || {}).cosmico);
        const baratos = f.poderes.length >= R.limitePoderes(f) ? [] : ['sentidos', 'adaptacao', 'movimento', 'armas_naturais'].filter((k) => !f.poderes.some((p) => p.base === k));
        return `<div class="caption"><b>Sobram ${c.ppLivres} PP.</b> Sugestões:
          ${sobe.map((p) => `<button class="btn" data-sobe="${esc(p.id)}">+1 Grau em ${esc(p.nome || '')} (${R.custoPoder(p).proximo} PP)</button>`).join(' ')}
          ${baratos.map((k) => `<button class="btn" data-barato="${k}" title="${esc(LD.byKey(LD.PODERES, k).efeito)}">${esc(LD.byKey(LD.PODERES, k).nome)} 1 (1 PP)</button>`).join(' ')}</div>`;
      })()}
      <div class="btn-row">
        ${f.poderes.length >= R.limitePoderes(f) ? `<span class="muted small">Limite de ${R.limitePoderes(f)} poderes. Aprimore os que já tem (mais um na Classe 2, 3 e 4).</span>` : `
        <button class="btn-primary" data-pronto>＋ Poder pronto</button>
        <button class="btn" data-novop>Montar do zero</button>
        <button class="btn" data-bib>Escolher da biblioteca</button>`}
        <a class="btn plain" href="#/poderes">Ver o catálogo</a>
      </div>

      ${temEscola || f.grimorio.length ? `
        <div class="subsect"><span>Grimório</span></div>
        <p class="muted">As escolas custam PP. Os feitiços, não.</p>
        <div class="atk-list">${f.grimorio.map((ft) => { const x = R.feitico(f, ft, c); return `
          <div class="atk">
            <div><div class="atk-n">${esc(ft.nome || 'Feitiço sem nome')}</div><div class="muted small">${esc(x.escola ? x.escola.nome : 'sem escola')} · ${esc((LD.byKey(LD.PODERES, ft.efeito) || {}).nome || '')} · Grau ${x.final} · CD ${x.cd} · ${esc(x.custo)}</div></div>
            ${travado(f) ? '' : `<button class="btn plain" data-editf="${esc(ft.id)}">Editar</button><button class="btn danger plain" data-rmf="${esc(ft.id)}">Tirar</button>`}
          </div>`; }).join('') || '<div class="empty small-empty">Grimório vazio.</div>'}</div>
        <div class="btn-row"><button class="btn" data-novof>＋ Criar feitiço</button></div>` : ''}`;

    bindCampos(el, f);
    ligarTecnica(el, f, c);
    const salvarPoder = (p) => mudar(f.id, (x) => {
      const i = x.poderes.findIndex((y) => y.id === p.id);
      if (i > -1) x.poderes[i] = p;
      else if (x.poderes.length >= R.limitePoderes(x)) LD.ui.toast(`Limite de ${R.limitePoderes(x)} poderes.`, 'erro');
      else x.poderes.push(p);
    });
    el.querySelectorAll('[data-sobe]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => { const p = x.poderes.find((y) => y.id === b.dataset.sobe); if (p) p.grau = num(p.grau) + 1; })));
    el.querySelectorAll('[data-barato]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => { const k = b.dataset.barato; x.poderes.push({ id: LD.store.newId('pd'), base: k, nome: LD.byKey(LD.PODERES, k).nome, grau: 1, extras: [], falhas: [], variacoes: [] }); })));
    const bPronto = el.querySelector('[data-pronto]'); if (bPronto) bPronto.addEventListener('click', () => LD.poderUI.escolherPronto(f, salvarPoder));
    const bNovo = el.querySelector('[data-novop]'); if (bNovo) bNovo.addEventListener('click', () => LD.poderUI.construtor({ ficha: f, onSave: salvarPoder }));
    const bBib = el.querySelector('[data-bib]'); if (bBib) bBib.addEventListener('click', () => LD.poderUI.escolherDaBiblioteca(f, salvarPoder));
    el.querySelectorAll('[data-editp]').forEach((b) => b.addEventListener('click', () => LD.poderUI.construtor({ ficha: f, poder: f.poderes.find((p) => p.id === b.dataset.editp), onSave: salvarPoder })));
    el.querySelectorAll('[data-rmp]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => { x.poderes = x.poderes.filter((p) => p.id !== b.dataset.rmp); })));
    el.querySelectorAll('[data-libp]').forEach((b) => b.addEventListener('click', () => LD.poderUI.publicar(f.poderes.find((p) => p.id === b.dataset.libp))));
    const salvarFeitico = (ft) => mudar(f.id, (x) => {
      const i = x.grimorio.findIndex((y) => y.id === ft.id);
      if (i > -1) x.grimorio[i] = ft; else x.grimorio.push(ft);
    });
    const nf = el.querySelector('[data-novof]'); if (nf) nf.addEventListener('click', () => LD.poderUI.construtorFeitico({ ficha: f, onSave: salvarFeitico }));
    el.querySelectorAll('[data-editf]').forEach((b) => b.addEventListener('click', () => LD.poderUI.construtorFeitico({ ficha: f, feitico: f.grimorio.find((x) => x.id === b.dataset.editf), onSave: salvarFeitico })));
    el.querySelectorAll('[data-rmf]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => { x.grimorio = x.grimorio.filter((y) => y.id !== b.dataset.rmf); })));
  }

  /* ---------- 5. Perícias ---------- */
  // O que a Perícia já está fazendo na ficha, calculado.
  function efeitoAgora(p, g, c) {
    const s = sinal;
    const m = {
      luta: `Acerto ${s(c.A.FOR + g)} · desarmado ${1 + Math.floor(g / 2)}d6`,
      laminas: `Acerto ${s(c.A.AGI + g)} · +${Math.floor(g / 2)}d6 na lâmina`,
      pontaria: `Acerto ${s(c.A.AGI + g)} · +${Math.floor(g / 2)}d6 na arma`,
      esquiva: `Defesa ${c.defesa} · Esquivar ${s(c.esquivar)}`,
      acrobacia: `Reflexos ${s(c.reflexos)}`,
      corrida: `Deslocamento ${c.deslocamento} m`,
      forca_bruta: `Empurrar +${g} m`,
      guarda: `Bloquear ${s(c.bloquear)}`,
      pesadas: `Acerto ${s(c.A.FOR + g)} · +${Math.floor(g / 2)}d6 na arma`,
      arremesso: `Acerto ${s(c.A.FOR + g)} · +${Math.floor(g / 2)}d6`,
      vitalidade: `Segundo Fôlego +${c.A.VIG + c.degrau + 2 * g} PV`,
      imunidade: `Contra veneno ${s(c.A.VIG + g)}`,
      aclimatacao: `Contra o ambiente ${s(c.A.VIG + g)}`,
      coragem: `Contra Medo ${s(c.A.VON + g)}`,
      resiliencia: `Fortitude ${s(c.fortitude)} · PV ${c.pvMax}`,
      folego: `Fôlego ${c.folego} rodadas${c.energiaAttr === 'VIG' ? ` · Energia ${c.energiaMax}` : ''}`,
      tatica: `Ler a Brecha ${s(c.brecha)}`,
      medicina: `Kit de Cura ${c.kitCura}`,
      ocultismo: `Conjurar ${s(c.A.INT + g)}`,
      percepcao: `Passiva ${c.percepcaoPassiva} · Iniciativa ${s(c.iniciativa)}`,
      concentracao: `Mente ${s(c.mente)}${c.energiaAttr === 'VON' ? ` · Energia ${c.energiaMax}` : ''}`,
      dominio: `Acerto dos poderes ${s(c.A.VON + g)}`,
      lideranca: `Ajudar dá +${2 + g}`
    };
    return m[p.key] || `Teste ${s(c.A[p.attr] + g)}`;
  }

  function passoTreino(el, f, c) {
    const teto = c.tetoPericia;
    const marcasP = R.marcasPericias(f);
    const sugestoes = c.ptLivres > 0 ? LD.PERICIAS.filter((p) => num(f.pericias[p.key]) < teto)
      .sort((a, b) => (b.efeito ? 1 : 0) - (a.efeito ? 1 : 0) || c.A[b.attr] - c.A[a.attr] || num(f.pericias[b.key]) - num(f.pericias[a.key])).slice(0, 6) : [];
    el.innerHTML = `
      <h2>Perícias</h2>
      <p class="lead"><b>${c.ptTotal} PT</b> · cada grau custa o número dele (grau 3 = 6 PT) · grau máximo <b>${teto}</b></p>
      ${sugestoes.length ? `<div class="caption"><b>Sobram ${c.ptLivres} PT.</b> Sugestões: ${sugestoes.map((p) => `<button class="btn" data-mais="${p.key}" title="${esc(p.efeito || p.desc)}">+1 ${esc(p.nome)}</button>`).join(' ')}</div>` : ''}
      ${LD.ATRIBUTOS.map((a) => `
        <div class="subsect"><span>${esc(a.nome)}</span><span class="tag">${a.key} ${c.A[a.key]}</span></div>
        <div class="per-list">${LD.PERICIAS.filter((p) => p.attr === a.key).map((p) => {
          const g = num(f.pericias[p.key]);
          return `<div class="per ${g ? 'on' : ''}">
            <div class="per-l"><span class="p-n" title="${esc(p.desc)}">${esc(p.nome)}${p.efeito ? ' <span class="star" title="' + esc(p.efeito) + '">★</span>' : ''}${marcaTag(marcasP[p.key])}</span>
              ${g ? `<span class="p-fx">${esc(efeitoAgora(p, R.grau(f, p.key), c))}</span>` : `<span class="p-desc">${esc(p.desc)}</span>`}</div>
            <div class="per-r"><span class="num">${sinal(c.A[p.attr] + R.grau(f, p.key))}</span>
              <div class="seg" data-pericia="${p.key}">${[0, 1, 2, 3, 4, 5].map((i) => `<button class="${g === i ? 'on' : ''}" data-g="${i}" ${i > teto || (travado(f) && i < g) ? 'disabled' : ''} title="${esc(LD.GRAUS_PERICIA[i])}: ${i} PT">${i || '—'}</button>`).join('')}</div></div>
          </div>`;
        }).join('')}</div>`).join('')}
      <details class="more" ${keep('pt-' + f.id)}><summary>De onde vêm os ${c.ptTotal} PT</summary><div class="pt-break">
        Base 10${c.pot.pt ? ` · Potencial +${c.pot.pt}` : ''}${c.fe ? ` · Fé no Destino +${c.fe}` : ''}${c.degrau > 1 ? ` · Degraus de Classe +${(f.origem === 'treinado' ? 4 : 2) * (c.degrau - 1)}` : ''}${c.defeitosPT ? ` · Defeitos +${c.defeitosPT}` : ''}${num(f.bonus.pt) ? ` · Bônus ${sinal(num(f.bonus.pt))}` : ''}${num(f.ptTreino) ? ` · Mestragem (treino) +${f.ptTreino}` : ''}${R.treinoDe(f).ptGanho ? ` · Treino +${R.treinoDe(f).ptGanho - 2 * R.treinoDe(f).trocas}` : ''}
        <b>= ${c.ptTotal}</b>. Gastos: Perícias ${c.ptPericias}, Qualidades ${c.ptQualidades}${c.ptOpcao ? `, dinheiro ${c.ptOpcao}` : ''}.
      </div></details>`;
    el.querySelectorAll('[data-pericia] [data-g]').forEach((b) => b.addEventListener('click', () => {
      const k = b.closest('[data-pericia]').dataset.pericia;
      mudar(f.id, (x) => { const g = num(b.dataset.g); if (g) x.pericias[k] = g; else delete x.pericias[k]; });
    }));
    el.querySelectorAll('[data-mais]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => { x.pericias[b.dataset.mais] = num(x.pericias[b.dataset.mais]) + 1; })));
  }

  /* ---------- 6. Traços e Fraquezas ---------- */
  function passoTracos(el, f, c) {
    el.innerHTML = `
      <h2>Traços e Fraquezas</h2>
      <p class="lead">A Fraqueza é obrigatória.</p>
      <div class="grid two">
        <div><div class="subsect"><span>Qualidades</span></div>
          <div class="trait-list">${LD.QUALIDADES.map((q) => `
            <label class="trait ${f.qualidades.includes(q.key) ? 'on' : ''} ${q.origem && q.origem !== f.origem ? 'dim' : ''}">
              <input type="checkbox" data-q="${q.key}" ${f.qualidades.includes(q.key) ? 'checked' + (travado(f) ? ' disabled' : '') : ''}>
              <span class="t-n" title="${esc(q.efeito)}">${esc(q.nome)}</span><span class="tag gold">${q.custo} PT</span><span class="t-e">${esc(q.efeito)}</span></label>`).join('')}</div></div>
        <div><div class="subsect"><span>Defeitos</span><span class="tag">${f.defeitos.length}/${LD.MAX_DEFEITOS}</span></div>
          <div class="trait-list">${LD.DEFEITOS.map((q) => `
            <label class="trait def ${f.defeitos.includes(q.key) ? 'on' : ''}">
              <input type="checkbox" data-d="${q.key}" ${f.defeitos.includes(q.key) ? 'checked' : ''} ${travado(f) || (!f.defeitos.includes(q.key) && f.defeitos.length >= LD.MAX_DEFEITOS) ? 'disabled' : ''}>
              <span class="t-n" title="${esc(q.efeito)}">${esc(q.nome)}</span><span class="tag ok">+${q.custo} PT</span><span class="t-e">${esc(q.efeito)}</span></label>`).join('')}</div></div>
      </div>

      <div class="subsect"><span>Fraquezas</span></div>
      <p class="muted small">Usar a Fraqueza em cena: +2 Energia e 1 Determinação.</p>
      ${R.fraquezasDe(f).filter((w) => w.fixa).map((w) => `<div class="weak fixa"><div class="weak-h"><b>${esc(w.nome)}</b><span class="tag">da Origem</span></div><div class="small">${esc(w.efeito)}</div></div>`).join('')}
      <div class="weak-list">${f.fraquezas.map((w, i) => `
        <div class="weak">
          <div class="weak-h">
            <input data-w="${i}" data-k="nome" value="${esc(w.nome)}" aria-label="Fraqueza">
            <select data-w="${i}" data-k="gravidade" aria-label="Gravidade">${LD.GRAVIDADES.map((g) => `<option value="${g.key}" ${(w.gravidade || 'leve') === g.key ? 'selected' : ''}>${g.nome}</option>`).join('')}</select>
            <button class="btn plain danger" data-rmw="${i}">Tirar</button>
          </div>
          ${(() => { const cat = w.key && LD.byKey(LD.FRAQUEZAS, w.key); const txt = cat ? cat.efeito : w.efeito; return txt ? `<div class="small">${esc(txt)}</div>` : ''; })()}
          <details class="more"><summary>Gatilho, efeito e frequência</summary><div class="row">
            ${field('Gatilho', `<input data-w="${i}" data-k="gatilho" value="${esc(w.gatilho || '')}" placeholder="Quando acontece">`)}
            ${field('Efeito', `<input data-w="${i}" data-k="efeito" value="${esc(w.efeito || '')}">`)}
            ${field('Frequência', `<input data-w="${i}" data-k="frequencia" value="${esc(w.frequencia || '')}" placeholder="Uma vez a cada duas edições">`)}
          </div></details>
        </div>`).join('')}</div>
      <div class="btn-row">
        <select data-addw><option value="">＋ Escolher uma Fraqueza…</option>${LD.FRAQUEZAS.filter((w) => !w.origem).map((w) => `<option value="${w.key}">${esc(w.nome)} (${(LD.byKey(LD.GRAVIDADES, w.gravidade) || {}).nome})</option>`).join('')}</select>
        <button class="btn" data-addw-propria>＋ Criar Fraqueza própria</button>
      </div>
      <details class="ref"><summary>Medidas de gravidade</summary><table class="tbl"><tbody>${LD.GRAVIDADES.map((g) => `<tr><td><b>${g.nome}</b></td><td>${esc(g.efeito)}</td></tr>`).join('')}</tbody></table></details>`;

    el.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('change', () => mudar(f.id, (x) => {
      x.qualidades = b.checked ? x.qualidades.concat(b.dataset.q) : x.qualidades.filter((k) => k !== b.dataset.q);
    })));
    el.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('change', () => mudar(f.id, (x) => {
      x.defeitos = b.checked ? x.defeitos.concat(b.dataset.d).slice(0, LD.MAX_DEFEITOS) : x.defeitos.filter((k) => k !== b.dataset.d);
    })));
    el.querySelectorAll('[data-w]').forEach((inp) => inp.addEventListener('change', () => mudar(f.id, (x) => { x.fraquezas[+inp.dataset.w][inp.dataset.k] = inp.value; })));
    el.querySelectorAll('[data-rmw]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => { x.fraquezas.splice(+b.dataset.rmw, 1); })));
    el.querySelector('[data-addw]').addEventListener('change', (e) => {
      const w = LD.byKey(LD.FRAQUEZAS, e.target.value); if (!w) return;
      mudar(f.id, (x) => { x.fraquezas.push({ key: w.key, nome: w.nome, efeito: w.efeito, gravidade: w.gravidade, gatilho: '', frequencia: '' }); });
    });
    el.querySelector('[data-addw-propria]').addEventListener('click', () => mudar(f.id, (x) => { x.fraquezas.push({ key: '', nome: 'Nova Fraqueza', efeito: '', gravidade: 'leve', gatilho: '', frequencia: '' }); }));
  }

  /* ---------- 7. Vida civil ---------- */
  function passoCivil(el, f, c) {
    const travado = f.aprovada && !LD.store.isMaster();
    const semLugar = R.hasTraco(f, 'sem_lugar');
    el.innerHTML = `
      <h2>Vida civil e dinheiro</h2>
      <div class="row">
        ${semLugar ? field('Começa com', '<div class="ro-val">US$ 0</div>', 'Sem Lugar: sem casa, sem emprego, sem dinheiro.') : field('Começa com', select('recursos', LD.DINHEIRO_PARTIDA.map((x) => ({ key: x.key, nome: `${x.nome} (${R.fmtUS(x.valor)})` })), Math.min(2, num(f.recursos, 1)), travado ? 'disabled' : ''), f.aprovada ? 'Congelado na aprovação.' : 'Rico (+US$ 15.000) e Sem Lugar (US$ 0) são Traços.')}
        ${f.origem === 'treinado' && !semLugar ? field('Família rica (Treinado)', checkbox('familiaRica', f.recursosOpcao === 'familia_rica', 'Troca 2 PT por US$ 10.000 iniciais', 'data-skip' + (travado ? ' disabled' : ''))) : ''}
        <div class="field"><label>Saldo agora</label><div class="ro-val">${esc(R.fmtUS(c.dinheiro))}</div><span class="hint">Inicial ${esc(R.fmtUS(c.dinheiroInicial))}${num(f.creditos) ? ` · créditos ${esc(R.fmtUS(f.creditos))}` : ''}${num(f.gastoTotal) ? ` · gastos ${esc(R.fmtUS(f.gastoTotal))}` : ''}</span></div>
      </div>
      ${LD.store.isMaster() ? checkbox('novaEgide', f.novaEgide, 'Faz parte da Nova Égide (o equipamento do Observatório é de graça e pode morar lá). Tirar a marca tira o que veio do Observatório.')
        : `<p class="small">${f.novaEgide ? '<span class="tag ok">🛡️ Nova Égide</span> O equipamento do Observatório é de graça.' : '<span class="tag">Fora da Nova Égide</span> Só a mestragem marca quem entra.'}</p>`}
      <div class="row" style="margin-top:16px">
        ${semLugar ? field('Emprego', '<div class="ro-val">—</div>', 'Sem Lugar.') : field('Emprego', input('vidaCivil.emprego', f.vidaCivil.emprego, 'placeholder="Entregadora, enfermeira, estudante…"'), `Salário: ${f.salario ? R.fmtUS(f.salario) + ' por semana' : 'a mestragem define na aprovação'}.`)}
        ${semLugar ? '' : field('Moradia', select('vidaCivil.moradia', [{ key: '', nome: '— escolha —' }].concat(LD.MORADIAS_TIPOS.filter((m) => m.key !== 'rua' && (m.key !== 'observatorio' || f.novaEgide)).map((m) => ({ key: m.key, nome: `${m.nome} · ${m.aluguel ? R.fmtUS(m.aluguel) + '/semana' : 'grátis'}` }))), (f.vidaCivil || {}).moradia || ''), 'O aluguel sai do saldo todo domingo.')}
        ${semLugar ? field('Onde mora', '<div class="ro-val">Na rua</div>', 'Sem Lugar.') : field('Bairro', `<input name="vidaCivil.mora" list="moradias" value="${esc(f.vidaCivil.mora)}"><datalist id="moradias">${MORADIAS.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`)}
      </div>
      ${checkbox('vidaCivil.identidadeSecreta', f.vidaCivil.identidadeSecreta, 'Tem identidade secreta')}
      ${field('Quem sabe', input('vidaCivil.quemSabe', f.vidaCivil.quemSabe, 'placeholder="A avó, um colega do DAME…"'))}
      ${field('A Perda', textarea('perda', f.perda, 'placeholder="O que o Eclipse, o Conclave ou a Noite de 2016 já tiraram do herói."'), 'As fichas são públicas.')}
      ${LD.store.isMaster() ? `<div class="subsect"><span>Mestragem</span></div>
        <div class="row">
          ${field('Bônus de PT', input('bonus.pt', f.bonus.pt, 'type="number"'))}
          ${field('Bônus de PP', input('bonus.pp', f.bonus.pp, 'type="number"'))}
          ${field('Bônus de Determinação', input('bonus.det', f.bonus.det, 'type="number"'))}
          ${field('PT de treino', input('ptTreino', f.ptTreino, 'type="number" min="0"'))}
          ${field('Classe (degrau)', select('ascensao', LD.DEGRAUS_CLASSE.map((v, i) => ({ key: i, nome: `${f.origem === 'treinado' ? 'Ápice' : 'Classe'} ${R.fmtClasse(v)} (degrau ${i + 1})` })), num(f.ascensao)))}
          ${field('Salário por semana', select('salario', LD.SALARIOS, num(f.salario)))}
          ${field('Boosts do dono no servidor', select('boosts', [{ key: 0, nome: 'Nenhum' }, { key: 1, nome: '💎 1 boost' }, { key: 2, nome: '💎💎 2 boosts' }], num(f.boosts)), 'Heróis e anti-heróis recebem o Patrocínio toda segunda (US$ 125 ou US$ 250). Vilões não recebem dinheiro: usam os benefícios de vilão.')}
        </div>` : ''}`;
    bindCampos(el, f, (x, k) => { if (k === 'recursos') x.recursos = num(x.recursos, 1); if (k === 'salario') x.salario = num(x.salario); if (k === 'boosts') x.boosts = num(x.boosts); if (k === 'ascensao') x.ascensao = R.clamp(num(x.ascensao), 0, 9); });
    const fr = el.querySelector('[name="familiaRica"]');
    if (fr) fr.addEventListener('change', () => mudar(f.id, (x) => { x.recursosOpcao = fr.checked ? 'familia_rica' : ''; }));
  }

  /* =====================================================================
   * Inventário
   * ===================================================================== */
  /* =====================================================================
   * Treino
   * ===================================================================== */
  function nomeArea(k) { const a = R.areasTreino().find((x) => x.key === k); return a ? a.nome : k; }
  function renderTreino(el, f, c) {
    const mestre = LD.store.isMaster();
    const t = R.treinoDe(f); const pode = R.podeTreinar(f);
    const st2 = st.treino = st.treino || {};
    const form = st2[f.id] = st2[f.id] || { area: 'luta', intensidade: 'duro', lugar: '', d20: '', nota: '' };
    const areas = R.areasTreino();
    const b = R.bonusTreino(f, form.area, form.lugar);
    const pen = penalidade(f, 'tudo');
    const it = LD.INTENSIDADES.find((i) => i.key === form.intensidade);
    const teto = R.tetoPTTreinoAcumulado(f); const noNivel = R.ptTreinoUsado(t);
    const marcas = Object.entries(t.marcas).filter(([, v]) => v > 0);
    const podeTrocar = (f.origem === 'arcano' && num(t.ptArea.magia) >= 2 * (t.trocas + 1)) || (f.origem === 'engenhoso' && num(t.ptArea.tecnologia) >= 2 * (t.trocas + 1));
    el.innerHTML = `
      <div class="treino-topo">
        <div class="tt-box"><span class="caps">Treinos na semana</span><b>${pode.naSemana}<small>/${pode.limite}</small></b></div>
        <div class="tt-box"><span class="caps">PT de treino até a ${esc(c.rotuloClasse)}</span><b>${noNivel}<small>/${teto}</small></b></div>
        <div class="tt-box"><span class="caps">PT ganhos no total</span><b>${t.ptGanho - 2 * t.trocas}</b>${t.trocas ? `<small class="muted">${t.trocas} trocados por PP</small>` : ''}</div>
      </div>
      ${marcas.length || t.distensao.length ? `<div class="marcas-row">${marcas.map(([k, v]) => `<span class="marca-chip"><b>${esc(nomeArea(k))}</b> ${'●'.repeat(Math.min(v, 5))}${'○'.repeat(Math.max(0, 5 - v))}${v > 5 ? ` +${v - 5}` : ''}</span>`).join('')}
        ${t.distensao.map((k) => `<span class="cond on" title="−2 nos treinos desta área até um descanso longo">Distensão: ${esc(nomeArea(k))}</span>`).join('')}</div>` : ''}
      ${!mestre ? `<p class="muted">O treino é escrito no chat. A mestragem anota aqui.${pode.ok ? '' : ' ' + esc(pode.motivo)}</p>` : ''}
      ${podeTrocar && mestre ? `<p><button class="btn" data-trocar>Trocar 2 PT de ${f.origem === 'arcano' ? 'Magia' : 'Tecnologia'} por 1 PP</button></p>` : ''}

      ${mestre ? `<div class="card treino-form">
        <h3>Anotar treino</h3>
        <div class="row">
          ${field('Área', select('t_area', areas.map((a) => ({ key: a.key, nome: a.nome })), form.area), `${esc(b.area.attr)} + ${esc(LD.byKey(LD.PERICIAS, b.area.pericia).nome)}`)}
          ${field('Intensidade', select('t_int', LD.INTENSIDADES.map((i) => ({ key: i.key, nome: `${i.nome} · CD ${i.cd} · ${i.marcas} Marca${i.marcas > 1 ? 's' : ''}` })), form.intensidade), esc(it.risco))}
          ${field('Onde', select('t_lugar', LD.LUGARES_TREINO.map((l) => ({ key: l.key, nome: l.nome + (l.obs && !R.obsConsertado(l.obs) ? ' (em obras, sem +2)' : l.key && (R.valeTreino(l.areas, form.area) || R.valeTreino(l.areas, b.area.pericia)) ? ' (+2)' : '') })), form.lugar))}
        </div>
        <div class="row">
          ${field('d20 do chat', '<input type="number" min="1" max="20" name="t_d20" value="' + esc(form.d20) + '" placeholder="vazio: o site rola">', R.eventoAtivo() ? 'Semana com Vantagem: anote o melhor de 2d20.' : '')}
          ${field('Link da cena', '<input name="t_nota" value="' + esc(form.nota) + '" placeholder="link da mensagem no Discord">')}
        </div>
        <div class="treino-rolar">
          <div class="big-mod">${sinal(b.total + pen.p)}</div>
          <div class="muted small">${esc(b.area.attr)} ${sinal(b.attr)} · Perícia ${sinal(b.pericia)}${b.lugar ? ' · lugar +2' : ''}${b.distensao ? ' · Distensão −2' : ''}${pen.p ? ` · ${esc(pen.motivos.join(', '))} ${pen.p}` : ''} contra CD ${it.cd}</div>
          <button class="btn primary" data-treinar>Anotar</button>
          ${pode.ok ? '' : `<div class="muted small warn">${esc(pode.motivo)}</div>`}
        </div>
      </div>` : ''}

      ${t.log.length ? `<div class="subsect"><span>Diário de treino</span></div>
        <div class="treino-log">${t.log.slice().reverse().map((e) => `<details class="tlog ${e.passou ? 't-ok' : 't-bad'}">
          <summary><span class="muted small">${esc(new Date(e.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }))}</span>
            <b>${esc(nomeArea(e.area))}</b> · ${esc((LD.INTENSIDADES.find((i) => i.key === e.intensidade) || {}).nome || '')}
            · ${e.total} vs CD ${e.cd} <span class="tag ${e.passou ? 'ok' : 'bad'}">${e.passou ? `+${e.marcas} Marca${e.marcas > 1 ? 's' : ''}` : 'falhou'}</span>
            ${e.novosPT ? `<span class="tag gold">+${e.novosPT} PT</span>` : ''}${e.lesao ? `<span class="tag bad">${esc(e.lesao)}</span>` : ''}${e.fadiga ? `<span class="tag warn">+${e.fadiga} Fadiga</span>` : ''}${mestre ? ` <button class="btn hit small" data-revogar="${num(e.quando)}" title="Só a mestragem: desfaz este treino">✕ Revogar</button>` : ''}</summary>
          <div class="tlog-body"><p class="muted small">d20 [${esc((e.dados || []).join(', '))}]${e.lugar ? ' · ' + esc((LD.LUGARES_TREINO.find((l) => l.key === e.lugar) || {}).nome || '') : ''}</p>
            ${e.cena ? (/^https?:\/\//.test(e.cena) ? `<p><a href="${esc(e.cena)}" target="_blank" rel="noopener">Ver a cena</a></p>` : `<p class="cena">${esc(e.cena)}</p>`) : ''}</div>
        </details>`).join('')}</div>` : '<p class="muted">Nenhum treino ainda.</p>'}`;

    const troca = el.querySelector('[data-trocar]');
    if (troca) troca.addEventListener('click', () => mudar(f.id, (x) => { const tt = R.treinoDe(x); tt.trocas += 1; x.treino = tt; }));
    if (!mestre) return;
    const redesenhar = () => { const fx = LD.fichas.ficha(f.id); renderTreino(el, fx, R.calc(fx)); };
    [['t_area', 'area'], ['t_int', 'intensidade'], ['t_lugar', 'lugar']].forEach(([n, k]) => {
      el.querySelector(`[name="${n}"]`).addEventListener('change', (e) => { form[k] = e.target.value; redesenhar(); });
    });
    el.querySelector('[name="t_d20"]').addEventListener('input', (e) => { form.d20 = e.target.value; });
    el.querySelector('[name="t_nota"]').addEventListener('input', (e) => { form.nota = e.target.value; });
    el.querySelectorAll('[data-revogar]').forEach((b) => b.addEventListener('click', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      const e = t.log.find((x) => num(x.quando) === num(b.dataset.revogar)); if (!e) return;
      const quando = new Date(num(e.quando)).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
      if (!LD.ui.confirmar(`Revogar o treino de ${nomeArea(e.area)} de ${quando}? Saem as Marcas${e.novosPT ? `, os ${e.novosPT} PT` : ''}${e.fadiga ? ', a Fadiga' : ''}${e.lesao ? ' e a Lesão' : ''} dele, e a vaga da semana volta.`)) return;
      let rev; mudar(f.id, (x) => { rev = R.revogarTreino(x, e.quando); });
      LD.ui.toast(rev ? `Treino de ${nomeArea(e.area)} revogado.` : 'Esse treino não está mais no diário.', rev ? undefined : 'erro');
    }));
    el.querySelector('[data-treinar]').addEventListener('click', () => {
      const fx = LD.fichas.ficha(f.id);
      const bb = R.bonusTreino(fx, form.area, form.lugar); const pp = penalidade(fx, 'tudo');
      const bonus = bb.total + pp.p;
      let natural = R.clamp(Math.floor(num(form.d20)), 0, 20); let dados;
      if (natural >= 1) { dados = [natural]; } else { const r = LD.ui.rolarTeste(`${titulo(fx)} · Treino de ${bb.area.nome} (${it.nome})`, bonus, { modo: R.eventoAtivo() ? 'vantagem' : 'normal', cd: it.cd }); natural = r.natural; dados = r.dados; }
      let entrada; const nota = form.nota.trim();
      form.d20 = ''; form.nota = '';
      mudar(f.id, (x) => { entrada = R.aplicarTreino(x, { area: form.area, intensidade: form.intensidade, lugar: form.lugar, cena: nota, natural, dados, total: natural + bonus }); });
      if (entrada) LD.ui.toast(entrada.passou ? `Passou: +${entrada.marcas} Marca${entrada.marcas > 1 ? 's' : ''} em ${bb.area.nome}${entrada.novosPT ? `, +${entrada.novosPT} PT` : ''}.${entrada.lesao ? ' Lesão: ' + entrada.lesao + '.' : ''}` : `Falhou.${entrada.lesao ? ' Lesão: ' + entrada.lesao + '.' : ''}`, entrada.lesao ? 'erro' : undefined);
    });
  }

  function blocoCarga(c) {
    const p = c.peso; const pct = Math.min(100, p.total / p.max * 100);
    const partes = [['Equipado', p.equipado], ['Kits', p.kits]].filter((x) => x[1] > 0).map(([n, v]) => `${n} ${R.kg(v)}`);
    if (p.fora > 0) partes.push(`Desequipado ${R.kg(p.fora)} (não conta)`);
    return `<div class="meter carga-m ${p.sobre ? 'sobre' : ''}">
        <div class="meter-h"><span class="caps">Carga</span><span class="tag ${p.sobre ? 'bad' : pct >= 80 ? 'warn' : 'ok'}">${p.sobre ? `Sobrecarregado: ${esc(R.kg(p.passa))} a mais` : `Livre: ${esc(R.kg(p.max - p.total))}`}</span></div>
        <div class="v">${esc(R.kg(p.total).replace(' kg', ''))}<small> / ${p.max} kg</small></div>
        <div class="bar hp ${p.sobre ? 'low' : pct >= 80 ? 'mid' : ''}"><i style="width:${pct}%"></i></div>
        ${partes.length ? `<small class="muted">${esc(partes.join(' · '))}</small>` : ''}
        ${p.sobre ? `<small><b>${esc(R.SOBRECARGA.texto)}</b> Desequipe itens para voltar ao normal.</small>` : ''}
      </div>`;
  }
  function renderInventario(el, f, c, editar) {
    const inv = f.inventario || [];
    const cats = LD.CATEGORIAS;
    // O peso de cada linha. A mestragem muda qualquer um; o jogador, só o dos itens livres (sem peso no catálogo).
    const pesoLinha = (x) => {
      if (!R.naMochila(x)) return `<div class="inv-peso muted">Não pesa${R.levando(x) ? '' : ' <span class="tag">Desequipado</span>'}</div>`;
      const b = R.pesoBase(x); const v = R.pesoItem(x);
      const muda = editar && (LD.store.isMaster() || !x.itemId) && !(b.por && !num(x.cargas));
      return `<div class="inv-peso">${muda ? `<input type="number" min="0" max="500" step="0.1" data-peso="${x.i}" value="${Math.round(v * 100) / 100}" aria-label="Peso de ${esc(x.nome)} em kg"> kg` : `<b>${esc(R.kg(v))}</b>`}${b.estimado ? ' <span class="muted">estimado</span>' : ''}${R.levando(x) ? '' : ' <span class="tag">Desequipado: não conta</span>'}</div>`;
    };
    el.innerHTML = `
      <div class="page-head" style="margin-bottom:12px">
        <div class="saldo-box">
          <div><span class="caps">Saldo</span><div class="saldo">${esc(R.fmtUS(c.dinheiro))}</div></div>
          ${R.ganhoSemanal(f) > 0 ? `<span class="tag ok">${esc(R.fmtUS(R.ganhoSemanal(f)))} cai sozinho toda segunda${f.semanaSalario === R.semanaAtual() ? ' · desta semana já caiu' : ''}</span>` : `<span class="muted small">Sem salário: a mestragem define.</span>`}
          ${f.novaEgide ? '<span class="tag ok">Nova Égide: Observatório grátis</span>' : ''}
        </div>
        <a class="btn-primary" href="#/loja/${esc(f.id)}">Ir à Loja</a>
      </div>
      ${blocoCarga(c)}
      ${inv.length ? cats.map((cat) => {
        const itens = inv.map((x, i) => Object.assign({ i }, x)).filter((x) => x.cat === cat.key);
        if (!itens.length) return '';
        return `<div class="subsect"><span>${esc(cat.nome)}</span></div>
          <div class="inv">${itens.map((x) => `
            <div class="inv-row ${R.levando(x) ? 'eq' : 'fora'}">
              <div><div class="i-n">${esc(x.nome)}</div>${pesoLinha(x)}
                <details class="more" style="margin-top:4px"><summary>Detalhes</summary><div class="small">${[x.dano ? 'Dano ' + x.dano : '', x.potencia ? 'Potência ' + x.potencia : '', x.protecao ? 'Proteção ' + x.protecao : '', x.defesa ? 'Defesa ' + sinal(x.defesa) : '', x.propriedades || ''].filter(Boolean).map(esc).join(' · ')}</div>
                <div class="tiny caps">${esc({ compra: 'Comprado', observatorio: 'Observatório', mestre: 'Dado pela mestragem', despojo: 'Despojo' }[x.origem] || '')}</div></details></div>
              ${x.municaoMax ? `<div class="inv-mun"><span class="tiny caps">Munição ${esc(LD.TIPOS_MUNICAO[x.municaoTipo] || 'letal')}</span>
                ${editar ? stepper('mun' + x.i, num(x.municao), 0, num(x.municaoMax)) : `<b>${num(x.municao)}/${num(x.municaoMax)}</b>`}
                ${editar ? Object.keys(LD.TIPOS_MUNICAO).map((t) => { const cx = inv.find((b) => b.municao === t && num(b.cargas) > 0 && R.levando(b)); return `<button class="btn plain" data-recarga="${x.i}" data-tipo="${t}" ${cx ? '' : 'disabled'} title="${cx ? 'Gasta 1 carga da caixa' : 'Sem caixa desse tipo equipada'}">Recarregar ${esc(LD.TIPOS_MUNICAO[t])}</button>`; }).join('') : ''}</div>` : ''}
              <div class="inv-c">${x.cargasMax ? `${editar ? stepper('carga' + x.i, num(x.cargas), 0, Math.max(num(x.cargasMax), num(x.cargas)) + 5) : `<b>${num(x.cargas)}</b>`}<span class="tiny muted">cargas</span>` : ''}</div>
              <div class="inv-a">
                ${editar ? `<button class="btn" data-eq="${x.i}" title="${R.levando(x) ? 'Fica para trás: não pesa e não pode ser usado' : 'Vai com você: pesa e pode ser usado'}">${R.levando(x) ? 'Desequipar' : 'Equipar'}</button>` : ''}
                ${editar ? `<button class="btn plain danger" data-rmi="${x.i}">Tirar</button>` : ''}
              </div>
            </div>`).join('')}</div>`;
      }).join('') : '<div class="empty">Mochila vazia. A Loja tem armas, proteção, gadgets, veículos e serviços.</div>'}
      ${editar ? `<div class="btn-row"><button class="btn" data-add-livre>＋ Item livre (despojo, presente)</button></div>` : ''}
      ${LD.store.isMaster() ? `<div class="subsect"><span>Dinheiro (mestragem)</span></div>
        <div class="btn-row"><label class="inline">Valor (US$) <input type="number" data-aj-valor placeholder="+500 ou −200" style="width:140px"></label>
        <label class="inline">Motivo <input data-aj-motivo placeholder="Recompensa, multa…" style="width:220px"></label>
        <button class="btn" data-ajuste>Lançar</button></div>` : ''}
      ${(f.extrato || []).length ? `<div class="subsect"><span>Extrato</span></div>
        <div class="tbl-wrap"><table class="tbl extrato"><tbody>${f.extrato.slice().reverse().slice(0, 25).map((x) => `<tr><td class="muted small">${esc(new Date(x.quando).toLocaleDateString('pt-BR'))}</td><td>${esc(x.motivo)}</td><td class="r ${x.valor < 0 ? 'neg' : 'pos'}">${x.valor < 0 ? '−' : '+'}${esc(R.fmtUS(Math.abs(x.valor)).replace('US$ ', 'US$ '))}</td></tr>`).join('')}</tbody></table></div>` : ''}
      ${(f.compras || []).length ? `<div class="subsect"><span>Compras</span></div>
        <table class="tbl"><tbody>${f.compras.slice().reverse().slice(0, 20).map((x) => `<tr><td class="muted small">${esc(new Date(x.quando).toLocaleDateString('pt-BR'))}</td><td>${esc(x.item)}</td><td class="small">${esc(x.resultado)}</td></tr>`).join('')}</tbody></table>` : ''}`;
    bindSteppers(el, (k, v) => mudar(f.id, (x) => {
      if (k.startsWith('mun')) x.inventario[+k.replace('mun', '')].municao = v;
      else x.inventario[+k.replace('carga', '')].cargas = v;
    }));
    el.querySelectorAll('[data-recarga]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => {
      const arma = x.inventario[+b.dataset.recarga]; const tipo = b.dataset.tipo;
      const caixa = x.inventario.find((i) => i.municao === tipo && num(i.cargas) > 0 && R.levando(i));
      if (!arma || !caixa) return;
      caixa.cargas = num(caixa.cargas) - 1; arma.municao = num(arma.municaoMax); arma.municaoTipo = tipo;
    })));
    const sal = el.querySelector('[data-salario]');
    if (sal) sal.addEventListener('click', () => mudar(f.id, (x) => {
      if (x.semanaSalario === R.semanaAtual()) return;
      if (!R.salarioDe(x)) return; x.semanaSalario = R.semanaAtual(); x.creditos = num(x.creditos) + num(x.salario);
      x.extrato = (x.extrato || []).concat({ quando: Date.now(), valor: num(x.salario), motivo: 'Salário da semana' }).slice(-80);
    }));
    const aj = el.querySelector('[data-ajuste]');
    if (aj) aj.addEventListener('click', () => {
      const v = num(el.querySelector('[data-aj-valor]').value); const m = el.querySelector('[data-aj-motivo]').value || 'Ajuste da mestragem';
      if (!v) return;
      mudar(f.id, (x) => {
        if (v > 0) x.creditos = num(x.creditos) + v; else x.gastoTotal = num(x.gastoTotal) - v;
        x.extrato = (x.extrato || []).concat({ quando: Date.now(), valor: v, motivo: m }).slice(-80);
      });
    });
    el.querySelectorAll('[data-eq]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => {
      const it = x.inventario[+b.dataset.eq]; if (it) R.equipar(it, !R.levando(it));
    })));
    el.querySelectorAll('[data-peso]').forEach((b) => b.addEventListener('change', () => mudar(f.id, (x) => {
      const it = x.inventario[+b.dataset.peso]; if (!it) return;
      const por = R.pesoBase(it).por; const v = R.clamp(num(b.value), 0, 500);
      it.peso = por && num(it.cargas) ? Math.round(v * por / num(it.cargas) * 1000) / 1000 : v;
    })));
    el.querySelectorAll('[data-rmi]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => { x.inventario.splice(+b.dataset.rmi, 1); })));
    const livre = el.querySelector('[data-add-livre]');
    if (livre) livre.addEventListener('click', () => {
      LD.ui.openDrawer({
        eyebrow: 'Inventário', title: 'Item livre',
        body: `${field('Nome', '<input name="nome" class="big">')}
          ${field('Categoria', select('cat', cats.map((x) => ({ key: x.key, nome: x.nome })), 'gadget'))}
          <div class="row">${field('Proteção', '<input name="protecao" type="number" min="0" max="10">')}${field('Defesa', '<input name="defesa" type="number" min="-3" max="5">')}${field('Cargas', '<input name="cargas" type="number" min="0" max="20">')}${field('Peso (kg)', '<input name="peso" type="number" min="0" max="500" step="0.1" placeholder="vazio: estimado">')}</div>
          ${field('Propriedades', '<textarea name="propriedades"></textarea>')}
          ${field('De onde veio', select('origem', [{ key: 'despojo', nome: 'Despojo' }, { key: 'mestre', nome: 'Dado pela mestragem' }, { key: 'compra', nome: 'Compra' }], 'despojo'))}`,
        foot: '<button class="btn-primary" data-ok>Pôr no inventário</button>',
        onMount: (d) => d.querySelector('[data-ok]').addEventListener('click', () => {
          const v = LD.ui.readForm(d.querySelector('.drawer-body'));
          if (!v.nome) { LD.ui.toast('Dê um nome ao item.', 'erro'); return; }
          mudar(f.id, (x) => { x.inventario.push({ uid: LD.store.newId('iv'), itemId: '', nome: v.nome, cat: v.cat, protecao: num(v.protecao), defesa: num(v.defesa), cargas: num(v.cargas), cargasMax: num(v.cargas), propriedades: v.propriedades, origem: v.origem, equipado: true, ...(String(v.peso == null ? '' : v.peso).trim() !== '' ? { peso: R.clamp(num(v.peso), 0, 500) } : {}) }); });
          LD.ui.closeDrawer();
        })
      });
    });
  }

  /* =====================================================================
   * História
   * ===================================================================== */
  function renderHistoria(el, f, c, editar) {
    const tracos = f.qualidades.concat(f.defeitos).map((k) => LD.byKey(LD.QUALIDADES, k) || LD.byKey(LD.DEFEITOS, k)).filter(Boolean);
    el.innerHTML = `
      <div class="hist ${editar ? '' : 'ro'}">
        ${field('Aparência', textarea('aparencia', f.aparencia, 'placeholder="Como os outros o veem, com e sem máscara."'))}
        ${field('História', textarea('historia', f.historia, 'rows="10" placeholder="De onde veio, o que viu, por que veste a máscara."'))}
        ${tracos.length ? `<div class="subsect"><span>De onde vêm os Traços</span></div>
          ${tracos.map((t) => field(t.nome, `<input name="tracoNotas.${t.key}" value="${esc((f.tracoNotas || {})[t.key] || '')}" placeholder="Uma frase.">`)).join('')}` : ''}
        ${field('Notas', textarea('notas', f.notas, 'rows="5"'))}
      </div>`;
    bindCampos(el, f);
    if (!editar) el.querySelectorAll('input,textarea').forEach((x) => { x.disabled = true; });
  }


  /* ---------- NSFW ---------- */
  // Perguntas e marcações padrão. A mestragem pode trocar a lista (fica em egide_config/nsfw).
  const NSFW_PADRAO = {
    perguntas: ['Orientação', 'O que o personagem procura (romance, casual, os dois)', 'Papel (dominante, submisso, versátil)', 'Ritmo (devagar, direto ao ponto)', 'Fetiches', 'Limites', 'Como prefere as cenas (explícitas, corte na hora H)', 'Notas para a mestragem'],
    marcacoes: ['Romance', 'Beijos e carícias', 'Cenas explícitas', 'Corte na hora H (fade to black)', 'Linguagem obscena', 'Dominação', 'Submissão', 'Amarras', 'Dor leve', 'Brinquedos', 'Exibicionismo', 'Voyeurismo', 'Mais de duas pessoas', 'Roleplay de autoridade', 'Ciúme e drama', 'Traição na história']
  };
  const chaveNsfw = (t) => R.slug(t).replace(/^o_que_o_personagem_procura.*/, 'procura').replace(/^papel.*/, 'papel').replace(/^ritmo.*/, 'ritmo').replace(/^como_prefere.*/, 'como_prefere');
  function nsfwConfig() {
    const cfg = LD.store.get('config', 'nsfw');
    return { perguntas: (cfg && cfg.perguntas && cfg.perguntas.length ? cfg.perguntas : NSFW_PADRAO.perguntas), marcacoes: (cfg && cfg.marcacoes && cfg.marcacoes.length ? cfg.marcacoes : NSFW_PADRAO.marcacoes) };
  }
  const OPCOES = [['sim', 'Sim'], ['talvez', 'Talvez'], ['nao', 'Não']];
  function renderNsfw(el, f, editar) {
    const cfg = nsfwConfig(); const n = f.nsfw;
    const mestre = LD.store.isMaster();
    const X = LD.SEXY.calc(f); const SX = LD.SEXY;
    const tagM = (l) => (l || []).map((m) => ` <span class="tag mk mk-${m.tipo}" title="${esc(m.txt)}">${{ des: 'Desv.', van: 'Vant.', menos2: '−2', nota: '!' }[m.tipo]}</span>`).join('');
    const traco = (t, lista, sinalTxt) => {
      const on = lista.includes(t.key);
      return `<label class="trait ${on ? 'on' : ''} ${sinalTxt === '+' ? 'def' : ''}"><input type="checkbox" data-sx="${sinalTxt === '+' ? 'fracos' : 'qualidades'}" value="${t.key}" ${on ? 'checked' : ''} ${editar ? '' : 'disabled'}>
        <span class="t-n">${esc(t.nome)}</span><span class="tag ${sinalTxt === '+' ? 'ok' : 'gold'}">${sinalTxt}${t.custo || t.ps} PS</span><span class="t-e">${esc(t.efeito)}</span>
        ${on && t.detalhe ? `<input class="sx-det" data-sx-det="${t.key}" value="${esc(X.d.detalhes[t.key] || '')}" placeholder="Qual?" ${editar ? '' : 'disabled'}>` : ''}</label>`;
    };
    const stPriv = LD.store.statusPrivado ? LD.store.statusPrivado() : 'ok';
    const avisoPriv = stPriv === 'ok' ? '' : `<div class="empty" style="margin-bottom:12px">${stPriv === 'carregando'
      ? 'Carregando a aba adulta… se ficar vazia, recarregue a página.'
      : `A aba adulta não carregou (${esc(stPriv)}). Mande print disto para a mestragem.`}</div>`;
    el.innerHTML = avisoPriv + `
      <div class="nsfw">
        <div class="subsect"><span>Pontos Sexy</span><span class="tag ${X.livres < 0 ? 'bad' : 'gold'}">${X.gastos} / ${X.total} PS</span></div>
        ${X.avisos.length ? `<div class="falta"><ol>${X.avisos.map((a) => `<li>${esc(a)}</li>`).join('')}</ol></div>` : ''}
        <p class="muted small">${SX.PS_INICIAIS} PS para gastar${X.ganhoFracos ? ` + ${X.ganhoFracos} dos Pontos Fracos` : ''}${X.d.bonusPS ? ` + ${X.d.bonusPS} da mestragem` : ''}. Atributo íntimo: 1 PS por ponto, até ${SX.TETO}. Teste íntimo = d20 + Atributo íntimo.</p>
        <div class="sx-attrs">${SX.ATRIBUTOS_INTIMOS.map((a) => `<div class="sx-attr">
          <div><b>${esc(a.nome)}</b>${tagM(X.marcas[a.key])}<div class="muted small">${esc(a.desc)}</div></div>
          ${editar ? stepper('sx_' + a.key, X.A[a.key], 0, f.aprovada && !mestre ? X.A[a.key] : (mestre ? SX.TETO : SX.TETO_CRIACAO)) : `<b class="num">${X.A[a.key]}</b>`}
          <button class="btn" data-sx-rolar="${a.key}">⚄ ${sinal(X.A[a.key] + (X.bonusFixo[a.key] || 0))}</button></div>`).join('')}</div>
        <div class="grid two">
          <div><div class="subsect"><span>Qualidades</span></div><div class="trait-list">${SX.QUALIDADES.map((t) => traco(t, X.d.qualidades, '')).join('')}</div></div>
          <div><div class="subsect"><span>Pontos Fracos</span><span class="tag">até +${SX.MAX_PS_FRACOS} PS</span></div><div class="trait-list">${SX.FRACOS.map((t) => traco(t, X.d.fracos, '+')).join('')}</div></div>
        </div>
        ${mestre ? `<div class="row" style="margin-top:10px">${field('Bônus de PS (mestragem)', `<input type="number" name="nsfw.bonusPS" value="${X.d.bonusPS}">`)}</div>` : ''}

        <div class="subsect"><span>Galeria</span><span class="tag">${n.galeria.length}/${MAX_GALERIA}</span></div>
        <div class="galeria">${n.galeria.map((url, i) => `<figure><a href="${esc(url)}" target="_blank" rel="noopener"><img src="${esc(url)}" alt="Imagem ${i + 1}" loading="lazy"></a>${editar ? `<button class="btn plain danger small-btn" data-gal-rm="${i}">Tirar</button>` : ''}</figure>`).join('') || '<p class="muted">Nenhuma imagem.</p>'}</div>
        ${editar && n.galeria.length < MAX_GALERIA ? `<div class="btn-row"><label class="btn">Enviar imagem<input type="file" accept="image/*" data-gal-file hidden multiple></label><input data-gal-url placeholder="ou cole um link (https://…)" style="min-width:260px"><button class="btn plain" data-gal-add>Pôr o link</button></div>` : ''}

        <div class="subsect"><span>Perguntas</span>${mestre ? '<button class="btn plain small-btn" data-nsfw-cfg>Editar perguntas e marcações</button>' : ''}</div>
        <div class="nsfw-perg">${cfg.perguntas.map((q) => field(q, textarea('nsfw.respostas.' + chaveNsfw(q), n.respostas[chaveNsfw(q)] || '', 'rows="3"'))).join('')}</div>

        <div class="subsect"><span>Concorda ou não</span></div>
        <div class="marcas">${cfg.marcacoes.map((m) => { const k = chaveNsfw(m); const v = n.marcas[k] || ''; return `<div class="marca"><span>${esc(m)}</span><div class="seg" data-marca="${esc(k)}">${OPCOES.map(([o, t]) => `<button class="${v === o ? 'on m-' + o : ''}" data-v="${o}" ${editar ? '' : 'disabled'}>${t}</button>`).join('')}</div></div>`; }).join('')}</div>
      </div>`;
    bindCampos(el, f, (x, k) => { if (k === 'nsfw.bonusPS') x.nsfw.bonusPS = num(x.nsfw.bonusPS); });
    if (!editar) { el.querySelectorAll('input,textarea').forEach((x) => { x.disabled = true; }); }
    bindSteppers(el, (k, v) => { if (k.startsWith('sx_')) mudar(f.id, (x) => { x.nsfw.atributos = Object.assign({}, x.nsfw.atributos, { [k.slice(3)]: v }); }); });
    el.querySelectorAll('[data-sx]').forEach((b) => b.addEventListener('change', () => mudar(f.id, (x) => {
      const lista = (x.nsfw[b.dataset.sx] || []).filter((k) => k !== b.value);
      if (b.checked) lista.push(b.value);
      x.nsfw[b.dataset.sx] = lista;
    })));
    el.querySelectorAll('[data-sx-det]').forEach((i) => i.addEventListener('change', () => mudar(f.id, (x) => { x.nsfw.detalhes = Object.assign({}, x.nsfw.detalhes, { [i.dataset.sxDet]: i.value.slice(0, 80) }); })));
    el.querySelectorAll('[data-sx-rolar]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.sxRolar; const a = LD.SEXY.ATRIBUTOS_INTIMOS.find((z) => z.key === k);
      const mk = X.marcas[k] || [];
      const modo = mk.some((m) => m.tipo === 'van') && !mk.some((m) => m.tipo === 'des') ? 'vantagem' : mk.some((m) => m.tipo === 'des') && !mk.some((m) => m.tipo === 'van') ? 'desvantagem' : 'normal';
      LD.ui.rolarTeste(`${titulo(f)} · ${a.nome}`, X.A[k] + (X.bonusFixo[k] || 0), { modo });
    }));
    el.querySelectorAll('[data-marca] [data-v]').forEach((b) => b.addEventListener('click', () => {
      const k = b.closest('[data-marca]').dataset.marca;
      mudar(f.id, (x) => { x.nsfw.marcas[k] = x.nsfw.marcas[k] === b.dataset.v ? '' : b.dataset.v; });
    }));
    el.querySelectorAll('[data-gal-rm]').forEach((b) => b.addEventListener('click', () => mudar(f.id, (x) => { x.nsfw.galeria.splice(+b.dataset.galRm, 1); })));
    const gf = el.querySelector('[data-gal-file]');
    if (gf) gf.addEventListener('change', () => {
      const arqs = [...gf.files].slice(0, MAX_GALERIA - n.galeria.length);
      Promise.all(arqs.map((a) => reduzirImagem(a, 640))).then((urls) => mudar(f.id, (x) => { x.nsfw.galeria = x.nsfw.galeria.concat(urls).slice(0, MAX_GALERIA); })).catch(() => LD.ui.toast('Não deu para ler a imagem.', 'erro'));
    });
    const ga = el.querySelector('[data-gal-add]');
    if (ga) ga.addEventListener('click', () => { const v = el.querySelector('[data-gal-url]').value.trim(); if (!linkDeImagemOk(v)) { LD.ui.toast(AVISO_LINK, 'erro'); return; } if (!/^https?:\/\//.test(v)) { LD.ui.toast('O link precisa começar com https://', 'erro'); return; } mudar(f.id, (x) => { x.nsfw.galeria = x.nsfw.galeria.concat(v).slice(0, MAX_GALERIA); }); });
    const cb = el.querySelector('[data-nsfw-cfg]');
    if (cb) cb.addEventListener('click', () => LD.ui.openDrawer({
      eyebrow: 'NSFW · para todas as fichas', title: 'Perguntas e marcações',
      body: `${field('Perguntas (uma por linha)', `<textarea data-cfg-p rows="10">${esc(cfg.perguntas.join('\n'))}</textarea>`)}
        ${field('Marcações de Sim / Talvez / Não (uma por linha)', `<textarea data-cfg-m rows="14">${esc(cfg.marcacoes.join('\n'))}</textarea>`, 'As respostas ficam guardadas pelo texto: mudar o texto de uma linha zera as respostas dela.')}`,
      foot: '<button class="btn-primary" data-cfg-salvar>Salvar</button>',
      onMount: (d) => d.querySelector('[data-cfg-salvar]').addEventListener('click', () => {
        const linhas = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 60);
        LD.store.save('config', { id: 'nsfw', perguntas: linhas(d.querySelector('[data-cfg-p]').value), marcacoes: linhas(d.querySelector('[data-cfg-m]').value) })
          .then(() => { LD.ui.closeDrawer(); LD.ui.toast('Perguntas salvas.'); });
      })
    }));
  }
  const MAX_GALERIA = 8;

  /* ---------- Alterações ---------- */
  function linhaAlteracao(a, comFicha) {
    let mud = a.mudancas || []; let cmd = a.comando || ''; let papel = a.papel || '';
    // Entradas no formato velho trazem o papel e o comando na primeira linha.
    if (!cmd && mud[0] && mud[0].startsWith('⌘ ')) { const t = mud[0].slice(2); const i = t.indexOf(' · '); papel = i > 0 ? t.slice(0, i) : ''; cmd = i > 0 ? t.slice(i + 3) : t; mud = mud.slice(1); }
    return `<div class="alt">
      <div class="alt-h"><span class="muted small">${esc(new Date(a.quando).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' }))}</span>
        <b>${esc(quemMostra(a.quem) || '?')}</b>${papel ? ` <span class="tag">${esc(papel)}</span>` : ''}${comFicha ? ` · <a href="#/ficha/${esc(a.fichaId)}">${esc(a.ficha || 'ficha')}</a>` : ''}</div>
      ${cmd ? `<div class="alt-cmd small"><span class="caps">Comando</span> ${esc(cmd)}</div>` : '<div class="alt-cmd small muted">Comando não registrado (entrada antiga).</div>'}
      <ul>${mud.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>`;
  }
  /* =====================================================================
   * Campanha: o que a história deu e cobrou. Só a mestragem edita; todos veem.
   * ===================================================================== */
  const LISTAS_CAMPANHA = [
    { key: 'missoes', nome: 'Missões', vazio: 'Nenhuma missão ainda.', campos: [['titulo', 'Missão', 'A Égide #1: O Chamado'], ['data', 'Quando', '01/11/2026'], ['texto', 'O que aconteceu', 'Resumo curto.']] },
    { key: 'vinculos', nome: 'Vínculos', vazio: 'Nenhum Vínculo ainda.', nivel: true, campos: [['nome', 'Com quem', 'Lia Sampaio'], ['texto', 'Como', 'Tirou ela da ponte.']] },
    { key: 'contatos', nome: 'Contatos', vazio: 'Nenhum Contato ainda.', campos: [['nome', 'Quem', 'Carlos Andrade'], ['area', 'Área', 'Enfermeiro do Hospital Central'], ['texto', 'Nota', 'Uma pergunta ou um favor pequeno por sessão.']] },
    { key: 'pistas', nome: 'Pistas', vazio: 'Nenhuma pista ainda.', campos: [['titulo', 'Pista', 'Fábrica 7'], ['texto', 'O que se sabe', 'A caixa saiu de barco pelo píer da Kael.']] },
    { key: 'consequencias', nome: 'Consequências', vazio: 'Nada pendente.', campos: [['titulo', 'O quê', 'Processo por roubo'], ['texto', 'Detalhe', 'Fiança de US$ 25.000 paga por "Amigo". Julgamento pendente.']] }
  ];
  // Mapa de Reputação (31/12): Governo no eixo Y, Kael no eixo X. Povo e Ficha no governo à parte.
  function repMapa(f, rep, mestre) {
    const W = 260, H = 260, cx = W / 2, cy = H / 2, esc2 = (W / 2 - 18) / 100;
    const x = cx + rep.kael * esc2, y = cy - rep.governo * esc2;
    const cor = rep.povo > 10 ? 'var(--ok, #3fae6a)' : rep.povo < -10 ? 'var(--bad, #d0473f)' : 'var(--gold, #c9a227)';
    const sinal2 = (v) => (v > 0 ? '+' : '') + v;
    const ctrl = (eixo, rot, val, min) => mestre ? `<div class="rep2-ctrl"><span class="caps">${rot}</span>
      <button class="btn sm" data-rep2="${eixo}:-10">−10</button><button class="btn sm" data-rep2="${eixo}:-1">−1</button>
      <input type="number" min="${min}" max="100" value="${val}" data-rep2-set="${eixo}" style="width:4.5em">
      <button class="btn sm" data-rep2="${eixo}:1">+1</button><button class="btn sm" data-rep2="${eixo}:10">+10</button></div>` : '';
    return `<div class="subsect"><span>Reputação</span></div>
      <div class="rep2" style="display:flex;flex-wrap:wrap;gap:1.2rem;align-items:flex-start">
        <svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Mapa de reputação" style="max-width:100%;flex:none">
          <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="none" stroke="currentColor" stroke-opacity=".25"/>
          <rect x="${cx - 10 * esc2}" y="${cy - 10 * esc2}" width="${20 * esc2}" height="${20 * esc2}" fill="currentColor" fill-opacity=".06"/>
          <line x1="${cx}" y1="12" x2="${cx}" y2="${H - 12}" stroke="currentColor" stroke-opacity=".35"/>
          <line x1="12" y1="${cy}" x2="${W - 12}" y2="${cy}" stroke="currentColor" stroke-opacity=".35"/>
          <text x="${cx}" y="11" text-anchor="middle" font-size="10" fill="currentColor" opacity=".75">GOVERNO · +100</text>
          <text x="${cx}" y="${H - 3}" text-anchor="middle" font-size="10" fill="currentColor" opacity=".75">GOVERNO · −100</text>
          <text x="6" y="${cy - 5}" font-size="10" fill="currentColor" opacity=".75">KAEL −100</text>
          <text x="${W - 6}" y="${cy - 5}" text-anchor="end" font-size="10" fill="currentColor" opacity=".75">KAEL +100</text>
          <circle cx="${x}" cy="${y}" r="${7 + rep.ficha / 20}" fill="${cor}" fill-opacity=".25"/>
          <circle cx="${x}" cy="${y}" r="5" fill="${cor}" stroke="#fff" stroke-width="1.5"><title>Governo ${sinal2(rep.governo)} · Kael ${sinal2(rep.kael)}</title></circle>
        </svg>
        <div style="flex:1;min-width:220px;display:grid;gap:.7rem">
          <div class="tt-box rep rep-${rep.povo < -10 ? 'neg' : rep.povo > 10 ? 'pos' : 'zero'}"><span class="caps">Com o povo</span>
            <b>${sinal2(rep.povo)} <small>${esc(rep.nome)}</small></b><small class="muted">${esc(rep.efeito)}</small>
            ${rep.povo !== rep.povoAnotado ? `<small class="muted">Anotada ${sinal2(rep.povoAnotado)}, com os Traços ${sinal2(rep.povo)}.</small>` : ''}
            ${ctrl('povo', 'Povo', rep.povoAnotado, -100)}</div>
          <div class="tt-box"><span class="caps">Com o Governo</span>
            <b>${sinal2(rep.governo)} <small>${esc(rep.governoFaixa.nome)}</small></b><small class="muted">${esc(rep.governoFaixa.efeito)}</small>
            ${ctrl('governo', 'Governo', rep.governo, -100)}</div>
          <div class="tt-box"><span class="caps">Com a Kael</span>
            <b>${sinal2(rep.kael)} <small>${esc(rep.kaelFaixa.nome)}</small></b><small class="muted">${esc(rep.kaelFaixa.efeito)}</small>
            ${ctrl('kael', 'Kael', rep.kael, -100)}</div>
          <div class="tt-box"><span class="caps">Ficha no governo</span>
            <b>${rep.ficha} <small>${esc(rep.fichaFaixa.nome)}</small></b>
            <div style="height:6px;border-radius:3px;background:rgba(127,127,127,.25);margin:.3rem 0 0"><div style="height:6px;border-radius:3px;width:${rep.ficha}%;background:var(--gold, #c9a227)"></div></div>
            <small class="muted">${esc(rep.fichaFaixa.efeito)}</small>
            ${ctrl('ficha', 'Ficha', rep.ficha, 0)}</div>
        </div>
      </div>`;
  }
  function renderCampanha(el, f, c) {
    const mestre = LD.store.isMaster();
    const k = R.campanhaDe(f); const rep = R.reputacaoDe(f);
    const formC = (st.campanha = st.campanha || {})[f.id] = (st.campanha || {})[f.id] || {};
    const prox = 3 - (k.patrulhas % 3);
    el.innerHTML = `
      <p class="camp-egide">${f.novaEgide ? '<span class="tag ok">🛡️ Membro da Nova Égide</span>' : '<span class="tag">Fora da Nova Égide</span>'}
        ${mestre ? `<button class="btn sm" data-egide>${f.novaEgide ? 'Tirar da Nova Égide' : 'Marcar como Nova Égide'}</button>` : ''}</p>
      ${repMapa(f, rep, mestre)}
      <div class="treino-topo">
        <div class="tt-box"><span class="caps">Patrulhas e Edições Especiais</span><b>${k.patrulhas}</b>
          <small class="muted">${R.ptDePatrulhas(f) ? `+${R.ptDePatrulhas(f)} PT já ganhos · ` : ''}próximo PT em ${prox}</small>
          ${mestre ? `<div class="btn-row"><button class="btn sm" data-pat="-1">−1</button><button class="btn sm" data-pat="1">+1</button></div>` : ''}</div>
        <div class="tt-box"><span class="caps">Dinheiro</span><b>${esc(R.fmtUS(R.dinheiro(f)))}</b><small class="muted">Recompensas e multas: Construção › Mestragem.</small></div>
      </div>
      ${LISTAS_CAMPANHA.map((L) => {
        const itens = k[L.key];
        const fm = formC[L.key] = formC[L.key] || {};
        return `<div class="subsect"><span>${L.nome}</span></div>
        ${itens.length ? `<div class="camp-list">${itens.map((x, i) => `<div class="camp-item">
          <div class="camp-head"><b>${esc(x.titulo || x.nome || '—')}</b>
            ${x.area ? `<span class="muted"> · ${esc(x.area)}</span>` : ''}${x.data ? `<span class="muted small"> · ${esc(x.data)}</span>` : ''}
            ${L.nivel ? `<span class="tag">Vínculo ${num(x.nivel)} · ${esc(LD.VINCULOS[R.clamp(num(x.nivel), 0, 3)])}</span>` : ''}
            ${mestre ? `<span class="camp-acoes">${L.nivel ? `<button class="btn sm" data-niv="${L.key}:${i}:-1">−</button><button class="btn sm" data-niv="${L.key}:${i}:1">+</button>` : ''}<button class="btn sm plain" data-del="${L.key}:${i}" title="Tirar">✕</button></span>` : ''}</div>
          ${x.texto ? `<p>${esc(x.texto)}</p>` : ''}</div>`).join('')}</div>` : `<p class="muted">${L.vazio}</p>`}
        ${mestre ? `<div class="camp-add row" data-lista="${L.key}">${L.campos.map(([ck, cn, ph]) => field(cn, `<input data-c="${ck}" value="${esc(fm[ck] || '')}" placeholder="${esc(ph)}">`)).join('')}
          <button class="btn" data-add="${L.key}">Adicionar</button></div>` : ''}`;
      }).join('')}`;
    if (!mestre) return;
    const salvar = (fn) => mudar(f.id, (x) => { x.campanha = R.campanhaDe(x); fn(x.campanha); if (x.campanha.rep2) { x.campanha.reputacao = x.campanha.rep2; delete x.campanha.rep2; } });
    el.querySelector('[data-egide]').addEventListener('click', () => {
      const tira = f.novaEgide;
      const perde = (f.inventario || []).filter((i) => i.origem === 'observatorio').map((i) => i.nome);
      if (tira && perde.length && !LD.ui.confirmar(`Tirar ${titulo(f)} da Nova Égide? Perde: ${perde.join(', ')}.`)) return;
      mudar(f.id, (x) => { x.novaEgide = !tira; }).then(() => LD.ui.toast(tira ? `${titulo(f)} saiu da Nova Égide.${perde.length ? ' Itens do Observatório devolvidos.' : ''}` : `${titulo(f)} agora é da Nova Égide.`));
    });
    el.querySelectorAll('[data-rep2]').forEach((b) => b.addEventListener('click', () => {
      const [eixo, d] = b.dataset.rep2.split(':');
      salvar((cp) => { const lim = eixo === 'ficha' ? [0, 100] : [-100, 100]; cp.rep2[eixo] = R.clamp(cp.rep2[eixo] + num(d), lim[0], lim[1]); });
    }));
    el.querySelectorAll('[data-rep2-set]').forEach((inp) => inp.addEventListener('change', () => {
      const eixo = inp.dataset.rep2Set;
      salvar((cp) => { const lim = eixo === 'ficha' ? [0, 100] : [-100, 100]; cp.rep2[eixo] = R.clamp(Math.round(num(inp.value)), lim[0], lim[1]); });
    }));
    el.querySelectorAll('[data-pat]').forEach((b) => b.addEventListener('click', () => salvar((cp) => { cp.patrulhas = Math.max(0, cp.patrulhas + num(b.dataset.pat)); })));
    el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { const [l, i] = b.dataset.del.split(':'); salvar((cp) => { cp[l].splice(num(i), 1); }); }));
    el.querySelectorAll('[data-niv]').forEach((b) => b.addEventListener('click', () => { const [l, i, d] = b.dataset.niv.split(':'); salvar((cp) => { const it = cp[l][num(i)]; if (it) it.nivel = R.clamp(num(it.nivel) + num(d), 0, 3); }); }));
    el.querySelectorAll('[data-lista]').forEach((box) => {
      const l = box.dataset.lista;
      box.querySelectorAll('[data-c]').forEach((inp) => inp.addEventListener('input', () => { formC[l][inp.dataset.c] = inp.value; }));
      box.querySelector('[data-add]').addEventListener('click', () => {
        const novo = {}; box.querySelectorAll('[data-c]').forEach((inp) => { if (inp.value.trim()) novo[inp.dataset.c] = inp.value.trim().slice(0, 1000); });
        if (!Object.keys(novo).length) { LD.ui.toast('Preencha pelo menos um campo.', 'erro'); return; }
        if (LISTAS_CAMPANHA.find((L) => L.key === l).nivel) novo.nivel = 1;
        formC[l] = {};
        salvar((cp) => { cp[l].push(novo); });
      });
    });
  }

  function renderAlteracoes(el, f) {
    const lista = LD.store.historico(f.id);
    el.innerHTML = lista.length ? `<div class="alt-list">${lista.map((a) => linhaAlteracao(a)).join('')}</div>` : '<p class="muted">Nenhuma alteração registrada ainda.</p>';
  }

  LD.fichas = { normalizar, ficha, mudar, titulo, aprovar, linhaAlteracao };
  LD.views.fichas = { titulo: 'Fichas', numeral: 'I', render: renderLista };
  LD.views.ficha = { titulo: 'Ficha', numeral: 'I', render: renderFicha };
})();
