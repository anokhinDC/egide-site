/*
 * Égide · dados
 * Firebase (as mesmas contas do site antigo) ou modo local (?local=1, só no navegador).
 * As coleções da Égide têm o prefixo "egide_" e não mexem nas antigas.
 */
(function () {
  const LD = (window.LD = window.LD || {});

  const firebaseConfig = {
    apiKey: 'AIzaSyA9vgfJ_fF0hmIZ95uytdW5ggZgpfm4WlI',
    authDomain: 'beyon-depths.firebaseapp.com',
    projectId: 'beyon-depths',
    storageBucket: 'beyon-depths.firebasestorage.app',
    messagingSenderId: '605571730206',
    appId: '1:605571730206:web:3b371ce0dc4c0a7ce4d70f'
  };

  const COLECOES = {
    personagens: 'egide_personagens',
    poderes: 'egide_poderes',
    itens: 'egide_itens',
    alteracoes: 'egide_alteracoes',
    config: 'egide_config',
    observatorio: 'egide_observatorio'
  };

  // Além do mestre, quem pode criar em cada coleção.
  const JOGADOR_PODE_CRIAR = { personagens: true, poderes: true, itens: false, alteracoes: true, config: false, observatorio: false };

  // Só estas contas são mestre (pelo UID, igual às regras do Firestore).
  const MESTRES_UID = ['IpASzdRz2mQon2abW7sNTKMbxCd2'];

  // Aba adulta: fica em egide_privado/{id da ficha}, que só o dono e a mestragem leem.
  // Na memória ela continua dentro da ficha (f.nsfw, f.adulto), então o resto do site não muda.
  const PRIVADOS = ['adulto', 'nsfw'];
  const COL_PRIVADO = 'egide_privado';

  const forceLocal = /[?&]local=1/.test(location.search);

  const state = {
    db: null, auth: null, user: null, local: true, ready: false, negadas: [], privado: {}, privadoPronto: false, base: {},
    data: { personagens: [], poderes: [], itens: [], alteracoes: [], config: [], observatorio: [] }
  };

  const listeners = new Set();
  const unsub = [];
  function emit() { listeners.forEach((fn) => { try { fn(state); } catch (e) { console.error(e); } }); }
  function id(prefixo) { return (prefixo || 'eg') + '_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }

  const lsKey = (col) => 'egide_' + col;
  function loadLocal() {
    Object.keys(COLECOES).forEach((col) => {
      try { const raw = localStorage.getItem(lsKey(col)); state.data[col] = raw ? JSON.parse(raw) : []; } catch (e) { state.data[col] = []; }
    });
    if (!state.data.itens.length && LD.seed) {
      state.data.itens = JSON.parse(JSON.stringify(LD.seed.itens));
      saveLocal('itens');
    }
  }
  function saveLocal(col) { try { localStorage.setItem(lsKey(col), JSON.stringify(state.data[col])); } catch (e) { console.warn(e); } }

  function isMaster() {
    if (state.local) return true;
    return !!(state.user && MESTRES_UID.includes(state.user.uid));
  }

  function uid() { return state.local ? 'local' : (state.user && state.user.uid) || ''; }
  function userName() { return state.local ? 'local' : ((state.user && state.user.email) || '').split('@')[0]; }

  function canEdit(col, item) {
    if (state.local) return true;
    if (!state.user) return false;
    if (isMaster()) return true;
    if (!item) return !!JOGADOR_PODE_CRIAR[col];
    return item.ownerId === state.user.uid;
  }

  function startListeners() {
    unsub.splice(0).forEach((u) => u && u());
    state.negadas = [];
    if (!state.user) {
      Object.keys(state.data).forEach((k) => (state.data[k] = []));
      state.ready = true; emit(); return;
    }
    const faltam = new Set(INICIAIS);
    const liberar = () => { if (!state.ready) { state.ready = true; emit(); } };
    state._respondeu = (col) => { faltam.delete(col); if (!faltam.size) liberar(); };
    setTimeout(() => {
      if (state.ready) return;
      LD.ui && LD.ui.toast('Algumas coleções demoraram a responder. Se faltar algo, recarregue a página.', 'erro');
      liberar();
    }, 8000);
    ouvindo.clear();
    state.privado = {};
    INICIAIS.forEach(ouvir);
    ouvirPrivado();
    // Coleções pedidas por uma página antes do login começam agora.
    pedidas.forEach(ouvir);
  }

  // Cada documento lido conta na cota diária do Firebase: as fichas e a config carregam ao abrir;
  // o resto só quando uma página pede (LD.store.need).
  const INICIAIS = ['personagens', 'config', 'observatorio'];
  const ouvindo = new Set();
  const pedidas = new Set();
  function ouvir(col) {
    if (ouvindo.has(col) || !state.db || !state.user) return;
    ouvindo.add(col);
    const name = COLECOES[col];
    // O log de alterações: só as 60 mais recentes.
    const fonte = col === 'alteracoes' ? state.db.collection(name).orderBy('quando', 'desc').limit(60) : state.db.collection(name);
    unsub.push(fonte.onSnapshot(
      (snap) => { state.data[col] = snap.docs.map((d) => Object.assign({}, d.data(), { id: d.id })); if (col === 'personagens') { guardarBase(snap); mesclarPrivado(); } state._respondeu && state._respondeu(col); emit(); },
      (err) => {
        console.error('Firestore', name, err);
        if (err && err.code === 'permission-denied' && !state.negadas.includes(name)) state.negadas.push(name);
        else LD.ui && LD.ui.toast(`Erro ao ler ${name}: ${err.message}`, 'erro');
        state._respondeu && state._respondeu(col); emit();
      }
    ));
  }
  // Histórico de uma ficha só. A lista geral traz 60 linhas de todas as fichas juntas, e a mesa cheia gasta isso em horas.
  // Sem orderBy: com o where, ele pediria um índice novo no Firestore. A ordem é feita na tela.
  const historicos = {};
  function historico(fichaId) {
    if (!historicos[fichaId]) {
      const h = historicos[fichaId] = { lista: [], pedido: false };
      if (state.db && state.user) {
        h.pedido = true;
        state.db.collection(COLECOES.alteracoes).where('fichaId', '==', fichaId).get()
          .then((snap) => { h.lista = snap.docs.map((d) => Object.assign({}, d.data(), { id: d.id })); emit(); })
          .catch((e) => { console.warn('Histórico da ficha', e); });
      } else if (!state.local) delete historicos[fichaId];
    }
    const juntos = new Map(((historicos[fichaId] || {}).lista || []).map((x) => [x.id, x]));
    state.data.alteracoes.forEach((x) => { if (x.fichaId === fichaId) juntos.set(x.id, x); });
    return [...juntos.values()].sort((x, y) => y.quando - x.quando);
  }
  // Base de cada ficha: a última versão que veio do servidor. Ao salvar, só vão os campos que mudaram em
  // relação a ela. Assim uma aba aberta há dias (ou um celular que dormiu) não regrava por cima o que o bot
  // ou a mestragem gravaram nesse meio-tempo (ex.: o treino do Quasar de 02/12, apagado por uma aba velha).
  function guardarBase(snap) {
    if (snap.metadata && snap.metadata.hasPendingWrites) {
      // Versão com escrita local ainda pendente: atualiza só as fichas que não têm escrita pendente.
      snap.docs.forEach((d) => { if (!d.metadata.hasPendingWrites) state.base[d.id] = JSON.parse(JSON.stringify(d.data())); });
      return;
    }
    const nova = {};
    snap.docs.forEach((d) => { nova[d.id] = JSON.parse(JSON.stringify(d.data())); });
    state.base = nova;
  }
  const simples = (v) => v && typeof v === 'object' && !Array.isArray(v);
  // Lista [caminho, valor] de tudo o que mudou de "antes" para "depois" (objetos descem até 4 níveis;
  // listas e valores simples vão inteiros). Campo que sumiu vai como apagar.
  // Campo da mestragem que ainda não existe na ficha: o site não o cria pela mão do jogador (as regras do
  // Firestore recusariam a gravação inteira). Foi o que o tecnicaOk vazio fez com as fichas antigas em 23/12.
  // Campo novo só da mestragem: pôr aqui e em camposDaMestragemIguais (firestore.rules).
  const SO_MESTRAGEM = ['nivel', 'bonus', 'ptTreino', 'ascensao', 'bonusPV', 'aprovada', 'salario', 'boosts', 'inicialFixo', 'tecnicaOk', 'treino'];
  function diferencas(depois, antes, caminho, out, nivel) {
    const chaves = new Set(Object.keys(depois || {}).concat(Object.keys(antes || {})));
    chaves.forEach((k) => {
      const a = (depois || {})[k]; const b = (antes || {})[k];
      if (JSON.stringify(a) === JSON.stringify(b)) return;
      if (!caminho.length && b === undefined && SO_MESTRAGEM.includes(k) && !isMaster()) return;
      const c = caminho.concat(k);
      if (simples(a) && simples(b) && nivel < 4) { diferencas(a, b, c, out, nivel + 1); return; }
      out.push([c, a === undefined ? firebase.firestore.FieldValue.delete() : a]);
    });
    return out;
  }
  function gravarPublico(ref, publico) {
    const base = state.base[publico.id];
    if (!base) return ref.set(publico, { merge: true });
    const semPriv = Object.assign({}, base); PRIVADOS.forEach((k) => delete semPriv[k]);
    const difs = diferencas(publico, semPriv, [], [], 1);
    if (!difs.length) return Promise.resolve();
    const args = [];
    difs.forEach(([c, v]) => { args.push(new firebase.firestore.FieldPath(...c), v); });
    return ref.update(...args).then(() => {
      // A base passa a ser o que acabou de ser gravado (o servidor confirma no próximo retrato).
      state.base[publico.id] = Object.assign({}, base, JSON.parse(JSON.stringify(publico)));
    }).catch((e) => {
      if (e && e.code === 'not-found') return ref.set(publico);
      throw e;
    });
  }
  // Mesma ideia dentro de um lote (ficha + aba adulta juntas).
  function loteDiferencas(lote, ref, publico) {
    const base = state.base[publico.id];
    if (!base) { lote.set(ref, publico, { merge: true }); return; }
    const semPriv = Object.assign({}, base); PRIVADOS.forEach((k) => delete semPriv[k]);
    const difs = diferencas(publico, semPriv, [], [], 1);
    if (!difs.length) return;
    const args = [];
    difs.forEach(([c, v]) => { args.push(new firebase.firestore.FieldPath(...c), v); });
    lote.update(ref, ...args);
  }
  function statusPrivado() {
    return state.privadoErro ? 'erro: ' + state.privadoErro : state.privadoPronto ? 'ok' : 'carregando';
  }
  function mesclarPrivado() {
    state.data.personagens.forEach((f) => {
      const p = state.privado[f.id];
      if (!p) return;
      PRIVADOS.forEach((k) => { if (k in p) f[k] = p[k]; });
    });
  }
  function ouvirPrivado() {
    if (!state.db || !state.user) return;
    const base = state.db.collection(COL_PRIVADO);
    const fonte = isMaster() ? base : base.where('ownerId', '==', state.user.uid);
    state.privadoPronto = false;
    state.privadoErro = false;
    // includeMetadataChanges: com o cache do navegador ligado, a primeira resposta vem do cache e, se o
    // servidor tiver o mesmo conteúdo, o Firestore não manda outra. Sem isso a aba adulta nunca "chegava"
    // para os jogadores (o mestre via porque o cache dele estava vazio).
    unsub.push(fonte.onSnapshot({ includeMetadataChanges: true },
      (snap) => {
        // Para GRAVAR, só confia no que veio do servidor; para MOSTRAR, o cache já serve.
        if (snap.metadata.fromCache && !state.privadoPronto) {
          snap.docs.forEach((d) => { state.privado[d.id] = d.data(); }); mesclarPrivado(); emit();
          return;
        }
        state.privado = {}; snap.docs.forEach((d) => { state.privado[d.id] = d.data(); });
        state.privadoPronto = true; mesclarPrivado(); emit();
      },
      (err) => {
        state.privadoErro = (err && err.code) || 'erro';
        console.warn('Aba adulta (egide_privado) indisponível pela busca; lendo ficha por ficha.', err && err.code);
        ouvirPrivadoPorFicha();
      }));
  }
  // Plano B: lê a aba adulta de cada ficha do jogador pelo ID (a regra confere o dono documento a documento).
  const privadoPorFicha = new Set();
  function ouvirPrivadoPorFicha() {
    if (!state.db || !state.user) return;
    const minhas = state.data.personagens.filter((f) => f.ownerId === state.user.uid);
    let faltam = minhas.length;
    if (!faltam) { state.privadoPronto = true; emit(); }
    minhas.forEach((f) => {
      if (privadoPorFicha.has(f.id)) return;
      privadoPorFicha.add(f.id);
      unsub.push(state.db.collection(COL_PRIVADO).doc(f.id).onSnapshot(
        (d) => {
          if (d.exists) state.privado[f.id] = d.data(); else delete state.privado[f.id];
          if (--faltam <= 0) state.privadoPronto = true;
          state.privadoErro = false; mesclarPrivado(); emit();
        },
        (err) => { state.privadoErro = (err && err.code) || 'erro'; console.warn('Aba adulta da ficha', f.id, err && err.code); emit(); }));
    });
  }

  function need(...cols) {
    cols.forEach((c) => { pedidas.add(c); if (!state.local) ouvir(c); });
  }

  function init() {
    if (!forceLocal && window.firebase && firebaseConfig.apiKey) {
      try {
        firebase.initializeApp(firebaseConfig);
        state.db = firebase.firestore();
        // Cache local: ao recarregar a página, o Firebase só cobra os documentos que mudaram.
        state.db.enablePersistence({ synchronizeTabs: true }).catch((e) => console.warn('Cache do Firestore indisponível', e && e.code));
        state.auth = firebase.auth();
        state.local = false;
      } catch (e) { console.warn('Firebase indisponível, modo local.', e); }
    }
    if (state.local) { loadLocal(); state.ready = true; emit(); return; }
    state.auth.onAuthStateChanged((user) => { state.user = user; startListeners(); });
  }

  // Log de alterações das fichas: guarda como a ficha estava e, depois de 4 s sem mudança, grava uma entrada com
  // quem mudou, com que papel, por qual comando (o botão ou campo da tela, ou o rótulo de um script) e o que mudou.
  const pendentes = {};
  // Último comando na tela: o botão clicado ou o campo alterado, com a página e a aba.
  let ultimoComando = null;
  let acaoManual = null;
  function abaAtual() {
    if (typeof document === 'undefined') return '';
    const b = document.querySelector('[data-aba].on, [data-aba].active, [data-aba][aria-selected="true"]');
    return b ? b.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function pagina() {
    if (typeof location === 'undefined') return '';
    const h = (location.hash || '#/').replace(/^#\/?/, '').split('/')[0] || 'início';
    const aba = abaAtual();
    return h + (aba ? ` › ${aba}` : '');
  }
  function descreverAlvo(el) {
    const alvo = el.closest('button, a, summary, select, textarea, input, [data-abrir], [role="button"]');
    if (!alvo) return '';
    const limpa = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(alvo.tagName)) {
      const box = alvo.closest('.field, label, .stepper, .row > div');
      const rot = limpa(alvo.getAttribute('aria-label') || (box && (box.querySelector('label, .lbl, .caps') || {}).textContent) || alvo.placeholder || alvo.name || alvo.dataset.k || alvo.tagName.toLowerCase());
      const val = alvo.type === 'checkbox' ? (alvo.checked ? 'marcado' : 'desmarcado') : alvo.tagName === 'SELECT' ? limpa((alvo.selectedOptions[0] || {}).textContent) : '';
      return `campo "${rot}"${val ? ` (${val})` : ''}`;
    }
    const txt = limpa(alvo.getAttribute('title') || alvo.getAttribute('aria-label') || alvo.textContent);
    const ctx = alvo.closest('[data-k], .stepper, .medidor, .tt-box');
    const ctxTxt = ctx && ctx !== alvo ? limpa((ctx.querySelector('label, .lbl, .caps, b') || {}).textContent) : '';
    return `botão "${txt || '?'}"${ctxTxt && ctxTxt !== txt ? ` em ${ctxTxt}` : ''}`;
  }
  if (typeof document !== 'undefined') {
    const anotar = (e) => { try { const d = descreverAlvo(e.target); if (d) ultimoComando = { txt: d, pagina: pagina(), quando: Date.now() }; } catch (_) { /* nada */ } };
    document.addEventListener('click', anotar, true);
    document.addEventListener('change', anotar, true);
  }
  // Scripts e rotinas automáticas dão nome ao que fazem: LD.store.acao('Ajuste da mestragem') ou window.LD_ACAO.
  function acao(txt) { acaoManual = txt ? { txt: String(txt).slice(0, 160), quando: Date.now() } : null; }
  function comandoAgora() {
    const agora = Date.now();
    if (typeof window !== 'undefined' && window.LD_ACAO) return `Script: ${String(window.LD_ACAO).slice(0, 160)}`;
    if (acaoManual && agora - acaoManual.quando < 5000) return acaoManual.txt;
    if (ultimoComando && agora - ultimoComando.quando < 4000) return `Tela (${ultimoComando.pagina}): ${ultimoComando.txt}`;
    return 'Sem clique na tela: script, console ou rotina automática';
  }
  function registrarAlteracao(antes, depois) {
    const k = depois.id;
    if (!antes) { gravarAlteracao(depois, ['Ficha criada.'], [comandoAgora()]); return; }
    if (!pendentes[k]) pendentes[k] = { antes: JSON.parse(JSON.stringify(antes)), comandos: [] };
    const cmd = comandoAgora();
    if (!pendentes[k].comandos.includes(cmd)) pendentes[k].comandos.push(cmd);
    clearTimeout(pendentes[k].timer);
    pendentes[k].timer = setTimeout(() => {
      const p = pendentes[k]; delete pendentes[k];
      const agora = state.data.personagens.find((x) => x.id === k);
      if (!agora || !LD.alteracoes) return;
      const mudancas = LD.alteracoes.descrever(p.antes, agora);
      if (mudancas.length) gravarAlteracao(agora, mudancas, p.comandos);
    }, 4000);
  }
  // Saindo da página: grava o que ainda estava esperando.
  window.addEventListener('pagehide', () => {
    Object.keys(pendentes).forEach((k) => {
      const p = pendentes[k]; clearTimeout(p.timer); delete pendentes[k];
      const agora = state.data.personagens.find((x) => x.id === k);
      if (agora && LD.alteracoes) { const m = LD.alteracoes.descrever(p.antes, agora); if (m.length) gravarAlteracao(agora, m, p.comandos); }
    });
  });
  function papelDe(f) {
    if (typeof window !== 'undefined' && window.LD_AUTOR) return 'Mestragem (script)';
    if (isMaster()) return 'Mestragem';
    return f.ownerId && f.ownerId === uid() ? 'Dono da ficha' : 'Outro jogador';
  }
  function gravarAlteracao(f, mudancas, comandos) {
    const comando = (comandos || []).join(' · ').slice(0, 400);
    const reg = {
      id: id('al'), fichaId: f.id, ficha: f.codinome || f.nome || 'Herói sem nome',
      quem: (typeof window !== 'undefined' && window.LD_AUTOR) ? window.LD_AUTOR : userName(), quemUid: uid(),
      papel: papelDe(f), comando, pagina: pagina().slice(0, 120), quando: Date.now(), mudancas: mudancas.slice(0, 60)
    };
    state.data.alteracoes.unshift(reg);
    if (state.local) { state.data.alteracoes = state.data.alteracoes.slice(0, 400); saveLocal('alteracoes'); emit(); return; }
    emit();
    const col = state.db.collection(COLECOES.alteracoes).doc(reg.id);
    col.set(reg).catch(() => {
      // Regras antigas do Firestore: grava no formato velho, com o papel e o comando como primeira linha.
      const velho = { id: reg.id, fichaId: reg.fichaId, ficha: reg.ficha, quem: reg.quem, quemUid: reg.quemUid, quando: reg.quando,
        mudancas: [`⌘ ${reg.papel} · ${comando || '?'}`.slice(0, 300)].concat(reg.mudancas).slice(0, 25) };
      col.set(velho).catch((e) => console.warn('Log de alterações', e));
    });
  }

  // Ficha: a aba adulta vai para egide_privado e sai do documento público. Se a parte privada
  // não gravar (regras antigas), a ficha é salva inteira como antes, para não perder nada.
  function salvarFicha(clean) {
    const publico = JSON.parse(JSON.stringify(clean));
    const priv = { ownerId: clean.ownerId, updatedAt: Date.now() };
    let temPriv = false;
    PRIVADOS.forEach((k) => { if (k in publico) { priv[k] = publico[k]; delete publico[k]; temPriv = true; } });
    const ref = state.db.collection(COLECOES.personagens).doc(clean.id);
    const erro = (e) => { console.error(e); LD.ui && LD.ui.toast('Erro ao salvar: ' + e.message, 'erro'); throw e; };
    // A aba adulta só é gravada depois que a versão privada chegou do servidor. Antes disso, o que está na
    // memória pode ser o modelo vazio da ficha, e gravá-lo apagaria a aba adulta de verdade.
    // Nesse caso salva só o resto da ficha (merge: não mexe na aba adulta em lugar nenhum).
    if (!state.privadoPronto) {
      return gravarPublico(ref, publico).then(() => clean).catch(erro);
    }
    if (!temPriv) return gravarPublico(ref, publico).then(() => clean).catch(erro);
    // Nada mudou na aba adulta: não regrava a parte privada.
    const antes = state.privado[clean.id];
    if (antes && PRIVADOS.every((k) => JSON.stringify(antes[k] === undefined ? null : antes[k]) === JSON.stringify(priv[k] === undefined ? null : priv[k]))) {
      return gravarPublico(ref, publico).then(() => clean).catch(erro);
    }
    // As duas partes vão juntas, num lote só: a tela atualiza na hora e não "pisca" de volta
    // (antes a ficha esperava o servidor confirmar a parte privada, e um retrato velho da ficha
    // chegava no meio e desfazia o clique, como no "Aprovar" que aparecia e sumia).
    state.privado[clean.id] = priv;
    const lote = state.db.batch();
    lote.set(state.db.collection(COL_PRIVADO).doc(clean.id), priv);
    loteDiferencas(lote, ref, publico);
    return lote.commit()
      .catch((e) => { console.warn('Aba adulta não foi para o lugar privado; salvando como antes.', e && e.code); return ref.set(clean); })
      .then(() => clean).catch(erro);
  }

  function save(col, item) {
    if (!item.id) item.id = id(col.slice(0, 2));
    item.updatedAt = Date.now();
    const atual = state.data[col].find((x) => x.id === item.id);
    // Última atividade de verdade (PV, treino, compra, edição...). Rotinas automáticas (salário,
    // conversão de regras) não contam: é isso que decide se a ficha vai para "Arquivadas".
    if (col === 'personagens' && !/^Automático/i.test(comandoAgora())) item.ativoEm = Date.now();
    if (col === 'personagens' && canEdit(col, atual || null)) registrarAlteracao(atual, item);
    if (!canEdit(col, atual || null)) {
      LD.ui && LD.ui.toast('Sem permissão para editar isso.', 'erro');
      return Promise.reject(new Error('permissão'));
    }
    if (!item.ownerId) item.ownerId = uid();
    if (!item.ownerName) item.ownerName = userName();
    const clean = JSON.parse(JSON.stringify(item));
    const arr = state.data[col];
    const i = arr.findIndex((x) => x.id === item.id);
    if (i > -1) arr[i] = clean; else arr.push(clean);
    if (state.local) { saveLocal(col); emit(); return Promise.resolve(clean); }
    emit();
    if (col === 'personagens') return salvarFicha(clean);
    return state.db.collection(COLECOES[col]).doc(item.id).set(clean).then(() => clean).catch((e) => {
      console.error(e);
      LD.ui && LD.ui.toast('Erro ao salvar: ' + e.message, 'erro');
      throw e;
    });
  }

  // Rolagem de Potencial: a ficha e o livro da pessoa (egide_potencial/{uid}) gravam juntos, num lote só.
  // As regras só aceitam rolagem nova na ficha se o livro receber a mesma.
  const COL_LIVRO = 'egide_potencial';
  function livroPotencial(dono) {
    if (state.local || !state.db || !dono) return Promise.resolve(null);
    return state.db.collection(COL_LIVRO).doc(dono).get().then((d) => (d.exists ? d.data() : null));
  }
  // livro: objeto novo do livro, null para não mexer, ou 'apagar' (só a mestragem).
  function salvarPotencial(item, livro) {
    const atual = state.data.personagens.find((x) => x.id === item.id);
    if (!canEdit('personagens', atual || null)) { LD.ui && LD.ui.toast('Sem permissão para editar isso.', 'erro'); return Promise.reject(new Error('permissão')); }
    item.updatedAt = Date.now();
    item.ativoEm = Date.now();
    registrarAlteracao(atual, item);
    const clean = JSON.parse(JSON.stringify(item));
    const arr = state.data.personagens;
    const i = arr.findIndex((x) => x.id === item.id);
    if (i > -1) arr[i] = clean; else arr.push(clean);
    if (state.local) { saveLocal('personagens'); emit(); return Promise.resolve(clean); }
    emit();
    const lote = state.db.batch();
    lote.update(state.db.collection(COLECOES.personagens).doc(item.id), {
      potencial: clean.potencial, feNoDestino: !!clean.feNoDestino, updatedAt: clean.updatedAt, ativoEm: clean.ativoEm
    });
    const dono = clean.ownerId;
    if (livro === 'apagar') lote.delete(state.db.collection(COL_LIVRO).doc(dono));
    else if (livro) lote.set(state.db.collection(COL_LIVRO).doc(dono), Object.assign({}, livro, { updatedAt: Date.now() }));
    return lote.commit().then(() => clean).catch((e) => {
      console.error(e);
      LD.ui && LD.ui.toast('A rolagem não foi aceita: ' + e.message, 'erro');
      throw e;
    });
  }


  // Reforma do Observatório: um documento por lugar em egide_observatorio/{id do lugar}.
  // Os membros só acrescentam (ação ou doação); a doação desconta da ficha no mesmo lote.
  function obsRef(localId) { return state.db.collection(COLECOES.observatorio).doc(localId); }
  function obsLocalDoc(localId) {
    let d = state.data.observatorio.find((x) => x.id === localId);
    if (!d) { d = { id: localId, dinheiro: 0, acoes: [], doacoes: [], liberado: false }; state.data.observatorio.push(d); }
    return d;
  }
  function obsAbrirObras() {
    if (!isMaster()) return Promise.reject(new Error('permissão'));
    const faltam = (LD.OBSERVATORIO_LOCAIS || []).filter((l) => !state.data.observatorio.some((d) => d.id === l.id));
    if (state.local) { faltam.forEach((l) => obsLocalDoc(l.id)); saveLocal('observatorio'); emit(); return Promise.resolve(faltam.length); }
    const lote = state.db.batch();
    faltam.forEach((l) => lote.set(obsRef(l.id), { id: l.id, dinheiro: 0, acoes: [], doacoes: [], liberado: false, updatedAt: Date.now() }));
    return lote.commit().then(() => faltam.length);
  }
  function obsAcao(localId, f, texto, link) {
    const entrada = { fichaId: f.id, ficha: String(f.codinome || f.nome || 'Herói').slice(0, 120), uid: uid(),
      texto: String(texto).slice(0, 6000), link: String(link || '').slice(0, 300), chars: 0, quando: Date.now() };
    entrada.chars = entrada.texto.length;
    if (state.local) { obsLocalDoc(localId).acoes.push(entrada); saveLocal('observatorio'); emit(); return Promise.resolve(entrada); }
    return obsRef(localId).update({ acoes: firebase.firestore.FieldValue.arrayUnion(entrada), updatedAt: Date.now() })
      .then(() => entrada).catch((e) => { console.error(e); LD.ui && LD.ui.toast('A ação não foi registrada: ' + e.message, 'erro'); throw e; });
  }
  function obsDoar(localId, f, valor, motivo) {
    valor = Math.floor(Number(valor) || 0);
    if (valor < 1) return Promise.reject(new Error('valor'));
    const entrada = { fichaId: f.id, ficha: String(f.codinome || f.nome || 'Herói').slice(0, 120), uid: uid(), valor, quando: Date.now() };
    const atual = state.data.personagens.find((x) => x.id === f.id);
    const novo = JSON.parse(JSON.stringify(atual));
    novo.gastoTotal = (Number(novo.gastoTotal) || 0) + valor;
    novo.extrato = (novo.extrato || []).concat({ quando: Date.now(), valor: -valor, motivo: String(motivo).slice(0, 120) }).slice(-80);
    novo.updatedAt = Date.now(); novo.ativoEm = Date.now();
    registrarAlteracao(atual, novo);
    const arr = state.data.personagens; arr[arr.findIndex((x) => x.id === f.id)] = novo;
    if (state.local) {
      const d = obsLocalDoc(localId); d.doacoes.push(entrada); d.dinheiro = (Number(d.dinheiro) || 0) + valor;
      saveLocal('observatorio'); saveLocal('personagens'); emit(); return Promise.resolve(entrada);
    }
    emit();
    const FV = firebase.firestore.FieldValue;
    const lote = state.db.batch();
    lote.update(state.db.collection(COLECOES.personagens).doc(f.id), { gastoTotal: FV.increment(valor), extrato: novo.extrato, updatedAt: novo.updatedAt, ativoEm: novo.ativoEm });
    lote.update(obsRef(localId), { doacoes: FV.arrayUnion(entrada), dinheiro: FV.increment(valor), updatedAt: Date.now() });
    return lote.commit().then(() => entrada).catch((e) => { console.error(e); LD.ui && LD.ui.toast('A doação não foi aceita: ' + e.message, 'erro'); throw e; });
  }
  // Mestragem: liberar à mão, tirar uma ação (spam) ou devolver uma doação.
  function obsMestre(localId, fn) {
    if (!isMaster()) return Promise.reject(new Error('permissão'));
    const d = JSON.parse(JSON.stringify(obsLocalDoc(localId)));
    fn(d); d.updatedAt = Date.now();
    const arr = state.data.observatorio; arr[arr.findIndex((x) => x.id === localId)] = d;
    if (state.local) { saveLocal('observatorio'); emit(); return Promise.resolve(d); }
    emit();
    return obsRef(localId).set(d).then(() => d).catch((e) => { LD.ui && LD.ui.toast('Erro ao salvar: ' + e.message, 'erro'); throw e; });
  }

  function remove(col, itemId) {
    const item = state.data[col].find((x) => x.id === itemId);
    if (!canEdit(col, item)) { LD.ui && LD.ui.toast('Sem permissão.', 'erro'); return Promise.reject(); }
    state.data[col] = state.data[col].filter((x) => x.id !== itemId);
    if (state.local) { saveLocal(col); emit(); return Promise.resolve(); }
    emit();
    if (col === 'personagens') state.db.collection(COL_PRIVADO).doc(itemId).delete().catch(() => {});
    return state.db.collection(COLECOES[col]).doc(itemId).delete();
  }

  const RESERVADOS_PREFIXO = ['admin', 'mestre', 'mestra', 'narrador', 'moderador', 'staff', 'suporte'];
  const RESERVADOS_EXATOS = ['bot', 'mod', 'root', 'egide', 'sistema'];
  function login(usuario, senha) {
    if (state.local) return Promise.resolve();
    const email = `${usuario.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}@beyonddepths.com`;
    const nome = email.split('@')[0];
    return state.auth.signInWithEmailAndPassword(email, senha).catch((err) => {
      // Nomes da staff/bot nunca são criados pelo site (evita alguém "virar" admin digitando o nome).
      if (RESERVADOS_EXATOS.includes(nome) || RESERVADOS_PREFIXO.some((r) => nome.startsWith(r))) throw err;
      if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
        return state.auth.createUserWithEmailAndPassword(email, senha);
      }
      throw err;
    });
  }
  function logout() { if (state.auth) state.auth.signOut(); }

  function semear() {
    if (!LD.seed) return Promise.resolve(0);
    const jobs = LD.seed.itens.map((item) => save('itens', JSON.parse(JSON.stringify(item))));
    return Promise.allSettled(jobs).then((r) => r.filter((x) => x.status === 'fulfilled').length);
  }

  // Só os itens do catálogo que ainda não estão na Loja (não mexe nos que a mestragem editou).
  let semeandoFaltantes = false;
  function semearFaltantes() {
    if (!LD.seed || semeandoFaltantes || !isMaster()) return Promise.resolve(0);
    const tem = new Set(state.data.itens.map((x) => x.id));
    const faltam = LD.seed.itens.filter((x) => !tem.has(x.id));
    if (!faltam.length) return Promise.resolve(0);
    semeandoFaltantes = true;
    return Promise.allSettled(faltam.map((item) => save('itens', JSON.parse(JSON.stringify(item)))))
      .then((r) => { semeandoFaltantes = false; return r.filter((x) => x.status === 'fulfilled').length; });
  }

  function exportar() {
    return JSON.stringify({ sistema: 'egide-v1', exportadoEm: new Date().toISOString(), dados: state.data }, null, 2);
  }
  function importar(json, colecoes) {
    const obj = typeof json === 'string' ? JSON.parse(json) : json;
    const dados = obj.dados || obj;
    const jobs = [];
    (colecoes || Object.keys(COLECOES)).forEach((col) => {
      (dados[col] || []).forEach((item) => {
        const copia = Object.assign({}, item);
        if (!state.local && !isMaster()) delete copia.ownerId;
        jobs.push(save(col, copia));
      });
    });
    return Promise.allSettled(jobs);
  }

  LD.store = {
    historico, livroPotencial, salvarPotencial, obsAbrirObras, obsAcao, obsDoar, obsMestre,
    state, init, save, remove, login, logout, isMaster, canEdit, semear, semearFaltantes, exportar, importar, newId: id, uid, userName, acao, statusPrivado,
    on: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    get: (col, itemId) => state.data[col].find((x) => x.id === itemId)
      || (col === 'itens' && LD.seed ? LD.seed.itens.find((x) => x.id === itemId) : undefined),
    need,
    list: (col) => state.data[col],
    COLECOES
  };
})();
