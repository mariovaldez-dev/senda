import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseBrowserClient } from './browser-client';
import { isSupabaseConfigured } from './env';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7;

/**
 * Extracts the internal `couple-media` object path from an existing (possibly expired)
 * Supabase signed/public URL or raw storage path.
 */
export function extractCoupleMediaPath(
  value?: string | null,
): string | null {
  if (!value || value.startsWith('data:') || value.startsWith('/')) {
    return null;
  }
  const match = value.match(
    /\/storage\/v1\/object\/(?:sign|public|authenticated)\/couple-media\/([^?]+)/,
  );
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
  if (!value.startsWith('http://') && !value.startsWith('https://')) {
    return value;
  }
  return null;
}

/**
 * Batch-generates fresh 7-day signed URLs for all `couple-media` items in a workspace
 * so photos, doodles, and voice notes never break after 1 hour.
 */
export async function resolveCoupleMediaUrls(
  client: SupabaseClient,
  rawUrls: ReadonlyArray<string | undefined | null>,
): Promise<(url?: string) => string | undefined> {
  const pathByRaw = new Map<string, string>();
  const uniquePaths = new Set<string>();

  for (const raw of rawUrls) {
    if (!raw) {
      continue;
    }
    const path = extractCoupleMediaPath(raw);
    if (path) {
      pathByRaw.set(raw, path);
      uniquePaths.add(path);
    }
  }

  if (uniquePaths.size === 0) {
    return (url) => url ?? undefined;
  }

  const signedByPath = new Map<string, string>();
  try {
    const { data, error } = await client.storage
      .from('couple-media')
      .createSignedUrls(Array.from(uniquePaths), SIGNED_URL_TTL_SECONDS);

    if (!error && data) {
      for (const entry of data) {
        if (entry.path && entry.signedUrl) {
          signedByPath.set(entry.path, entry.signedUrl);
        }
      }
    }
  } catch {
    // Keep original URLs if batch signing fails
  }

  return (url) => {
    if (!url) {
      return undefined;
    }
    const path = pathByRaw.get(url);
    return (path ? signedByPath.get(path) : undefined) ?? url;
  };
}

/**
 * Validates, compresses, and uploads an image to Supabase Storage (`couple-media`)
 * with a 5 MB limit and 1-hour signed URLs.
 */
export async function uploadCoupleImage(params: {
  readonly file: File;
  readonly coupleSpaceId?: string;
  readonly folder: 'memories' | 'covers';
}): Promise<string> {
  if (!ALLOWED_MIME_TYPES.has(params.file.type)) {
    throw new Error('Solo se permiten imágenes JPG, PNG o WebP.');
  }
  if (params.file.size > MAX_UPLOAD_BYTES * 3) {
    throw new Error('La imagen supera el límite máximo permitido.');
  }

  const { blob, dataUrl } = await compressImageToJpeg(params.file);
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error('La imagen comprimida supera los 5 MB permitidos.');
  }

  if (!isSupabaseConfigured() || !params.coupleSpaceId) {
    return dataUrl;
  }

  try {
    const client = createSupabaseBrowserClient();
    const { data: authData } = await client.auth.getUser();
    if (!authData.user) {
      return dataUrl;
    }

    const filePath = `${params.coupleSpaceId}/${params.folder}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.jpg`;

    const { error: uploadError } = await client.storage
      .from('couple-media')
      .upload(filePath, blob, {
        contentType: 'image/jpeg',
        upsert: false,
      });

    if (uploadError) {
      return dataUrl;
    }

    const { data: signed } = await client.storage
      .from('couple-media')
      .createSignedUrl(filePath, SIGNED_URL_TTL_SECONDS);

    return signed?.signedUrl ?? dataUrl;
  } catch {
    return dataUrl;
  }
}

/**
 * Uploads a short voice note blob (<= 5 MB) to Supabase Storage (`couple-media`).
 */
export async function uploadCoupleVoiceNote(params: {
  readonly blob: Blob;
  readonly coupleSpaceId?: string;
}): Promise<string> {
  if (params.blob.size > MAX_UPLOAD_BYTES) {
    throw new Error('La nota de voz supera los 5 MB permitidos.');
  }

  const fallbackDataUrl = await blobToDataUrl(params.blob);
  if (!isSupabaseConfigured() || !params.coupleSpaceId) {
    return fallbackDataUrl;
  }

  try {
    const client = createSupabaseBrowserClient();
    const { data: authData } = await client.auth.getUser();
    if (!authData.user) {
      return fallbackDataUrl;
    }

    const mime = params.blob.type || 'audio/webm';
    const ext = mime.includes('mp4') ? 'm4a' : 'webm';
    const filePath = `${params.coupleSpaceId}/voice-notes/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.${ext}`;

    const { error: uploadError } = await client.storage
      .from('couple-media')
      .upload(filePath, params.blob, {
        contentType: mime,
        upsert: false,
      });

    if (uploadError) {
      return fallbackDataUrl;
    }

    const { data: signed } = await client.storage
      .from('couple-media')
      .createSignedUrl(filePath, SIGNED_URL_TTL_SECONDS);

    return signed?.signedUrl ?? fallbackDataUrl;
  } catch {
    return fallbackDataUrl;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

/**
 * Uploads a PNG doodle drawing blob to Supabase Storage (`couple-media`).
 */
export async function uploadCoupleDoodle(params: {
  readonly blob: Blob;
  readonly coupleSpaceId?: string;
}): Promise<string> {
  const fallbackDataUrl = await blobToDataUrl(params.blob);
  if (!isSupabaseConfigured() || !params.coupleSpaceId) {
    return fallbackDataUrl;
  }

  try {
    const client = createSupabaseBrowserClient();
    const { data: authData } = await client.auth.getUser();
    if (!authData.user) {
      return fallbackDataUrl;
    }

    const filePath = `${params.coupleSpaceId}/doodles/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}.png`;

    const { error: uploadError } = await client.storage
      .from('couple-media')
      .upload(filePath, params.blob, {
        contentType: 'image/png',
        upsert: false,
      });

    if (uploadError) {
      return fallbackDataUrl;
    }

    const { data: signed } = await client.storage
      .from('couple-media')
      .createSignedUrl(filePath, SIGNED_URL_TTL_SECONDS);

    return signed?.signedUrl ?? fallbackDataUrl;
  } catch {
    return fallbackDataUrl;
  }
}

function compressImageToJpeg(
  file: File,
): Promise<{ readonly blob: Blob; readonly dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Formato de imagen inválido.'));
      img.onload = () => {
        const maxWidth = 1080;
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('No se pudo comprimir la imagen.'));
              return;
            }
            resolve({ blob, dataUrl });
          },
          'image/jpeg',
          0.82,
        );
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  });
}
