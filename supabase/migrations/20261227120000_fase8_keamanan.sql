-- Batas panjang teks reservasi dan rate limit permintaan rombongan.

alter table public.reservasi
  add constraint reservasi_nama_maks check (char_length(btrim(nama)) <= 80),
  add constraint reservasi_catatan_maks check (
    catatan is null or char_length(catatan) <= 300
  );

create function public.validasi_panjang_reservasi()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if char_length(btrim(new.nama)) > 80 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'nama maksimal 80 karakter';
  end if;

  if new.catatan is not null and char_length(new.catatan) > 300 then
    raise exception using errcode = 'P0001', message = 'VALIDASI', detail = 'catatan maksimal 300 karakter';
  end if;

  return new;
end;
$$;

revoke all on function public.validasi_panjang_reservasi() from public, anon, authenticated;

create trigger reservasi_validasi_panjang
before insert or update of nama, catatan on public.reservasi
for each row execute function public.validasi_panjang_reservasi();

alter table public.permintaan_rombongan
  add column ip_hash text,
  add column dibuat_pada timestamptz not null default now();

create index permintaan_rombongan_ip_waktu_idx
on public.permintaan_rombongan (ip_hash, dibuat_pada)
where ip_hash is not null;

create or replace function public.kirim_permintaan_rombongan(
  p_nama text,
  p_no_wa text,
  p_tanggal date,
  p_jam time without time zone,
  p_jumlah_tamu integer,
  p_catatan text,
  p_ip_hash text
) returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
  v_ip text := nullif(btrim(coalesce(p_ip_hash, '')), '');
  v_jumlah integer;
begin
  if v_ip is not null then
    perform pg_advisory_xact_lock(hashtextextended('rombongan:' || v_ip, 0));

    select count(*) into v_jumlah
      from public.permintaan_rombongan
     where ip_hash = v_ip
       and dibuat_pada > now() - interval '1 hour';

    if v_jumlah >= 5 then
      raise exception using errcode = 'P0001', message = 'TERLALU_BANYAK', detail = 'batas permintaan rombongan per IP';
    end if;
  end if;

  insert into public.permintaan_rombongan (
    nama,
    no_wa,
    tanggal,
    jam,
    jumlah_tamu,
    catatan,
    ip_hash
  )
  values (
    p_nama,
    p_no_wa,
    p_tanggal,
    p_jam,
    p_jumlah_tamu,
    p_catatan,
    v_ip
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.kirim_permintaan_rombongan(
  text,
  text,
  date,
  time without time zone,
  integer,
  text,
  text
) from public, anon, authenticated;

grant execute on function public.kirim_permintaan_rombongan(
  text,
  text,
  date,
  time without time zone,
  integer,
  text,
  text
) to service_role;

notify pgrst, 'reload schema';
