// Общий дневной лимит на запросы к модели, чтобы расходы не выросли из-за ссылки.
// Счётчик хранится в памяти процесса: после перезапуска сервера он обнуляется.
// Жёсткая граница расходов — лимит бюджета в консоли OpenAI.

export const DAILY_LIMIT = Number(process.env.DAILY_REQUEST_LIMIT) || 5;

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
