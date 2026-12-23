/* Égide · Técnicas: aba só da mestragem. Lista o que falta aprovar e o que já foi aprovado. */
(function () {
  const LD = window.LD;
  const { esc, sinal } = LD.ui;
  const R = LD.rules;

  // Fichas com Técnica escrita, já normalizadas (cópias: esta tela não mexe na ficha ao desenhar).
  function comTecnica() {
    return LD.store.list('personagens').filter((x) => (x.tecnica || {}).nome).map((x) => {
      const f = LD.fichas.normalizar(JSON.parse(JSON.stringify(x)));
      return { f, x: R.tecnica(f) };
    });
  }
  function pendentes() { return LD.store.list('personagens').filter((x) => (x.tecnica || {}).nome && x.tecnicaOk !== R.assinaturaTecnica(x.tecnica)).length; }

  function numeros(x) {
    const mult = String(x.mult).replace('.', ',');
    return [`${x.custo} de Energia`, x.expr ? `Acerto ${sinal(x.bonus)}${x.vantagem ? ' com Vantagem' : ''}` : '', x.expr ? `Dano (${x.expr}) × ${mult}` : 'Sem dano', x.cd ? `CD ${x.cd}${x.vantagem ? ', alvo com Desvantagem' : ''}` : ''].filter(Boolean);
  }
  function cartao({ f, x }, falta) {
    const poder = f.poderes.find((p) => p.id === f.tecnica.poder);
    const dono = f.ownerName ? ` · ${f.ownerName}` : '';
    return `<article class="panel">
      <div class="tec-topo">
        <div><h3>${esc(x.nome)}</h3>
          <div class="muted small">${esc(LD.fichas.titulo(f))}${esc(dono)} · ${esc(R.rotuloClasse(f))} · ${x.semPoder ? 'poder ligado saiu da ficha' : esc(x.ligada) + (poder ? ` Grau ${R.num(poder.grau, 1)}` : '')}</div></div>
        <div class="btn-row" style="margin:0"><a class="btn" href="#/ficha/${encodeURIComponent(f.id)}">Abrir ficha</a>
          ${falta && !x.semPoder ? `<button class="btn-primary" data-tec-ok="${esc(f.id)}">Aprovar</button>` : ''}</div>
      </div>
      <p class="tec-texto"><b>Efeito:</b> ${esc(x.efeito)}</p>
      <p class="tec-texto"><b>Limite:</b> ${esc(x.limite)}</p>
      ${x.suprema ? `<p class="tec-texto"><b>Suprema:</b> ${esc(x.suprema)}</p>` : ''}
      <div class="btn-row">${x.semPoder ? '<span class="tag bad">Escolher outro poder antes de aprovar</span>' : numeros(x).map((n) => `<span class="tag">${esc(n)}</span>`).join('')}${falta && f.tecnicaOk ? '<span class="tag warn">Mudou depois de aprovada</span>' : ''}${f.aprovada ? '' : '<span class="tag warn">Ficha ainda não aprovada</span>'}</div>
    </article>`;
  }

  function render(main) {
    if (!LD.store.isMaster()) { main.innerHTML = '<div class="empty">Esta página é só da mestragem. <a href="#/fichas">Voltar</a></div>'; return; }
    const todas = comTecnica();
    const falta = todas.filter((t) => !t.x.aprovada);
    const ok = todas.filter((t) => t.x.aprovada).sort((a, b) => a.x.nome.localeCompare(b.x.nome));
    main.innerHTML = `
      <div class="page-head"><div><div class="eyebrow">Mestragem</div><h1>Técnicas</h1></div></div>
      <div class="subsect"><span>Para aprovar</span><span class="tag ${falta.length ? 'warn' : 'ok'}">${falta.length}</span></div>
      <div class="tec-lista">${falta.map((t) => cartao(t, true)).join('') || '<div class="empty">Nenhuma Técnica esperando aprovação.</div>'}</div>
      ${ok.length ? `<div class="subsect"><span>Aprovadas</span><span class="tag ok">${ok.length}</span></div><div class="tec-lista">${ok.map((t) => cartao(t, false)).join('')}</div>` : ''}`;
    main.querySelectorAll('[data-tec-ok]').forEach((b) => b.addEventListener('click', () => {
      const lida = (falta.find((t) => t.f.id === b.dataset.tecOk) || {}).f;
      b.disabled = true;
      LD.fichas.mudar(b.dataset.tecOk, (y) => {
        // Aprova só o texto que estava na tela: se o jogador mudou nesse meio-tempo, continua pendente.
        y.tecnicaOk = R.assinaturaTecnica(lida.tecnica);
      });
      LD.ui.toast(`Técnica aprovada: ${lida.tecnica.nome}.`);
    }));
  }

  LD.views.tecnicas = { titulo: 'Técnicas', render, pendentes };
})();
