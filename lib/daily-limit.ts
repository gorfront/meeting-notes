// Сдерживает случайный перерасход: счётчик живёт в памяти одного экземпляра сервера,
// поэтому на Vercel лимит приблизительный.
// shortcut: точную границу держит жёсткий лимит ключа в OpenAI, для точного дневного нужен общий счётчик.

export const DAILY_LIMIT = Number(process.env.DAILY_REQUEST_LIMIT) || 30;

let day = "";
let used = 0;

/** Возвращает false, если на сегодня лимит исчерпан. Иначе засчитывает запрос. */
export function takeDailyRequest(now: Date = new Date()): boolean {
  const today = now.toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    used = 0;
  }
  if (used >= DAILY_LIMIT) return false;
  used += 1;
  return true;
}
