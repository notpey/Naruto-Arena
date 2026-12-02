(function () {
  var MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB input guard
  var CANVAS_SIZE = 100;

  var tabUpload = document.getElementById('avatar-tab-upload');
  var tabUrl    = document.getElementById('avatar-tab-url');
  var uploadPanel = document.getElementById('avatar-upload-panel');
  var urlPanel    = document.getElementById('change-avatar-form');
  var fileInput   = document.getElementById('avatar-file-input');
  var dropZone    = document.getElementById('avatar-drop-zone');
  var resizePreview = document.getElementById('avatar-resize-preview');
  var resizeMeta    = document.getElementById('avatar-resize-meta');
  var resizeCanvas  = document.getElementById('avatar-resize-canvas');
  var discardBtn    = document.getElementById('avatar-resize-discard');
  var uploadSubmit  = document.getElementById('avatar-upload-submit');
  var statusEl      = document.getElementById('change-avatar-status');
  var currentImg    = document.getElementById('change-avatar-current-image');

  var pendingDataUrl = null;

  function setStatus(msg, state) {
    if (!statusEl) return;
    statusEl.textContent = msg || '';
    if (state) { statusEl.dataset.state = state; }
    else { delete statusEl.dataset.state; }
  }

  // ── Tab switching ──────────────────────────────────────────
  function switchTab(mode) {
    if (mode === 'upload') {
      tabUpload.classList.add('active');
      tabUrl.classList.remove('active');
      uploadPanel.style.display = '';
      urlPanel.style.display = 'none';
    } else {
      tabUrl.classList.add('active');
      tabUpload.classList.remove('active');
      urlPanel.style.display = '';
      uploadPanel.style.display = 'none';
    }
    setStatus('');
  }
  if (tabUpload) tabUpload.addEventListener('click', function () { switchTab('upload'); });
  if (tabUrl)    tabUrl.addEventListener('click', function () { switchTab('url'); });

  // ── Drop zone click / keyboard ─────────────────────────────
  if (dropZone) {
    dropZone.addEventListener('click', function () { fileInput && fileInput.click(); });
    dropZone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput && fileInput.click(); }
    });
    dropZone.addEventListener('dragover', function (e) { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', function () { dropZone.classList.remove('dragover'); });
    dropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      var file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) processFile(file);
    });
  }
  if (fileInput) fileInput.addEventListener('change', function () {
    var file = fileInput.files && fileInput.files[0];
    if (file) processFile(file);
    fileInput.value = '';
  });

  // ── Canvas resize ──────────────────────────────────────────
  function processFile(file) {
    setStatus('');
    var allowed = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setStatus('Unsupported format. Use PNG, JPEG, GIF, or WebP.', 'error');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setStatus('File is too large (max 2 MB).', 'error');
      return;
    }
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var ctx = resizeCanvas.getContext('2d');
        // Cover-crop: maintain aspect ratio, center-crop to 100x100
        var srcW = img.naturalWidth, srcH = img.naturalHeight;
        var scale = Math.max(CANVAS_SIZE / srcW, CANVAS_SIZE / srcH);
        var dw = srcW * scale, dh = srcH * scale;
        var ox = (CANVAS_SIZE - dw) / 2, oy = (CANVAS_SIZE - dh) / 2;
        ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        ctx.drawImage(img, ox, oy, dw, dh);
        // The canvas is only a preview; the server resizes the original so GIFs keep their animation.
        pendingDataUrl = e.target.result;
        // Show preview strip
        resizePreview.classList.add('visible');
        dropZone.style.display = 'none';
        if (resizeMeta) {
          var formatLabel = (file.type.split('/')[1] || '').replace('jpeg', 'jpg').toUpperCase();
          resizeMeta.innerHTML =
            '<em>' + srcW + ' &times; ' + srcH + ' px</em> &rarr; <em>100 &times; 100 px</em><br>' +
            'Format: ' + formatLabel + (file.type === 'image/gif' ? ' &nbsp;&bull;&nbsp; animation kept' : '');
        }
        if (uploadSubmit) uploadSubmit.disabled = false;
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ── Discard ────────────────────────────────────────────────
  if (discardBtn) discardBtn.addEventListener('click', function () {
    pendingDataUrl = null;
    resizePreview.classList.remove('visible');
    dropZone.style.display = '';
    if (uploadSubmit) uploadSubmit.disabled = true;
    setStatus('');
  });

  // ── Submit upload ──────────────────────────────────────────
  if (uploadSubmit) uploadSubmit.addEventListener('click', async function () {
    if (!pendingDataUrl) { setStatus('No image selected.', 'error'); return; }
    setStatus('Uploading avatar...', '');
    uploadSubmit.disabled = true;
    try {
      var resp = await fetch('/api/profile/avatar/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ dataUrl: pendingDataUrl })
      });
      var data = await resp.json().catch(function () { return {}; });
      if (!resp.ok) {
        setStatus(data && data.error ? data.error : 'Upload failed.', 'error');
        uploadSubmit.disabled = false;
        return;
      }
      // Update current avatar preview
      if (currentImg) currentImg.src = (data.user && data.user.profile && data.user.profile.avatarUrl) || pendingDataUrl;
      // Sync into index.js session if available
      if (typeof setCurrentSessionUser === 'function' && data.user) {
        setCurrentSessionUser(data.user);
        if (typeof cacheSessionUser === 'function') cacheSessionUser(data.user);
        if (typeof populateProfile === 'function') populateProfile(data.user);
      }
      pendingDataUrl = null;
      resizePreview.classList.remove('visible');
      dropZone.style.display = '';
      uploadSubmit.disabled = true;
      setStatus('Avatar updated successfully.', 'success');
    } catch (err) {
      setStatus('Unable to reach the server.', 'error');
      uploadSubmit.disabled = false;
    }
  });
})();
