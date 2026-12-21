// Общий код клиента и сервера: типы, лимит и подготовка результата к показу.

export const MAX_TEXT_LENGTH = 50_000;

export type Task = {
  title: string;
  assignee: string | null;
  due: string | null;
};

export type MeetingResult = {
  summary: string;
  tasks: Task[];
};

export type TaskGroup = { assignee: string | null; tasks: Task[] };

/** Группирует задачи по людям. Задачи без ответственного идут последними. */
export function groupByAssignee(tasks: Task[]): TaskGroup[] {
  const groups = new Map<string | null, Task[]>();
  for (const task of tasks) {
    const key = task.assignee?.trim() || null;
    groups.set(key, [...(groups.get(key) ?? []), task]);
  }
  return [...groups]
    .map(([assignee, tasks]) => ({ assignee, tasks }))
    .sort((a, b) => Number(a.assignee === null) - Number(b.assignee === null));
}

/** Текст для вставки в мессенджер или письмо. */
export function formatAsText({ summary, tasks }: MeetingResult): string {
  const lines = tasks.map(({ title, assignee, due }) => {
    const text = assignee ? `${assignee}: ${title}` : title;
    return `- ${text}${due ? ` (срок: ${due})` : ""}`;
  });
  return [
    "Резюме встречи",
    summary,
    "",
    "Задачи",
    ...(lines.length ? lines : ["На встрече не обсуждали задачи."]),
  ].join("\n");
}
