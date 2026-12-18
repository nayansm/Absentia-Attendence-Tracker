export async function resizeSquareAvatarDataUrl(
  file: File,
  size = 360
): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read the selected image.'));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    const srcMin = Math.min(img.width, img.height);
    const sx = (img.width - srcMin) / 2;
    const sy = (img.height - srcMin) / 2;

    ctx.drawImage(img, sx, sy, srcMin, srcMin, 0, 0, size, size);
    return canvas.toDataURL('image/jpeg', 0.9);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareMenuImageForUpload(
  file: File,
  maxDimension = 1600
): Promise<{
  base64: string;
  mimeType: string;
  previewDataUrl: string;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not load the menu image.'));
      el.src = objectUrl;
    });

    const scale = Math.min(
      1,
      maxDimension / Math.max(img.width || 1, img.height || 1)
    );
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    ctx.drawImage(img, 0, 0, targetW, targetH);

    const mimeType = 'image/jpeg';
    const previewDataUrl = canvas.toDataURL(mimeType, 0.88);
    const base64 = previewDataUrl.replace(/^data:[^;]+;base64,/, '');

    return { base64, mimeType, previewDataUrl };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
