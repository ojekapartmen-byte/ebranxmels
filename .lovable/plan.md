
Tujuan: menyesuaikan dashboard sekarang agar setiap **Perubahan Task** + **Komentar Baru** otomatis kirim WhatsApp via Evolution API (Railway), dengan penerima **berdasarkan user** dan format pesan **singkat**.

## Ringkasan kondisi kode saat ini
- Mutasi task terjadi di `src/hooks/useTaskMutations.ts` (create/update/delete/status).
- Komentar baru terjadi di `src/hooks/useTaskComments.ts` (`useAddComment`).
- Saat ini belum ada trigger DB / webhook / edge function khusus notifikasi WA.
- `tasks.assignee` masih berupa text (nama), belum user_id → ini belum cukup untuk mapping nomor WA berbasis user.
- Belum ada tabel nomor WhatsApp user.

## Desain yang disarankan (paling aman dan stabil)
Gunakan **Supabase Edge Function sebagai gateway notifikasi**, lalu dipicu dari **Database Trigger** (bukan dari frontend langsung), supaya:
- tetap jalan walau perubahan bukan dari UI (mis. SQL/editor/admin action),
- API key Evolution aman di server-side,
- format pesan konsisten.

```text
tasks/task_comments berubah
   -> trigger postgres
   -> pg_net call ke edge function notify-whatsapp
   -> edge function format pesan + resolve nomor penerima
   -> call Evolution API (Railway)
```

## Rencana implementasi
1) **Tambah mapping nomor WA per user**
- Buat tabel baru mis. `public.user_notification_channels`:
  - `id uuid pk`
  - `user_id uuid` (refer ke `profiles.id`)
  - `channel text default 'whatsapp'`
  - `whatsapp_number text`
  - `is_active boolean default true`
  - timestamps
- RLS:
  - user bisa lihat/update nomor sendiri,
  - admin bisa kelola semua.
- Kenapa perlu: pilihanmu “nomor berdasarkan user” butuh sumber data resmi di DB.

2) **Tambah relasi assignee user di tasks**
- Tambah kolom nullable `tasks.assignee_user_id uuid` (FK ke `profiles.id`).
- Pertahankan `assignee` (text) untuk kompatibilitas UI lama.
- Notifikasi task akan prioritaskan `assignee_user_id`; fallback bisa ke creator/admin jika null.

3) **Buat edge function baru `notify-whatsapp`**
- Menerima payload event (`table`, `event`, `record`, `old_record`).
- Resolve penerima:
  - Untuk `tasks`: pakai `assignee_user_id` (atau fallback rule).
  - Untuk `task_comments` insert: kirim ke pemilik task / assignee task (kecuali pengirim komentar sendiri).
- Format pesan singkat, contoh:
  - `Task updated: [High] Implement API (In Progress) - 10:31`
  - `Komentar baru di task "Landing Page": "Revisi copy hero..."`
- Call Evolution API Railway via `fetch` dengan secret:
  - `EVOLUTION_API_BASE_URL`
  - `EVOLUTION_API_KEY`
  - optional: `EVOLUTION_INSTANCE`

4) **Pasang trigger database untuk event yang dipilih**
- `tasks`: `AFTER INSERT OR UPDATE OR DELETE`
- `task_comments`: `AFTER INSERT`
- Trigger function kirim HTTP ke edge function menggunakan `net.http_post` (pg_net), payload JSON berisi data event minimal.
- Tambahkan guard supaya update “noise” (mis. hanya `updated_at`) bisa di-skip.

5) **Penyesuaian frontend minimal**
- `TaskFormDialog` + mutasi task:
  - dukung simpan `assignee_user_id` (opsional).
- (Opsional) halaman/profile setting untuk user isi nomor WA sendiri.

6) **Reliability & observability**
- Log semua request/response Evolution di edge function logs.
- Simpan status kirim (opsional tabel `notification_logs`) untuk audit retry.
- Tambahkan retry ringan di edge function untuk error transient (429/5xx).

## Detail teknis (untuk implementasi)
- File yang akan ditambah/ubah:
  - `supabase/functions/notify-whatsapp/index.ts` (baru)
  - `supabase/config.toml` (tambahkan `[functions.notify-whatsapp] verify_jwt = false`)
  - migration SQL:
    - create table `user_notification_channels`
    - alter table `tasks` add `assignee_user_id`
    - create trigger functions + triggers untuk `tasks` & `task_comments`
- Secrets yang dibutuhkan di Supabase Edge Functions:
  - `EVOLUTION_API_BASE_URL`
  - `EVOLUTION_API_KEY`
  - `EVOLUTION_INSTANCE` (jika dipakai oleh endpointmu)
- Endpoint ke Edge Function dari DB trigger gunakan URL project:
  - `https://phvwbnmpfsernqdckcav.supabase.co/functions/v1/notify-whatsapp`
  - header auth pakai `SUPABASE_ANON_KEY` (server-side call dari DB).
- Keamanan:
  - Jangan pernah panggil Evolution API langsung dari frontend.
  - Jangan simpan API key Railway di client.

## Dampak ke dashboard sekarang
- UI dashboard tetap jalan seperti sekarang.
- Otomasi WA bekerja di belakang layar untuk event yang kamu pilih:
  - perubahan task
  - komentar baru
- Setelah `assignee_user_id` + nomor WA user terisi, routing notifikasi per user akan akurat.

## Urutan rollout
1. Tambah schema + RLS (nomor WA + assignee_user_id).
2. Tambah edge function + set secrets.
3. Tambah trigger tasks & comments.
4. Uji end-to-end:
   - create/update/delete task
   - add comment
   - pastikan nomor penerima sesuai user target
   - cek logs function + response Evolution.
