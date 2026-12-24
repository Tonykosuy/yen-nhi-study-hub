function drawScaledToCanvas(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  maxDim: number,
  quality: number
): string {
  const ratio = Math.min(1, maxDim / Math.max(srcW, srcH, 1));
  const w = Math.max(1, Math.round(srcW * ratio));
  const h = Math.max(1, Math.round(srcH * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không khởi tạo được canvas nén ảnh.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(source, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressImageFile(
  file: File,
  maxDim = 640,
  quality = 0.72
): Promise<string> {
  // Read into an Image element via Data URL for widest mobile/Safari compatibility
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Không đọc được file ảnh.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('File không phải hình ảnh hợp lệ.'));
    el.src = dataUrl;
  });

  return drawScaledToCanvas(
    img,
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    maxDim,
    quality
  );
}

export function compressVideoFrame(
  video: HTMLVideoElement,
  maxDim = 640,
  quality = 0.74
): string {
  const w = video.videoWidth || 640;
  const h = video.videoHeight || 480;
  return drawScaledToCanvas(video, w, h, maxDim, quality);
}

/**
 * Smart compression tailored for Google Sheets chunk storage:
 * tries sharp JPEG first and steps down gently so photos stay crisp
 * while fitting cleanly into 1-2 chunks for fast multi-device sync.
 */
export async function compressImageSmart(
  file: File,
  maxDim = 560,
  targetMaxChars = 42000
): Promise<string> {
  let result = await compressImageFile(file, maxDim, 0.72);
  if (result.length <= targetMaxChars) return result;
  result = await compressImageFile(file, Math.min(maxDim, 480), 0.6);
  if (result.length <= targetMaxChars) return result;
  result = await compressImageFile(file, 420, 0.5);
  return result;
}
