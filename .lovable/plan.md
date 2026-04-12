

# Migrasi Notifikasi: Evolution API (WhatsApp) → Telegram Bot API

## Ringkasan
Mengganti seluruh sistem notifikasi dari WhatsApp (Evolution API) ke Telegram Bot API menggunakan Telegram Connector yang tersedia di Lovable. Telegram Bot API sepenuhnya gratis tanpa batasan.

## Prasyarat
- Buat Telegram Bot via [@BotFather](https://t.me/BotFather) dan dapatkan bot token
- Setiap user perlu mengirim `/start` ke bot untuk mendapatkan chat_id mereka

## Langkah Implementasi

### 1. Connect Telegram Connector
Menghubungkan Telegram connector ke project agar `TELEGRAM_API_KEY` dan `LOVABLE_API_KEY` tersedia sebagai secret.

### 2. Migrasi Database
- Tambah kolom `telegram_chat_id` ke tabel `user_notification_channels`
- Update channel type support dari `whatsapp` ke `telegram`

```sql
ALTER TABLE user_notification_channels 
  ADD COLUMN telegram_chat_id text;
```

### 3. Buat Edge Function `notify-telegram`
Mengganti `notify-whatsapp` dengan function baru yang:
- Menerima payload yang sama dari database triggers (task/comment events)
- Resolve recipient user IDs (sama seperti sekarang)
- Query `user_notification_channels` untuk channel `telegram` yang aktif
- Kirim pesan via Telegram Gateway (`https://connector-gateway.lovable.dev/telegram/sendMessage`)
- Format pesan tetap sama (emoji + bahasa Indonesia)

### 4. Update Database Triggers
- Update fungsi `notify_whatsapp_task()` dan `notify_whatsapp_comment()` untuk memanggil endpoint `notify-telegram` (bukan `notify-whatsapp`)

### 5. Update `check-credentials` Edge Function
- Ganti pengecekan `EVOLUTION_API_KEY` → `TELEGRAM_API_KEY`
- Update label di response

### 6. Update Settings Page (`SettingsPage.tsx`)
- Ganti input "Nomor WhatsApp" → "Telegram Chat ID"
- Update label, placeholder, dan deskripsi
- Simpan ke kolom `telegram_chat_id` di `user_notification_channels`
- Ganti channel value dari `whatsapp` → `telegram`
- Update credential item dari "Evolution API" → "Telegram Bot"
- Tambahkan instruksi cara mendapatkan chat_id (kirim `/start` ke bot, atau gunakan @userinfobot)

### 7. Cleanup
- Hapus/arsip file `supabase/functions/notify-whatsapp/index.ts`
- Secret Evolution API (`EVOLUTION_API_BASE_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE`) bisa dihapus nanti

## Detail Teknis

**Telegram Gateway call pattern:**
```typescript
const GATEWAY_URL = 'https://connector-gateway.lovable.dev/telegram';

await fetch(`${GATEWAY_URL}/sendMessage`, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${LOVABLE_API_KEY}`,
    'X-Connection-Api-Key': TELEGRAM_API_KEY,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    chat_id: chatId,
    text: message,
    parse_mode: 'HTML',
  }),
});
```

**File yang diubah:**
- `supabase/functions/notify-telegram/index.ts` (baru)
- `supabase/functions/check-credentials/index.ts`
- `src/pages/SettingsPage.tsx`
- 1 migration SQL (add column + update triggers)
- Delete `supabase/functions/notify-whatsapp/index.ts`

