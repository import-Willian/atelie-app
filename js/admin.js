const telaLogin = document.getElementById('tela-login');
const telaPainel = document.getElementById('tela-painel');
const btnSair = document.getElementById('btn-sair');
const formLogin = document.getElementById('form-login');
const loginErro = document.getElementById('login-erro');

const areaUpload = document.getElementById('area-upload');
const formObra = document.getElementById('form-obra');
const inputArquivo = document.getElementById('obra-arquivo');
const previewWrapper = document.getElementById('preview-wrapper');
const previewImg = document.getElementById('preview-img');
const uploadPlaceholder = document.getElementById('upload-placeholder');
const inputAno = document.getElementById('obra-ano');
const btnPublicar = document.getElementById('btn-publicar');

const progressoBox = document.getElementById('barra-progresso-box');
const progressoFill = document.getElementById('barra-progresso-fill');
const progressoTexto = document.getElementById('progresso-texto');

const listaObrasAdmin = document.getElementById('lista-obras-admin');
const buscaAdmin = document.getElementById('busca-admin');
const tabsAdmin = document.querySelectorAll('.tab-btn');

const modalEditar = document.getElementById('modal-editar');
const formEditar = document.getElementById('form-editar');

let obrasCache = [];
let filtroCategoriaAdmin = 'todos';
let termoBuscaAdmin = '';

inputAno.value = new Date().getFullYear();

// Toast elegante
function mostrarToast(mensagem, tipo = 'sucesso') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${tipo}`;
  toast.textContent = mensagem;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.25s ease';
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

// 1. Sessão
async function verificarSessao() {
  if (!window.supabaseClient) {
    loginErro.textContent = 'Configure SUPABASE_URL e SUPABASE_ANON_KEY em js/supabase-config.js.';
    return;
  }
  const { data: { session } } = await window.supabaseClient.auth.getSession();
  alternarTelas(Boolean(session));
}

function alternarTelas(logado) {
  telaLogin.classList.toggle('escondido', logado);
  telaPainel.classList.toggle('escondido', !logado);
  btnSair.classList.toggle('escondido', !logado);
  if (logado) carregarListaAdmin();
}

formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginErro.textContent = '';
  const btnEntrar = document.getElementById('btn-entrar');
  btnEntrar.disabled = true;

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-senha').value;

  const { error } = await window.supabaseClient.auth.signInWithPassword({ email, password });
  btnEntrar.disabled = false;

  if (error) {
    loginErro.textContent = 'E-mail ou senha inválidos.';
    return;
  }
  alternarTelas(true);
});

btnSair.addEventListener('click', async () => {
  await window.supabaseClient.auth.signOut();
  alternarTelas(false);
});

// 2. Pré-visualização e Drag & Drop
function exibirPreview(arquivo) {
  if (!arquivo) return;
  previewImg.src = URL.createObjectURL(arquivo);
  previewWrapper.classList.remove('escondido');
  uploadPlaceholder.classList.add('escondido');
}

inputArquivo.addEventListener('change', () => exibirPreview(inputArquivo.files[0]));

areaUpload.addEventListener('dragover', (e) => {
  e.preventDefault();
  areaUpload.classList.add('dragover');
});

areaUpload.addEventListener('dragleave', () => areaUpload.classList.remove('dragover'));

areaUpload.addEventListener('drop', (e) => {
  e.preventDefault();
  areaUpload.classList.remove('dragover');
  const arquivo = e.dataTransfer.files[0];
  if (arquivo && arquivo.type.startsWith('image/')) {
    const dt = new DataTransfer();
    dt.items.add(arquivo);
    inputArquivo.files = dt.files;
    exibirPreview(arquivo);
  }
});

// 3. Compressão segura para WebP
function comprimirImagemSegura(arquivo, maxLado = 1920, qualidade = 0.84) {
  return new Promise((resolve) => {
    const img = new Image();
    const urlTemp = URL.createObjectURL(arquivo);

    img.onload = () => {
      let { width, height } = img;
      if (width > maxLado || height > maxLado) {
        if (width > height) {
          height = Math.round((height * maxLado) / width);
          width = maxLado;
        } else {
          width = Math.round((width * maxLado) / height);
          height = maxLado;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);

      canvas.toBlob((blob) => {
        URL.revokeObjectURL(urlTemp);
        if (blob && blob.size > 0) {
          resolve({ blob, ext: 'webp', type: 'image/webp' });
        } else {
          const ext = arquivo.name.split('.').pop() || 'jpg';
          resolve({ blob: arquivo, ext, type: arquivo.type || 'image/jpeg' });
        }
      }, 'image/webp', qualidade);
    };

    img.onerror = () => {
      URL.revokeObjectURL(urlTemp);
      const ext = arquivo.name.split('.').pop() || 'jpg';
      resolve({ blob: arquivo, ext, type: arquivo.type || 'image/jpeg' });
    };

    img.src = urlTemp;
  });
}

function atualizarProgresso(porcentagem, texto) {
  progressoBox.classList.remove('escondido');
  progressoFill.style.width = `${porcentagem}%`;
  progressoTexto.textContent = texto;
}

// 4. Publicar Obra
formObra.addEventListener('submit', async (e) => {
  e.preventDefault();
  const arquivo = inputArquivo.files[0];
  if (!arquivo) {
    mostrarToast('Selecione uma imagem antes de publicar.', 'erro');
    return;
  }

  btnPublicar.disabled = true;
  atualizarProgresso(25, 'Otimizando resolução...');

  try {
    const { blob, ext, type } = await comprimirImagemSegura(arquivo);
    const nomeArquivo = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    atualizarProgresso(60, 'Enviando para o servidor...');
    const { error: uploadError } = await window.supabaseClient.storage
      .from('artes')
      .upload(nomeArquivo, blob, { contentType: type });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = window.supabaseClient.storage
      .from('artes')
      .getPublicUrl(nomeArquivo);

    atualizarProgresso(85, 'Salvando na galeria...');
    const titulo = document.getElementById('obra-titulo').value.trim();
    const ano = Number(document.getElementById('obra-ano').value);
    const categoria = document.getElementById('obra-categoria').value;

    const { error: dbError } = await window.supabaseClient
      .from('obras')
      .insert([{ titulo, ano, categoria, imagem_url: publicUrl, storage_path: nomeArquivo }]);

    if (dbError) throw dbError;

    atualizarProgresso(100, 'Concluído!');
    formObra.reset();
    inputAno.value = new Date().getFullYear();
    previewWrapper.classList.add('escondido');
    uploadPlaceholder.classList.remove('escondido');

    mostrarToast('Obra publicada na galeria!', 'sucesso');
    await carregarListaAdmin();
  } catch (err) {
    mostrarToast(`Erro ao publicar: ${err.message}`, 'erro');
  } finally {
    btnPublicar.disabled = false;
    setTimeout(() => progressoBox.classList.add('escondido'), 800);
  }
});

// 5. Carregar, Filtrar e Atualizar KPIs
async function carregarListaAdmin() {
  const { data, error } = await window.supabaseClient
    .from('obras')
    .select('*')
    .order('ano', { ascending: false })
    .order('created_at', { ascending: false });

  if (error || !data) return;
  obrasCache = data;

  document.getElementById('stat-total').textContent = data.length;
  document.getElementById('stat-digital').textContent = data.filter((o) => o.categoria === 'Digital').length;
  document.getElementById('stat-tradicional').textContent = data.filter((o) => o.categoria === 'Tradicional').length;

  renderizarListaAdmin();
}

function renderizarListaAdmin() {
  const filtradas = obrasCache.filter((obra) => {
    const bateCat = filtroCategoriaAdmin === 'todos' || obra.categoria === filtroCategoriaAdmin;
    const bateBusca = obra.titulo.toLowerCase().includes(termoBuscaAdmin);
    return bateCat && bateBusca;
  });

  if (!filtradas.length) {
    listaObrasAdmin.innerHTML = '<p class="lista-vazia">Nenhuma obra encontrada.</p>';
    return;
  }

  listaObrasAdmin.innerHTML = filtradas.map((obra) => `
    <div class="item-admin">
      <img src="${obra.imagem_url}" alt="${obra.titulo}" loading="lazy">
      <div class="item-admin-info">
        <h4>${obra.titulo}</h4>
        <div class="item-meta">
          <span class="tag-cat">${obra.categoria}</span>
          <span class="item-ano">${obra.ano}</span>
        </div>
      </div>
      <div class="item-acoes">
        <button type="button" class="btn-acao" onclick="abrirModalEdicao('${obra.id}')">Editar</button>
        <button type="button" class="btn-acao excluir" onclick="confirmarExclusao(this, '${obra.id}', '${obra.storage_path || ''}')">Excluir</button>
      </div>
    </div>
  `).join('');
}

buscaAdmin.addEventListener('input', (e) => {
  termoBuscaAdmin = e.target.value.trim().toLowerCase();
  renderizarListaAdmin();
});

tabsAdmin.forEach((tab) => {
  tab.addEventListener('click', () => {
    tabsAdmin.forEach((t) => t.classList.remove('ativo'));
    tab.classList.add('ativo');
    filtroCategoriaAdmin = tab.dataset.cat;
    renderizarListaAdmin();
  });
});

// 6. Edição
window.abrirModalEdicao = (id) => {
  const obra = obrasCache.find((o) => o.id === id);
  if (!obra) return;
  document.getElementById('edit-id').value = obra.id;
  document.getElementById('edit-titulo').value = obra.titulo;
  document.getElementById('edit-ano').value = obra.ano;
  document.getElementById('edit-categoria').value = obra.categoria;
  modalEditar.classList.remove('escondido');
  modalEditar.setAttribute('aria-hidden', 'false');
};

function fecharModalEdicao() {
  modalEditar.classList.add('escondido');
  modalEditar.setAttribute('aria-hidden', 'true');
}

document.getElementById('modal-fechar').addEventListener('click', fecharModalEdicao);
document.getElementById('modal-cancelar').addEventListener('click', fecharModalEdicao);
modalEditar.addEventListener('click', (e) => {
  if (e.target === modalEditar) fecharModalEdicao();
});

formEditar.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btnSalvar = document.getElementById('btn-salvar-edicao');
  btnSalvar.disabled = true;

  const id = document.getElementById('edit-id').value;
  const titulo = document.getElementById('edit-titulo').value.trim();
  const ano = Number(document.getElementById('edit-ano').value);
  const categoria = document.getElementById('edit-categoria').value;

  const { error } = await window.supabaseClient
    .from('obras')
    .update({ titulo, ano, categoria })
    .eq('id', id);

  btnSalvar.disabled = false;

  if (error) {
    mostrarToast(`Erro ao atualizar: ${error.message}`, 'erro');
    return;
  }

  fecharModalEdicao();
  mostrarToast('Obra atualizada!', 'sucesso');
  carregarListaAdmin();
});

// 7. Exclusão em 2 cliques
window.confirmarExclusao = async (btn, id, storagePath) => {
  if (!btn.classList.contains('confirmando')) {
    btn.classList.add('confirmando');
    btn.textContent = 'Confirmar?';
    setTimeout(() => {
      if (btn) {
        btn.classList.remove('confirmando');
        btn.textContent = 'Excluir';
      }
    }, 3000);
    return;
  }

  btn.disabled = true;
  if (storagePath) {
    await window.supabaseClient.storage.from('artes').remove([storagePath]);
  }
  const { error } = await window.supabaseClient.from('obras').delete().eq('id', id);

  if (error) {
    mostrarToast('Erro ao remover obra.', 'erro');
    return;
  }

  mostrarToast('Obra removida do acervo.', 'sucesso');
  carregarListaAdmin();
};

verificarSessao();