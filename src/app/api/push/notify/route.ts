import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import { sendNotification, setVapidDetails } from 'web-push';
import { checkRateLimit } from '@/infrastructure/security/rate-limiter';
import { createSupabaseServerClient } from '@/infrastructure/supabase/server-client';

interface NotifyBody {
  readonly title?: string;
  readonly body?: string;
  readonly url?: string;
}

/**
 * Sends an encrypted Web Push notification to the partner in the same couple_space.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin && host && !origin.includes(host)) {
    return NextResponse.json({ error: 'Origen no permitido.' }, { status: 403 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY;
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject =
    process.env.VAPID_SUBJECT ?? 'mailto:soporte@nuestrowrapped.app';

  if (!supabaseUrl || !serviceKey || !vapidPublic || !vapidPrivate) {
    return NextResponse.json({ sent: 0 });
  }

  const serverClient = await createSupabaseServerClient();
  const { data: userData, error: authError } = await serverClient.auth.getUser();
  if (authError || !userData.user) {
    return NextResponse.json({ error: 'No autenticado.' }, { status: 401 });
  }

  const userId = userData.user.id;
  const limit = checkRateLimit({
    key: `push-notify:${userId}`,
    maxRequests: 30,
    windowMs: 5 * 60 * 1000,
  });
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Rate limit excedido.' }, { status: 429 });
  }

  const payload = (await request.json().catch(() => ({}))) as NotifyBody;
  const title = (payload.title ?? 'Senda').slice(0, 80);
  const body = (payload.body ?? 'Tu pareja actualizó su espacio 💛').slice(
    0,
    180,
  );
  const url = payload.url?.startsWith('/') ? payload.url : '/';

  const { data: member } = await serverClient
    .from('couple_members')
    .select('couple_space_id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .limit(1)
    .maybeSingle();

  if (!member?.couple_space_id) {
    return NextResponse.json({ sent: 0 });
  }

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Fetch only partner subscriptions inside the same tenant couple_space
  const { data: partnerSubs } = await adminClient
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('couple_space_id', member.couple_space_id)
    .neq('user_id', userId);

  if (!partnerSubs || partnerSubs.length === 0) {
    return NextResponse.json({ sent: 0 });
  }

  setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);

  let sentCount = 0;
  const expiredIds: string[] = [];

  await Promise.all(
    partnerSubs.map(async (sub) => {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint as string,
            keys: {
              p256dh: sub.p256dh as string,
              auth: sub.auth as string,
            },
          },
          JSON.stringify({ title, body, url }),
        );
        sentCount += 1;
      } catch (err) {
        const statusCode = (err as { readonly statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          expiredIds.push(sub.id as string);
        }
      }
    }),
  );

  if (expiredIds.length > 0) {
    await adminClient.from('push_subscriptions').delete().in('id', expiredIds);
  }

  return NextResponse.json({ sent: sentCount });
}
