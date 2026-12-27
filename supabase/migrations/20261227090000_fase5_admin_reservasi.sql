create or replace function public.kelola_reservasi(
  p_reservasi_id bigint,
  p_aksi text,
  p_pelaku uuid,
  p_alasan text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profil public.profil%rowtype;
  v_reservasi public.reservasi%rowtype;
  v_aksi text := btrim(coalesce(p_aksi, ''));
  v_alasan text := nullif(btrim(coalesce(p_alasan, '')), '');
  v_status_baru public.status_reservasi;
  v_dp_dikembalikan_pada timestamptz;
  v_sekarang timestamptz := now();
begin
  if p_pelaku is null then
    raise exception using errcode = 'P0001', message = 'TIDAK_TERAUTENTIKASI';
  end if;

  select * into v_profil
    from public.profil
   where id = p_pelaku
     and aktif;

  if not found then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK';
  end if;

  if v_aksi not in (
    'konfirmasi',
    'tolak',
    'selesaikan',
    'batalkan',
    'pulihkan',
    'tandai_dp_dikembalikan'
  ) then
    raise exception using errcode = 'P0001', message = 'AKSI_TIDAK_VALID';
  end if;

  if v_aksi in ('batalkan', 'pulihkan', 'tandai_dp_dikembalikan')
     and v_profil.peran <> 'pemilik' then
    raise exception using errcode = 'P0001', message = 'AKSES_DITOLAK';
  end if;

  if v_alasan is not null and char_length(v_alasan) > 500 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'alasan terlalu panjang';
  end if;

  if v_aksi in ('tolak', 'batalkan')
     and (v_alasan is null or char_length(v_alasan) < 3) then
    raise exception using errcode = 'P0001', message = 'ALASAN_WAJIB';
  end if;

  select * into v_reservasi
    from public.reservasi
   where id = p_reservasi_id
   for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'TIDAK_DITEMUKAN';
  end if;

  v_status_baru := v_reservasi.status;
  v_dp_dikembalikan_pada := v_reservasi.dp_dikembalikan_pada;

  case v_aksi
    when 'konfirmasi' then
      if v_reservasi.status <> 'WAITING_CONFIRMATION' then
        raise exception using errcode = 'P0001', message = 'STATUS_TIDAK_VALID';
      end if;
      v_status_baru := 'CONFIRMED';
      update public.reservasi
         set status = v_status_baru,
             diverifikasi_oleh = p_pelaku,
             diverifikasi_pada = v_sekarang,
             alasan = null
       where id = v_reservasi.id;

    when 'tolak' then
      if v_reservasi.status <> 'WAITING_CONFIRMATION' then
        raise exception using errcode = 'P0001', message = 'STATUS_TIDAK_VALID';
      end if;
      v_status_baru := 'REJECTED';
      update public.reservasi
         set status = v_status_baru,
             diverifikasi_oleh = p_pelaku,
             diverifikasi_pada = v_sekarang,
             alasan = v_alasan
       where id = v_reservasi.id;

    when 'selesaikan' then
      if v_reservasi.status <> 'CONFIRMED' then
        raise exception using errcode = 'P0001', message = 'STATUS_TIDAK_VALID';
      end if;
      v_status_baru := 'COMPLETED';
      update public.reservasi
         set status = v_status_baru
       where id = v_reservasi.id;

    when 'batalkan' then
      if v_reservasi.status not in ('PENDING_PAYMENT', 'WAITING_CONFIRMATION', 'CONFIRMED') then
        raise exception using errcode = 'P0001', message = 'STATUS_TIDAK_VALID';
      end if;
      v_status_baru := 'CANCELLED';
      update public.reservasi
         set status = v_status_baru,
             alasan = v_alasan
       where id = v_reservasi.id;

    when 'pulihkan' then
      if v_reservasi.status <> 'EXPIRED' then
        raise exception using errcode = 'P0001', message = 'STATUS_TIDAK_VALID';
      end if;
      v_status_baru := 'CONFIRMED';
      begin
        update public.reservasi
           set status = v_status_baru,
               diverifikasi_oleh = p_pelaku,
               diverifikasi_pada = v_sekarang,
               alasan = null
         where id = v_reservasi.id;
      exception
        when exclusion_violation then
          raise exception using errcode = 'P0001', message = 'MEJA_TERISI';
      end;

    when 'tandai_dp_dikembalikan' then
      if v_reservasi.status not in ('REJECTED', 'CANCELLED') then
        raise exception using errcode = 'P0001', message = 'STATUS_TIDAK_VALID';
      end if;
      if v_dp_dikembalikan_pada is null then
        v_dp_dikembalikan_pada := v_sekarang;
        update public.reservasi
           set dp_dikembalikan_pada = v_dp_dikembalikan_pada
         where id = v_reservasi.id;
      else
        return jsonb_build_object(
          'kode', v_reservasi.kode,
          'status', v_status_baru,
          'alasan', v_reservasi.alasan,
          'dp_dikembalikan_pada', v_dp_dikembalikan_pada
        );
      end if;
  end case;

  insert into public.log_aktivitas (
    pelaku_id,
    aksi,
    entitas,
    entitas_id,
    sebelum,
    sesudah
  ) values (
    p_pelaku,
    'reservasi.' || v_aksi,
    'reservasi',
    v_reservasi.kode,
    jsonb_build_object(
      'status', v_reservasi.status,
      'alasan', v_reservasi.alasan,
      'dp_dikembalikan_pada', v_reservasi.dp_dikembalikan_pada
    ),
    jsonb_build_object(
      'status', v_status_baru,
      'alasan', case when v_aksi in ('tolak', 'batalkan') then v_alasan else null end,
      'dp_dikembalikan_pada', v_dp_dikembalikan_pada,
      'diverifikasi_oleh', case when v_aksi in ('konfirmasi', 'tolak', 'pulihkan') then p_pelaku else v_reservasi.diverifikasi_oleh end
    )
  );

  return jsonb_build_object(
    'kode', v_reservasi.kode,
    'status', v_status_baru,
    'alasan', case when v_aksi in ('tolak', 'batalkan') then v_alasan else v_reservasi.alasan end,
    'dp_dikembalikan_pada', v_dp_dikembalikan_pada
  );
end;
$$;

revoke all on function public.kelola_reservasi(bigint, text, uuid, text) from public, anon, authenticated;
grant execute on function public.kelola_reservasi(bigint, text, uuid, text) to service_role;

notify pgrst, 'reload schema';
