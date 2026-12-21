import Anthropic from "@anthropic-ai/sdk";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MAX_TEXT_LENGTH } from "@/lib/meeting";
import { POST } from "./route";

const parse = vi.spyOn(Anthropic.Messages.prototype, "parse");

function post(body: string) {
  return POST(new Request("http://test/api/summarize", { method: "POST", body }));
}

function modelReturns(response: object) {
  parse.mockResolvedValue(response as never);
}

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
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

test("возвращает результат модели", async () => {
  const result = {
    summary: "Выпускаем в пятницу.",
    tasks: [{ title: "подготовить макет", assignee: "Аня", due: null }],
  };
  modelReturns({ stop_reason: "end_turn", parsed_output: result });

  const response = await post(JSON.stringify({ text: "Аня подготовит макет" }));
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(result);
});

test.each([
  ["отказ", { stop_reason: "refusal", parsed_output: null }, "не смогла"],
  ["обрезанный ответ", { stop_reason: "max_tokens", parsed_output: null }, "Разделите"],
  ["пустой ответ", { stop_reason: "end_turn", parsed_output: null }, "не смогла"],
])("%s модели превращается в понятную ошибку", async (_, reply, message) => {
  modelReturns(reply);
  const response = await post(JSON.stringify({ text: "Встреча" }));
  expect(response.status).toBe(502);
  expect((await response.json()).error).toContain(message);
});

test.each([
  ["таймаут", new Anthropic.APIConnectionTimeoutError(), "вовремя"],
  ["нет связи", new Anthropic.APIConnectionError({ message: "secret" }), "недоступна"],
  ["лимит", Anthropic.APIError.generate(429, undefined, "secret", new Headers()), "недоступна"],
  ["перегрузка", Anthropic.APIError.generate(529, undefined, "secret", new Headers()), "недоступна"],
  ["неверный ключ", Anthropic.APIError.generate(401, undefined, "secret", new Headers()), "на нашей стороне"],
])("сбой API (%s): понятное сообщение без деталей", async (_, error, message) => {
  parse.mockRejectedValue(error);
  const response = await post(JSON.stringify({ text: "Встреча" }));
  expect(response.status).toBe(502);
  const body = await response.json();
  expect(body.error).toContain(message);
  expect(JSON.stringify(body)).not.toContain("secret");
});
