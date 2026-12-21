import { expect, test } from "vitest";
import { DAILY_LIMIT, takeDailyRequest } from "./daily-limit";

test("пропускает запросы до лимита и отказывает после него", () => {
  const day = new Date("2030-01-01T10:00:00Z");
  const allowed = Array.from({ length: DAILY_LIMIT }, () => takeDailyRequest(day));
  expect(allowed.every(Boolean)).toBe(true);
  expect(takeDailyRequest(day)).toBe(false);
});

test("на следующий день счётчик обнуляется", () => {
  takeDailyRequest(new Date("2030-01-02T10:00:00Z"));
  for (let i = 1; i < DAILY_LIMIT; i++) takeDailyRequest(new Date("2030-01-02T10:00:00Z"));
  expect(takeDailyRequest(new Date("2030-01-02T11:00:00Z"))).toBe(false);
  expect(takeDailyRequest(new Date("2030-01-03T09:00:00Z"))).toBe(true);
});
