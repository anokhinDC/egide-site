/* Égide · Tema claro ou escuro. Carrega antes do CSS para a página não piscar. A escolha fica no navegador de cada pessoa. */
(function () {
  const CHAVE = 'egide_tema';
  let tema = 'claro';
  try { tema = localStorage.getItem(CHAVE) === 'escuro' ? 'escuro' : 'claro'; } catch (e) { /* sem armazenamento: fica no claro */ }
  function aplicar() {
    document.documentElement.dataset.tema = tema;
    const m = document.querySelector('meta[name="color-scheme"]');
    if (m) m.content = tema === 'escuro' ? 'dark' : 'only light';
  }
  aplicar();
  window.LD_TEMA = {
    atual: () => tema,
    trocar() {
      tema = tema === 'escuro' ? 'claro' : 'escuro';
      try { localStorage.setItem(CHAVE, tema); } catch (e) { /* vale só até fechar a página */ }
      aplicar();
      return tema;
    }
  };
})();
