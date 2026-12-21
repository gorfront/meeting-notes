import { expect, test } from "vitest";
import { formatAsText, groupByAssignee } from "./meeting";

const mockup = { title: "подготовить макет", assignee: "Аня", due: null };
const form = { title: "проверить форму", assignee: "Борис", due: "до среды" };
const icons = { title: "собрать иконки", assignee: "Аня", due: null };
const orphan = { title: "заказать сервер", assignee: null, due: null };

test("группирует задачи по людям, задачи без ответственного в конце", () => {
  expect(groupByAssignee([orphan, mockup, form, icons])).toEqual([
    { assignee: "Аня", tasks: [mockup, icons] },
    { assignee: "Борис", tasks: [form] },
    { assignee: null, tasks: [orphan] },
  ]);
});

test("в скопированном тексте срок и имя есть только у тех задач, где их назвали", () => {
  const text = formatAsText({ summary: "Итог.", tasks: [mockup, form, orphan] });
  expect(text).toBe(
    "Резюме встречи\nИтог.\n\nЗадачи\n- Аня: подготовить макет\n- Борис: проверить форму (срок: до среды)\n- заказать сервер",
  );
});

test("если задач нет, скопированный текст говорит об этом", () => {
  expect(formatAsText({ summary: "Итог.", tasks: [] })).toContain(
    "На встрече не обсуждали задачи.",
  );
});
