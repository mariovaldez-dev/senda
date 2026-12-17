import type { Memory } from '@/domain/entities';

/**
 * Renders a 1080x1920 Obsidian Aura vertical story card for a Memory and shares/downloads it.
 */
export async function shareMemoryStoryCard(memory: Memory): Promise<void> {
  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  // Obsidian background
  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient peach radial glow
  const glow = ctx.createRadialGradient(540, 480, 60, 540, 480, 680);
  glow.addColorStop(0, 'rgba(242, 163, 136, 0.24)');
  glow.addColorStop(0.55, 'rgba(124, 58, 237, 0.12)');
  glow.addColorStop(1, 'rgba(5, 5, 7, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Load memory photo
  try {
    const img = await loadImageCors(memory.photoUrl);
    const frameX = 88;
    const frameY = 180;
    const frameW = width - 176;
    const frameH = 1020;

    ctx.save();
    drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 48);
    ctx.clip();

    const imgRatio = img.width / img.height;
    const frameRatio = frameW / frameH;
    let drawW = frameW;
    let drawH = frameH;
    let drawX = frameX;
    let drawY = frameY;

    if (imgRatio > frameRatio) {
      drawW = frameH * imgRatio;
      drawX = frameX - (drawW - frameW) / 2;
    } else {
      drawH = frameW / imgRatio;
      drawY = frameY - (drawH - frameH) / 2;
    }
    ctx.drawImage(img, drawX, drawY, drawW, drawH);
    ctx.restore();
  } catch {
    // Fallback if remote image blocks canvas CORS
    ctx.fillStyle = '#161619';
    drawRoundedRect(ctx, 88, 180, width - 176, 1020, 48);
    ctx.fill();
  }

  // Metadata & Title
  ctx.fillStyle = '#F2A388';
  ctx.font = '600 28px sans-serif';
  const meta = memory.location
    ? `${memory.memoryDate}  ·  ${memory.location}`
    : memory.memoryDate;
  ctx.fillText(meta.toUpperCase(), 88, 1290);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 64px sans-serif';
  wrapText(ctx, memory.title, 88, 1375, width - 176, 76, 2);

  if (memory.story) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.font = '400 34px sans-serif';
    wrapText(ctx, memory.story, 88, 1545, width - 176, 48, 3);
  }

  // Senda brand footer
  ctx.fillStyle = 'rgba(255, 248, 244, 0.55)';
  ctx.font = '600 30px sans-serif';
  ctx.fillText('Senda · Tu espacio en pareja', 88, 1810);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  );
  if (!blob) {
    return;
  }

  const file = new File([blob], `senda-${memory.memoryDate}.png`, {
    type: 'image/png',
  });

  if (
    typeof navigator !== 'undefined' &&
    navigator.canShare?.({ files: [file] })
  ) {
    await navigator.share({
      files: [file],
      title: memory.title,
    });
    return;
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `senda-${memory.memoryDate}.png`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function loadImageCors(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
) {
  const words = text.split(/\s+/);
  let line = '';
  let y = startY;
  let lineCount = 0;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = words[i] ?? '';
      y += lineHeight;
      lineCount += 1;
      if (lineCount >= maxLines - 1) {
        break;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
  }
}
