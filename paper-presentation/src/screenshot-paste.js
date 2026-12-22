// Clipboard paste, drag-drop, and file-picker payment screenshot widget (no login required)

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function initScreenshotPasteWidget({
  zoneEl,
  fileInputEl,
  pasteBtnEl,
  previewEl,
  clearBtnEl,
  statusEl,
}) {
  let currentFile = null;
  let currentDataUrl = '';

  const setScreenshot = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      if (statusEl) {
        statusEl.textContent = 'Screenshot exceeds 5 MB limit.';
        statusEl.classList.add('form-status--err');
      }
      return;
    }

    currentFile = file;
    try {
      currentDataUrl = await fileToDataUrl(file);
      if (previewEl) {
        previewEl.classList.remove('hidden');
        const img = previewEl.querySelector('img');
        const meta = previewEl.querySelector('[data-proof-meta]');
        if (img) {
          if (file.type === 'application/pdf') {
            img.classList.add('hidden');
          } else {
            img.src = currentDataUrl;
            img.classList.remove('hidden');
          }
        }
        if (meta) {
          meta.textContent = `${file.name || 'pasted-screenshot.png'} · ${(file.size / 1024).toFixed(0)} KB`;
        }
      }
      if (statusEl) {
        statusEl.classList.remove('form-status--err');
        statusEl.textContent = '';
      }
    } catch {
      currentDataUrl = '';
    }
  };

  const clearScreenshot = () => {
    currentFile = null;
    currentDataUrl = '';
    if (fileInputEl) fileInputEl.value = '';
    if (previewEl) previewEl.classList.add('hidden');
  };

  fileInputEl?.addEventListener('change', () => {
    const f = fileInputEl.files?.[0];
    if (f) setScreenshot(f);
  });

  clearBtnEl?.addEventListener('click', clearScreenshot);

  // Drag & Drop
  zoneEl?.addEventListener('dragover', (e) => {
    e.preventDefault();
    zoneEl.classList.add('is-dragover');
  });
  zoneEl?.addEventListener('dragleave', () => {
    zoneEl.classList.remove('is-dragover');
  });
  zoneEl?.addEventListener('drop', (e) => {
    e.preventDefault();
    zoneEl.classList.remove('is-dragover');
    const f = e.dataTransfer?.files?.[0];
    if (f) setScreenshot(f);
  });

  // Ctrl+V / Cmd+V paste anywhere while zone is mounted & visible
  const onPaste = (e) => {
    if (!zoneEl || zoneEl.closest('.hidden')) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (blob) {
          const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
          const file = new File([blob], `payment-screenshot.${ext}`, { type: blob.type });
          setScreenshot(file);
        }
        return;
      }
    }
  };
  document.addEventListener('paste', onPaste);

  // Explicit "Paste Screenshot" button using Clipboard API
  pasteBtnEl?.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard?.read) {
        zoneEl?.focus();
        if (statusEl) {
          statusEl.textContent = 'Click inside the dashed box and press Ctrl+V (or Cmd+V) to paste your screenshot.';
        }
        return;
      }
      const clipItems = await navigator.clipboard.read();
      for (const item of clipItems) {
        const imgType = item.types.find((t) => t.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          const ext = (imgType.split('/')[1] || 'png').replace('jpeg', 'jpg');
          const file = new File([blob], `pasted-payment.${ext}`, { type: imgType });
          await setScreenshot(file);
          return;
        }
      }
      if (statusEl) {
        statusEl.textContent = 'No image found in clipboard. Copy a screenshot first, then press Ctrl+V or click Paste.';
      }
    } catch {
      zoneEl?.focus();
      if (statusEl) {
        statusEl.textContent = 'Clipboard button blocked by browser—click the dashed box and press Ctrl+V to paste.';
      }
    }
  });

  return {
    getFile: () => currentFile,
    getDataUrl: () => currentDataUrl,
    clear: clearScreenshot,
    destroy: () => document.removeEventListener('paste', onPaste),
  };
}
