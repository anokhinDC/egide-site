/* Égide · Inscrição para narrador. Uma por conta. Só a mestragem lê as respostas; quem se inscreve vê só a própria.
 * Quem garante isso é o firestore.rules (egide_inscricoes e egide_inscricoes_notas). A tela só acompanha.
 * As respostas nunca passam pelo log de Alterações, que todos leem. */
(function () {
  'use strict';
  const LD = window.LD;
  const { esc, field, input, textarea, select, checkbox } = LD.ui;
  const VAGAS = 2, MIN = 30, MAX = 3000;
  const COL = 'egide_inscricoes', NOTAS = 'egide_inscricoes_notas';

  // [chave, tema (só a mestragem vê), pergunta, orientação]
  const PERGUNTAS = [
    ['r1', 'Narração', 'Um herói entra num galpão abandonado em Vésper, de noite, atrás de uma pessoa desaparecida. Alguém já está lá dentro. Escreva o post de abertura dessa cena.', 'Escreva como você postaria no Discord. Não decida o que o herói faz, sente ou pensa.'],
    ['r2', 'Narração · vozes', 'Três pessoas ouvem a mesma pergunta: "Onde você estava ontem à noite?". Uma enfermeira exausta que está mentindo, um criminoso que está se divertindo e um porteiro que viu tudo e tem medo. Escreva a resposta de cada um.', 'Tente fazer a gente saber quem fala mesmo sem o nome.'],
    ['r3', 'Narração · dado', 'O jogador escreveu três parágrafos de um golpe incrível e tirou 3 no dado. Narre essa falha.', 'O personagem não pode virar piada, e o jogador precisa ter algo para fazer depois.'],
    ['r4', 'Criatividade · improviso', 'No meio da sua missão, o grupo ignora todas as pistas e chama o vilão para tomar um café. O que você faz com a cena? Escreva também a primeira fala do vilão.', ''],
    ['r5', 'Criatividade · história', 'Um membro antigo da Égide reaparece diferente do que todos lembram. O que mudou nele, por quê, e como você revelaria isso sem apagar o que já foi jogado?', 'Pode inventar o personagem.'],
    ['r6', 'Criatividade · vilão', 'Crie um vilão para uma missão curta: o que ele quer, como ele age e qual erro dele permite a vitória. Por que um jogador se lembraria dele um mês depois?', ''],
    ['r7', 'Confiança · spoiler', 'Você descobriu, por causa de uma missão, que um aliado do seu próprio personagem é um traidor. Na mesma semana, seu personagem conversa com ele. E um amigo te pede no privado: "só uma dica". O que você faz em cada caso?', ''],
    ['r8', 'Confiança · justiça', 'Seu melhor amigo está na sua missão e pede uma exceção na regra. Outro jogador reclama, na frente de todos, que você favorece os amigos. Como você resolve?', ''],
    ['r9', 'Comprometimento · retorno', 'O mestre recusa uma parte da missão que você levou dias para escrever e pede para refazer. Como você reage? Conte também uma vez em que você errou com um grupo e o que fez depois.', ''],
    ['r10', 'Comprometimento · tempo', 'Quais dias e horários você tem de verdade, e em quanto tempo costuma responder um post? O que você faria se precisasse sumir por uma semana no meio de uma missão?', 'Seja sincero: pouco tempo não elimina ninguém. Prometer e sumir, sim.']
  ];
  const STATUS = [['nova', 'Nova'], ['analise', 'Em análise'], ['escolhida', 'Escolhida'], ['reserva', 'Reserva'], ['recusada', 'Não desta vez']].map(([key, nome]) => ({ key, nome }));

  /* ---------- Dados ---------- */
  const st = { uid: null, pronto: false, erro: '', minha: null, lista: [], notas: {}, enviando: false, filtro: '' };
  const local = () => LD.store.state.local;
  const db = () => LD.store.state.db;
  const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const gravar = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ } };
  const chaveRascunho = () => 'egide_rascunho_narrador_' + LD.store.uid();
  const aberto = () => ((LD.store.list('config') || []).find((x) => x.id === 'narradores') || {}).aberto === true;
  const quando = (v) => { const d = v && v.toDate ? v.toDate() : v ? new Date(v) : null; return d && !isNaN(d) ? d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : ''; };

  async function carregar() {
    const uid = LD.store.uid(); st.uid = uid; st.pronto = false; st.erro = ''; st.minha = null; st.lista = []; st.notas = {};
    try {
      if (local()) { const t = ler(COL) || {}; st.minha = t[uid] || null; st.lista = Object.values(t); st.notas = ler(NOTAS) || {}; } else {
        if (LD.store.isMaster()) {
          const [a, b] = await Promise.all([db().collection(COL).get(), db().collection(NOTAS).get()]);
          st.lista = a.docs.map((d) => Object.assign({}, d.data(), { ownerId: d.id }));
          b.docs.forEach((d) => { st.notas[d.id] = d.data(); });
        } else {
          const d = await db().collection(COL).doc(uid).get();
          st.minha = d.exists ? d.data() : null;
        }
      }
    } catch (e) { console.warn('Inscrições', e && e.code); st.erro = (e && e.code) || 'erro'; }
    if (st.uid !== uid) return;
    st.pronto = true; LD.app.render();
  }

  /* ---------- Quem se inscreve ---------- */
  function lerForm(f) {
    const v = LD.ui.readForm(f);
    const r = {}; PERGUNTAS.forEach(([k]) => { r[k] = String(v[k] || '').slice(0, MAX); });
    return { discord: String(v.discord || '').slice(0, 60), respostas: r, termo: v.termo === true };
  }
  function formulario(main) {
    const r = Object.assign({ discord: '', respostas: {}, termo: false }, ler(chaveRascunho()));
    main.innerHTML = cabeca(`<p class="lead">São ${VAGAS} vagas para narrar missões na Égide. São 10 perguntas de resposta livre. Escreva com as suas palavras.</p>`) + `
      <div class="panel inscr-aviso"><b>Antes de começar</b>
        <ul><li>Quem narra recebe os spoilers necessários para a missão e pode mexer na história, até na de membros antigos.</li>
        <li>Por isso, confiança conta tanto quanto escrita.</li>
        <li>Só a mestragem lê as suas respostas. Depois de enviar, não dá para mudar.</li>
        <li>O rascunho fica salvo neste navegador. Não escreva senhas nem dados pessoais.</li></ul></div>
      <form class="inscr" data-inscr novalidate>
        ${field('Seu nome no Discord', input('discord', r.discord, 'maxlength="60" autocomplete="off" required'))}
        ${PERGUNTAS.map(([k, , p, dica], i) => `<section class="panel"><label class="inscr-p" for="inscr-${k}"><span class="num">${i + 1}</span><span>${esc(p)}</span></label>
          ${dica ? `<p class="muted small" id="dica-${k}">${esc(dica)}</p>` : ''}
          ${textarea(k, r.respostas[k], `id="inscr-${k}" rows="7" maxlength="${MAX}" ${dica ? `aria-describedby="dica-${k}"` : ''}`)}
          <div class="muted tiny inscr-n" data-n="${k}">${(r.respostas[k] || '').length} / ${MAX}</div></section>`).join('')}
        <section class="panel">${checkbox('termo', r.termo, 'Vou guardar segredo sobre tudo o que eu souber como narrador, mesmo se eu sair ou perder a vaga. Também não uso spoiler para favorecer o meu personagem.')}</section>
        <div class="btn-row"><button class="btn-primary" type="submit" ${st.enviando ? 'disabled' : ''}>Enviar inscrição</button></div>
      </form>`;
    const f = main.querySelector('[data-inscr]');
    f.addEventListener('input', (e) => {
      const v = lerForm(f); gravar(chaveRascunho(), v);
      const n = f.querySelector(`[data-n="${e.target.name}"]`); if (n) n.textContent = `${e.target.value.length} / ${MAX}`;
    });
    f.addEventListener('submit', (e) => { e.preventDefault(); enviar(f); });
  }
  async function enviar(f) {
    if (st.enviando) return;
    const v = lerForm(f); v.discord = v.discord.trim();
    const falta = PERGUNTAS.findIndex(([k]) => v.respostas[k].trim().length < MIN);
    if (v.discord.length < 2) { LD.ui.toast('Escreva o seu nome no Discord.', 'erro'); f.querySelector('[name=discord]').focus(); return; }
    if (falta > -1) { LD.ui.toast(`Responda a pergunta ${falta + 1} (pelo menos ${MIN} letras).`, 'erro'); f.querySelector(`[name=${PERGUNTAS[falta][0]}]`).focus(); return; }
    if (!v.termo) { LD.ui.toast('Falta aceitar o compromisso de segredo.', 'erro'); return; }
    if (!LD.ui.confirmar('Enviar a inscrição? Depois disso, não dá para mudar as respostas.')) return;
    const uid = LD.store.uid(); const b = f.querySelector('[type=submit]'); st.enviando = true; b.disabled = true;
    const doc = { ownerId: uid, conta: LD.store.userName(), discord: v.discord, respostas: v.respostas, termo: true };
    try {
      if (local()) { const t = ler(COL) || {}; t[uid] = Object.assign({ enviadoEm: Date.now() }, doc); gravar(COL, t); } else {
        await db().collection(COL).doc(uid).set(Object.assign({ enviadoEm: firebase.firestore.FieldValue.serverTimestamp() }, doc));
      }
      gravar(chaveRascunho(), null); st.enviando = false; LD.ui.toast('Inscrição enviada. Boa sorte!'); window.scrollTo(0, 0); await carregar();
    } catch (e) {
      console.warn('Inscrição', e && e.code); st.enviando = false; b.disabled = false;
      LD.ui.toast(e && e.code === 'permission-denied' ? 'O banco recusou: as inscrições podem ter fechado, ou você já enviou uma. Seu rascunho continua salvo.' : 'Não consegui enviar. Seu rascunho continua salvo; tente de novo.', 'erro');
    }
  }
  function enviada(main) {
    const m = st.minha;
    main.innerHTML = cabeca('') + `<div class="panel"><h3>Inscrição enviada</h3><p>Recebemos a sua inscrição${quando(m.enviadoEm) ? ` em ${esc(quando(m.enviadoEm))}` : ''}. A mestragem vai ler e te procura no Discord.</p></div>
      <details class="more"><summary>Ver o que eu respondi</summary>${respostas(m, false)}</details>`;
  }

  /* ---------- Mestragem ---------- */
  function respostas(m, comTema) {
    const r = m.respostas || {};
    return `<div class="inscr-r">${PERGUNTAS.map(([k, tema, p], i) => `<div><div class="small"><b>${i + 1}. ${esc(p)}</b>${comTema ? ` <span class="tag ice">${esc(tema)}</span>` : ''}</div><div class="tec-texto">${esc(r[k] || '—')}</div></div>`).join('')}</div>`;
  }
  function mestragem(main) {
    const ab = aberto();
    const l = st.lista.map((m) => Object.assign({ n: Object.assign({ status: 'nova', nota: '' }, st.notas[m.ownerId]) }, m)).filter((m) => !st.filtro || m.n.status === st.filtro);
    const cont = (k) => st.lista.filter((m) => ((st.notas[m.ownerId] || {}).status || 'nova') === k).length;
    main.innerHTML = cabeca(`<p class="lead">Só você vê esta tela. Os jogadores veem o formulário.</p>`) + `
      <div class="strip"><span class="tag ${ab ? 'ok' : 'warn'}">${ab ? 'Inscrições abertas' : 'Inscrições fechadas'}</span>
        <button class="${ab ? 'btn' : 'btn-primary'}" data-abrir-inscr>${ab ? 'Fechar inscrições' : 'Abrir inscrições'}</button>
        <button class="btn" data-atualizar>Atualizar lista</button>
        <span class="muted small">${st.lista.length} recebida${st.lista.length === 1 ? '' : 's'} · ${cont('escolhida')} de ${VAGAS} escolhidos</span></div>
      ${st.erro ? `<div class="caption aviso-regras"><b>Falta publicar as regras do banco.</b> Sem isso ninguém consegue se inscrever e a lista não abre. Copie o arquivo <code>firestore.rules</code> do repositório para Firebase › Firestore › Regras.</div>` : ''}
      <div class="chips" style="margin-bottom:16px">${[{ key: '', nome: 'Todas' }].concat(STATUS).map((s) => `<button class="chip ${st.filtro === s.key ? 'on' : ''}" data-filtro="${s.key}">${esc(s.nome)}${s.key ? ` ${cont(s.key)}` : ''}</button>`).join('')}</div>
      <div class="tec-lista">${l.map((m) => {
        const fichas = LD.store.list('personagens').filter((x) => x.ownerId === m.ownerId && x.aprovada).map((x) => x.codinome || x.nome || 'Herói');
        return `<article class="panel" data-insc="${esc(m.ownerId)}">
          <div class="tec-topo"><div><h3>${esc(m.discord)}</h3><div class="muted small">conta ${esc(m.conta)}${quando(m.enviadoEm) ? ` · ${esc(quando(m.enviadoEm))}` : ''} · ${fichas.length ? `fichas: ${esc(fichas.join(', '))}` : '<b class="warn">nenhuma ficha aprovada nesta conta</b>'}</div></div>
          <div class="btn-row" style="margin:0"><button class="btn" data-copiar>Copiar respostas</button><button class="btn plain danger" data-apagar-inscr>Apagar</button></div></div>
          <details class="more"><summary>Ler as 10 respostas</summary>${respostas(m, true)}</details>
          <div class="row">${field('Situação (só você vê)', select('status', STATUS, m.n.status))}${field('Anotação (só você vê)', textarea('nota', m.n.nota, 'rows="2" maxlength="2000"'))}</div></article>`;
      }).join('') || '<div class="empty">Nenhuma inscrição aqui.</div>'}</div>
      <details class="more"><summary>Ver as 10 perguntas</summary><ol class="inscr-ol">${PERGUNTAS.map(([, t, p]) => `<li>${esc(p)} <span class="tag ice">${esc(t)}</span></li>`).join('')}</ol></details>`;
    main.querySelector('[data-abrir-inscr]').addEventListener('click', () => {
      if (!LD.ui.confirmar(ab ? 'Fechar as inscrições? Ninguém mais consegue enviar.' : 'Abrir as inscrições para todos os jogadores?')) return;
      LD.store.save('config', { id: 'narradores', aberto: !ab });
    });
    main.querySelector('[data-atualizar]').addEventListener('click', carregar);
    main.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => { st.filtro = b.dataset.filtro; LD.app.render(); }));
    main.querySelectorAll('[data-insc]').forEach((el) => {
      const id = el.dataset.insc; const m = st.lista.find((x) => x.ownerId === id);
      const salvar = async () => {
        const n = { status: el.querySelector('[name=status]').value, nota: el.querySelector('[name=nota]').value.slice(0, 2000) };
        try { if (local()) gravar(NOTAS, Object.assign(ler(NOTAS) || {}, { [id]: n })); else await db().collection(NOTAS).doc(id).set(n); st.notas[id] = n; LD.ui.toast('Anotado.'); } catch (e) { LD.ui.toast('Não consegui salvar a anotação.', 'erro'); }
      };
      el.querySelectorAll('[name=status], [name=nota]').forEach((x) => x.addEventListener('change', salvar));
      el.querySelector('[data-copiar]').addEventListener('click', () => LD.ui.copiar(`Inscrição de ${m.discord} (conta ${m.conta})\n\n` + PERGUNTAS.map(([k, , p], i) => `${i + 1}. ${p}\n${(m.respostas || {})[k] || '—'}`).join('\n\n')));
      el.querySelector('[data-apagar-inscr]').addEventListener('click', async () => {
        if (!LD.ui.confirmar(`Apagar a inscrição de ${m.discord}? Não tem volta. A pessoa poderá se inscrever de novo.`)) return;
        try {
          if (local()) { const t = ler(COL) || {}; delete t[id]; gravar(COL, t); } else { await db().collection(NOTAS).doc(id).delete(); await db().collection(COL).doc(id).delete(); }
          LD.ui.toast('Inscrição apagada.'); carregar();
        } catch (e) { LD.ui.toast('Não consegui apagar.', 'erro'); }
      });
    });
  }

  function cabeca(extra) { return `<div class="page-head"><div><div class="eyebrow">Mestragem</div><h1>Seja narrador</h1>${extra}</div></div>`; }
  function render(main) {
    LD.store.need('config', 'personagens');
    if (st.uid !== LD.store.uid()) { carregar(); }
    if (!st.pronto) { main.innerHTML = cabeca('') + '<div class="empty">Carregando…</div>'; return; }
    // ?previa=1 no modo local mostra a tela de quem se inscreve.
    if (LD.store.isMaster() && !(local() && /[?&]previa=1/.test(location.search))) { mestragem(main); return; }
    if (st.minha) { enviada(main); return; }
    if (st.erro) { main.innerHTML = cabeca('') + '<div class="empty">As inscrições ainda não estão liberadas. Volte em breve.</div>'; return; }
    if (!aberto()) { main.innerHTML = cabeca('') + '<div class="empty">As inscrições estão fechadas no momento.</div>'; return; }
    formulario(main);
  }
  LD.views.narrador = { titulo: 'Seja narrador', render };
})();
