-- CatTapper Pro game schema. Per-user rows are scoped by the verified session id.

create table if not exists profiles (
  user_id text primary key,
  public_id text not null unique,
  display_name text not null,
  coins double precision not null default 0,
  profit_per_hour double precision not null default 0,
  level integer not null default 1,
  league text not null default 'stray',
  taps bigint not null default 0,
  referrals integer not null default 0,
  referred_by text,
  telegram_id text unique,
  telegram_username text,
  telegram_verified boolean not null default false,
  wallet text,
  banned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_pph_idx on profiles (profit_per_hour desc);
create index if not exists profiles_name_idx on profiles (lower(display_name));

create table if not exists saves (
  user_id text primary key references profiles (user_id) on delete cascade,
  state jsonb not null,
  revision integer not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists friendships (
  user_id text not null,
  friend_user_id text not null,
  status text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_user_id)
);

create index if not exists friendships_friend_idx on friendships (friend_user_id, status);

create table if not exists messages (
  id text primary key,
  channel text not null,
  from_user text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists messages_channel_idx on messages (channel, created_at desc);

create table if not exists mail (
  id text primary key,
  from_user text not null,
  to_user text not null,
  kind text not null,
  amount integer not null,
  note text not null default '',
  claimed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists mail_to_idx on mail (to_user, claimed, created_at desc);

create table if not exists clans (
  id text primary key,
  name text not null,
  emblem text not null,
  owner_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists clan_members (
  clan_id text not null references clans (id) on delete cascade,
  user_id text not null,
  role text not null,
  primary key (clan_id, user_id)
);

create index if not exists clan_members_user_idx on clan_members (user_id);

create table if not exists claims (
  user_id text primary key,
  points double precision not null,
  wallet text,
  network text not null,
  created_at timestamptz not null default now()
);

create table if not exists feature_flags (
  key text primary key,
  enabled boolean not null,
  updated_at timestamptz not null default now()
);

insert into feature_flags (key, enabled) values
  ('tap', true),
  ('pets', true),
  ('merge', true),
  ('empire', true),
  ('city', true),
  ('social', true),
  ('mail', true),
  ('arena', true),
  ('games', true),
  ('clans', true),
  ('expedition', true),
  ('airdrop', true),
  ('chat', true)
on conflict (key) do nothing;

create table if not exists audit_log (
  id bigserial primary key,
  user_id text,
  action text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists audit_log_created_idx on audit_log (created_at desc);
