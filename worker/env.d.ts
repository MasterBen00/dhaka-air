// Optional secrets (not in wrangler.jsonc, so `wrangler types` cannot see them).
interface Env {
  WAQI_TOKEN?: string
  // Both set = morning message to the owner (worker/morning.ts).
  TELEGRAM_BOT_TOKEN?: string
  TELEGRAM_CHAT_ID?: string
  // Optional var: Dhaka hour (0-23) for that message, default 7.
  MORNING_HOUR?: string
}
