-- Khởi tạo: đơn vị, tài khoản, phiên, nhật ký, cài đặt, giới hạn tần suất.
-- Mọi bảng bật RLS và KHÔNG có policy: chỉ vai trò của Worker (bỏ qua RLS) truy cập được.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

create table units (
  id uuid primary key default extensions.gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind text not null check (kind in ('thanh_pho', 'phong_ban_tp', 'phuong', 'xa')),
  name text not null,
  parent_unit_id uuid references units(id),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table users (
  id uuid primary key default extensions.gen_random_uuid(),
  username text not null unique check (username ~ '^[a-z0-9]+(-[a-z0-9]+)*\.[a-z0-9]+([.-][a-z0-9]+)*$'),
  full_name text not null,
  unit_id uuid not null references units(id),
  role text not null check (role in ('qtht', 'can_bo_tp', 'qt_don_vi', 'can_bo_don_vi')),
  password_hash text not null,
  must_change_password boolean not null default true,
  totp_secret text,
  totp_enabled boolean not null default false,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  disabled boolean not null default false,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);
create index users_unit_idx on users(unit_id);

create table sessions (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  mfa_passed boolean not null default false,
  ip text,
  user_agent text
);
create index sessions_user_idx on sessions(user_id);

create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid references users(id) on delete set null,
  unit_id uuid references units(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  target_name text,
  detail jsonb not null default '{}'::jsonb,
  ip text,
  user_agent text
);
create index audit_log_at_idx on audit_log(at desc);
create index audit_log_unit_idx on audit_log(unit_id, at desc);

create table settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table rate_limits (
  bucket text not null,
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (bucket, key, window_start)
);

alter table units enable row level security;
alter table users enable row level security;
alter table sessions enable row level security;
alter table audit_log enable row level security;
alter table settings enable row level security;
alter table rate_limits enable row level security;
