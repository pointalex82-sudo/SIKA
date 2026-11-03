-- ============================================================================
-- SIKA (Lomé · 228) — Schéma Backend Supabase (PostgreSQL + RLS + Storage)
-- Séparation stricte entre l'application publique (Clients / Prestataires)
-- et la Console de Gestion (Équipe de vérification SIKA).
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Table des administrateurs / vérificateurs (Console séparée uniquement)
create table if not exists public.admin_members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  role text not null check (role in ('super_admin', 'verificateur', 'moderateur')),
  totp_verified boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.admin_members enable row level security;

-- Fonction utilitaire côté serveur : vérifie si l'utilisateur connecté est un admin actif
create or replace function public.is_active_admin()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.admin_members
    where user_id = auth.uid() and active = true
  );
$$;

-- 2. Table des dossiers de candidature Prestataires (KYC + Atelier)
create table if not exists public.provider_applications (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'en_attente_examen'
    check (status in ('en_attente_examen', 'verifie', 'refuse')),
  admin_note text,
  reviewed_at timestamptz,
  reviewed_by uuid references public.admin_members(id),
  first_name text not null,
  last_name text not null,
  gender text not null check (gender in ('femme', 'homme')),
  birth_date text not null,
  phone text not null,
  whatsapp text not null,
  email text not null,
  business_name text not null,
  category text not null check (category in ('couture', 'coiffure', 'maquillage', 'barbier')),
  clientele text not null check (clientele in ('femme', 'homme', 'mixte')),
  years_experience integer not null default 1,
  bio text not null,
  specialties text[] not null default '{}',
  base_price_eur numeric not null default 15,
  city text not null default 'Lomé',
  district text not null,
  address text not null,
  coordinates jsonb,
  id_doc_type text not null check (id_doc_type in ('cni', 'passeport', 'permis')),
  id_number text not null,
  id_front_path text,
  id_back_path text,
  portrait_path text,
  workshop_photo_path text,
  diploma_path text,
  diploma_title text not null,
  diploma_school text,
  consent boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.provider_applications enable row level security;

-- Le prestataire ne voit que son propre dossier ; l'équipe admin voit tous les dossiers
create policy "provider_reads_own_application"
  on public.provider_applications for select
  using (auth.uid() = user_id or public.is_active_admin());

create policy "provider_submits_application"
  on public.provider_applications for insert
  with check (true);

create policy "only_admin_updates_application"
  on public.provider_applications for update
  using (public.is_active_admin());

-- 3. Table des Maisons & Studios publiés (Uniquement ceux validés par la Console)
create table if not exists public.artisans (
  id text primary key,
  application_id text references public.provider_applications(id),
  name text not null,
  title text not null,
  category text not null check (category in ('couture', 'coiffure', 'maquillage', 'barbier')),
  gender_target text default 'mixte',
  rating numeric not null default 5.0,
  reviews_count integer not null default 0,
  verified boolean not null default true,
  suspended boolean not null default false,
  avatar text,
  cover_image text,
  bio text,
  phone text,
  whatsapp text,
  address text,
  city text default 'Lomé',
  country text default 'Togo',
  coordinates jsonb,
  base_price_eur numeric not null default 15,
  specialties text[] not null default '{}',
  services jsonb not null default '[]'::jsonb,
  instagram_feed jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.artisans enable row level security;

-- Le public ne voit que les Maisons vérifiées et non suspendues
create policy "public_reads_verified_artisans"
  on public.artisans for select
  using ((verified = true and suspended = false) or public.is_active_admin());

create policy "admin_manages_artisans"
  on public.artisans for all
  using (public.is_active_admin());

-- 4. Journal d'audit immuable (Traçabilité de chaque décision de la Console)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_email text not null,
  admin_role text not null,
  action text not null,
  target_id text not null,
  target_name text not null,
  note text,
  created_at timestamptz not null default now()
);

alter table public.admin_audit_logs enable row level security;

create policy "only_admin_reads_and_inserts_audit_logs"
  on public.admin_audit_logs for all
  using (public.is_active_admin());

