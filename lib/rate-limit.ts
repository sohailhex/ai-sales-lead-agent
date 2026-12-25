// Simple in-memory limits for a demo. On serverless hosting each instance counts separately,
// so ALSO set a spending limit with your AI provider.
const hits = new Map<string, number[]>();
let day = '';
let today = 0;

export function allowRequest(ip: string, now = Date.now()): boolean {
  const date = new Date(now).toISOString().slice(0, 10);
  if (date !== day) {
    day = date;
    today = 0;
    hits.clear();
  }
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 10 || today >= Number(process.env.DAILY_MESSAGE_LIMIT || 200)) return false;
  hits.set(ip, [...recent, now]);
  today++;
  return true;
}
