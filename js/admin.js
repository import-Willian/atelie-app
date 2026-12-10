const telaLogin = document.getElementById('tela-login');
const telaPainel = document.getElementById('tela-painel');
const btnSair = document.getElementById('btn-sair');
const formLogin = document.getElementById('form-login');
const loginErro = document.getElementById('login-erro');

const formObra = document.getElementById('form-obra');
const inputArquivo = document.getElementById('obra-arquivo');
const previewImg = document.getElementById('preview-img');
const uploadPlaceholder = document.getElementById('upload-placeholder');
const inputAno = document.getElementById('obra-ano');
const btnPublicar = document.getElementById('btn-publicar');
const uploadStatus = document.getElementById('upload-status');
const listaObrasAdmin = document.getElementById('lista-obras-admin');

// Preenche ano atual automaticamente
inputAno.value = new Date().getFullYear();

// 1. Verificar Sessão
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

// 2. Login e Logout
formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginErro.textContent = '';

  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-senha').value;

  const { error } = await window.supabaseClient.auth.signInWithPassword({ email, password });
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

// 3. Pré-visualização da Imagem
inputArquivo.addEventListener('change', () => {
  const arquivo = inputArquivo.files[0];
  if (!arquivo) return;
  previewImg.src = URL.createObjectURL(arquivo);
  previewImg.classList.remove('escondido');
  uploadPlaceholder.classList.add('escondido');
});

// 4. Compressão automática para WebP (economiza espaço no Supabase)
function comprimirImagemParaWebP(arquivo, maxLado = 1920, qualidade = 0.82) {
  return new Promise((resolve, reject) => {
    const img = new Image();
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
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Falha ao comprimir'))), 'image/webp', qualidade);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(arquivo);
  });
}

// 5. Publicar Nova Obra
formObra.addEventListener('submit', async (e) => {
  e.preventDefault();
  const arquivo = inputArquivo.files[0];
  if (!arquivo) return;

  btnPublicar.disabled = true;
  uploadStatus.className = 'msg-feedback';
  uploadStatus.textContent = 'Otimizando e enviando desenho...';

  try {
    const webpBlob = await comprimirImagemParaWebP(arquivo);
    const nomeArquivo = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;

    const { error: uploadError } = await window.supabaseClient.storage
      .from('artes')
      .upload(nomeArquivo, webpBlob, { contentType: 'image/webp' });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = window.supabaseClient.storage
      .from('artes')
      .getPublicUrl(nomeArquivo);

    const titulo = document.getElementById('obra-titulo').value.trim();
    const ano = Number(document.getElementById('obra-ano').value);
    const categoria = document.getElementById('obra-categoria').value;

    const { error: dbError } = await window.supabaseClient
      .from('obras')
      .insert([{ titulo, ano, categoria, imagem_url: publicUrl, storage_path: nomeArquivo }]);

    if (dbError) throw dbError;

    formObra.reset();
    inputAno.value = new Date().getFullYear();
    previewImg.classList.add('escondido');
    uploadPlaceholder.classList.remove('escondido');
    uploadStatus.classList.add('sucesso');
    uploadStatus.textContent = 'Obra publicada com sucesso!';
    carregarListaAdmin();
  } catch (err) {
    uploadStatus.classList.add('erro');
    uploadStatus.textContent = `Erro: ${err.message}`;
  } finally {
    btnPublicar.disabled = false;
  }
});

// 6. Listar e Excluir Obras
async function carregarListaAdmin() {
  const { data, error } = await window.supabaseClient
    .from('obras')
    .select('*')
    .order('created_at', { ascending: false });

  if (error || !data) return;

  listaObrasAdmin.innerHTML = data.map((obra) => `
    <div class="item-admin">
      <img src="${obra.imagem_url}" alt="${obra.titulo}">
      <div class="item-admin-info">
        <h4>${obra.titulo}</h4>
        <span>${obra.categoria} • ${obra.ano}</span>
      </div>
      <button class="btn-excluir" title="Excluir obra" onclick="excluirObra('${obra.id}', '${obra.storage_path || ''}')">&times;</button>
    </div>
  `).join('');
}

window.excluirObra = async (id, storagePath) => {
  if (!confirm('Remover esta obra da galeria?')) return;
  if (storagePath) {
    await window.supabaseClient.storage.from('artes').remove([storagePath]);
  }
  await window.supabaseClient.from('obras').delete().eq('id', id);
  carregarListaAdmin();
};

verificarSessao();