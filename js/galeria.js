// Obras locais de reserva (exibidas automaticamente enquanto você não configurar o Supabase)
const OBRAS_FALLBACK = [
  { titulo: 'O Dragão Chinês', ano: 2026, categoria: 'Digital', imagem_url: 'assets/obras/obra 1.jpeg' },
  { titulo: 'A Dama', ano: 2026, categoria: 'Digital', imagem_url: 'assets/obras/obra 2.jpeg' },
  { titulo: 'A Bruxa', ano: 2026, categoria: 'Digital', imagem_url: 'assets/obras/obra 3.jpeg' },
  { titulo: 'Creation', ano: 2025, categoria: 'Digital', imagem_url: 'assets/obras/obra 4.jpeg' },
  { titulo: 'A Índia', ano: 2025, categoria: 'Digital', imagem_url: 'assets/obras/obra 5.jpeg' },
  { titulo: 'Sol Interior', ano: 2025, categoria: 'Digital', imagem_url: 'assets/obras/obra 6.jpeg' }
];

const galeriaContainer = document.getElementById('galeria-masonry');
const botoesFiltro = document.querySelectorAll('.filtro-btn');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxTitulo = document.getElementById('lightbox-titulo');
const lightboxInfo = document.getElementById('lightbox-info');
const btnFechar = document.getElementById('lightbox-fechar');
const btnMenuMobile = document.getElementById('btn-menu-mobile');
const menuMobileOverlay = document.getElementById('menu-mobile-overlay');

let todasAsObras = [];
let filtroAtual = 'todos';

// 1. Menu Mobile
btnMenuMobile.addEventListener('click', () => {
  const aberto = menuMobileOverlay.classList.toggle('aberto');
  btnMenuMobile.classList.toggle('aberto', aberto);
  btnMenuMobile.setAttribute('aria-expanded', aberto);
});

// 2. Renderizar Cards na Galeria
function renderizarGaleria() {
  const filtradas = filtroAtual === 'todos'
    ? todasAsObras
    : todasAsObras.filter((obra) => obra.categoria === filtroAtual);

  if (!filtradas.length) {
    galeriaContainer.innerHTML = '<p class="estado-vazio">Nenhuma obra encontrada nesta categoria.</p>';
    return;
  }

  galeriaContainer.innerHTML = filtradas.map((obra, index) => {
    const rotuloCategoria = obra.categoria === 'Digital' ? 'Ilustração Digital' : 'Arte Tradicional';
    return `
      <article class="obra-item" data-index="${index}">
        <img src="${obra.imagem_url}" alt="${obra.titulo}" loading="lazy">
        <div class="obra-legenda">
          <h3>${obra.titulo}</h3>
          <span>${rotuloCategoria} • ${obra.ano}</span>
        </div>
      </article>
    `;
  }).join('');

  galeriaContainer.querySelectorAll('.obra-item').forEach((card) => {
    card.addEventListener('click', () => {
      const obra = filtradas[Number(card.dataset.index)];
      abrirLightbox(obra);
    });
  });
}

// 3. Filtros
botoesFiltro.forEach((btn) => {
  btn.addEventListener('click', () => {
    botoesFiltro.forEach((b) => b.classList.remove('ativo'));
    btn.classList.add('ativo');
    filtroAtual = btn.dataset.filtro;
    renderizarGaleria();
  });
});

// 4. Lightbox
function abrirLightbox(obra) {
  const rotuloCategoria = obra.categoria === 'Digital' ? 'Ilustração Digital' : 'Arte Tradicional';
  lightboxImg.src = obra.imagem_url;
  lightboxImg.alt = obra.titulo;
  lightboxTitulo.textContent = obra.titulo;
  lightboxInfo.textContent = `${rotuloCategoria} • ${obra.ano}`;
  lightbox.classList.add('aberto');
  lightbox.setAttribute('aria-hidden', 'false');
}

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

// 5. Buscar Obras no Supabase
async function carregarObras() {
  try {
    if (!window.supabaseClient) {
      todasAsObras = OBRAS_FALLBACK;
      renderizarGaleria();
      return;
    }

    const { data, error } = await window.supabaseClient
      .from('obras')
      .select('*')
      .order('ano', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw error;
    todasAsObras = data && data.length > 0 ? data : OBRAS_FALLBACK;
  } catch (err) {
    console.warn('Usando obras locais:', err.message);
    todasAsObras = OBRAS_FALLBACK;
  } finally {
    renderizarGaleria();
    const preloader = document.getElementById('preloader');
    const barra = document.getElementById('preloader-progresso');
    if (barra) barra.style.width = '100%';
    setTimeout(() => preloader?.classList.add('oculto'), 400);
  }
}

carregarObras();