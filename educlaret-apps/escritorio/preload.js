// Sin puentes a Node: la web corre igual que en el navegador.
// Solo se marca el documento para que la app sepa que va en escritorio.
window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.dataset.plataforma = "escritorio";
});
