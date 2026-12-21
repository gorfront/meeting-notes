"use client";

import { useState } from "react";
import { formatAsText, groupByAssignee, type MeetingResult } from "@/lib/meeting";
import styles from "./meeting-result.module.css";

const COPY_LABELS = {
  idle: "Скопировать итоги",
  copied: "Скопировано",
  failed: "Не удалось скопировать",
};

export function MeetingResultView({ result }: { result: MeetingResult }) {
  const [copyState, setCopyState] = useState<keyof typeof COPY_LABELS>("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(formatAsText(result));
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <>
      <h2 className={styles.heading}>Резюме встречи</h2>
      <p className={styles.summary}>{result.summary}</p>

      <h2 className={styles.heading}>Задачи</h2>
      {result.tasks.length === 0 ? (
        <p>На встрече не обсуждали задачи.</p>
      ) : (
        <ul className={styles.people}>
          {groupByAssignee(result.tasks).map(({ assignee, tasks }) => (
            <li key={assignee ?? ""} className={styles.person}>
              <h3 className={assignee ? styles.name : styles.noName}>
                {assignee ?? "Без ответственного"}
              </h3>
              <ul className={styles.tasks}>
                {tasks.map((task, index) => (
                  <li key={index}>
                    {task.title}
                    {task.due && (
                      <>
                        {" "}
                        <mark className={styles.due}>{task.due}</mark>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}

      <button type="button" className={styles.copy} onClick={copy}>
        <span aria-live="polite">{COPY_LABELS[copyState]}</span>
      </button>
    </>
  );
}
