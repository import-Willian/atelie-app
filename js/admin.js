function comprimirImagemParaWebP(arquivo, maxLado = 1920, qualidade = 0.82) {
  return new Promise((resolve) => {
    const img = new Image();
    const urlTemporaria = URL.createObjectURL(arquivo);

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
        URL.revokeObjectURL(urlTemporaria);
        if (blob && blob.size > 0) {
          resolve({ blob, ext: 'webp', type: 'image/webp' });
        } else {
          const ext = arquivo.name.split('.').pop() || 'jpg';
          resolve({ blob: arquivo, ext, type: arquivo.type || 'image/jpeg' });
        }
      }, 'image/webp', qualidade);
    };

    img.onerror = () => {
      URL.revokeObjectURL(urlTemporaria);
      const ext = arquivo.name.split('.').pop() || 'jpg';
      resolve({ blob: arquivo, ext, type: arquivo.type || 'image/jpeg' });
    };

    img.src = urlTemporaria;
  });
}