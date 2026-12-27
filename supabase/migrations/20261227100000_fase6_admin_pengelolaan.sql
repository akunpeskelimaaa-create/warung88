alter table public.kategori_menu
  add column aktif boolean not null default true;

drop policy if exists kategori_menu_baca_publik on public.kategori_menu;
create policy kategori_menu_baca_publik on public.kategori_menu
  for select to anon, authenticated
  using (aktif);

drop policy if exists kategori_menu_baca_staf on public.kategori_menu;
create policy kategori_menu_baca_staf on public.kategori_menu
  for select to authenticated
  using (exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  ));

drop policy if exists menu_baca_anon on public.menu;
drop policy if exists menu_baca_authenticated on public.menu;
drop policy if exists menu_baca_publik on public.menu;
create policy menu_baca_publik on public.menu
  for select to anon, authenticated
  using (
    aktif and exists (
      select 1 from public.kategori_menu k
      where k.id = menu.kategori_id and k.aktif
    )
  );

drop policy if exists menu_baca_staf on public.menu;
create policy menu_baca_staf on public.menu
  for select to authenticated
  using (exists (
    select 1 from public.profil p
    where p.id = (select auth.uid()) and p.aktif
  ));

create or replace function public.simpan_kategori(
  p_pelaku uuid,
  p_id bigint,
  p_nama text,
  p_urutan integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.kategori_menu%rowtype;
  v_baru public.kategori_menu%rowtype;
  v_nama text := btrim(coalesce(p_nama, ''));
  v_baru_flag boolean := false;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengelola kategori.';
  end if;
  if v_nama = '' or char_length(v_nama) > 60 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Nama kategori wajib diisi, maksimal 60 karakter.';
  end if;
  if p_urutan is null or p_urutan < 1 or p_urutan > 9999 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Urutan kategori harus bilangan bulat 1 sampai 9999.';
  end if;

  if p_id is null then
    begin
      insert into public.kategori_menu (nama, urutan)
      values (v_nama, p_urutan)
      returning * into v_baru;
    exception when unique_violation then
      raise exception using errcode = 'P0001', message = 'DUPLIKAT', detail = 'Nama kategori sudah dipakai.';
    end;
    v_baru_flag := true;
  else
    select * into v_lama from public.kategori_menu where id = p_id for update;
    if not found then
      raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Kategori tidak ditemukan.';
    end if;
    if v_lama.nama = v_nama and v_lama.urutan = p_urutan then
      return to_jsonb(v_lama);
    end if;
    begin
      update public.kategori_menu set nama = v_nama, urutan = p_urutan
      where id = p_id returning * into v_baru;
    exception when unique_violation then
      raise exception using errcode = 'P0001', message = 'DUPLIKAT', detail = 'Nama kategori sudah dipakai.';
    end;
  end if;

  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku,
    case when v_baru_flag then 'kategori.buat' else 'kategori.ubah' end,
    'kategori_menu',
    v_baru.id::text,
    case when v_baru_flag then null else jsonb_build_object('nama', v_lama.nama, 'urutan', v_lama.urutan) end,
    jsonb_build_object('nama', v_baru.nama, 'urutan', v_baru.urutan, 'aktif', v_baru.aktif)
  );
  return to_jsonb(v_baru);
end;
$$;

create or replace function public.ubah_aktif_kategori(
  p_pelaku uuid,
  p_id bigint,
  p_aktif boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.kategori_menu%rowtype;
  v_baru public.kategori_menu%rowtype;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengelola kategori.';
  end if;
  if p_aktif is null then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Status aktif kategori wajib diisi.';
  end if;
  select * into v_lama from public.kategori_menu where id = p_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Kategori tidak ditemukan.';
  end if;
  if v_lama.aktif = p_aktif then
    return to_jsonb(v_lama);
  end if;
  update public.kategori_menu set aktif = p_aktif where id = p_id returning * into v_baru;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku,
    case when p_aktif then 'kategori.aktifkan' else 'kategori.nonaktifkan' end,
    'kategori_menu',
    v_baru.id::text,
    jsonb_build_object('aktif', v_lama.aktif),
    jsonb_build_object('aktif', v_baru.aktif)
  );
  return to_jsonb(v_baru);
end;
$$;

create or replace function public.simpan_menu(
  p_pelaku uuid,
  p_id bigint,
  p_kategori_id bigint,
  p_nama text,
  p_harga integer,
  p_satuan text,
  p_foto_path text,
  p_urutan integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_kategori public.kategori_menu%rowtype;
  v_lama public.menu%rowtype;
  v_baru public.menu%rowtype;
  v_nama text := btrim(coalesce(p_nama, ''));
  v_foto text := nullif(btrim(coalesce(p_foto_path, '')), '');
  v_satuan public.satuan_menu;
  v_baru_flag boolean := false;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengelola menu.';
  end if;
  if p_kategori_id is null then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Kategori menu wajib dipilih.';
  end if;
  if v_nama = '' or char_length(v_nama) > 120 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Nama menu wajib diisi, maksimal 120 karakter.';
  end if;
  if p_harga is null or p_harga < 0 or p_harga > 2000000000 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Harga menu harus bilangan bulat 0 sampai 2.000.000.000.';
  end if;
  if p_satuan is null or p_satuan not in ('porsi', 'ons') then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Satuan menu harus porsi atau ons.';
  end if;
  v_satuan := p_satuan::public.satuan_menu;
  if p_urutan is null or p_urutan < 0 or p_urutan > 9999 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Urutan menu harus bilangan bulat 0 sampai 9999.';
  end if;
  if v_foto is not null and (char_length(v_foto) > 300 or v_foto like '%..%' or v_foto !~ '^[A-Za-z0-9/_.-]+$') then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Path foto menu tidak valid.';
  end if;

  select * into v_kategori from public.kategori_menu where id = p_kategori_id for share;
  if not found then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Kategori menu tidak ditemukan.';
  end if;

  if p_id is null then
    if not v_kategori.aktif then
      raise exception using errcode = 'P0001', message = 'KATEGORI_NONAKTIF', detail = 'Kategori nonaktif. Aktifkan dulu atau pilih kategori lain.';
    end if;
    begin
      insert into public.menu (kategori_id, nama, harga, satuan, foto_path, tersedia, aktif, urutan)
      values (p_kategori_id, v_nama, p_harga, v_satuan, v_foto, true, true, p_urutan)
      returning * into v_baru;
    exception when unique_violation then
      raise exception using errcode = 'P0001', message = 'DUPLIKAT', detail = 'Nama menu sudah ada di kategori ini.';
    end;
    v_baru_flag := true;
  else
    select * into v_lama from public.menu where id = p_id for update;
    if not found then
      raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Menu tidak ditemukan.';
    end if;
    if not v_kategori.aktif and v_lama.aktif then
      raise exception using errcode = 'P0001', message = 'KATEGORI_NONAKTIF', detail = 'Kategori nonaktif tidak dapat dipakai untuk menu aktif.';
    end if;
    if v_lama.kategori_id = p_kategori_id and v_lama.nama = v_nama and v_lama.harga = p_harga
       and v_lama.satuan = v_satuan and v_lama.foto_path is not distinct from v_foto and v_lama.urutan = p_urutan then
      return to_jsonb(v_lama);
    end if;
    begin
      update public.menu
      set kategori_id = p_kategori_id, nama = v_nama, harga = p_harga, satuan = v_satuan,
          foto_path = v_foto, urutan = p_urutan
      where id = p_id returning * into v_baru;
    exception when unique_violation then
      raise exception using errcode = 'P0001', message = 'DUPLIKAT', detail = 'Nama menu sudah ada di kategori ini.';
    end;
  end if;

  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku,
    case when v_baru_flag then 'menu.buat' else 'menu.ubah' end,
    'menu',
    v_baru.id::text,
    case when v_baru_flag then null else jsonb_build_object(
      'kategori_id', v_lama.kategori_id, 'nama', v_lama.nama, 'harga', v_lama.harga,
      'satuan', v_lama.satuan, 'foto_path', v_lama.foto_path, 'urutan', v_lama.urutan
    ) end,
    jsonb_build_object(
      'kategori_id', v_baru.kategori_id, 'nama', v_baru.nama, 'harga', v_baru.harga,
      'satuan', v_baru.satuan, 'foto_path', v_baru.foto_path, 'urutan', v_baru.urutan,
      'aktif', v_baru.aktif, 'tersedia', v_baru.tersedia
    )
  );
  return to_jsonb(v_baru);
end;
$$;

create or replace function public.ubah_tersedia_menu(
  p_pelaku uuid,
  p_id bigint,
  p_tersedia boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.menu%rowtype;
  v_baru public.menu%rowtype;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if p_tersedia is null then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Status tersedia menu wajib diisi.';
  end if;
  select * into v_lama from public.menu where id = p_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Menu tidak ditemukan.';
  end if;
  if not v_lama.aktif then
    raise exception using errcode = 'P0001', message = 'MENU_NONAKTIF', detail = 'Menu nonaktif tidak dapat ditandai.';
  end if;
  if v_lama.tersedia = p_tersedia then
    return to_jsonb(v_lama);
  end if;
  update public.menu set tersedia = p_tersedia where id = p_id returning * into v_baru;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku, 'menu.tersedia', 'menu', v_baru.id::text,
    jsonb_build_object('tersedia', v_lama.tersedia),
    jsonb_build_object('tersedia', v_baru.tersedia)
  );
  return to_jsonb(v_baru);
end;
$$;

create or replace function public.ubah_aktif_menu(
  p_pelaku uuid,
  p_id bigint,
  p_aktif boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.menu%rowtype;
  v_baru public.menu%rowtype;
  v_kategori public.kategori_menu%rowtype;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengubah status aktif menu.';
  end if;
  if p_aktif is null then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Status aktif menu wajib diisi.';
  end if;
  select * into v_lama from public.menu where id = p_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Menu tidak ditemukan.';
  end if;
  if v_lama.aktif = p_aktif then
    return to_jsonb(v_lama);
  end if;
  if p_aktif then
    select * into v_kategori from public.kategori_menu where id = v_lama.kategori_id for share;
    if not found or not v_kategori.aktif then
      raise exception using errcode = 'P0001', message = 'KATEGORI_NONAKTIF', detail = 'Aktifkan kategori menu terlebih dahulu.';
    end if;
  end if;
  update public.menu set aktif = p_aktif where id = p_id returning * into v_baru;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku,
    case when p_aktif then 'menu.aktifkan' else 'menu.nonaktifkan' end,
    'menu', v_baru.id::text,
    jsonb_build_object('aktif', v_lama.aktif),
    jsonb_build_object('aktif', v_baru.aktif)
  );
  return to_jsonb(v_baru);
end;
$$;

create or replace function public.simpan_area(
  p_pelaku uuid,
  p_id bigint,
  p_nama text,
  p_deskripsi text,
  p_nominal_dp integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.area%rowtype;
  v_baru public.area%rowtype;
  v_nama text := btrim(coalesce(p_nama, ''));
  v_deskripsi text := btrim(coalesce(p_deskripsi, ''));
  v_baru_flag boolean := false;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengelola area.';
  end if;
  if v_nama = '' or char_length(v_nama) > 80 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Nama area wajib diisi, maksimal 80 karakter.';
  end if;
  if char_length(v_deskripsi) > 1000 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Deskripsi area maksimal 1000 karakter.';
  end if;
  if p_nominal_dp is null or p_nominal_dp < 0 or p_nominal_dp > 2000000000 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Nominal DP harus bilangan bulat 0 sampai 2.000.000.000.';
  end if;

  if p_id is null then
    begin
      insert into public.area (nama, deskripsi, nominal_dp)
      values (v_nama, v_deskripsi, p_nominal_dp)
      returning * into v_baru;
    exception when unique_violation then
      raise exception using errcode = 'P0001', message = 'DUPLIKAT', detail = 'Nama area sudah dipakai.';
    end;
    v_baru_flag := true;
  else
    select * into v_lama from public.area where id = p_id for update;
    if not found then
      raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Area tidak ditemukan.';
    end if;
    if v_lama.nama = v_nama and v_lama.deskripsi = v_deskripsi and v_lama.nominal_dp = p_nominal_dp then
      return to_jsonb(v_lama);
    end if;
    begin
      update public.area set nama = v_nama, deskripsi = v_deskripsi, nominal_dp = p_nominal_dp
      where id = p_id returning * into v_baru;
    exception when unique_violation then
      raise exception using errcode = 'P0001', message = 'DUPLIKAT', detail = 'Nama area sudah dipakai.';
    end;
  end if;

  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku,
    case when v_baru_flag then 'area.buat' else 'area.ubah' end,
    'area', v_baru.id::text,
    case when v_baru_flag then null else jsonb_build_object(
      'nama', v_lama.nama, 'deskripsi', v_lama.deskripsi, 'nominal_dp', v_lama.nominal_dp
    ) end,
    jsonb_build_object('nama', v_baru.nama, 'deskripsi', v_baru.deskripsi, 'nominal_dp', v_baru.nominal_dp)
  );
  return to_jsonb(v_baru);
end;
$$;

create or replace function public.ubah_aktif_area(
  p_pelaku uuid,
  p_id bigint,
  p_aktif boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.area%rowtype;
  v_baru public.area%rowtype;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengelola area.';
  end if;
  if p_aktif is null then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Status aktif area wajib diisi.';
  end if;
  select * into v_lama from public.area where id = p_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Area tidak ditemukan.';
  end if;
  if v_lama.aktif = p_aktif then
    return to_jsonb(v_lama);
  end if;
  update public.area set aktif = p_aktif where id = p_id returning * into v_baru;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku,
    case when p_aktif then 'area.aktifkan' else 'area.nonaktifkan' end,
    'area', v_baru.id::text,
    jsonb_build_object('aktif', v_lama.aktif),
    jsonb_build_object('aktif', v_baru.aktif)
  );
  return to_jsonb(v_baru);
end;
$$;

create or replace function public.simpan_meja(
  p_pelaku uuid,
  p_id bigint,
  p_area_id bigint,
  p_nomor text,
  p_kapasitas integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_area public.area%rowtype;
  v_lama public.meja%rowtype;
  v_baru public.meja%rowtype;
  v_nomor text := btrim(coalesce(p_nomor, ''));
  v_baru_flag boolean := false;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengelola meja.';
  end if;
  if p_area_id is null then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Area meja wajib dipilih.';
  end if;
  if v_nomor = '' or char_length(v_nomor) > 30 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Nomor meja wajib diisi, maksimal 30 karakter.';
  end if;
  if p_kapasitas is null or p_kapasitas < 1 or p_kapasitas > 1000 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Kapasitas meja harus bilangan bulat 1 sampai 1000.';
  end if;
  select * into v_area from public.area where id = p_area_id for share;
  if not found then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Area tidak ditemukan.';
  end if;

  if p_id is null then
    begin
      insert into public.meja (area_id, nomor, kapasitas)
      values (p_area_id, v_nomor, p_kapasitas)
      returning * into v_baru;
    exception when unique_violation then
      raise exception using errcode = 'P0001', message = 'DUPLIKAT', detail = 'Nomor meja sudah dipakai.';
    end;
    v_baru_flag := true;
  else
    select * into v_lama from public.meja where id = p_id for update;
    if not found then
      raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Meja tidak ditemukan.';
    end if;
    if v_lama.area_id = p_area_id and v_lama.nomor = v_nomor and v_lama.kapasitas = p_kapasitas then
      return to_jsonb(v_lama);
    end if;
    begin
      update public.meja set area_id = p_area_id, nomor = v_nomor, kapasitas = p_kapasitas
      where id = p_id returning * into v_baru;
    exception when unique_violation then
      raise exception using errcode = 'P0001', message = 'DUPLIKAT', detail = 'Nomor meja sudah dipakai.';
    end;
  end if;

  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku,
    case when v_baru_flag then 'meja.buat' else 'meja.ubah' end,
    'meja', v_baru.id::text,
    case when v_baru_flag then null else jsonb_build_object(
      'area_id', v_lama.area_id, 'nomor', v_lama.nomor, 'kapasitas', v_lama.kapasitas
    ) end,
    jsonb_build_object('area_id', v_baru.area_id, 'nomor', v_baru.nomor, 'kapasitas', v_baru.kapasitas)
  );
  return to_jsonb(v_baru);
end;
$$;

create or replace function public.ubah_aktif_meja(
  p_pelaku uuid,
  p_id bigint,
  p_aktif boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.meja%rowtype;
  v_baru public.meja%rowtype;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengelola meja.';
  end if;
  if p_aktif is null then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Status aktif meja wajib diisi.';
  end if;
  select * into v_lama from public.meja where id = p_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Meja tidak ditemukan.';
  end if;
  if v_lama.aktif = p_aktif then
    return to_jsonb(v_lama);
  end if;
  update public.meja set aktif = p_aktif where id = p_id returning * into v_baru;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku,
    case when p_aktif then 'meja.aktifkan' else 'meja.nonaktifkan' end,
    'meja', v_baru.id::text,
    jsonb_build_object('aktif', v_lama.aktif),
    jsonb_build_object('aktif', v_baru.aktif)
  );
  return to_jsonb(v_baru);
end;
$$;

create or replace function public.simpan_tanggal_tutup(
  p_pelaku uuid,
  p_tanggal text,
  p_alasan text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.tanggal_tutup%rowtype;
  v_baru public.tanggal_tutup%rowtype;
  v_tanggal date;
  v_alasan text := btrim(coalesce(p_alasan, ''));
  v_hari_ini date := (now() at time zone 'Asia/Jakarta')::date;
  v_baru_flag boolean := false;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengelola tanggal tutup.';
  end if;
  if p_tanggal is null or p_tanggal !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Tanggal tutup tidak valid.';
  end if;
  begin
    v_tanggal := p_tanggal::date;
  exception when others then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Tanggal tutup tidak valid.';
  end;
  if char_length(v_alasan) < 3 or char_length(v_alasan) > 200 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Alasan tutup wajib diisi, 3 sampai 200 karakter.';
  end if;

  select * into v_lama from public.tanggal_tutup where tanggal = v_tanggal for update;
  if found then
    if v_lama.alasan = v_alasan then
      return jsonb_build_object('tanggal', to_char(v_lama.tanggal, 'YYYY-MM-DD'), 'alasan', v_lama.alasan);
    end if;
    update public.tanggal_tutup set alasan = v_alasan where tanggal = v_tanggal returning * into v_baru;
  else
    if v_tanggal < v_hari_ini then
      raise exception using errcode = 'P0001', message = 'TANGGAL_LEWAT', detail = 'Tanggal tutup tidak boleh tanggal yang sudah lewat.';
    end if;
    insert into public.tanggal_tutup (tanggal, alasan) values (v_tanggal, v_alasan) returning * into v_baru;
    v_baru_flag := true;
  end if;

  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku,
    case when v_baru_flag then 'tanggal_tutup.tambah' else 'tanggal_tutup.ubah' end,
    'tanggal_tutup', to_char(v_baru.tanggal, 'YYYY-MM-DD'),
    case when v_baru_flag then null else jsonb_build_object('alasan', v_lama.alasan) end,
    jsonb_build_object('alasan', v_baru.alasan)
  );
  return jsonb_build_object('tanggal', to_char(v_baru.tanggal, 'YYYY-MM-DD'), 'alasan', v_baru.alasan);
end;
$$;

create or replace function public.hapus_tanggal_tutup(
  p_pelaku uuid,
  p_tanggal text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.tanggal_tutup%rowtype;
  v_tanggal date;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengelola tanggal tutup.';
  end if;
  if p_tanggal is null or p_tanggal !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Tanggal tutup tidak valid.';
  end if;
  begin
    v_tanggal := p_tanggal::date;
  exception when others then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Tanggal tutup tidak valid.';
  end;
  select * into v_lama from public.tanggal_tutup where tanggal = v_tanggal for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Tanggal tutup tidak ditemukan.';
  end if;
  delete from public.tanggal_tutup where tanggal = v_tanggal;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku, 'tanggal_tutup.hapus', 'tanggal_tutup', to_char(v_tanggal, 'YYYY-MM-DD'),
    jsonb_build_object('alasan', v_lama.alasan), null
  );
  return jsonb_build_object('tanggal', to_char(v_tanggal, 'YYYY-MM-DD'));
end;
$$;

create or replace function public.simpan_pengaturan_umum(
  p_pelaku uuid,
  p_nama_warung text,
  p_alamat text,
  p_jam_buka text,
  p_jam_tutup text,
  p_durasi_menit integer,
  p_jeda_menit integer,
  p_hold_menit integer,
  p_min_jam_sebelum integer,
  p_maks_hari integer,
  p_kebijakan_dp text,
  p_ig_url text,
  p_gofood_url text,
  p_maps_url text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.pengaturan%rowtype;
  v_baru public.pengaturan%rowtype;
  v_nama text := btrim(coalesce(p_nama_warung, ''));
  v_alamat text := btrim(coalesce(p_alamat, ''));
  v_kebijakan text := btrim(coalesce(p_kebijakan_dp, ''));
  v_ig text := nullif(btrim(coalesce(p_ig_url, '')), '');
  v_gofood text := nullif(btrim(coalesce(p_gofood_url, '')), '');
  v_maps text := nullif(btrim(coalesce(p_maps_url, '')), '');
  v_jam_buka time;
  v_jam_tutup time;
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengubah pengaturan.';
  end if;
  if v_nama = '' or char_length(v_nama) > 80 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Nama warung wajib diisi, maksimal 80 karakter.';
  end if;
  if v_alamat = '' or char_length(v_alamat) > 300 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Alamat wajib diisi, maksimal 300 karakter.';
  end if;
  if v_kebijakan = '' or char_length(v_kebijakan) > 2000 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Kebijakan DP wajib diisi, maksimal 2000 karakter.';
  end if;
  if p_jam_buka is null or p_jam_buka !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
     or p_jam_tutup is null or p_jam_tutup !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Format jam tidak valid.';
  end if;
  v_jam_buka := p_jam_buka::time;
  v_jam_tutup := p_jam_tutup::time;
  if v_jam_tutup <= v_jam_buka then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Jam tutup harus setelah jam buka.';
  end if;
  if p_durasi_menit is null or p_durasi_menit < 1 or p_durasi_menit > 1440 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Durasi harus bilangan bulat 1 sampai 1440 menit.';
  end if;
  if extract(epoch from (v_jam_tutup - v_jam_buka))::integer < p_durasi_menit * 60 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Durasi tidak muat dalam jam buka. Perpanjang jam atau kurangi durasi.';
  end if;
  if p_jeda_menit is null or p_jeda_menit < 0 or p_jeda_menit > 1440 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Jeda harus bilangan bulat 0 sampai 1440 menit.';
  end if;
  if p_hold_menit is null or p_hold_menit < 1 or p_hold_menit > 1440 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Hold harus bilangan bulat 1 sampai 1440 menit.';
  end if;
  if p_min_jam_sebelum is null or p_min_jam_sebelum < 0 or p_min_jam_sebelum > 43200 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Minimal jam sebelum harus bilangan bulat 0 sampai 43200.';
  end if;
  if p_maks_hari is null or p_maks_hari < 0 or p_maks_hari > 365 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Batas hari harus bilangan bulat 0 sampai 365.';
  end if;
  if (v_ig is not null and (char_length(v_ig) > 500 or v_ig !~* '^https?://[^[:space:]]+$'))
     or (v_gofood is not null and (char_length(v_gofood) > 500 or v_gofood !~* '^https?://[^[:space:]]+$'))
     or (v_maps is not null and (char_length(v_maps) > 500 or v_maps !~* '^https?://[^[:space:]]+$')) then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Tautan harus diawali http:// atau https:// dan maksimal 500 karakter.';
  end if;

  select * into v_lama from public.pengaturan where id = 1 for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Pengaturan belum tersedia.';
  end if;
  if v_lama.nama_warung = v_nama and v_lama.alamat = v_alamat and v_lama.jam_buka = v_jam_buka
     and v_lama.jam_tutup = v_jam_tutup and v_lama.durasi_menit = p_durasi_menit
     and v_lama.jeda_menit = p_jeda_menit and v_lama.hold_menit = p_hold_menit
     and v_lama.min_jam_sebelum = p_min_jam_sebelum and v_lama.maks_hari = p_maks_hari
     and v_lama.kebijakan_dp = v_kebijakan and v_lama.ig_url is not distinct from v_ig
     and v_lama.gofood_url is not distinct from v_gofood and v_lama.maps_url is not distinct from v_maps then
    return jsonb_build_object('diperbarui', false);
  end if;
  update public.pengaturan
  set nama_warung = v_nama, alamat = v_alamat, jam_buka = v_jam_buka, jam_tutup = v_jam_tutup,
      durasi_menit = p_durasi_menit, jeda_menit = p_jeda_menit, hold_menit = p_hold_menit,
      min_jam_sebelum = p_min_jam_sebelum, maks_hari = p_maks_hari, kebijakan_dp = v_kebijakan,
      ig_url = v_ig, gofood_url = v_gofood, maps_url = v_maps
  where id = 1 returning * into v_baru;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku, 'pengaturan.ubah', 'pengaturan', '1',
    jsonb_build_object(
      'nama_warung', v_lama.nama_warung, 'alamat', v_lama.alamat,
      'jam_buka', to_char(v_lama.jam_buka, 'HH24:MI'), 'jam_tutup', to_char(v_lama.jam_tutup, 'HH24:MI'),
      'durasi_menit', v_lama.durasi_menit, 'jeda_menit', v_lama.jeda_menit,
      'hold_menit', v_lama.hold_menit, 'min_jam_sebelum', v_lama.min_jam_sebelum,
      'maks_hari', v_lama.maks_hari, 'kebijakan_dp', v_lama.kebijakan_dp,
      'ig_url', v_lama.ig_url, 'gofood_url', v_lama.gofood_url, 'maps_url', v_lama.maps_url
    ),
    jsonb_build_object(
      'nama_warung', v_baru.nama_warung, 'alamat', v_baru.alamat,
      'jam_buka', to_char(v_baru.jam_buka, 'HH24:MI'), 'jam_tutup', to_char(v_baru.jam_tutup, 'HH24:MI'),
      'durasi_menit', v_baru.durasi_menit, 'jeda_menit', v_baru.jeda_menit,
      'hold_menit', v_baru.hold_menit, 'min_jam_sebelum', v_baru.min_jam_sebelum,
      'maks_hari', v_baru.maks_hari, 'kebijakan_dp', v_baru.kebijakan_dp,
      'ig_url', v_baru.ig_url, 'gofood_url', v_baru.gofood_url, 'maps_url', v_baru.maps_url
    )
  );
  return jsonb_build_object('diperbarui', true);
end;
$$;

create or replace function public.simpan_nomor_wa(
  p_pelaku uuid,
  p_wa_admin text,
  p_konfirmasi boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.pengaturan%rowtype;
  v_baru public.pengaturan%rowtype;
  v_wa text := btrim(coalesce(p_wa_admin, ''));
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengubah nomor WA.';
  end if;
  if v_wa !~ '^628[0-9]{7,12}$' then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Nomor WA harus diawali 628 dan 9 sampai 14 angka.';
  end if;
  select * into v_lama from public.pengaturan where id = 1 for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Pengaturan belum tersedia.';
  end if;
  if v_lama.wa_admin = v_wa then
    return jsonb_build_object('diperbarui', false);
  end if;
  if not coalesce(p_konfirmasi, false) then
    raise exception using errcode = 'P0001', message = 'KONFIRMASI_DIPERLUKAN', detail = 'Konfirmasi diperlukan sebelum mengganti nomor WA.';
  end if;
  update public.pengaturan set wa_admin = v_wa where id = 1 returning * into v_baru;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku, 'pengaturan.wa', 'pengaturan', '1',
    jsonb_build_object('wa_admin', left(v_lama.wa_admin, 5) || '****' || right(v_lama.wa_admin, 3)),
    jsonb_build_object('wa_admin', left(v_baru.wa_admin, 5) || '****' || right(v_baru.wa_admin, 3))
  );
  return jsonb_build_object('diperbarui', true);
end;
$$;

create or replace function public.simpan_qris(
  p_pelaku uuid,
  p_qris_path text,
  p_konfirmasi boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.pengaturan%rowtype;
  v_baru public.pengaturan%rowtype;
  v_path text := nullif(btrim(coalesce(p_qris_path, '')), '');
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengubah QRIS.';
  end if;
  if v_path is not null and (char_length(v_path) > 200 or v_path !~ '^qris/[0-9a-f-]{36}\.(jpg|png|webp)$') then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Path QRIS tidak valid.';
  end if;
  select * into v_lama from public.pengaturan where id = 1 for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Pengaturan belum tersedia.';
  end if;
  if v_lama.qris_path is not distinct from v_path then
    return jsonb_build_object('diperbarui', false);
  end if;
  if not coalesce(p_konfirmasi, false) then
    raise exception using errcode = 'P0001', message = 'KONFIRMASI_DIPERLUKAN', detail = 'Konfirmasi diperlukan sebelum mengganti QRIS.';
  end if;
  if v_path is null and not v_lama.mode_demo then
    raise exception using errcode = 'P0001', message = 'QRIS_WAJIB', detail = 'QRIS tidak dapat dihapus saat mode demo nonaktif.';
  end if;
  update public.pengaturan set qris_path = v_path where id = 1 returning * into v_baru;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku, 'pengaturan.qris', 'pengaturan', '1',
    jsonb_build_object('qris_path', v_lama.qris_path),
    jsonb_build_object('qris_path', v_baru.qris_path)
  );
  return jsonb_build_object('diperbarui', true);
end;
$$;

create or replace function public.simpan_pembayaran(
  p_pelaku uuid,
  p_nama_penerima text,
  p_mode_demo boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.pengaturan%rowtype;
  v_baru public.pengaturan%rowtype;
  v_nama text := nullif(btrim(coalesce(p_nama_penerima, '')), '');
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengubah pengaturan pembayaran.';
  end if;
  if v_nama is not null and char_length(v_nama) > 100 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Nama penerima maksimal 100 karakter.';
  end if;
  if p_mode_demo is null then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Mode demo wajib diisi.';
  end if;
  select * into v_lama from public.pengaturan where id = 1 for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Pengaturan belum tersedia.';
  end if;
  if not p_mode_demo and (v_lama.qris_path is null or v_nama is null) then
    raise exception using errcode = 'P0001', message = 'PEMBAYARAN_BELUM_LENGKAP', detail = 'Unggah QRIS dan isi nama penerima sebelum menonaktifkan mode demo.';
  end if;
  if v_lama.nama_penerima is not distinct from v_nama and v_lama.mode_demo = p_mode_demo then
    return jsonb_build_object('diperbarui', false);
  end if;
  update public.pengaturan set nama_penerima = v_nama, mode_demo = p_mode_demo
  where id = 1 returning * into v_baru;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku, 'pengaturan.pembayaran', 'pengaturan', '1',
    jsonb_build_object('nama_penerima', v_lama.nama_penerima, 'mode_demo', v_lama.mode_demo),
    jsonb_build_object('nama_penerima', v_baru.nama_penerima, 'mode_demo', v_baru.mode_demo)
  );
  return jsonb_build_object('diperbarui', true);
end;
$$;

create or replace function public.simpan_hero(
  p_pelaku uuid,
  p_hero_path text
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_lama public.pengaturan%rowtype;
  v_baru public.pengaturan%rowtype;
  v_path text := nullif(btrim(coalesce(p_hero_path, '')), '');
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;
  select * into v_profil from public.profil where id = p_pelaku and aktif;
  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Akun tidak aktif atau tidak ditemukan.';
  end if;
  if v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK', detail = 'Hanya pemilik yang dapat mengubah foto hero.';
  end if;
  if v_path is not null and (char_length(v_path) > 200 or v_path !~ '^hero/[0-9a-f-]{36}\.(jpg|png|webp)$') then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Path foto hero tidak valid.';
  end if;
  select * into v_lama from public.pengaturan where id = 1 for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN', detail = 'Pengaturan belum tersedia.';
  end if;
  if v_lama.hero_path is not distinct from v_path then
    return jsonb_build_object('diperbarui', false);
  end if;
  update public.pengaturan set hero_path = v_path where id = 1 returning * into v_baru;
  insert into public.log_aktivitas (pelaku_id, aksi, entitas, entitas_id, sebelum, sesudah)
  values (
    p_pelaku, 'pengaturan.hero', 'pengaturan', '1',
    jsonb_build_object('hero_path', v_lama.hero_path),
    jsonb_build_object('hero_path', v_baru.hero_path)
  );
  return jsonb_build_object('diperbarui', true);
end;
$$;

revoke execute on function public.simpan_kategori(uuid, bigint, text, integer) from public, anon, authenticated;
revoke execute on function public.ubah_aktif_kategori(uuid, bigint, boolean) from public, anon, authenticated;
revoke execute on function public.simpan_menu(uuid, bigint, bigint, text, integer, text, text, integer) from public, anon, authenticated;
revoke execute on function public.ubah_tersedia_menu(uuid, bigint, boolean) from public, anon, authenticated;
revoke execute on function public.ubah_aktif_menu(uuid, bigint, boolean) from public, anon, authenticated;
revoke execute on function public.simpan_area(uuid, bigint, text, text, integer) from public, anon, authenticated;
revoke execute on function public.ubah_aktif_area(uuid, bigint, boolean) from public, anon, authenticated;
revoke execute on function public.simpan_meja(uuid, bigint, bigint, text, integer) from public, anon, authenticated;
revoke execute on function public.ubah_aktif_meja(uuid, bigint, boolean) from public, anon, authenticated;
revoke execute on function public.simpan_tanggal_tutup(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.hapus_tanggal_tutup(uuid, text) from public, anon, authenticated;
revoke execute on function public.simpan_pengaturan_umum(uuid, text, text, text, text, integer, integer, integer, integer, integer, text, text, text, text) from public, anon, authenticated;
revoke execute on function public.simpan_nomor_wa(uuid, text, boolean) from public, anon, authenticated;
revoke execute on function public.simpan_qris(uuid, text, boolean) from public, anon, authenticated;
revoke execute on function public.simpan_pembayaran(uuid, text, boolean) from public, anon, authenticated;
revoke execute on function public.simpan_hero(uuid, text) from public, anon, authenticated;

grant execute on function public.simpan_kategori(uuid, bigint, text, integer) to service_role;
grant execute on function public.ubah_aktif_kategori(uuid, bigint, boolean) to service_role;
grant execute on function public.simpan_menu(uuid, bigint, bigint, text, integer, text, text, integer) to service_role;
grant execute on function public.ubah_tersedia_menu(uuid, bigint, boolean) to service_role;
grant execute on function public.ubah_aktif_menu(uuid, bigint, boolean) to service_role;
grant execute on function public.simpan_area(uuid, bigint, text, text, integer) to service_role;
grant execute on function public.ubah_aktif_area(uuid, bigint, boolean) to service_role;
grant execute on function public.simpan_meja(uuid, bigint, bigint, text, integer) to service_role;
grant execute on function public.ubah_aktif_meja(uuid, bigint, boolean) to service_role;
grant execute on function public.simpan_tanggal_tutup(uuid, text, text) to service_role;
grant execute on function public.hapus_tanggal_tutup(uuid, text) to service_role;
grant execute on function public.simpan_pengaturan_umum(uuid, text, text, text, text, integer, integer, integer, integer, integer, text, text, text, text) to service_role;
grant execute on function public.simpan_nomor_wa(uuid, text, boolean) to service_role;
grant execute on function public.simpan_qris(uuid, text, boolean) to service_role;
grant execute on function public.simpan_pembayaran(uuid, text, boolean) to service_role;
grant execute on function public.simpan_hero(uuid, text) to service_role;

notify pgrst, 'reload schema';
