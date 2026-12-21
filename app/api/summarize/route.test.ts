import OpenAI from "openai";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { takeDailyRequest } from "@/lib/daily-limit";
import { MAX_TEXT_LENGTH } from "@/lib/meeting";
import { POST } from "./route";

// Дневной лимит проверяется в lib/daily-limit.test.ts, здесь он не мешает.
vi.mock("@/lib/daily-limit", () => ({ takeDailyRequest: vi.fn(() => true) }));

const parse = vi.spyOn(OpenAI.Responses.prototype, "parse");

function post(body: string) {
  return POST(new Request("http://test/api/summarize", { method: "POST", body }));
}

function modelReturns(response: object) {
  parse.mockResolvedValue(response as never);
}

beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  parse.mockReset();
  vi.unstubAllEnvs();
});

test.each([
  ["пустой текст", JSON.stringify({ text: "" }), 400],
  ["одни пробелы", JSON.stringify({ text: " \n\t " }), 400],
  ["не строка", JSON.stringify({ text: 42 }), 400],
  ["не JSON", "oops", 400],
  ["слишком длинный", JSON.stringify({ text: "а".repeat(MAX_TEXT_LENGTH + 1) }), 413],
])("%s: отвечает ошибкой и не вызывает модель", async (_, body, status) => {
  const response = await post(body);
  expect(response.status).toBe(status);
  expect((await response.json()).error).toBeTruthy();
  expect(parse).not.toHaveBeenCalled();
});

test("дневной лимит исчерпан: отвечает 429 и не вызывает модель", async () => {
  vi.mocked(takeDailyRequest).mockReturnValueOnce(false);
  const response = await post(JSON.stringify({ text: "Встреча" }));
  expect(response.status).toBe(429);
  expect((await response.json()).error).toContain("лимит");
  expect(parse).not.toHaveBeenCalled();
});

test("возвращает результат модели", async () => {
  const result = {
    summary: "Выпускаем в пятницу.",
    tasks: [{ title: "подготовить макет", assignee: "Аня", due: null }],
  };
  modelReturns({ status: "completed", output_parsed: result });

  const response = await post(JSON.stringify({ text: "Аня подготовит макет" }));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(result);
});

test.each([
  ["отказ или пустой ответ", { status: "completed", output_parsed: null }, "не смогла"],
  ["обрезанный ответ", { status: "incomplete", output_parsed: null }, "Разделите"],
])("%s модели превращается в понятную ошибку", async (_, reply, message) => {
  modelReturns(reply);
  const response = await post(JSON.stringify({ text: "Встреча" }));
  expect(response.status).toBe(502);
  expect((await response.json()).error).toContain(message);
});

test.each([
  ["таймаут", new OpenAI.APIConnectionTimeoutError({ message: "secret" }), "вовремя"],
  ["нет связи", new OpenAI.APIConnectionError({ message: "secret" }), "недоступна"],
  ["лимит расходов", OpenAI.APIError.generate(429, { error: { code: "api_key_spend_limit_exceeded", message: "secret" } }, undefined, new Headers()), "исчерпан"],
  ["частота запросов", OpenAI.APIError.generate(429, undefined, "secret", new Headers()), "недоступна"],
  ["сбой сервиса", OpenAI.APIError.generate(500, undefined, "secret", new Headers()), "недоступна"],
  ["неверный ключ", OpenAI.APIError.generate(401, undefined, "secret", new Headers()), "на нашей стороне"],
])("сбой API (%s): понятное сообщение без деталей", async (_, error, message) => {
  parse.mockRejectedValue(error);
  const response = await post(JSON.stringify({ text: "Встреча" }));
  expect(response.status).toBe(502);
  const body = await response.json();
  expect(body.error).toContain(message);
  expect(JSON.stringify(body)).not.toContain("secret");
});
