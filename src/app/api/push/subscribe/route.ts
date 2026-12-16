import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from '@/infrastructure/security/rate-limiter';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server-client';

interface SubscribeBody {
  readonly endpoint?: string;
  readonly keys?: {
    readonly p256dh?: string;
    readonly auth?: string;
  };
}

function isValidPushEndpoint(endpoint: string): boolean {
  try {
    const parsed = new URL(endpoint);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Registers the authenticated user's Web Push subscription under their active couple_space.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json({ error: 'Origen no permitido.' }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();
  if (authError || !userData.user) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  const limit = checkRateLimit({
    key: `push-sub:${userData.user.id}`,
    maxRequests: 20,
    windowMs: 5 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Demasiadas solicitudes.' }, { status: 429 });
  }

  const body = (await request.json().catch(() => ({}))) as SubscribeBody;
  const endpoint = body.endpoint?.trim() ?? '';
  const p256dh = body.keys?.p256dh?.trim() ?? '';
  const auth = body.keys?.auth?.trim() ?? '';

  if (!isValidPushEndpoint(endpoint) || !p256dh || !auth) {
    return NextResponse.json(
      { error: 'Suscripción Push inválida.' },
      { status: 400 },
    );
  }

  const { data: member } = await supabase
    .from('couple_members')
    .select('couple_space_id')
    .eq('user_id', userData.user.id)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (!member?.couple_space_id) {
    return NextResponse.json(
      { error: 'No tienes un espacio de pareja activo.' },
      { status: 400 },
    );
  }

  const { error: upsertError } = await supabase
    .from('push_subscriptions')
    .upsert(
      {
        user_id: userData.user.id,
        couple_space_id: member.couple_space_id,
        endpoint,
        p256dh,
        auth,
      },
      { onConflict: 'user_id,endpoint' },
    );

  if (upsertError) {
    return NextResponse.json({ error: upsertError.message }, { status: 500 });
  }

  return NextResponse.json({ subscribed: true });
}

/**
 * Unsubscribes the current device endpoint.
 */
export async function DELETE(request: NextRequest) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json({ error: 'Origen no permitido.' }, { status: 403 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    readonly endpoint?: string;
  };
  if (body.endpoint) {
    await supabase
      .from('push_subscriptions')
      .delete()
      .eq('user_id', userData.user.id)
      .eq('endpoint', body.endpoint);
  }

  return NextResponse.json({ unsubscribed: true });
}
