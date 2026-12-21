import { MAX_TEXT_LENGTH } from "@/lib/meeting";
import { takeDailyRequest } from "@/lib/daily-limit";
import { SummarizeError, summarizeMeeting } from "@/lib/summarize";

export const maxDuration = 130;

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";

  if (!text) {
    return Response.json({ error: "Введите текст встречи." }, { status: 400 });
  }
  if (text.length > MAX_TEXT_LENGTH) {
    return Response.json(
      { error: "Текст слишком длинный. Сократите его или разделите на части." },
      { status: 413 },
    );
  }
  if (!takeDailyRequest()) {
    return Response.json(
      { error: "На сегодня лимит запросов исчерпан. Попробуйте завтра." },
      { status: 429 },
    );
  }

  try {
    return Response.json(await summarizeMeeting(text));
  } catch (error) {
    if (!(error instanceof SummarizeError)) throw error;
    return Response.json({ error: error.message }, { status: 502 });
  }
}
