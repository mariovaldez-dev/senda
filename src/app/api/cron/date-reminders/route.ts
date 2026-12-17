import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';
import * as webpush from 'web-push';

/**
 * Automated daily check for important dates due in 7, 1, or 0 days -> sends Web Push reminders.
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidSubject = process.env.VAPID_SUBJECT ?? 'mailto:soporte@senda.app';

  if (
    !supabaseUrl ||
    !serviceRoleKey ||
    !vapidPublic ||
    !vapidPrivate
  ) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  webpush.setVapidDetails(vapidSubject, vapidPublic, vapidPrivate);
  const admin = createClient(supabaseUrl, serviceRoleKey);

  const today = new Date();
  const targetOffsets = [0, 1, 7];
  const targetDates = targetOffsets.map((offset) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    return { offset, iso: d.toISOString().slice(0, 10) };
  });

  const { data: dates } = await admin
    .from('important_dates')
    .select('id, couple_space_id, title, target_date')
    .in(
      'target_date',
      targetDates.map((t) => t.iso),
    );

  if (!dates || dates.length === 0) {
    return NextResponse.json({ ok: true, sent: 0 });
  }

  let sentCount = 0;

  for (const item of dates) {
    const match = targetDates.find((t) => t.iso === item.target_date);
    const offset = match?.offset ?? 0;
    const body =
      offset === 0
        ? `Hoy es: ${item.title}`
        : offset === 1
          ? `Mañana es: ${item.title}`
          : `Faltan 7 días para: ${item.title}`;

    const { data: members } = await admin
      .from('couple_members')
      .select('user_id')
      .eq('couple_space_id', item.couple_space_id)
      .eq('status', 'active');

    const memberIds = (members ?? []).map((m) => m.user_id as string);
    if (memberIds.length === 0) {
      continue;
    }

    const { data: subs } = await admin
      .from('push_subscriptions')
      .select('endpoint, p256dh, auth')
      .in('user_id', memberIds);

    for (const sub of subs ?? []) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint as string,
            keys: {
              p256dh: sub.p256dh as string,
              auth: sub.auth as string,
            },
          },
          JSON.stringify({
            title: 'Recordatorio en Senda',
            body,
            url: '/?tab=dates',
          }),
        );
        sentCount += 1;
      } catch {
        // Ignore expired subscriptions
      }
    }
  }

  return NextResponse.json({ ok: true, sent: sentCount });
}
