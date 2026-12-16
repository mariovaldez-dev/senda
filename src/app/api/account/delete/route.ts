import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/infrastructure/security/rate-limiter';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server-client';

async function purgeSpaceStorage(
  adminClient: SupabaseClient,
  spaceId: string,
): Promise<void> {
  const folders = ['memories', 'covers', 'avatars'];
  const pathsToDelete: string[] = [];

  for (const folder of folders) {
    const prefix = `${spaceId}/${folder}`;
    const { data: files } = await adminClient.storage
      .from('couple-media')
      .list(prefix, { limit: 1000 });

    if (files && files.length > 0) {
      for (const file of files) {
        if (file.name) {
          pathsToDelete.push(`${prefix}/${file.name}`);
        }
      }
    }
  }

  if (pathsToDelete.length > 0) {
    await adminClient.storage.from('couple-media').remove(pathsToDelete);
  }
}

/**
 * Permanently deletes the authenticated user's account, Storage media (when sole member),
 * secret gifts, and auth record.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json(
      { error: 'Origen de solicitud no permitido.' },
      { status: 403 },
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !serviceKey) {
    return NextResponse.json(
      { error: 'Configuración de servidor incompleta para eliminar cuenta.' },
      { status: 500 },
    );
  }

  const serverClient = await createSupabaseServerClient();
  const { data: userData, error: userError } = await serverClient.auth.getUser();

  if (userError || !userData.user) {
    return NextResponse.json(
      { error: 'Sesión no válida o expirada.' },
      { status: 401 },
    );
  }

  const userId = userData.user.id;
  const limit = checkRateLimit({
    key: `delete-account:${userId}`,
    maxRequests: 5,
    windowMs: 15 * 60 * 1000,
  });

  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Demasiados intentos. Espera unos minutos.' },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSeconds) },
      },
    );
  }

  const adminClient = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: memberships } = await adminClient
    .from('couple_members')
    .select('couple_space_id')
    .eq('user_id', userId);

  if (memberships) {
    for (const row of memberships) {
      const spaceId = row.couple_space_id as string;
      const { count } = await adminClient
        .from('couple_members')
        .select('id', { count: 'exact', head: true })
        .eq('couple_space_id', spaceId)
        .eq('status', 'active');

      await adminClient
        .from('couple_members')
        .delete()
        .eq('couple_space_id', spaceId)
        .eq('user_id', userId);

      if ((count ?? 0) <= 1) {
        await purgeSpaceStorage(adminClient, spaceId);
        await adminClient.from('couple_spaces').delete().eq('id', spaceId);
      }
    }
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(userId);
  if (deleteError) {
    return NextResponse.json(
      { error: deleteError.message },
      { status: 500 },
    );
  }

  await serverClient.auth.signOut();
  return NextResponse.json({ deleted: true });
}
