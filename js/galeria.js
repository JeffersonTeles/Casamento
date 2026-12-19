// js/galeria.js — Galeria de fotos: civil, religioso e fotos dos convidados
(() => {
  // Dimensões (largura x altura) das fotos otimizadas do civil.
  // Usadas para reservar o espaço e evitar "pulos" no mosaico durante o carregamento.
  const CIVIL_DIMENSIONS = [
    [1400, 932], [1400, 931], [1400, 931], [1400, 931], [1400, 931], [1400, 932],
    [1400, 931], [1400, 931], [1400, 932], [1400, 932], [1400, 931], [931, 1400],
    [1400, 932], [1400, 931], [1400, 931], [1400, 931], [1400, 931], [1400, 932],
    [1400, 932], [1400, 932], [1400, 931], [1400, 931], [1400, 931], [1400, 931],
    [1400, 931], [1400, 931], [1400, 932], [1400, 931], [1400, 932], [1400, 932],
    [1400, 932], [1400, 931], [1400, 932], [1400, 932], [1400, 932], [1400, 931],
    [1400, 931], [1400, 931], [1400, 932], [1400, 931], [1400, 931], [1400, 931],
    [1400, 932], [1400, 931], [1400, 931], [1400, 931], [1400, 931], [1400, 931],
    [1400, 932], [1400, 932], [1400, 932], [1400, 931], [1400, 931], [1400, 931],
    [1400, 931], [1400, 931], [1400, 932], [1400, 931], [1400, 932], [1400, 932],
    [1400, 931], [1400, 931], [1400, 931], [1400, 931], [931, 1400], [1400, 931],
    [931, 1400], [1400, 931], [1400, 931], [931, 1400], [1400, 932], [1400, 932],
    [1400, 931], [1400, 931], [1400, 931], [1400, 931], [1400, 931], [1400, 931],
    [1400, 931], [1400, 931], [1400, 932], [1400, 932], [1400, 931],
  ];

  const CIVIL_PHOTOS = CIVIL_DIMENSIONS.map(([w, h], i) => {
    const n = String(i + 1).padStart(2, '0');
    return {
      w,
      h,
      thumb: `img/galeria/civil/thumb/${n}.jpg`,
      full: `img/galeria/civil/full/${n}.jpg`,
    };
  });

  const TOTAL_CIVIL = CIVIL_PHOTOS.length;

  const GALLERY_BUCKET = 'wedding-photos';
  const GALLERY_START_MS = new Date('2027-02-06T00:00:00-03:00').getTime();
  const GALLERY_END_MS = new Date('2027-02-07T23:59:59-03:00').getTime();
  const WEDDING_MS = new Date('2027-02-06T08:00:00-03:00').getTime();
  const MAX_IMAGE_DIMENSION = 1600;
  const JPEG_QUALITY = 0.82;
  const MAX_FILES_PER_BATCH = 10;
  const UPLOAD_COOLDOWN_KEY = 'gallery_upload_timestamps';
  const MAX_UPLOADS_PER_WINDOW = 20;
  const UPLOAD_WINDOW_MS = 5 * 60 * 1000;
  const TAB_IDS = ['civil', 'religioso', 'convidados'];

  let isAdminUser = false;
  let loadedPhotos = [];
  let activeLightboxPhoto = null;
  let isUploading = false;
  let weddingTimer = null;

  const $ = (id) => document.getElementById(id);

  function isGalleryWindowOpen() {
    const now = Date.now();
    return now >= GALLERY_START_MS && now <= GALLERY_END_MS;
  }

  // === ABAS ===
  function activateTab(name, { updateHash = true, scroll = true } = {}) {
    if (!TAB_IDS.includes(name)) name = 'civil';

    document.querySelectorAll('.gal-tab').forEach((btn) => {
      const selected = btn.dataset.tabTarget === name;
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
      btn.tabIndex = selected ? 0 : -1;
    });

    TAB_IDS.forEach((tabName) => {
      const panel = $(`panel-${tabName}`);
      if (panel) panel.hidden = tabName !== name;
    });

    if (updateHash) {
      history.replaceState(null, '', `#${name}`);
    }

    if (scroll && updateHash) {
      document.querySelector('.gal-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    if (name === 'religioso') startWeddingCountdown();
    if (name === 'convidados' && Date.now() > GALLERY_END_MS) fetchGalleryPhotos();
  }

  function initTabs() {
    const hashTab = (window.location.hash || '').replace('#', '');
    // No dia do casamento (janela de envio aberta), a aba de envio abre primeiro.
    const initial = TAB_IDS.includes(hashTab)
      ? hashTab
      : (isGalleryWindowOpen() ? 'convidados' : 'civil');

    activateTab(initial, { updateHash: false, scroll: false });

    // Ao cair direto no envio de fotos, sobe a tela até as abas para o cartão
    // de upload ser a primeira coisa visível, sem precisar rolar.
    if (initial === 'convidados') {
      const jumpToUpload = () => {
        document.querySelector('.gal-tabs')?.scrollIntoView({ block: 'start' });
      };
      requestAnimationFrame(jumpToUpload);
      // Fontes/cabeçalho podem mudar de altura depois do primeiro paint; reposiciona.
      document.fonts?.ready.then(jumpToUpload);
    }

    document.querySelectorAll('.gal-tab').forEach((btn) => {
      btn.addEventListener('click', () => activateTab(btn.dataset.tabTarget));
    });

    document.querySelectorAll('[data-goto-tab]').forEach((btn) => {
      btn.addEventListener('click', () => activateTab(btn.dataset.gotoTab));
    });

    window.addEventListener('hashchange', () => {
      const name = (window.location.hash || '').replace('#', '');
      activateTab(name, { updateHash: false, scroll: false });
    });
  }

  // === CONTAGEM REGRESSIVA DO RELIGIOSO ===
  function startWeddingCountdown() {
    if (weddingTimer || !$('relCountdown')) return;

    const note = $('relCountdownNote');
    const set = (id, value) => {
      const el = $(id);
      if (el) el.textContent = value;
    };

    const tick = () => {
      const diff = WEDDING_MS - Date.now();

      if (diff <= 0) {
        set('relDays', '00');
        set('relHours', '00');
        set('relMins', '00');
        set('relSecs', '00');
        if (note) note.textContent = 'É hoje! Que comece a nossa história.';
        if (weddingTimer) {
          clearInterval(weddingTimer);
          weddingTimer = null;
        }
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);

      set('relDays', String(days));
      set('relHours', String(hours).padStart(2, '0'));
      set('relMins', String(mins).padStart(2, '0'));
      set('relSecs', String(secs).padStart(2, '0'));

      if (note) {
        note.textContent = days > 1
          ? `Faltam ${days} dias para o nosso “sim”.`
          : 'Falta pouco para o nosso “sim”.';
      }
    };

    tick();
    weddingTimer = setInterval(tick, 1000);
  }

  // === QR CODE / COMPARTILHAR ===
  function getGuestGalleryUrl() {
    return new URL('galeria.html#convidados', window.location.href).href;
  }

  function initGalleryQr() {
    const img = $('galleryPageQr');
    if (!img) return;

    const url = getGuestGalleryUrl();
    img.src = `https://quickchart.io/qr?text=${encodeURIComponent(url)}&size=400&margin=2&dark=1a1a2e`;

    $('btnShareGallery')?.addEventListener('click', async () => {
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Fotos do casamento de Jefferson & Beatriz',
            text: 'Envie suas fotos para a nossa galeria!',
            url,
          });
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }
      }

      try {
        await navigator.clipboard.writeText(url);
        showToastGlobal('Link da galeria copiado!', 'success');
      } catch {
        showToastGlobal(`Copie o link: ${url}`, 'info');
      }
    });
  }

  // === FOTOS OFICIAIS DO CIVIL ===
  function renderOfficialAlbum() {
    const grid = $('officialGrid');
    if (!grid) return;

    grid.innerHTML = CIVIL_PHOTOS.map((photo, idx) => `
      <button type="button" class="civil-item" data-official-idx="${idx}"
        aria-label="Ampliar foto ${idx + 1} de ${TOTAL_CIVIL} do casamento civil">
        <img src="${photo.thumb}" alt="Foto ${idx + 1} do casamento civil de Jefferson e Beatriz"
          width="${photo.w}" height="${photo.h}" loading="lazy"
          style="aspect-ratio: ${photo.w} / ${photo.h};" />
      </button>
    `).join('');

    const count = $('civilCount');
    if (count) count.textContent = `${TOTAL_CIVIL} fotos`;
  }

  function openOfficialLightbox(idx) {
    const photo = CIVIL_PHOTOS[idx];
    if (!photo) return;

    activeLightboxPhoto = null;

    const modal = $('photoLightbox');
    const img = $('lightboxImg');
    const cap = $('lightboxCaption');
    const meta = $('lightboxMeta');
    const adminActions = $('lightboxAdminActions');

    if (img) img.src = photo.full;
    if (cap) cap.textContent = '';
    if (meta) meta.textContent = `Casamento civil • foto ${idx + 1} de ${TOTAL_CIVIL}`;
    if (adminActions) adminActions.classList.add('hidden');
    if (modal) modal.classList.remove('hidden');
  }

  async function checkAdminSession() {
    if (!supabaseClient) return false;
    try {
      const { data: { session } } = await supabaseClient.auth.getSession();
      const email = session?.user?.email?.toLowerCase();
      if (!email) return false;
      const adminEmails = (WEDDING_CONFIG.adminEmails || []).map(e => String(e).toLowerCase());
      return adminEmails.includes(email);
    } catch {
      return false;
    }
  }

  function showLockedState() {
    const locked = $('galleryLocked');
    const unlocked = $('galleryUnlocked');
    if (unlocked) unlocked.classList.add('hidden');
    if (!locked) return;

    const now = Date.now();
    const titleEl = $('lockedTitle');
    const msgEl = $('lockedMessage');

    if (now > GALLERY_END_MS) {
      if (titleEl) titleEl.textContent = 'Galeria encerrada!';
      if (msgEl) {
        msgEl.textContent = 'O período para envio de fotos foi encerrado. Muito obrigado por celebrar e registrar esse momento com a gente!';
      }
      $('lockedCountdown')?.classList.add('hidden');
    } else {
      if (titleEl) titleEl.textContent = 'As fotos de vocês abrem no grande dia!';
      if (msgEl) {
        msgEl.textContent = 'As fotos do civil já estão na primeira aba. Tirar foto e enviar da galeria fica disponível no dia do casamento (06/02/2027) e no dia seguinte (07/02/2027).';
      }
      startLockedCountdown();
    }
    locked.classList.remove('hidden');
  }

  function startLockedCountdown() {
    const box = $('lockedCountdown');
    if (!box) return;
    box.classList.remove('hidden');

    const tick = () => {
      const diff = GALLERY_START_MS - Date.now();
      if (diff <= 0) {
        window.location.reload();
        return;
      }
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      if ($('lkDays')) $('lkDays').textContent = String(d);
      if ($('lkHours')) $('lkHours').textContent = String(h).padStart(2, '0');
      if ($('lkMins')) $('lkMins').textContent = String(m).padStart(2, '0');
      if ($('lkSecs')) $('lkSecs').textContent = String(s).padStart(2, '0');
    };
    tick();
    setInterval(tick, 1000);
  }

  function showUnlockedState(windowOpen) {
    const locked = $('galleryLocked');
    const unlocked = $('galleryUnlocked');
    const upload = $('uploadCard');
    const badge = $('adminPreviewBadge');
    if (locked) locked.classList.add('hidden');
    if (unlocked) unlocked.classList.remove('hidden');
    if (upload) upload.classList.remove('hidden');
    if (badge) {
      if (isAdminUser && !windowOpen) badge.classList.remove('hidden');
      else badge.classList.add('hidden');
    }
  }

  // Compressão client-side via <canvas> para economizar banda e Storage
  async function compressImageFile(file) {
    let bitmap = null;
    let imgEl = null;
    let objectUrl = null;

    try {
      if (typeof createImageBitmap === 'function') {
        bitmap = await createImageBitmap(file);
      }
    } catch {
      bitmap = null;
    }

    let origWidth = 0;
    let origHeight = 0;

    if (bitmap) {
      origWidth = bitmap.width;
      origHeight = bitmap.height;
    } else {
      objectUrl = URL.createObjectURL(file);
      imgEl = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
        img.src = objectUrl;
      });
      origWidth = imgEl.naturalWidth || imgEl.width;
      origHeight = imgEl.naturalHeight || imgEl.height;
    }

    let targetWidth = origWidth;
    let targetHeight = origHeight;

    if (origWidth > MAX_IMAGE_DIMENSION || origHeight > MAX_IMAGE_DIMENSION) {
      if (origWidth >= origHeight) {
        targetWidth = MAX_IMAGE_DIMENSION;
        targetHeight = Math.round((origHeight / origWidth) * MAX_IMAGE_DIMENSION);
      } else {
        targetHeight = MAX_IMAGE_DIMENSION;
        targetWidth = Math.round((origWidth / origHeight) * MAX_IMAGE_DIMENSION);
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (bitmap) bitmap.close();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      throw new Error('Navegador sem suporte a processamento de imagem.');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(bitmap || imgEl, 0, 0, targetWidth, targetHeight);

    if (bitmap) bitmap.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Falha ao comprimir imagem.'))),
        'image/jpeg',
        JPEG_QUALITY
      );
    });

    return { blob, width: targetWidth, height: targetHeight, size: blob.size };
  }

  function checkClientUploadQuota(incomingCount) {
    if (isAdminUser) return true;
    const now = Date.now();
    let stamps = [];
    try {
      stamps = JSON.parse(localStorage.getItem(UPLOAD_COOLDOWN_KEY) || '[]')
        .filter(ts => now - ts < UPLOAD_WINDOW_MS);
    } catch {
      stamps = [];
    }
    if (stamps.length + incomingCount > MAX_UPLOADS_PER_WINDOW) {
      return false;
    }
    return true;
  }

  function recordClientUploads(count) {
    if (isAdminUser) return;
    const now = Date.now();
    let stamps = [];
    try {
      stamps = JSON.parse(localStorage.getItem(UPLOAD_COOLDOWN_KEY) || '[]')
        .filter(ts => now - ts < UPLOAD_WINDOW_MS);
    } catch {
      stamps = [];
    }
    for (let i = 0; i < count; i++) stamps.push(now);
    localStorage.setItem(UPLOAD_COOLDOWN_KEY, JSON.stringify(stamps));
  }

  function setProgress(visible, text = '', percent = 0) {
    const box = $('uploadProgressBox');
    const txt = $('uploadProgressText');
    const pct = $('uploadProgressPercent');
    const bar = $('uploadProgressBar');
    if (!box) return;
    if (!visible) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    if (txt) txt.textContent = text;
    if (pct) pct.textContent = `${Math.round(percent)}%`;
    if (bar) bar.style.width = `${Math.min(100, Math.max(0, percent))}%`;
  }

  function generateStoragePath() {
    const rand = (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    return `fotos/${Date.now()}-${rand}.jpg`;
  }

  async function handleFilesSelected(fileList) {
    if (isUploading) return;
    if (!supabaseClient) {
      showToastGlobal('Configuração do Supabase não encontrada.', 'error');
      return;
    }

    const files = Array.from(fileList || []).filter(f => f.type.startsWith('image/'));
    if (files.length === 0) {
      showToastGlobal('Selecione apenas arquivos de imagem.', 'error');
      return;
    }

    const batch = files.slice(0, MAX_FILES_PER_BATCH);
    if (files.length > MAX_FILES_PER_BATCH) {
      showToastGlobal(`Enviando as primeiras ${MAX_FILES_PER_BATCH} fotos por vez.`, 'info');
    }

    if (!checkClientUploadQuota(batch.length)) {
      showToastGlobal('Muitos envios seguidos! Aguarde alguns minutos.', 'error');
      return;
    }

    const guestName = ($('guestNameInput')?.value || '').trim().slice(0, 60);
    const caption = ($('photoCaptionInput')?.value || '').trim().slice(0, 140);
    if (guestName) localStorage.setItem('gallery_guest_name', guestName);

    isUploading = true;
    const btnTake = $('btnTakePhoto');
    const btnPick = $('btnPickGallery');
    if (btnTake) btnTake.disabled = true;
    if (btnPick) btnPick.disabled = true;

    let successCount = 0;
    try {
      for (let i = 0; i < batch.length; i++) {
        const file = batch[i];
        const stepPct = ((i) / batch.length) * 100;
        setProgress(true, `Otimizando foto ${i + 1} de ${batch.length}...`, stepPct + 5);

        const compressed = await compressImageFile(file);
        const path = generateStoragePath();

        setProgress(true, `Enviando foto ${i + 1} de ${batch.length}...`, ((i + 0.5) / batch.length) * 100);

        const { error: uploadErr } = await supabaseClient.storage
          .from(GALLERY_BUCKET)
          .upload(path, compressed.blob, {
            contentType: 'image/jpeg',
            cacheControl: '3600',
            upsert: false,
          });

        if (uploadErr) {
          console.error('Erro no upload:', uploadErr);
          throw new Error(uploadErr.message || 'Falha no envio da foto.');
        }

        const { data: pubData } = supabaseClient.storage
          .from(GALLERY_BUCKET)
          .getPublicUrl(path);

        const publicUrl = pubData?.publicUrl || '';

        const { error: insertErr } = await supabaseClient
          .from('wedding_photos')
          .insert([{
            storage_path: path,
            public_url: publicUrl,
            guest_name: guestName || null,
            caption: caption || null,
            file_size: compressed.size,
            width: compressed.width,
            height: compressed.height,
          }]);

        if (insertErr) {
          console.error('Erro ao salvar metadados:', insertErr);
          throw new Error(insertErr.message || 'Falha ao registrar foto.');
        }

        successCount++;
        setProgress(true, `Enviando foto ${i + 1} de ${batch.length}...`, ((i + 1) / batch.length) * 100);
      }

      recordClientUploads(successCount);
      if ($('photoCaptionInput')) $('photoCaptionInput').value = '';
      showToastGlobal(
        successCount === 1 ? 'Foto enviada com sucesso!' : `${successCount} fotos enviadas com sucesso!`,
        'success'
      );
      await fetchGalleryPhotos();
    } catch (err) {
      console.error('Erro no fluxo de upload:', err);
      showToastGlobal(err.message || 'Erro ao enviar foto. Tente novamente.', 'error');
    } finally {
      isUploading = false;
      if (btnTake) btnTake.disabled = false;
      if (btnPick) btnPick.disabled = false;
      setTimeout(() => setProgress(false), 800);
    }
  }

  function formatPhotoTime(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }

  function renderGalleryGrid() {
    const grid = $('galleryGrid');
    const empty = $('galleryEmpty');
    const badge = $('photosCountBadge');
    if (!grid) return;

    if (badge) badge.textContent = String(loadedPhotos.length);

    if (loadedPhotos.length === 0) {
      grid.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }

    if (empty) empty.classList.add('hidden');
    grid.innerHTML = loadedPhotos.map((photo, idx) => {
      const safeUrl = sanitizeAttr(photo.public_url);
      const safeGuest = sanitizeHTML(photo.guest_name || 'Convidado');
      const safeCaption = sanitizeHTML(photo.caption || '');
      const timeLabel = sanitizeHTML(formatPhotoTime(photo.created_at));
      return `
        <button type="button" data-photo-idx="${idx}"
          class="foto-moldura group relative aspect-square rounded-2xl overflow-hidden bg-slate-200 transition text-left focus:outline-none focus:ring-2 focus:ring-dourado">
          <img src="${safeUrl}" alt="${safeCaption || 'Foto do casamento'}" loading="lazy"
            class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
          <div class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-2.5 text-white">
            <p class="text-xs font-semibold truncate">${safeGuest}</p>
            ${safeCaption ? `<p class="text-[0.75rem] text-white/85 truncate">${safeCaption}</p>` : ''}
            <p class="text-[0.75rem] text-white/65">${timeLabel}</p>
          </div>
        </button>
      `;
    }).join('');
  }

  async function fetchGalleryPhotos() {
    if (!supabaseClient) return;
    try {
      const { data, error } = await supabaseClient
        .from('wedding_photos')
        .select('id, storage_path, public_url, guest_name, caption, created_at')
        .order('created_at', { ascending: false })
        .limit(300);

      if (error) {
        console.error('Erro ao buscar fotos:', error);
        return;
      }
      loadedPhotos = data || [];
      renderGalleryGrid();
    } catch (err) {
      console.error('Falha ao carregar galeria:', err);
    }
  }

  function openLightbox(idx) {
    const photo = loadedPhotos[idx];
    if (!photo) return;
    activeLightboxPhoto = photo;

    const modal = $('photoLightbox');
    const img = $('lightboxImg');
    const cap = $('lightboxCaption');
    const meta = $('lightboxMeta');
    const adminActions = $('lightboxAdminActions');

    if (img) img.src = photo.public_url;
    if (cap) cap.textContent = photo.caption || '';
    if (meta) {
      const who = photo.guest_name || 'Convidado';
      const when = formatPhotoTime(photo.created_at);
      meta.textContent = when ? `${who} • ${when}` : who;
    }
    if (adminActions) {
      if (isAdminUser) adminActions.classList.remove('hidden');
      else adminActions.classList.add('hidden');
    }
    if (modal) modal.classList.remove('hidden');
  }

  function closeLightbox() {
    const modal = $('photoLightbox');
    if (modal) modal.classList.add('hidden');
    activeLightboxPhoto = null;
  }

  async function deleteActivePhoto() {
    if (!isAdminUser || !activeLightboxPhoto || !supabaseClient) return;
    if (!confirm('Excluir esta foto permanentemente da galeria?')) return;

    const target = activeLightboxPhoto;
    try {
      if (target.storage_path) {
        await supabaseClient.storage.from(GALLERY_BUCKET).remove([target.storage_path]);
      }
      const { error } = await supabaseClient
        .from('wedding_photos')
        .delete()
        .eq('id', target.id);

      if (error) throw error;

      showToastGlobal('Foto excluída.', 'success');
      closeLightbox();
      await fetchGalleryPhotos();
    } catch (err) {
      console.error('Erro ao excluir foto:', err);
      showToastGlobal('Não foi possível excluir a foto.', 'error');
    }
  }

  function bindEvents() {
    const savedName = localStorage.getItem('gallery_guest_name');
    if (savedName && $('guestNameInput')) {
      $('guestNameInput').value = savedName;
    }

    $('btnTakePhoto')?.addEventListener('click', () => $('cameraInput')?.click());
    $('btnPickGallery')?.addEventListener('click', () => $('galleryInput')?.click());

    $('cameraInput')?.addEventListener('change', (e) => {
      if (e.target.files?.length) handleFilesSelected(e.target.files);
      e.target.value = '';
    });

    $('galleryInput')?.addEventListener('change', (e) => {
      if (e.target.files?.length) handleFilesSelected(e.target.files);
      e.target.value = '';
    });

    $('btnRefreshGallery')?.addEventListener('click', fetchGalleryPhotos);

    $('officialGrid')?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-official-idx]');
      if (!card) return;
      openOfficialLightbox(Number(card.dataset.officialIdx));
    });

    $('galleryGrid')?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-photo-idx]');
      if (!card) return;
      openLightbox(Number(card.dataset.photoIdx));
    });

    $('lightboxClose')?.addEventListener('click', closeLightbox);
    $('photoLightbox')?.addEventListener('click', (e) => {
      if (e.target === $('photoLightbox')) closeLightbox();
    });
    $('lightboxDeleteBtn')?.addEventListener('click', deleteActivePhoto);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLightbox();
    });
  }

  async function init() {
    const windowOpen = isGalleryWindowOpen();
    isAdminUser = await checkAdminSession();

    renderOfficialAlbum();
    initTabs();
    initGalleryQr();
    bindEvents();

    if (!windowOpen && !isAdminUser) {
      showLockedState();
      const unlocked = $('galleryUnlocked');
      const upload = $('uploadCard');
      if (upload) upload.classList.add('hidden');
      if (Date.now() > GALLERY_END_MS && unlocked) unlocked.classList.remove('hidden');
      if (Date.now() > GALLERY_END_MS) await fetchGalleryPhotos();
      return;
    }

    showUnlockedState(windowOpen);
    await fetchGalleryPhotos();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
