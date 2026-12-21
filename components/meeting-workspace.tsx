"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { EXAMPLE_TEXT } from "@/lib/example";
import { MAX_TEXT_LENGTH, type MeetingResult } from "@/lib/meeting";
import { MeetingResultView } from "./meeting-result";
import styles from "./meeting-workspace.module.css";

type RequestState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; result: MeetingResult };

const CONNECTION_ERROR =
  "Не удалось связаться с сервером. Проверьте интернет и повторите запрос.";
const SERVER_ERROR =
  "Сервер не смог завершить обработку. Повторите запрос через минуту.";

async function requestSummary(text: string): Promise<RequestState> {
  let response: Response;
  try {
    response = await fetch("/api/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
  } catch {
    return { status: "error", message: CONNECTION_ERROR };
  }

  // Если запрос оборвал хостинг, вместо JSON придёт его страница ошибки.
  const body = await response.json().catch(() => null);
  return response.ok && body
    ? { status: "done", result: body }
    : { status: "error", message: body?.error ?? SERVER_ERROR };
}

function validate(text: string): string | null {
  if (!text.trim()) return "Вставьте текст встречи, без него нечего обрабатывать.";
  if (text.trim().length > MAX_TEXT_LENGTH)
    return "Текст слишком длинный. Сократите его или обработайте по частям.";
  return null;
}

export function MeetingWorkspace() {
  const [text, setText] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [request, setRequest] = useState<RequestState>({ status: "idle" });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const outputRef = useRef<HTMLElement>(null);

  const isLoading = request.status === "loading";

  // На телефоне результат ниже поля, поэтому переводим к нему фокус и экран.
  useEffect(() => {
    const output = outputRef.current;
    if (request.status === "idle" || !output) return;
    output.focus({ preventScroll: true });
    if (output.getBoundingClientRect().top > window.innerHeight / 2) {
      output.scrollIntoView();
    }
  }, [request.status]);

  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (isLoading) return;

    const error = validate(text);
    setInputError(error);
    if (error) {
      inputRef.current?.focus();
      return;
    }

    setRequest({ status: "loading" });
    setRequest(await requestSummary(text));
  }

  function changeText(value: string) {
    setText(value);
    setInputError(null);
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.brand}>Договорились</p>
        <h1 className={styles.lead}>
          Вставьте расшифровку встречи и узнайте, что решили и кто что делает
        </h1>
      </header>

      <main className={styles.main}>
        <form className={styles.source} onSubmit={submit} noValidate>
          <div className={styles.sourceHead}>
            <label htmlFor="meeting-text">Текст встречи</label>
            {!text && (
              <button
                type="button"
                className={styles.textButton}
                onClick={() => changeText(EXAMPLE_TEXT)}
              >
                Вставить пример
              </button>
            )}
          </div>

          <textarea
            id="meeting-text"
            ref={inputRef}
            className={styles.textarea}
            value={text}
            onChange={(event) => changeText(event.target.value)}
            readOnly={isLoading}
            placeholder="Марина: Начнём с личного кабинета…"
            aria-invalid={inputError !== null}
            aria-describedby="meeting-text-hint"
          />

          <div className={styles.sourceFoot}>
            <p
              id="meeting-text-hint"
              className={inputError ? styles.inputError : styles.hint}
              role={inputError ? "alert" : undefined}
            >
              {inputError ??
                `${text.length.toLocaleString("ru-RU")} из ${MAX_TEXT_LENGTH.toLocaleString("ru-RU")} знаков`}
            </p>
            <button
              type="submit"
              className={styles.primaryButton}
              aria-disabled={isLoading}
            >
              {isLoading ? "Подводим итоги…" : "Подвести итоги"}
            </button>
          </div>
        </form>

        <section
          ref={outputRef}
          className={styles.output}
          tabIndex={-1}
          aria-label="Итоги встречи"
          aria-busy={isLoading}
        >
          {request.status === "idle" && (
            <div className={styles.idle}>
              <p className={styles.idleTitle}>Здесь будут итоги</p>
              <p>
                Краткое резюме и задачи, разложенные по людям. Имя и{" "}
                <mark>срок</mark> появятся, только если их назвали на встрече.
              </p>
            </div>
          )}

          {isLoading && (
            <div role="status">
              <p className={styles.loadingTitle}>Читаем расшифровку</p>
              <div className={styles.loadingLines} aria-hidden="true">
                <span />
                <span />
                <span />
                <span />
              </div>
            </div>
          )}

          {request.status === "error" && (
            <div role="alert">
              <p className={styles.errorTitle}>Итоги не готовы</p>
              <p className={styles.errorText}>{request.message}</p>
              <p className={styles.errorText}>Ваш текст сохранён в поле.</p>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => submit()}
              >
                Повторить
              </button>
            </div>
          )}

          {request.status === "done" && (
            <MeetingResultView result={request.result} />
          )}
        </section>
      </main>
    </div>
  );
}
