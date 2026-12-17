-- ============================================================================
-- Nuestro Wrapped — Multi-Tenant PostgreSQL Schema (Supabase + Google Auth)
-- Tenant boundary: couple_spaces (couple_space_id)
-- Every tenant-scoped table enforces Row Level Security via is_couple_member().
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES (1:1 with auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text not null,
  avatar_url text,
  birthday date,
  interests text[] not null default '{}',
  preferred_music_app text not null default 'spotify'
    check (preferred_music_app in ('spotify', 'apple_music', 'amazon_music', 'youtube_music')),
  active_aura text not null default 'obsidian_violet'
    check (active_aura in ('obsidian_violet', 'obsidian_peach', 'midnight_rose', 'emerald_night', 'editorial_light')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- ----------------------------------------------------------------------------
-- 2. COUPLE SPACES (TENANT ROOT) & MEMBERS (MAX 2 ACTIVE)
-- ----------------------------------------------------------------------------
create table if not exists public.couple_spaces (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  space_name text not null,
  anniversary_date date not null,
  relationship_status text not null default 'dating'
    check (relationship_status in ('dating', 'engaged', 'married', 'living_together')),
  cover_photo_url text,
  shared_interests text[] not null default '{}',
  plan text not null default 'free' check (plan in ('free', 'pro')),
  streak_days integer not null default 0,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.couple_spaces enable row level security;

create table if not exists public.couple_members (
  id uuid primary key default gen_random_uuid(),
  couple_space_id uuid not null references public.couple_spaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'partner' check (role in ('owner', 'partner')),
  status text not null default 'active' check (status in ('active', 'left')),
  joined_at timestamptz not null default now(),
  unique (couple_space_id, user_id)
);

create index if not exists idx_couple_members_user on public.couple_members(user_id) where status = 'active';
create index if not exists idx_couple_members_space on public.couple_members(couple_space_id) where status = 'active';

alter table public.couple_members enable row level security;

-- Enforce max 2 active members per couple_space
create or replace function public.enforce_max_two_couple_members()
returns trigger
language plpgsql
as $$
declare
  active_count integer;
begin
  if new.status = 'active' then
    select count(*) into active_count
    from public.couple_members
    where couple_space_id = new.couple_space_id
      and status = 'active'
      and id <> coalesce(new.id, gen_random_uuid());

    if active_count >= 2 then
      raise exception 'Este espacio de pareja ya tiene el máximo de 2 miembros activos.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_max_two_couple_members on public.couple_members;
create trigger trg_max_two_couple_members
before insert or update on public.couple_members
for each row execute function public.enforce_max_two_couple_members();

-- ----------------------------------------------------------------------------
-- 3. MULTI-TENANT RLS HELPER
-- ----------------------------------------------------------------------------
create or replace function public.is_couple_member(target_space_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.couple_members cm
    where cm.couple_space_id = target_space_id
      and cm.user_id = auth.uid()
      and cm.status = 'active'
  );
$$;

-- Profiles RLS: user can manage own profile, and read co-member profile
create policy "profiles_select_self_or_partner"
  on public.profiles for select
  using (
    id = auth.uid()
    or exists (
      select 1
      from public.couple_members cm1
      join public.couple_members cm2 on cm1.couple_space_id = cm2.couple_space_id
      where cm1.user_id = auth.uid()
        and cm2.user_id = profiles.id
        and cm1.status = 'active'
        and cm2.status = 'active'
    )
  );

create policy "profiles_insert_self"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "profiles_update_self"
  on public.profiles for update
  using (id = auth.uid());

-- Couple Spaces & Members RLS
create policy "couple_spaces_select_member"
  on public.couple_spaces for select
  using (public.is_couple_member(id));

create policy "couple_spaces_update_member"
  on public.couple_spaces for update
  using (public.is_couple_member(id));

create policy "couple_members_select_member"
  on public.couple_members for select
  using (public.is_couple_member(couple_space_id));

-- ----------------------------------------------------------------------------
-- 4. TENANT-SCOPED MODULES (M2 - M7)
-- ----------------------------------------------------------------------------

-- M4.0: 3D Albums
create table if not exists public.albums_3d (
  id uuid primary key default gen_random_uuid(),
  couple_space_id uuid not null references public.couple_spaces(id) on delete cascade,
  title text not null,
  subtitle text,
  cover_photos text[] not null default '{}',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_albums_3d_space on public.albums_3d(couple_space_id);
alter table public.albums_3d enable row level security;
create policy "albums_3d_tenant_all" on public.albums_3d
  for all using (public.is_couple_member(couple_space_id))
  with check (public.is_couple_member(couple_space_id));

-- M4.0 & M4.1: Memories & Before/After
create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  couple_space_id uuid not null references public.couple_spaces(id) on delete cascade,
  album_id uuid references public.albums_3d(id) on delete set null,
  title text not null,
  story text not null default '',
  photo_url text not null,
  before_photo_url text,
  tag text not null default 'especial'
    check (tag in ('comienzo', 'viaje', 'cotidiano', 'especial')),
  mood_color text not null default '#F2A388',
  location text,
  memory_date date not null default current_date,
  is_favorite boolean not null default false,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_memories_space_date on public.memories(couple_space_id, memory_date desc);
alter table public.memories enable row level security;
create policy "memories_tenant_all" on public.memories
  for all using (public.is_couple_member(couple_space_id))
  with check (public.is_couple_member(couple_space_id));

-- M4.2: Notes & Scheduled Love Letters
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  couple_space_id uuid not null references public.couple_spaces(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  content text not null,
  is_pinned boolean not null default false,
  unlock_at timestamptz,
  reaction text,
  created_at timestamptz not null default now()
);
create index if not exists idx_notes_space_pinned on public.notes(couple_space_id, is_pinned, created_at desc);
alter table public.notes enable row level security;
create policy "notes_tenant_all" on public.notes
  for all using (public.is_couple_member(couple_space_id))
  with check (public.is_couple_member(couple_space_id));

-- M3.0 & M3.1: Daily Couple Prompts (Blind Reveal)
create table if not exists public.daily_prompts (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  category text not null default 'general',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.daily_prompts enable row level security;
create policy "daily_prompts_read_authenticated" on public.daily_prompts
  for select to authenticated using (true);

create table if not exists public.prompt_answers (
  id uuid primary key default gen_random_uuid(),
  couple_space_id uuid not null references public.couple_spaces(id) on delete cascade,
  prompt_id uuid not null references public.daily_prompts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  answer text not null,
  prompt_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique (couple_space_id, prompt_id, user_id, prompt_date)
);
create index if not exists idx_prompt_answers_space_date on public.prompt_answers(couple_space_id, prompt_date desc);
alter table public.prompt_answers enable row level security;
create policy "prompt_answers_tenant_all" on public.prompt_answers
  for all using (public.is_couple_member(couple_space_id))
  with check (public.is_couple_member(couple_space_id));

-- M5.0: Important Dates & Surprise Gifts
create table if not exists public.important_dates (
  id uuid primary key default gen_random_uuid(),
  couple_space_id uuid not null references public.couple_spaces(id) on delete cascade,
  title text not null,
  target_date date not null,
  category text not null default 'special'
    check (category in ('anniversary', 'birthday', 'trip', 'date', 'special')),
  photo_url text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_important_dates_space on public.important_dates(couple_space_id, target_date asc);
alter table public.important_dates enable row level security;
create policy "important_dates_tenant_all" on public.important_dates
  for all using (public.is_couple_member(couple_space_id))
  with check (public.is_couple_member(couple_space_id));

create table if not exists public.gift_ideas (
  id uuid primary key default gen_random_uuid(),
  couple_space_id uuid not null references public.couple_spaces(id) on delete cascade,
  important_date_id uuid references public.important_dates(id) on delete set null,
  title text not null,
  notes text,
  image_url text,
  is_secret boolean not null default true,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_gift_ideas_space on public.gift_ideas(couple_space_id);
alter table public.gift_ideas enable row level security;
create policy "gift_ideas_tenant_select_respect_secret" on public.gift_ideas
  for select using (
    public.is_couple_member(couple_space_id)
    and (is_secret = false or created_by = auth.uid())
  );
create policy "gift_ideas_tenant_write" on public.gift_ideas
  for insert with check (public.is_couple_member(couple_space_id) and created_by = auth.uid());
create policy "gift_ideas_tenant_update" on public.gift_ideas
  for update using (public.is_couple_member(couple_space_id) and created_by = auth.uid());
create policy "gift_ideas_tenant_delete" on public.gift_ideas
  for delete using (public.is_couple_member(couple_space_id) and created_by = auth.uid());

-- M4.3 & M7.5: Shared Music Tracks (30s Preview + Deep Links)
create table if not exists public.shared_tracks (
  id uuid primary key default gen_random_uuid(),
  couple_space_id uuid not null references public.couple_spaces(id) on delete cascade,
  memory_id uuid references public.memories(id) on delete set null,
  track_name text not null,
  artist_name text not null,
  artwork_url text,
  preview_url text,
  spotify_url text,
  apple_music_url text,
  amazon_music_url text,
  dedication_note text,
  dedicated_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists idx_shared_tracks_space on public.shared_tracks(couple_space_id, created_at desc);
alter table public.shared_tracks enable row level security;
create policy "shared_tracks_tenant_all" on public.shared_tracks
  for all using (public.is_couple_member(couple_space_id))
  with check (public.is_couple_member(couple_space_id));

-- M5.1: Wish Capsules
create table if not exists public.wish_capsules (
  id uuid primary key default gen_random_uuid(),
  couple_space_id uuid not null references public.couple_spaces(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  wish_text text not null,
  unlock_date date not null,
  is_unlocked boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_wish_capsules_space on public.wish_capsules(couple_space_id, unlock_date asc);
alter table public.wish_capsules enable row level security;
create policy "wish_capsules_tenant_all" on public.wish_capsules
  for all using (public.is_couple_member(couple_space_id))
  with check (public.is_couple_member(couple_space_id));

-- ----------------------------------------------------------------------------
-- 5. ATOMIC ONBOARDING & INVITE RPCs
-- ----------------------------------------------------------------------------

create or replace function public.generate_couple_invite_code()
returns text
language plpgsql
as $$
declare
  candidate text;
  digits text;
begin
  loop
    digits := lpad(floor(random() * 10000)::int::text, 4, '0');
    candidate := 'AMOR-' || digits;
    exit when not exists (
      select 1 from public.couple_spaces where invite_code = candidate
    );
  end loop;
  return candidate;
end;
$$;

-- Preview a space before joining (returns minimal safe metadata only)
create or replace function public.get_couple_space_preview_by_code(p_invite_code text)
returns table (
  space_id uuid,
  space_name text,
  anniversary_date date,
  cover_photo_url text,
  member_count bigint
)
language sql
security definer
stable
set search_path = public
as $$
  select
    cs.id as space_id,
    cs.space_name,
    cs.anniversary_date,
    cs.cover_photo_url,
    count(cm.id) filter (where cm.status = 'active') as member_count
  from public.couple_spaces cs
  left join public.couple_members cm on cm.couple_space_id = cs.id
  where upper(cs.invite_code) = upper(trim(p_invite_code))
  group by cs.id;
$$;

-- Atomic space creation from M1.1 - M1.4 Wizard
create or replace function public.create_couple_space(
  p_display_name text,
  p_birthday date,
  p_partner_name text,
  p_anniversary_date date,
  p_relationship_status text,
  p_interests text[],
  p_cover_photo_url text default null,
  p_welcome_note text default null
)
returns public.couple_spaces
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_code text;
  v_space public.couple_spaces;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.profiles (id, display_name, birthday, interests)
  values (v_user_id, p_display_name, p_birthday, coalesce(p_interests, '{}'))
  on conflict (id) do update
    set display_name = excluded.display_name,
        birthday = excluded.birthday,
        interests = excluded.interests,
        updated_at = now();

  v_code := public.generate_couple_invite_code();

  insert into public.couple_spaces (
    invite_code,
    space_name,
    anniversary_date,
    relationship_status,
    cover_photo_url,
    shared_interests,
    created_by
  )
  values (
    v_code,
    trim(p_display_name) || ' & ' || trim(p_partner_name),
    p_anniversary_date,
    coalesce(p_relationship_status, 'dating'),
    p_cover_photo_url,
    coalesce(p_interests, '{}'),
    v_user_id
  )
  returning * into v_space;

  insert into public.couple_members (couple_space_id, user_id, role, status)
  values (v_space.id, v_user_id, 'owner', 'active');

  -- Auto-seed Anniversary + Creator Birthday in important_dates
  insert into public.important_dates (couple_space_id, title, target_date, category, created_by)
  values (v_space.id, 'Nuestro Aniversario', p_anniversary_date, 'anniversary', v_user_id);

  if p_birthday is not null then
    insert into public.important_dates (couple_space_id, title, target_date, category, created_by)
    values (v_space.id, 'Cumpleaños de ' || trim(p_display_name), p_birthday, 'birthday', v_user_id);
  end if;

  if p_welcome_note is not null and length(trim(p_welcome_note)) > 0 then
    insert into public.notes (couple_space_id, author_id, content, is_pinned)
    values (v_space.id, v_user_id, trim(p_welcome_note), true);
  end if;

  return v_space;
end;
$$;

-- Atomic join via invite code (M1.5)
create or replace function public.join_couple_space(
  p_invite_code text,
  p_display_name text,
  p_birthday date default null,
  p_interests text[] default '{}'
)
returns public.couple_spaces
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_space public.couple_spaces;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_space
  from public.couple_spaces
  where upper(invite_code) = upper(trim(p_invite_code));

  if v_space.id is null then
    raise exception 'Código de invitación inválido.';
  end if;

  insert into public.profiles (id, display_name, birthday, interests)
  values (v_user_id, p_display_name, p_birthday, coalesce(p_interests, '{}'))
  on conflict (id) do update
    set display_name = excluded.display_name,
        birthday = coalesce(excluded.birthday, profiles.birthday),
        interests = excluded.interests,
        updated_at = now();

  insert into public.couple_members (couple_space_id, user_id, role, status)
  values (v_space.id, v_user_id, 'partner', 'active')
  on conflict (couple_space_id, user_id) do update
    set status = 'active';

  if p_birthday is not null then
    insert into public.important_dates (couple_space_id, title, target_date, category, created_by)
    values (v_space.id, 'Cumpleaños de ' || trim(p_display_name), p_birthday, 'birthday', v_user_id);
  end if;

  return v_space;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. STORAGE BUCKET & TENANT-ISOLATED POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('couple-media', 'couple-media', false)
on conflict (id) do nothing;

create policy "couple_media_tenant_select"
  on storage.objects for select
  using (
    bucket_id = 'couple-media'
    and public.is_couple_member(((storage.foldername(name))[1])::uuid)
  );

create policy "couple_media_tenant_insert"
  on storage.objects for insert
  with check (
    bucket_id = 'couple-media'
    and public.is_couple_member(((storage.foldername(name))[1])::uuid)
  );

create policy "couple_media_tenant_delete"
  on storage.objects for delete
  using (
    bucket_id = 'couple-media'
    and public.is_couple_member(((storage.foldername(name))[1])::uuid)
  );


-- ----------------------------------------------------------------------------
-- 7. V0.4.0 EXTENSIONS (COUPONS, PULSE NOTE, MEMORY COORDINATES)
-- ----------------------------------------------------------------------------
alter table public.couple_spaces
  add column if not exists last_pulse_note text;

alter table public.memories
  add column if not exists latitude double precision,
  add column if not exists longitude double precision;

create table if not exists public.couple_coupons (
  id uuid primary key default gen_random_uuid(),
  couple_space_id uuid not null references public.couple_spaces(id) on delete cascade,
  title text not null,
  description text,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_by_name text not null,
  redeemed_by uuid references auth.users(id) on delete set null,
  redeemed_by_name text,
  redeemed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_couple_coupons_space_created
  on public.couple_coupons (couple_space_id, created_at desc);

alter table public.couple_coupons enable row level security;

drop policy if exists "couple_coupons_select" on public.couple_coupons;
create policy "couple_coupons_select"
  on public.couple_coupons for select
  using (public.is_couple_member(couple_space_id));

drop policy if exists "couple_coupons_insert" on public.couple_coupons;
create policy "couple_coupons_insert"
  on public.couple_coupons for insert
  with check (public.is_couple_member(couple_space_id));

drop policy if exists "couple_coupons_update" on public.couple_coupons;
create policy "couple_coupons_update"
  on public.couple_coupons for update
  using (public.is_couple_member(couple_space_id))
  with check (public.is_couple_member(couple_space_id));

drop policy if exists "couple_coupons_delete" on public.couple_coupons;
create policy "couple_coupons_delete"
  on public.couple_coupons for delete
  using (public.is_couple_member(couple_space_id));
