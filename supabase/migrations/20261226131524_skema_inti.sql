create extension if not exists btree_gist with schema extensions;

set search_path = public, extensions;

create type public.peran_pengguna as enum ('pemilik', 'kasir');
create type public.status_reservasi as enum (
  'PENDING_PAYMENT',
  'WAITING_CONFIRMATION',
  'CONFIRMED',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
  'EXPIRED'
);
create type public.satuan_menu as enum ('porsi', 'ons');

create table public.profil (
  id uuid primary key references auth.users (id) on delete cascade,
  nama text not null check (char_length(btrim(nama)) > 0),
  peran public.peran_pengguna not null default 'kasir',
  aktif boolean not null default true
);

create table public.pengaturan (
  id smallint primary key default 1 check (id = 1),
  nama_warung text not null check (char_length(btrim(nama_warung)) > 0),
  alamat text not null check (char_length(btrim(alamat)) > 0),
  jam_buka time not null,
  jam_tutup time not null,
  wa_admin text not null check (char_length(btrim(wa_admin)) > 0),
  qris_path text,
  nama_penerima text,
  durasi_menit integer not null check (durasi_menit > 0),
  jeda_menit integer not null check (jeda_menit >= 0),
  hold_menit integer not null check (hold_menit > 0),
  min_jam_sebelum integer not null check (min_jam_sebelum >= 0),
  maks_hari integer not null check (maks_hari >= 0),
  kebijakan_dp text not null check (char_length(btrim(kebijakan_dp)) > 0),
  ig_url text,
  gofood_url text,
  maps_url text,
  hero_path text,
  mode_demo boolean not null default true,
  constraint pengaturan_jam_valid check (jam_tutup > jam_buka)
);

create table public.area (
  id bigint generated always as identity primary key,
  nama text not null unique check (char_length(btrim(nama)) > 0),
  deskripsi text not null default '',
  foto_path text,
  nominal_dp integer not null default 100000 check (nominal_dp >= 0),
  aktif boolean not null default true
);

create table public.meja (
  id bigint generated always as identity primary key,
  area_id bigint not null references public.area (id) on delete restrict,
  nomor text not null unique check (char_length(btrim(nomor)) > 0),
  kapasitas integer not null check (kapasitas > 0),
  aktif boolean not null default true
);

create index meja_area_id_idx on public.meja (area_id);

create table public.kategori_menu (
  id bigint generated always as identity primary key,
  nama text not null unique check (char_length(btrim(nama)) > 0),
  urutan integer not null check (urutan > 0)
);

create index kategori_menu_urutan_idx on public.kategori_menu (urutan);

create table public.menu (
  id bigint generated always as identity primary key,
  kategori_id bigint not null references public.kategori_menu (id) on delete restrict,
  nama text not null check (char_length(btrim(nama)) > 0),
  harga integer not null check (harga >= 0),
  satuan public.satuan_menu not null default 'porsi',
  foto_path text,
  tersedia boolean not null default true,
  aktif boolean not null default true,
  urutan integer not null default 0 check (urutan >= 0),
  constraint menu_kategori_nama_unik unique (kategori_id, nama)
);

create index menu_kategori_urutan_idx on public.menu (kategori_id, urutan);

create table public.reservasi (
  id bigint generated always as identity primary key,
  kode text not null unique,
  token text not null unique,
  nama text not null check (char_length(btrim(nama)) > 0),
  no_wa text not null check (no_wa ~ '^628[0-9]{7,12}$'),
  meja_id bigint not null references public.meja (id) on delete restrict,
  jumlah_tamu integer not null check (jumlah_tamu > 0),
  catatan text,
  mulai timestamptz not null,
  selesai timestamptz not null,
  terkunci_sampai timestamptz not null,
  nominal_dp integer not null check (nominal_dp >= 0),
  status public.status_reservasi not null default 'PENDING_PAYMENT',
  kedaluwarsa_pada timestamptz not null,
  ip_hash text,
  diverifikasi_oleh uuid references public.profil (id) on delete set null,
  diverifikasi_pada timestamptz,
  alasan text,
  dp_dikembalikan_pada timestamptz,
  dibuat_pada timestamptz not null default now(),
  constraint reservasi_kode_format check (kode ~ '^W88-[0-9]{8}-[A-Z0-9]{4}$'),
  constraint reservasi_token_panjang check (char_length(token) >= 32),
  constraint reservasi_waktu_valid check (
    selesai > mulai
    and terkunci_sampai > selesai
  ),
  constraint reservasi_anti_bentrok exclude using gist (
    meja_id with =,
    tstzrange(mulai, terkunci_sampai, '[)') with &&
  ) where (
    status in (
      'PENDING_PAYMENT',
      'WAITING_CONFIRMATION',
      'CONFIRMED'
    )
  )
);

create index reservasi_meja_mulai_idx on public.reservasi (meja_id, mulai);
create index reservasi_hold_wa_idx on public.reservasi (
  no_wa,
  status,
  kedaluwarsa_pada
) where status in ('PENDING_PAYMENT', 'WAITING_CONFIRMATION');
create index reservasi_ip_hash_idx on public.reservasi (ip_hash, dibuat_pada)
  where ip_hash is not null;
create index reservasi_pending_kedaluwarsa_idx on public.reservasi (
  kedaluwarsa_pada
) where status = 'PENDING_PAYMENT';
create index reservasi_status_dibuat_idx on public.reservasi (status, dibuat_pada);

create table public.reservasi_item (
  reservasi_id bigint not null references public.reservasi (id) on delete cascade,
  menu_id bigint not null references public.menu (id) on delete restrict,
  nama_saat_pesan text not null check (char_length(btrim(nama_saat_pesan)) > 0),
  harga_saat_pesan integer not null check (harga_saat_pesan >= 0),
  jumlah integer not null check (jumlah > 0),
  primary key (reservasi_id, menu_id)
);

create index reservasi_item_menu_idx on public.reservasi_item (menu_id);

create table public.permintaan_rombongan (
  id bigint generated always as identity primary key,
  nama text not null check (char_length(btrim(nama)) > 0),
  no_wa text not null check (char_length(btrim(no_wa)) > 0),
  tanggal date not null,
  jam time not null,
  jumlah_tamu integer not null check (jumlah_tamu > 0),
  catatan text,
  status text not null default 'baru' check (char_length(btrim(status)) > 0)
);

create index permintaan_rombongan_tanggal_idx on public.permintaan_rombongan (
  tanggal,
  jam
);

create table public.tanggal_tutup (
  tanggal date primary key,
  alasan text not null check (char_length(btrim(alasan)) > 0)
);

create table public.log_aktivitas (
  id bigint generated always as identity primary key,
  pelaku_id uuid references public.profil (id) on delete set null,
  aksi text not null check (char_length(btrim(aksi)) > 0),
  entitas text not null check (char_length(btrim(entitas)) > 0),
  entitas_id text,
  sebelum jsonb,
  sesudah jsonb,
  waktu timestamptz not null default now()
);

create index log_aktivitas_waktu_idx on public.log_aktivitas (waktu desc);
create index log_aktivitas_pelaku_idx on public.log_aktivitas (pelaku_id);
