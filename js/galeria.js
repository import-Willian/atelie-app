//  Preloader
window.addEventListener('load', () => {
  const preloader = document.getElementById('preloader');
  const barra = document.getElementById('preloader-progresso');
  barra.style.width = '100%';
  setTimeout(() => preloader.classList.add('oculto'), 600);
});

window.addEventListener('resize', () => {
  scrollAlvo = limitarScroll(scrollAlvo);
});

// 1. Menu Mobile
const btnMenuMobile = document.getElementById('btn-menu-mobile');
const menuMobileOverlay = document.getElementById('menu-mobile-overlay');

btnMenuMobile.addEventListener('click', () => {
  const aberto = menuMobileOverlay.classList.toggle('aberto');
  btnMenuMobile.classList.toggle('aberto', aberto);
  btnMenuMobile.setAttribute('aria-expanded', aberto);
});

// 2. Filtro por Categorias
const botoesFiltro = document.querySelectorAll('.filtro-btn');
const obras = document.querySelectorAll('.obra-item');

botoesFiltro.forEach((btn) => {
  btn.addEventListener('click', () => {
    botoesFiltro.forEach((b) => b.classList.remove('ativo'));
    btn.classList.add('ativo');

    const categoriaSelecionada = btn.dataset.filtro;

    obras.forEach((obra) => {
      const pertence = categoriaSelecionada === 'todos' || obra.dataset.categoria === categoriaSelecionada;
      obra.classList.toggle('escondido', !pertence);
    });
  });
});

// 3. Lightbox (Clicar na ilustração para ver em tamanho maior)
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxTitulo = document.getElementById('lightbox-titulo');
const lightboxInfo = document.getElementById('lightbox-info');
const btnFechar = document.getElementById('lightbox-fechar');

obras.forEach((obra) => {
  obra.addEventListener('click', () => {
    const img = obra.querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxTitulo.textContent = obra.dataset.titulo;
    lightboxInfo.textContent = obra.dataset.info;

    lightbox.classList.add('aberto');
    lightbox.setAttribute('aria-hidden', 'false');
  });
});

function fecharLightbox() {
  lightbox.classList.remove('aberto');
  lightbox.setAttribute('aria-hidden', 'true');
}

btnFechar.addEventListener('click', fecharLightbox);

lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) fecharLightbox();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    fecharLightbox();
    menuMobileOverlay.classList.remove('aberto');
    btnMenuMobile.classList.remove('aberto');
  }
});