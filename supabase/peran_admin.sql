-- Jalankan di SQL Editor setelah akun admin dibuat di Authentication > Users.
-- Ganti email placeholder dengan email akun tersebut, lalu jalankan sekali.
insert into public.profil (id, nama, peran, aktif)
select id, 'Pemilik', 'pemilik', true
from auth.users
where lower(email) = lower('ganti-dengan-email-admin@example.com')
on conflict (id) do update
set
  nama = excluded.nama,
  peran = excluded.peran,
  aktif = excluded.aktif;
