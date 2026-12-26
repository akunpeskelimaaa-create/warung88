drop policy if exists "menu_baca_publik" on public.menu;
drop policy if exists "menu_baca_staf" on public.menu;
create policy "menu_baca_anon"
on public.menu for select to anon
using (aktif);
create policy "menu_baca_authenticated"
on public.menu for select to authenticated
using (
  aktif
  or exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

drop policy if exists "area_baca_publik" on public.area;
drop policy if exists "area_baca_staf" on public.area;
create policy "area_baca_anon"
on public.area for select to anon
using (aktif);
create policy "area_baca_authenticated"
on public.area for select to authenticated
using (
  aktif
  or exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

drop policy if exists "meja_baca_publik" on public.meja;
drop policy if exists "meja_baca_staf" on public.meja;
create policy "meja_baca_anon"
on public.meja for select to anon
using (
  aktif
  and exists (
    select 1 from public.area a
    where a.id = meja.area_id and a.aktif
  )
);
create policy "meja_baca_authenticated"
on public.meja for select to authenticated
using (
  (
    aktif
    and exists (
      select 1 from public.area a
      where a.id = meja.area_id and a.aktif
    )
  )
  or exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

create index if not exists reservasi_diverifikasi_oleh_idx
on public.reservasi (diverifikasi_oleh);

revoke all on function public.rls_auto_enable() from public, anon, authenticated;

notify pgrst, 'reload schema';
