drop policy if exists kategori_menu_baca_publik on public.kategori_menu;
drop policy if exists kategori_menu_baca_staf on public.kategori_menu;
drop policy if exists menu_baca_publik on public.menu;
drop policy if exists menu_baca_staf on public.menu;

create policy kategori_menu_baca_publik on public.kategori_menu
for select to anon
using (aktif);

create policy kategori_menu_baca_staf on public.kategori_menu
for select to authenticated
using (
  aktif
  or exists (
    select 1
    from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);

create policy menu_baca_publik on public.menu
for select to anon
using (
  aktif
  and exists (
    select 1
    from public.kategori_menu k
    where k.id = menu.kategori_id and k.aktif
  )
);

create policy menu_baca_staf on public.menu
for select to authenticated
using (
  (
    aktif
    and exists (
      select 1
      from public.kategori_menu k
      where k.id = menu.kategori_id and k.aktif
    )
  )
  or exists (
    select 1
    from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  )
);
