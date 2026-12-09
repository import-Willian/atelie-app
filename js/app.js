const mural = document.getElementById('mural');
const viewport = document.getElementById('viewport');
const btnMenuMobile = document.getElementById('btn-menu-mobile');
const menuMobileOverlay = document.getElementById('menu-mobile-overlay');

let scrollAlvo = 0;
let scrollAtual = 0;
const suavidade = 0.09;

let arrastando = false;
let inicioX = 0;
let scrollInicioArraste = 0;

function getMaxScroll() {
  const larguraMural = mural.offsetWidth || (window.innerHeight * (5000 / 1080));
  return Math.max(0, larguraMural - window.innerWidth);
}

function limitarScroll(valor) {
  return Math.max(0, Math.min(valor, getMaxScroll()));
}

// 1. Preloader
window.addEventListener('load', () => {
  const preloader = document.getElementById('preloader');
  const barra = document.getElementById('preloader-progresso');
  barra.style.width = '100%';
  setTimeout(() => preloader.classList.add('oculto'), 600);
});

window.addEventListener('resize', () => {
  scrollAlvo = limitarScroll(scrollAlvo);
});

// 2. Rodinha do mouse e Trackpad
window.addEventListener('wheel', (e) => {
  if (menuMobileOverlay.classList.contains('aberto')) return;

  const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  scrollAlvo = limitarScroll(scrollAlvo + delta * 1.25);
}, { passive: true });

// 3. Arrastar com Dedo (Touch) ou Mouse (Click & Drag)
viewport.addEventListener('pointerdown', (e) => {
  arrastando = true;
  inicioX = e.clientX;
  scrollInicioArraste = scrollAlvo;
});

window.addEventListener('pointermove', (e) => {
  if (!arrastando) return;
  const sensibilidade = window.innerWidth <= 768 ? 1.8 : 1.4;
  const deslocamento = (inicioX - e.clientX) * sensibilidade;
  scrollAlvo = limitarScroll(scrollInicioArraste + deslocamento);
});

window.addEventListener('pointerup', () => {
  arrastando = false;
});

// 4. Teclado (Setas e ESC)
window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') scrollAlvo = limitarScroll(scrollAlvo + 350);
  if (e.key === 'ArrowLeft') scrollAlvo = limitarScroll(scrollAlvo - 350);
  if (e.key === 'Escape') fecharMenuMobile();
});

// 5. Menu Hambúrguer Mobile
btnMenuMobile.addEventListener('click', () => {
  const aberto = menuMobileOverlay.classList.toggle('aberto');
  btnMenuMobile.classList.toggle('aberto', aberto);
  btnMenuMobile.setAttribute('aria-expanded', aberto);
});

function fecharMenuMobile() {
  menuMobileOverlay.classList.remove('aberto');
  btnMenuMobile.classList.remove('aberto');
  btnMenuMobile.setAttribute('aria-expanded', 'false');
}

// 6. Loop de Animação 60 FPS
function animar() {
  scrollAtual += (scrollAlvo - scrollAtual) * suavidade;
  mural.style.transform = `translate3d(${-scrollAtual}px, 0, 0)`;
  requestAnimationFrame(animar);
}

animar();