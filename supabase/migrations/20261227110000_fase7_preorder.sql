drop function if exists public.buat_reservasi(
  bigint,
  text,
  text,
  integer,
  date,
  time without time zone,
  text,
  text,
  text
);

create or replace function public.buat_reservasi(
  p_meja_id bigint,
  p_nama text,
  p_no_wa text,
  p_jumlah_tamu integer,
  p_tanggal date,
  p_jam time without time zone,
  p_catatan text default null,
  p_ip_hash text default null,
  p_idempotency_key text default null,
  p_items jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pengaturan public.pengaturan%rowtype;
  v_meja public.meja%rowtype;
  v_area public.area%rowtype;
  v_menu public.menu%rowtype;
  v_kategori_aktif boolean;
  v_nama text := btrim(coalesce(p_nama, ''));
  v_no_wa text;
  v_catatan text := nullif(btrim(coalesce(p_catatan, '')), '');
  v_idempotency_key text := nullif(btrim(coalesce(p_idempotency_key, '')), '');
  v_items jsonb := coalesce(p_items, '[]'::jsonb);
  v_item jsonb;
  v_jumlah_item integer;
  v_menu_id_teks text;
  v_jumlah_teks text;
  v_menu_id bigint;
  v_jumlah integer;
  v_indeks integer;
  v_preorder_menu_ids bigint[] := '{}';
  v_preorder_nama text[] := '{}';
  v_preorder_harga integer[] := '{}';
  v_preorder_jumlah integer[] := '{}';
  v_reservasi public.reservasi%rowtype;
  v_mulai timestamptz;
  v_selesai timestamptz;
  v_terkunci_sampai timestamptz;
  v_kedaluwarsa_pada timestamptz;
  v_dibuat_pada timestamptz := now();
  v_hari_ini date;
  v_selisih_detik numeric;
  v_total_detik numeric;
  v_jumlah_hold integer;
  v_jumlah_ip integer;
  v_nominal_dp integer;
  v_token text;
  v_kode text;
  v_id bigint;
begin
  if v_nama = '' then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'nama wajib diisi';
  end if;

  if p_jumlah_tamu is null or p_jumlah_tamu < 1 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'jumlah tamu tidak valid';
  end if;

  if p_tanggal is null or p_jam is null then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'tanggal dan jam wajib diisi';
  end if;

  v_no_wa := regexp_replace(coalesce(p_no_wa, ''), '[^0-9]', '', 'g');
  if left(v_no_wa, 1) = '0' then
    v_no_wa := '62' || substr(v_no_wa, 2);
  elsif left(v_no_wa, 2) = '8' then
    v_no_wa := '62' || v_no_wa;
  end if;
  if v_no_wa !~ '^628[0-9]{7,12}$' then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'nomor WA tidak valid';
  end if;

  if v_idempotency_key is not null
     and (
       char_length(v_idempotency_key) < 8
       or char_length(v_idempotency_key) > 128
       or v_idempotency_key !~ '^[A-Za-z0-9._:-]+$'
     ) then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'kunci idempotensi tidak valid';
  end if;

  if jsonb_typeof(v_items) <> 'array' then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'item pre-order tidak valid';
  end if;
  if jsonb_array_length(v_items) > 50 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'maksimal 50 item pre-order';
  end if;

  for v_item in select value from jsonb_array_elements(v_items) loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'item pre-order tidak valid';
    end if;
    v_menu_id_teks := v_item->>'menu_id';
    v_jumlah_teks := v_item->>'jumlah';
    if v_menu_id_teks is null or v_menu_id_teks !~ '^[1-9][0-9]{0,17}$' then
      raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'item pre-order tidak valid';
    end if;
    if v_jumlah_teks is null or v_jumlah_teks !~ '^[0-9]{1,2}$' then
      raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'jumlah item pre-order tidak valid';
    end if;
    v_menu_id := v_menu_id_teks::bigint;
    v_jumlah := v_jumlah_teks::integer;
    if v_jumlah < 1 or v_jumlah > 99 then
      raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'jumlah item pre-order tidak valid';
    end if;
    if v_menu_id = any(v_preorder_menu_ids) then
      raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'item pre-order duplikat';
    end if;
    v_preorder_menu_ids := array_append(v_preorder_menu_ids, v_menu_id);
    v_preorder_jumlah := array_append(v_preorder_jumlah, v_jumlah);
  end loop;

  v_mulai := (p_tanggal + p_jam) at time zone 'Asia/Jakarta';

  if v_idempotency_key is not null then
    perform pg_advisory_xact_lock(hashtextextended('idem:' || v_idempotency_key, 0));

    select * into v_reservasi
      from public.reservasi
     where idempotency_key = v_idempotency_key;

    if found then
      if v_reservasi.nama = v_nama
         and v_reservasi.no_wa = v_no_wa
         and v_reservasi.meja_id = p_meja_id
         and v_reservasi.jumlah_tamu = p_jumlah_tamu
         and v_reservasi.mulai = v_mulai
         and v_reservasi.catatan is not distinct from v_catatan
         and (
           select coalesce(
             jsonb_agg(
               jsonb_build_array(ri.menu_id, ri.jumlah)
               order by ri.menu_id
             ),
             '[]'::jsonb
           )
           from public.reservasi_item ri
           where ri.reservasi_id = v_reservasi.id
         ) = (
           select coalesce(
             jsonb_agg(
               jsonb_build_array(x.menu_id, x.jumlah)
               order by x.menu_id
             ),
             '[]'::jsonb
           )
           from unnest(v_preorder_menu_ids, v_preorder_jumlah) as x(menu_id, jumlah)
         ) then
        return jsonb_build_object(
          'token', v_reservasi.token,
          'kode', v_reservasi.kode,
          'nominal_dp', v_reservasi.nominal_dp,
          'kedaluwarsa_pada', v_reservasi.kedaluwarsa_pada
        );
      end if;

      raise exception using errcode = 'P0001', message = 'IDEMPOTENSI_KONFLIK';
    end if;
  end if;

  select * into v_pengaturan from public.pengaturan where id = 1;
  if not found then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'pengaturan belum diisi';
  end if;

  select * into v_meja from public.meja where id = p_meja_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'meja tidak ditemukan';
  end if;

  update public.reservasi
     set status = 'EXPIRED'
   where meja_id = p_meja_id
     and status = 'PENDING_PAYMENT'
     and kedaluwarsa_pada <= v_dibuat_pada;

  if not v_meja.aktif then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'meja tidak aktif';
  end if;

  select * into v_area from public.area where id = v_meja.area_id;
  if not found or not v_area.aktif then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'area tidak aktif';
  end if;

  if p_jumlah_tamu > v_meja.kapasitas then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'jumlah tamu melebihi kapasitas meja';
  end if;

  v_hari_ini := (v_dibuat_pada at time zone 'Asia/Jakarta')::date;

  if v_mulai < v_dibuat_pada + make_interval(mins => v_pengaturan.min_jam_sebelum) then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'waktu mulai terlalu dekat';
  end if;

  if p_tanggal > v_hari_ini + v_pengaturan.maks_hari then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'tanggal terlalu jauh';
  end if;

  if exists (select 1 from public.tanggal_tutup where tanggal = p_tanggal) then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'tanggal tutup';
  end if;

  v_selisih_detik := extract(epoch from (p_jam - v_pengaturan.jam_buka));
  v_total_detik := extract(epoch from (v_pengaturan.jam_tutup - v_pengaturan.jam_buka));

  if v_selisih_detik < 0 or mod(v_selisih_detik, 1800) <> 0 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'jam tidak sesuai slot';
  end if;

  if v_selisih_detik + (v_pengaturan.durasi_menit * 60) > v_total_detik then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'melewati jam tutup';
  end if;

  v_selesai := v_mulai + make_interval(mins => v_pengaturan.durasi_menit);
  v_terkunci_sampai := v_selesai + make_interval(mins => v_pengaturan.jeda_menit);
  v_kedaluwarsa_pada := v_dibuat_pada + make_interval(mins => v_pengaturan.hold_menit);
  v_nominal_dp := v_area.nominal_dp;

  perform pg_advisory_xact_lock(hashtextextended('wa:' || v_no_wa, 0));
  if p_ip_hash is not null and btrim(p_ip_hash) <> '' then
    perform pg_advisory_xact_lock(hashtextextended('ip:' || btrim(p_ip_hash), 0));
  end if;

  select count(*) into v_jumlah_hold
    from public.reservasi
   where no_wa = v_no_wa
     and (
       status = 'WAITING_CONFIRMATION'
       or (status = 'PENDING_PAYMENT' and kedaluwarsa_pada > v_dibuat_pada)
     );
  if v_jumlah_hold >= 2 then
    raise exception using errcode = 'P0001', message = 'TERLALU_BANYAK', detail = 'batas hold nomor WA';
  end if;

  if p_ip_hash is not null and btrim(p_ip_hash) <> '' then
    select count(*) into v_jumlah_ip
      from public.reservasi
     where ip_hash = btrim(p_ip_hash)
       and dibuat_pada > v_dibuat_pada - interval '1 hour';
    if v_jumlah_ip >= 5 then
      raise exception using errcode = 'P0001', message = 'TERLALU_BANYAK', detail = 'batas reservasi per IP';
    end if;
  end if;

  if array_length(v_preorder_menu_ids, 1) is not null then
    for v_indeks in 1..array_length(v_preorder_menu_ids, 1) loop
      select * into v_menu from public.menu where id = v_preorder_menu_ids[v_indeks];
      if not found then
        raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'menu pre-order tidak tersedia';
      end if;
      select k.aktif into v_kategori_aktif from public.kategori_menu k where k.id = v_menu.kategori_id;
      if not found or not v_kategori_aktif or not v_menu.aktif then
        raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'menu pre-order tidak tersedia';
      end if;
      if v_menu.satuan <> 'porsi' then
        raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'menu per ons tidak bisa di-pre-order';
      end if;
      if not v_menu.tersedia then
        raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'menu pre-order sedang tidak tersedia';
      end if;
      v_preorder_nama := array_append(v_preorder_nama, v_menu.nama);
      v_preorder_harga := array_append(v_preorder_harga, v_menu.harga);
    end loop;
  end if;

  for v_percobaan in 1..5 loop
    v_token := encode(extensions.gen_random_bytes(32), 'hex');
    v_kode := 'W88-' || to_char(p_tanggal, 'YYYYMMDD') || '-' ||
      upper(substr(encode(extensions.gen_random_bytes(2), 'hex'), 1, 4));

    begin
      insert into public.reservasi (
        kode,
        token,
        nama,
        no_wa,
        meja_id,
        jumlah_tamu,
        catatan,
        mulai,
        selesai,
        terkunci_sampai,
        nominal_dp,
        status,
        kedaluwarsa_pada,
        ip_hash,
        idempotency_key,
        dibuat_pada
      )
      values (
        v_kode,
        v_token,
        v_nama,
        v_no_wa,
        p_meja_id,
        p_jumlah_tamu,
        v_catatan,
        v_mulai,
        v_selesai,
        v_terkunci_sampai,
        v_nominal_dp,
        'PENDING_PAYMENT',
        v_kedaluwarsa_pada,
        nullif(btrim(coalesce(p_ip_hash, '')), ''),
        v_idempotency_key,
        v_dibuat_pada
      )
      returning id into v_id;
      exit;
    exception
      when exclusion_violation then
        raise exception using errcode = 'P0001', message = 'MEJA_TERISI';
      when unique_violation then
        if v_percobaan = 5 then
          raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'gagal membuat kode reservasi unik';
        end if;
    end;
  end loop;

  if array_length(v_preorder_menu_ids, 1) is not null then
    for v_indeks in 1..array_length(v_preorder_menu_ids, 1) loop
      insert into public.reservasi_item (
        reservasi_id,
        menu_id,
        nama_saat_pesan,
        harga_saat_pesan,
        jumlah
      )
      values (
        v_id,
        v_preorder_menu_ids[v_indeks],
        v_preorder_nama[v_indeks],
        v_preorder_harga[v_indeks],
        v_preorder_jumlah[v_indeks]
      );
    end loop;
  end if;

  return jsonb_build_object(
    'token', v_token,
    'kode', v_kode,
    'nominal_dp', v_nominal_dp,
    'kedaluwarsa_pada', v_kedaluwarsa_pada
  );
end;
$$;

revoke all on function public.buat_reservasi(
  bigint,
  text,
  text,
  integer,
  date,
  time without time zone,
  text,
  text,
  text,
  jsonb
) from public, anon, authenticated;

grant execute on function public.buat_reservasi(
  bigint,
  text,
  text,
  integer,
  date,
  time without time zone,
  text,
  text,
  text,
  jsonb
) to service_role;

notify pgrst, 'reload schema';
