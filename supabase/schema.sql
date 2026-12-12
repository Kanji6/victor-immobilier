-- =====================================================================
-- VICTOR IMMOBILIER : base de données de la gestion locative (Supabase)
-- À coller UNE FOIS dans Supabase > SQL Editor > Run.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Locataires ----------
create table if not exists public.locataires (
  id            uuid primary key default gen_random_uuid(),
  nom           text not null,
  telephone     text,                       -- format international, ex. 242061234567
  email         text,
  bien          text,                       -- bien loué (texte libre)
  loyer_mensuel numeric(14,0),              -- FCFA
  created_at    timestamptz not null default now(),
  created_by    uuid default auth.uid()
);

-- ---------- Reçus (paiements ET attestations d'enregistrement) ----------
create sequence if not exists public.recu_seq;

create table if not exists public.recus (
  id             uuid primary key default gen_random_uuid(),
  numero         text unique not null,
  token          uuid not null default gen_random_uuid(),   -- lien public non devinable
  type           text not null check (type in ('paiement','enregistrement')),
  locataire_id   uuid not null references public.locataires(id) on delete restrict,
  montant        numeric(14,0),                              -- FCFA (paiement uniquement)
  mode_paiement  text,                                       -- espèces, mobile money, virement, chèque
  periode        text,                                       -- ex. « Novembre 2026 »
  date_operation date not null default current_date,
  note           text,
  envoi_email    text not null default 'non_demande',        -- non_demande | envoye | echec
  envoi_whatsapp text not null default 'non_demande',
  envoi_detail   text,
  created_at     timestamptz not null default now(),
  created_by     uuid default auth.uid()
);
create index if not exists recus_locataire_idx on public.recus(locataire_id);
create index if not exists recus_date_idx on public.recus(created_at desc);

-- Numéro de reçu automatique : VI-REC-2026-000001 / VI-ATT-2026-000002
create or replace function public.recu_numero()
returns trigger language plpgsql as $$
begin
  if new.numero is null or new.numero = '' then
    new.numero := 'VI-' || case when new.type = 'paiement' then 'REC' else 'ATT' end
                  || '-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.recu_seq')::text, 6, '0');
  end if;
  return new;
end $$;

drop trigger if exists recu_numero_trg on public.recus;
create trigger recu_numero_trg before insert on public.recus
  for each row execute function public.recu_numero();

-- Un reçu ne se modifie jamais (seul le suivi d'envoi est mis à jour, par la fonction serveur)
create or replace function public.recu_immuable()
returns trigger language plpgsql as $$
begin
  if auth.role() = 'service_role' then return new; end if;
  raise exception 'Un reçu émis ne peut pas être modifié.';
end $$;
drop trigger if exists recu_immuable_trg on public.recus;
create trigger recu_immuable_trg before update on public.recus
  for each row execute function public.recu_immuable();

-- ---------- Agents autorisés ----------
-- Seules les adresses listées ici peuvent entrer, quelle que soit la méthode de connexion
-- (e-mail + mot de passe, Google, Microsoft/Outlook, Apple). Ajouter un agent :
--   insert into public.agents (email) values ('prenom.nom@gmail.com');
-- Retirer un agent :
--   delete from public.agents where email = 'prenom.nom@gmail.com';
create table if not exists public.agents (
  email text primary key check (email = lower(email))
);
alter table public.agents enable row level security;   -- aucune politique : invisible depuis le site

create or replace function public.is_agent()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.agents a where a.email = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.is_agent() from public;
grant execute on function public.is_agent() to authenticated;

-- ---------- Sécurité : seuls les agents autorisés accèdent aux données ----------
alter table public.locataires enable row level security;
alter table public.recus      enable row level security;

drop policy if exists agents_locataires_lecture on public.locataires;
drop policy if exists agents_locataires_ajout   on public.locataires;
drop policy if exists agents_locataires_modif   on public.locataires;
create policy agents_locataires_lecture on public.locataires for select to authenticated using (public.is_agent());
create policy agents_locataires_ajout   on public.locataires for insert to authenticated with check (public.is_agent());
create policy agents_locataires_modif   on public.locataires for update to authenticated using (public.is_agent()) with check (public.is_agent());

drop policy if exists agents_recus_lecture on public.recus;
drop policy if exists agents_recus_ajout   on public.recus;
create policy agents_recus_lecture on public.recus for select to authenticated using (public.is_agent());
create policy agents_recus_ajout   on public.recus for insert to authenticated with check (public.is_agent());
-- Aucune politique update/delete sur les reçus : personne ne peut les modifier ni les supprimer.

-- ---------- Reçu public (lien envoyé au client) ----------
-- Renvoie UNIQUEMENT le reçu dont on connaît le lien secret, rien d'autre.
create or replace function public.get_recu(p_token uuid)
returns json language sql security definer set search_path = public as $$
  select json_build_object(
    'numero', r.numero, 'type', r.type, 'montant', r.montant,
    'mode_paiement', r.mode_paiement, 'periode', r.periode,
    'date_operation', r.date_operation, 'note', r.note,
    'locataire', l.nom, 'bien', l.bien
  )
  from public.recus r join public.locataires l on l.id = r.locataire_id
  where r.token = p_token;
$$;
revoke all on function public.get_recu(uuid) from public;
grant execute on function public.get_recu(uuid) to anon, authenticated;


-- =====================================================================
-- JOURNAL : compteur de « J'aime » des posts (visible par tous les visiteurs)
-- Les visiteurs ne peuvent ni modifier ni supprimer directement : seule la
-- fonction like_post (+1 / -1) est autorisée.
-- =====================================================================
create table if not exists public.journal_likes (
  post_id text primary key check (char_length(post_id) between 1 and 120),
  total integer not null default 0 check (total >= 0)
);
alter table public.journal_likes enable row level security;
drop policy if exists "journal_likes lecture publique" on public.journal_likes;
create policy "journal_likes lecture publique" on public.journal_likes for select to anon, authenticated using (true);

create or replace function public.like_post(p_id text, p_delta integer)
returns integer language plpgsql security definer set search_path = public as $$
declare d integer := case when p_delta >= 0 then 1 else -1 end; n integer;
begin
  insert into public.journal_likes (post_id, total) values (p_id, greatest(d, 0))
  on conflict (post_id) do update set total = greatest(public.journal_likes.total + d, 0)
  returning total into n;
  return n;
end $$;
revoke all on function public.like_post(text, integer) from public;
grant execute on function public.like_post(text, integer) to anon, authenticated;
