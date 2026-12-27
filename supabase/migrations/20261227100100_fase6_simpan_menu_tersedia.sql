drop function if exists public.simpan_menu(uuid, bigint, bigint, text, integer, text, text, integer);

create or replace function public.simpan_menu(
  p_pelaku uuid,
  p_id bigint,
  p_kategori_id bigint,
  p_nama text,
  p_harga integer,
  p_satuan text,
  p_foto_path text,
  p_urutan integer,
  p_tersedia boolean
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
  if p_tersedia is null then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'Status tersedia menu wajib diisi.';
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
      values (p_kategori_id, v_nama, p_harga, v_satuan, v_foto, p_tersedia, true, p_urutan)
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
       and v_lama.satuan = v_satuan and v_lama.foto_path is not distinct from v_foto
       and v_lama.urutan = p_urutan and v_lama.tersedia = p_tersedia then
      return to_jsonb(v_lama);
    end if;
    begin
      update public.menu
      set kategori_id = p_kategori_id, nama = v_nama, harga = p_harga, satuan = v_satuan,
          foto_path = v_foto, urutan = p_urutan, tersedia = p_tersedia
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
      'satuan', v_lama.satuan, 'foto_path', v_lama.foto_path, 'urutan', v_lama.urutan,
      'tersedia', v_lama.tersedia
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

revoke execute on function public.simpan_menu(uuid, bigint, bigint, text, integer, text, text, integer, boolean) from public, anon, authenticated;
grant execute on function public.simpan_menu(uuid, bigint, bigint, text, integer, text, text, integer, boolean) to service_role;

notify pgrst, 'reload schema';
