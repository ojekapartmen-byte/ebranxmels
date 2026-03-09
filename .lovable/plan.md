

## Halaman Settings - Nomor WhatsApp User

### Apa yang akan dibuat
Halaman `/settings` baru di dashboard tempat user bisa mengisi dan mengupdate nomor WhatsApp mereka untuk menerima notifikasi. Tabel `user_notification_channels` sudah ada di database.

### Perubahan

1. **Buat `src/pages/SettingsPage.tsx`**
   - Form sederhana dengan field nomor WhatsApp (contoh placeholder: `6281234567890`)
   - Toggle aktif/nonaktif notifikasi (`is_active`)
   - Load data existing dari `user_notification_channels` saat mount
   - Upsert (insert atau update) saat submit
   - Validasi: hanya angka, minimal 10 digit, harus diawali kode negara
   - Tampilkan toast sukses/error

2. **Update `src/App.tsx`**
   - Tambah route `/settings` → `<SettingsPage />`

3. **Update `src/components/dashboard/AppSidebar.tsx`**
   - Tambah menu "Settings" dengan icon `Settings` dari lucide-react di bagian Navigation

### Detail teknis
- Query: `supabase.from('user_notification_channels').select().eq('user_id', user.id).single()`
- Insert: `supabase.from('user_notification_channels').insert({ user_id, whatsapp_number, channel: 'whatsapp' })`
- Update: `supabase.from('user_notification_channels').update({ whatsapp_number, is_active }).eq('user_id', user.id)`
- RLS sudah mendukung user insert/update/view own data

