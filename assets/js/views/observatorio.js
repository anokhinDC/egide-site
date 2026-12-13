/*
 * Égide · O Observatório: a reforma depois do incêndio.
 * 20 lugares. Cada um pede dinheiro, um mínimo de ações e um volume de caracteres, somados entre os membros
 * da Nova Égide. Consertado, o lugar volta e libera uma vantagem para quem é da Nova Égide.
 */
(function () {
  const LD = window.LD;
  const { esc, field, select, textarea, input } = LD.ui;
  const R = LD.rules;
  const num = R.num;
  const st = { filtro: 'todos' };

  const ESTADOS = [
    { key: 'todos', nome: 'Todos' },
    { key: 'obras', nome: 'Em obras' },
    { key: 'consertado', nome: 'Consertados' }
  ];

  const pct = (v, max) => Math.max(0, Math.min(100, Math.round((num(v) / Math.max(1, max)) * 100)));
  const barra = (rotulo, v, max, fmt) => `
    <div class="obs-meta${num(v) >= max ? ' cheia' : ''}">
      <div class="obs-meta-h"><span class="caps">${esc(rotulo)}</span><b>${fmt(v)} <small>/ ${fmt(max)}</small></b></div>
      <div class="obs-bar"><i style="width:${pct(v, max)}%"></i></div>
    </div>`;
  const data = (ms) => new Date(num(ms)).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

  // Fichas que podem contribuir: da Nova Égide, aprovadas, da própria pessoa (a mestragem vê todas).
  function minhasFichas() {
    const mestre = LD.store.isMaster();
    const eu = LD.store.uid();
    return LD.store.list('personagens').filter((f) => f.novaEgide && (mestre || f.ownerId === eu));
  }

  function nomeLocal(id) { const l = R.obsLocal(id); return l ? `${l.emoji} ${l.nome}` : id; }

  function cartao(l, mestre) {
    const p = R.obsProgresso(l);
    const status = p.consertado ? '<span class="tag ok">Consertado</span>'
      : !p.aberto ? '<span class="tag">Em ruínas</span>'
      : p.metas && p.faltaReq.length ? '<span class="tag warn">Pronto, esperando outro lugar</span>'
      : '<span class="tag warn">Em obras</span>';
    const acoes = (p.doc.acoes || []).slice().reverse();
    const doacoes = (p.doc.doacoes || []).slice().reverse();
    return `
      <article class="card obs-card${p.consertado ? ' feito' : ''}">
        <div class="obs-head">
          <h3>${esc(l.emoji)} ${esc(l.nome)}</h3>
          ${status}
        </div>
        <p class="obs-estado">${esc(p.consertado ? 'Reformado.' : l.estado)}</p>
        ${barra('Dinheiro', p.dinheiro, l.custo, R.fmtUS)}
        ${barra('Ações', p.acoes, l.acoes, (v) => String(num(v)))}
        ${barra('Caracteres', p.chars, l.chars, (v) => num(v).toLocaleString('pt-BR'))}
        ${(l.requer || []).length ? `<p class="small ${p.faltaReq.length ? 'warn' : 'muted'}">Precisa antes: ${l.requer.map((r) => esc(nomeLocal(r)) + (R.obsConsertado(r) ? ' ✓' : '')).join(', ')}</p>` : ''}
        <div class="obs-beneficio"><span class="caps">Quando consertar</span><p>${esc(l.beneficio)}</p></div>
        ${p.aberto && !p.consertado ? `<div class="btn-row">
          <button class="btn-primary sm" data-acao="${esc(l.id)}">Registrar ação</button>
          <button class="btn sm" data-doar="${esc(l.id)}">Doar</button>
        </div>` : ''}
        ${acoes.length || doacoes.length ? `<details class="obs-log"><summary>${acoes.length} ação(ões) · ${doacoes.length} doação(ões)</summary>
          ${acoes.map((a) => `<div class="obs-item">
            <b>${esc(a.ficha)}</b> · ${num(a.chars).toLocaleString('pt-BR')} caracteres${num(a.chars) < LD.OBS_MIN_CHARS ? ' <span class="tag warn">não conta</span>' : ''} · ${esc(data(a.quando))}
            ${a.link ? ` · <a href="${esc(a.link)}" target="_blank" rel="noopener">ver no Discord</a>` : ''}
            ${mestre ? ` <button class="btn sm plain" data-tirar-acao="${esc(l.id)}:${num(a.quando)}" title="Tirar esta ação">✕</button>` : ''}
            <p class="small">${esc(String(a.texto || '').slice(0, 280))}${String(a.texto || '').length > 280 ? '…' : ''}</p>
          </div>`).join('')}
          ${doacoes.map((d) => `<div class="obs-item"><b>${esc(d.ficha)}</b> doou ${esc(R.fmtUS(d.valor))} · ${esc(data(d.quando))}</div>`).join('')}
        </details>` : ''}
        ${mestre && p.aberto ? `<div class="btn-row"><button class="btn sm plain" data-liberar="${esc(l.id)}">${p.doc.liberado ? 'Tirar a liberação manual' : 'Liberar à mão'}</button></div>` : ''}
      </article>`;
  }

  function render(main) {
    const mestre = LD.store.isMaster();
    const locais = LD.OBSERVATORIO_LOCAIS;
    const prog = locais.map((l) => ({ l, p: R.obsProgresso(l) }));
    const feitos = prog.filter((x) => x.p.consertado).length;
    const abertos = prog.some((x) => x.p.aberto);
    const mostrar = prog.filter((x) => st.filtro === 'todos' || (st.filtro === 'consertado' ? x.p.consertado : !x.p.consertado));
    main.innerHTML = `
      <div class="page-head"><div><div class="eyebrow">Monte Vigia · Nova Égide</div><h1>O Observatório</h1></div>
        <div class="obs-total"><b>${feitos}</b><small>/ ${locais.length} consertados</small></div></div>

      <section class="panel framed obs-intro">
        <p>A Kael queimou a ala oeste. Agora o Observatório é propriedade particular e a reforma pode começar. Cada lugar pede <b>dinheiro</b>, um mínimo de <b>ações</b> e um volume de <b>caracteres</b>. Tudo é somado entre os membros da Nova Égide.</p>
        <p class="small">Como contribuir: escreva no Discord, no canal do lugar, a cena do seu personagem trabalhando na reforma. Depois registre aqui o texto e o link da mensagem. Uma ação só conta a partir de <b>${LD.OBS_MIN_CHARS} caracteres</b>. A doação sai do saldo da sua ficha. Quando as três metas enchem, o lugar fica consertado e a vantagem vale para toda a Nova Égide.</p>
        ${mestre && !abertos ? '<p><button class="btn-primary" data-abrir-obras>Abrir as obras (cria os 20 lugares)</button></p>' : ''}
        ${mestre && abertos && prog.some((x) => !x.p.aberto) ? '<p><button class="btn" data-abrir-obras>Abrir os lugares que faltam</button></p>' : ''}
        ${!abertos && !mestre ? '<p class="warn">As obras ainda não começaram. A mestragem abre os lugares.</p>' : ''}
      </section>

      <div class="btn-row obs-filtro">${ESTADOS.map((e) => `<button class="btn sm ${st.filtro === e.key ? 'on' : 'plain'}" data-filtro="${e.key}">${esc(e.nome)}</button>`).join('')}</div>
      <div class="obs-grid">${mostrar.map((x) => cartao(x.l, mestre)).join('') || '<div class="empty">Nada aqui ainda.</div>'}</div>`;

    main.querySelectorAll('[data-filtro]').forEach((b) => b.addEventListener('click', () => { st.filtro = b.dataset.filtro; render(main); }));
    const abrir = main.querySelector('[data-abrir-obras]');
    if (abrir) abrir.addEventListener('click', () => LD.store.obsAbrirObras().then((n) => LD.ui.toast(`${n} lugar(es) aberto(s) para a reforma.`)));
    main.querySelectorAll('[data-acao]').forEach((b) => b.addEventListener('click', () => formAcao(b.dataset.acao)));
    main.querySelectorAll('[data-doar]').forEach((b) => b.addEventListener('click', () => formDoar(b.dataset.doar)));
    main.querySelectorAll('[data-liberar]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.liberar;
      LD.store.obsMestre(id, (d) => { d.liberado = !d.liberado; });
    }));
    main.querySelectorAll('[data-tirar-acao]').forEach((b) => b.addEventListener('click', () => {
      const [id, quando] = b.dataset.tirarAcao.split(':');
      if (!LD.ui.confirmar('Tirar esta ação da reforma?')) return;
      LD.store.obsMestre(id, (d) => { d.acoes = (d.acoes || []).filter((a) => String(num(a.quando)) !== quando); });
    }));
  }

  function escolherFicha(fichas) {
    return field('Personagem', select('ficha', fichas.map((f) => ({ key: f.id, nome: LD.fichas.titulo(f) }))));
  }

  function formAcao(localId) {
    const l = R.obsLocal(localId);
    const fichas = minhasFichas();
    if (!fichas.length) { LD.ui.toast('Só personagens da Nova Égide podem trabalhar na reforma.', 'erro'); return; }
    LD.ui.openDrawer({
      eyebrow: 'Reforma do Observatório', title: `${l.emoji} ${l.nome}`,
      body: `${escolherFicha(fichas)}
        ${field('A cena', textarea('texto', '', 'rows="10" maxlength="6000" placeholder="Cole aqui o texto da sua ação no Discord."'), `Conta como ação a partir de ${LD.OBS_MIN_CHARS} caracteres. <b data-conta>0</b> caracteres.`)}
        ${field('Link da mensagem no Discord (opcional)', input('link', '', 'placeholder="https://discord.com/channels/…"'))}`,
      foot: '<button class="btn-primary" data-enviar>Registrar</button>',
      onMount: (el) => {
        const t = el.querySelector('[name="texto"]'); const c = el.querySelector('[data-conta]');
        t.addEventListener('input', () => { c.textContent = t.value.length; });
        el.querySelector('[data-enviar]').addEventListener('click', () => {
          const fid = el.querySelector('[name="ficha"]').value;
          const f = LD.store.list('personagens').find((x) => x.id === fid);
          const texto = t.value.trim();
          const link = el.querySelector('[name="link"]').value.trim();
          if (!texto) { LD.ui.toast('Escreva a cena antes de registrar.', 'erro'); return; }
          if (link && !/^https:\/\/(ptb\.|canary\.)?discord(app)?\.com\/channels\//.test(link)) { LD.ui.toast('O link precisa ser de uma mensagem do Discord.', 'erro'); return; }
          if (texto.length < LD.OBS_MIN_CHARS && !LD.ui.confirmar(`O texto tem ${texto.length} caracteres e não vai contar como ação (mínimo ${LD.OBS_MIN_CHARS}). Registrar mesmo assim?`)) return;
          LD.store.obsAcao(localId, f, texto, link).then(() => { LD.ui.closeDrawer(); LD.ui.toast('Ação registrada na reforma.'); });
        });
      }
    });
  }

  function formDoar(localId) {
    const l = R.obsLocal(localId);
    const p = R.obsProgresso(l);
    const falta = Math.max(0, l.custo - p.dinheiro);
    const fichas = minhasFichas().filter((f) => f.aprovada);
    if (!fichas.length) { LD.ui.toast('Só personagens aprovados da Nova Égide podem doar.', 'erro'); return; }
    if (!falta) { LD.ui.toast('O dinheiro deste lugar já está completo.'); return; }
    const saldo = (f) => R.dinheiro(LD.fichas.normalizar(JSON.parse(JSON.stringify(f))));
    LD.ui.openDrawer({
      eyebrow: 'Reforma do Observatório', title: `Doar para ${l.emoji} ${l.nome}`,
      body: `${field('Personagem', select('ficha', fichas.map((f) => ({ key: f.id, nome: `${LD.fichas.titulo(f)} · saldo ${R.fmtUS(saldo(f))}` }))))}
        ${field('Valor (US$)', `<input type="number" name="valor" min="1" max="${falta}" step="1" value="${Math.min(falta, 500)}">`, `Faltam ${esc(R.fmtUS(falta))} para este lugar.`)}`,
      foot: '<button class="btn-primary" data-enviar>Doar</button>',
      onMount: (el) => {
        el.querySelector('[data-enviar]').addEventListener('click', () => {
          const f = LD.store.list('personagens').find((x) => x.id === el.querySelector('[name="ficha"]').value);
          const valor = Math.floor(num(el.querySelector('[name="valor"]').value));
          if (valor < 1) { LD.ui.toast('Valor inválido.', 'erro'); return; }
          if (valor > falta) { LD.ui.toast(`Este lugar só precisa de mais ${R.fmtUS(falta)}.`, 'erro'); return; }
          if (valor > saldo(f)) { LD.ui.toast('Saldo insuficiente nessa ficha.', 'erro'); return; }
          if (!LD.ui.confirmar(`Doar ${R.fmtUS(valor)} de ${LD.fichas.titulo(f)} para ${l.nome}? O valor sai do saldo da ficha.`)) return;
          LD.store.obsDoar(localId, f, valor, `Reforma do Observatório: ${l.nome}`).then(() => { LD.ui.closeDrawer(); LD.ui.toast('Doação registrada.'); });
        });
      }
    });
  }

  LD.views = LD.views || {};
  LD.views.observatorio = { titulo: 'O Observatório', numeral: 'VII', render };
})();
