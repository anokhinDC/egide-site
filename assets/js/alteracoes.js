/* Égide · Log de alterações das fichas.
 * descrever(antes, depois) devolve frases curtas com o que mudou ("Luta: 1 → 2", "PV: 38 → 30"). */
(function () {
  'use strict';
  const LD = window.LD;

  // Campos que não entram no log (técnicos ou repetidos em outro lugar).
  const IGNORAR = new Set(['updatedAt', 'ativoEm', 'regras_v3', 'novaEgide_v2', 'ownerId', 'ownerName', 'id', 'extrato', 'compras', 'aluguelAte', 'semanaSalario', 'kits', 'estilos', 'potencial.rolagens']);
  // Textos longos: só avisa que mudou.
  const TEXTOS = { 'nsfw.galeria': 'Galeria NSFW', historia: 'História', aparencia: 'Aparência', notas: 'Notas', perda: 'A Perda', 'adulto.fetiches': 'Fetiches', 'adulto.limites': 'Limites', retrato: 'Imagem do personagem', conceito: 'Conceito' };

  const NOMES = {
    'tecnica.nome': 'Técnica', 'tecnica.efeito': 'Técnica · efeito', 'tecnica.limite': 'Técnica · limite', 'tecnica.suprema': 'Técnica · Suprema', 'tecnica.acerto': 'Técnica · acerto', 'tecnica.dano': 'Técnica · causa dano', 'tecnica.poder': 'Técnica · poder ligado', tecnicaOk: 'Técnica aprovada',
    nome: 'Nome civil', codinome: 'Nome de herói', simbolo: 'Símbolo', alinhamento: 'Alinhamento', origem: 'Origem', arquetipo: 'Arquétipo',
    estiloPoder: 'Estilo de Poder', tradicao: 'Tradição', 'potencial.resultado': 'Potencial', feNoDestino: 'Fé no Destino',
    ascensao: 'Classe', 'campanha.reputacao': 'Reputação', 'campanha.reputacao.povo': 'Reputação · Povo', 'campanha.reputacao.lado': 'Reputação · Governo/Kael (antigo)', 'campanha.reputacao.governo': 'Reputação · Governo', 'campanha.reputacao.kael': 'Reputação · Kael', 'campanha.reputacao.ficha': 'Ficha no governo', 'campanha.patrulhas': 'Patrulhas', aprovada: 'Aprovação', novaEgide: 'Nova Égide', salario: 'Salário', creditos: 'Créditos', gastoTotal: 'Gastos',
    recursos: 'Dinheiro inicial', recursosOpcao: 'Opção de dinheiro', inicialFixo: 'Dinheiro inicial (aprovado)', ptTreino: 'PT de treino (mestragem)', bonusPV: 'Bônus de PV',
    'bonus.pt': 'Bônus de PT', 'bonus.pp': 'Bônus de PP', 'bonus.det': 'Bônus de Determinação',
    'medidores.pv': 'PV', 'medidores.energia': 'Energia', 'medidores.det': 'Determinação', 'medidores.fadiga': 'Fadiga', 'medidores.sussurro': 'Sussurro', 'medidores.supremaUsada': 'Suprema usada nesta cena',
    'vidaCivil.emprego': 'Emprego', 'vidaCivil.mora': 'Bairro', 'vidaCivil.moradia': 'Moradia', 'vidaCivil.identidadeSecreta': 'Identidade secreta', 'vidaCivil.quemSabe': 'Quem sabe'
  };

  const vazio = (v) => v === undefined || v === null || v === '' || v === 0 || v === false || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);
  const igual = (a, b) => (vazio(a) && vazio(b)) || JSON.stringify(a) === JSON.stringify(b);
  const mostrar = (v) => (v === true ? 'sim' : v === false ? 'não' : vazio(v) ? '—' : String(v));
  const byKey = (l, k) => (l || []).find((x) => x.key === k);

  function nomeCampo(caminho) {
    if (NOMES[caminho]) return NOMES[caminho];
    const [a, b] = caminho.split('.');
    if (a === 'atributos') return b;
    if (a === 'pericias') return (byKey(LD.PERICIAS, b) || {}).nome || b;
    if (a === 'tracoNotas') return 'Nota do Traço';
    return caminho;
  }
  function valorCampo(caminho, v) {
    if (caminho === 'tecnicaOk') return v ? 'sim' : 'não';
    if (caminho === 'tecnica.acerto') return v === 'vantagem' ? 'Vantagem' : '+2';
    if (caminho === 'origem') return (byKey(LD.ORIGENS, v) || {}).nome || mostrar(v);
    if (caminho === 'arquetipo') return (byKey(LD.ARQUETIPOS, v) || {}).nome || mostrar(v);
    if (caminho === 'ascensao') return LD.DEGRAUS_CLASSE ? String(LD.DEGRAUS_CLASSE[Math.max(0, Math.min(9, +v || 0))]).replace('.', ',') : mostrar(v);
    if (caminho === 'vidaCivil.moradia') return (byKey(LD.MORADIAS_TIPOS, v) || {}).nome || mostrar(v);
    if (['salario', 'creditos', 'gastoTotal', 'inicialFixo'].includes(caminho) && LD.rules) return vazio(v) ? 'US$ 0' : LD.rules.fmtUS(v);
    return mostrar(v);
  }

  // Listas: diz o que entrou e o que saiu, pelo nome.
  function rotuloItem(campo, x) {
    if (typeof x === 'string') return (byKey(LD.QUALIDADES, x) || byKey(LD.DEFEITOS, x) || {}).nome || x;
    return x.nome || x.titulo || x.key || x.itemId || 'item';
  }
  // Campos de dentro de um item (poder, item do inventário, vínculo...).
  const SUBNOMES = { grau: 'Grau', base: 'Base', modo: 'Modo', attr: 'Atributo', alvo: 'Alvo', descritor: 'Descrição', notas: 'Notas', extras: 'Extras', falhas: 'Falhas',
    variacoes: 'Variações', nome: 'Nome', qtd: 'Quantidade', quantidade: 'Quantidade', equipado: 'Equipado', municao: 'Munição', pente: 'Pente', nivel: 'Nível', texto: 'Texto',
    titulo: 'Título', area: 'Área', data: 'Data', preco: 'Preço', dano: 'Dano', protecao: 'Proteção', defesa: 'Defesa', propriedades: 'Propriedades', peso: 'Peso (kg)', cargas: 'Cargas', pronto: 'Modelo' };
  const curto = (v, n) => { const t = Array.isArray(v) ? v.map((x) => (typeof x === 'object' ? rotuloItem('', x) : x)).join(', ') : (v && typeof v === 'object' ? JSON.stringify(v) : mostrar(v)); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  function difItem(a, b) {
    if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return [];
    const out = [];
    new Set(Object.keys(a).concat(Object.keys(b))).forEach((k) => {
      if (k === 'id' || k === 'guardado' || igual(a[k], b[k])) return;
      const nome = SUBNOMES[k] || k;
      const longo = typeof (a[k] || b[k]) === 'string' && String(a[k] || '').length + String(b[k] || '').length > 70;
      out.push(longo ? `${nome}: "${curto(a[k], 45)}" → "${curto(b[k], 45)}"` : `${nome}: ${curto(a[k], 40)} → ${curto(b[k], 40)}`);
    });
    return out;
  }
  function difLista(campo, nome, a, b) {
    a = a || []; b = b || [];
    const ja = a.map((x) => JSON.stringify(x)); const jb = b.map((x) => JSON.stringify(x));
    const entrou = b.filter((x, i) => !ja.includes(jb[i])).map((x) => rotuloItem(campo, x));
    const saiu = a.filter((x, i) => !jb.includes(ja[i])).map((x) => rotuloItem(campo, x));
    // Item que só mudou por dentro (mesmo nome dos dois lados): "editado".
    const editados = entrou.filter((n) => saiu.includes(n));
    const out = [];
    const so = (l) => l.filter((n) => !editados.includes(n));
    if (so(entrou).length) out.push(`${nome}: + ${so(entrou).join(', ')}`);
    if (so(saiu).length) out.push(`${nome}: − ${so(saiu).join(', ')}`);
    editados.forEach((n) => {
      const ia = a.find((x, i) => rotuloItem(campo, x) === n && !jb.includes(ja[i]));
      const ib = b.find((x, i) => rotuloItem(campo, x) === n && !ja.includes(jb[i]));
      const det = difItem(ia, ib);
      out.push(det.length ? `${nome} › ${n}: ${det.join('; ')}` : `${nome}: ${n} alterado`);
    });
    return out;
  }
  const LISTAS = { poderes: 'Poderes', grimorio: 'Grimório', inventario: 'Inventário', qualidades: 'Qualidades', defeitos: 'Defeitos', fraquezas: 'Fraquezas', aumentos: 'Aumentos de Atributo', origemBonus: 'Bônus da Origem', 'medidores.condicoes': 'Condições', 'campanha.vinculos': 'Vínculos', 'campanha.contatos': 'Contatos', 'campanha.pistas': 'Pistas', 'campanha.consequencias': 'Consequências', 'campanha.missoes': 'Missões' };

  function achatar(o, pre, out) {
    Object.keys(o || {}).forEach((k) => {
      const c = pre ? `${pre}.${k}` : k;
      if (IGNORAR.has(c) || IGNORAR.has(k) && !pre) return;
      const v = o[k];
      if (LISTAS[c] || TEXTOS[c]) { out[c] = v; return; }
      if (v && typeof v === 'object' && !Array.isArray(v)) achatar(v, c, out); else out[c] = v;
    });
    return out;
  }

  function descrever(antes, depois) {
    const A = achatar(antes, '', {}); const B = achatar(depois, '', {});
    // Antes da aprovação os medidores enchem sozinhos: não é alteração.
    if (!depois.aprovada) Object.keys(B).filter((k) => k.startsWith('medidores.') && !LISTAS[k]).forEach((k) => { delete A[k]; delete B[k]; });
    const out = [];
    new Set(Object.keys(A).concat(Object.keys(B))).forEach((c) => {
      if (igual(A[c], B[c])) return;
      if (c.startsWith('treino')) return; // o treino tem o próprio diário
      // A aba adulta é privada: o log (que todos leem) só diz que mudou, sem valores.
      if (c.startsWith('nsfw.') || c.startsWith('adulto.') || c === 'nsfw' || c === 'adulto') {
        if (!out.includes('Aba adulta editada')) out.push('Aba adulta editada');
        return;
      }
      if (LISTAS[c]) { out.push(...difLista(c, LISTAS[c], A[c], B[c])); return; }
      if (TEXTOS[c]) {
        const ta = String(A[c] || ''); const tb = String(B[c] || '');
        if (c === 'retrato' || c === 'nsfw.galeria' || c.startsWith('adulto.')) { out.push(`${TEXTOS[c]} editado`); return; }
        out.push(`${TEXTOS[c]} editado (${ta.length} → ${tb.length} caracteres): "${curto(tb.replace(/\s+/g, ' '), 70)}"`); return;
      }
      if (c.startsWith('nsfw.respostas.')) { out.push(`NSFW: resposta "${c.slice(15).replace(/_/g, ' ')}" editada`); return; }
      if (c.startsWith('nsfw.marcas.')) { out.push(`NSFW: ${c.slice(12).replace(/_/g, ' ')}: ${mostrar(A[c])} → ${mostrar(B[c])}`); return; }
      out.push(`${nomeCampo(c)}: ${valorCampo(c, A[c])} → ${valorCampo(c, B[c])}`);
    });
    const ta = (antes.treino || {}).log || []; const tb = (depois.treino || {}).log || [];
    if (tb.length > ta.length || (tb.length && ta.length && tb[tb.length - 1].quando !== ta[ta.length - 1].quando)) {
      const e = tb[tb.length - 1]; out.push(`Treino anotado: ${e.area} (${e.passou ? `+${e.marcas} Marcas` : 'falhou'})`);
    }
    return out;
  }

  LD.alteracoes = { descrever };
})();
