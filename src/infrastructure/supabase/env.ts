/**
 * Supabase environment configuration detector.
 * When keys are omitted, the app runs seamlessly in Multi-Tenant Local Mode.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}
