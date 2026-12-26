revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated, service_role;

grant select on public.kategori_menu, public.menu, public.area, public.meja to anon;

grant select on
  public.profil,
  public.pengaturan,
  public.area,
  public.meja,
  public.kategori_menu,
  public.menu,
  public.reservasi,
  public.reservasi_item,
  public.permintaan_rombongan,
  public.tanggal_tutup,
  public.log_aktivitas
to authenticated;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

alter table public.profil enable row level security;
alter table public.pengaturan enable row level security;
alter table public.area enable row level security;
alter table public.meja enable row level security;
alter table public.kategori_menu enable row level security;
alter table public.menu enable row level security;
alter table public.reservasi enable row level security;
alter table public.reservasi_item enable row level security;
alter table public.permintaan_rombongan enable row level security;
alter table public.tanggal_tutup enable row level security;
alter table public.log_aktivitas enable row level security;

create policy "profil_baca_sendiri"
on public.profil for select to authenticated
using (id = (select auth.uid()));

create policy "kategori_menu_baca_publik"
on public.kategori_menu for select to anon, authenticated
using (true);

create policy "menu_baca_publik"
on public.menu for select to anon, authenticated
using (aktif);

create policy "menu_baca_staf"
on public.menu for select to authenticated
using (
  exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

create policy "area_baca_publik"
on public.area for select to anon, authenticated
using (aktif);

create policy "area_baca_staf"
on public.area for select to authenticated
using (
  exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

create policy "meja_baca_publik"
on public.meja for select to anon, authenticated
using (
  aktif
  and exists (
    select 1 from public.area a
    where a.id = meja.area_id and a.aktif
  )
);

create policy "meja_baca_staf"
on public.meja for select to authenticated
using (
  exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

create policy "pengaturan_baca_staf"
on public.pengaturan for select to authenticated
using (
  exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

create policy "tanggal_tutup_baca_staf"
on public.tanggal_tutup for select to authenticated
using (
  exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

create policy "reservasi_baca_staf"
on public.reservasi for select to authenticated
using (
  exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

create policy "reservasi_item_baca_staf"
on public.reservasi_item for select to authenticated
using (
  exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

create policy "permintaan_rombongan_baca_staf"
on public.permintaan_rombongan for select to authenticated
using (
  exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

create policy "log_aktivitas_baca_pemilik"
on public.log_aktivitas for select to authenticated
using (
  exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif and p.peran = 'pemilik'
  )
);

notify pgrst, 'reload schema';
