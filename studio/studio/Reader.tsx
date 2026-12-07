"use client";
import { useEffect, useState } from "react";
import { BookOpen, Check, RotateCcw } from "lucide-react";
import { downloadGuide } from "./export";
import type { Guide } from "./lesson";
export default function Reader({
  id,
  title,
  track,
  topic,
  guide,
}: {
  id: string;
  title: string;
  track: string;
  topic: string;
  guide: Guide;
}) {
  const [tab, setTab] = useState("Lesson"),
    [answers, setAnswers] = useState<Record<string, number>>({});
  const storage = "chapterdesk.practice." + id;
  useEffect(() => {
    try {
      setAnswers(JSON.parse(localStorage.getItem(storage) || "{}") || {});
    } catch {}
  }, [storage]);
  function save(next: Record<string, number>) {
    setAnswers(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
    } catch {}
  }
  const key = (i: number) => JSON.stringify(guide.questions[i]);
  const answered = guide.questions.filter((_, i) =>
    Number.isInteger(answers[key(i)]),
  ).length;
  const score = guide.questions.filter(
    (q, i) => answers[key(i)] === q.answer,
  ).length;
  return (
    <>
      <header className="bar">
        <a href="/" className="brand">
          <BookOpen />
          Chapterdesk
        </a>
        <button onClick={() => downloadGuide(title, track, topic, guide)}>
          Export lesson
        </button>
      </header>
      <main className="reading">
        <span className="eyebrow">
          {track} / {topic}
        </span>
        <h1>{title}</h1>
        <div className="tabs">
          {["Lesson", "Practice", "Recall"].map((t) => (
            <button
              className={tab === t ? "selected" : ""}
              key={t}
              onClick={() => setTab(t)}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === "Lesson" ? (
          <>
            <p className="lead">{guide.overview}</p>
            {guide.concepts.map((c, i) => (
              <section key={i}>
                <small>{c.source}</small>
                <h2>{c.title}</h2>
                <p>{c.explanation}</p>
                <p className="focus">
                  <b>Focus</b> {c.focus}
                </p>
              </section>
            ))}
            {guide.formulas.length > 0 && (
              <section>
                <h2>Formula notebook</h2>
                {guide.formulas.map((f, i) => (
                  <p className="equation" key={i}>
                    {f}
                  </p>
                ))}
              </section>
            )}
            <section>
              <h2>Worked examples</h2>
              {guide.examples.map((x, i) => (
                <details key={i}>
                  <summary>{x.problem}</summary>
                  <p>{x.solution}</p>
                </details>
              ))}
            </section>
            <button
              className="primary"
              onClick={() => {
                setTab("Practice");
                window.scrollTo(0, 0);
              }}
            >
              Start practice
            </button>
          </>
        ) : tab === "Practice" ? (
          <>
            <p className="lead">
              {answered} of {guide.questions.length} answered · {score} correct
            </p>
            {guide.questions.map((q, i) => (
              <section key={key(i)}>
                <small>QUESTION {i + 1}</small>
                <h2>{q.question}</h2>
                {q.choices.map((c, j) => (
                  <button
                    key={j}
                    className={
                      "choice " +
                      (answers[key(i)] === undefined
                        ? ""
                        : j === q.answer
                          ? "correct"
                          : j === answers[key(i)]
                            ? "wrong"
                            : "")
                    }
                    disabled={answers[key(i)] !== undefined}
                    onClick={() => save({ ...answers, [key(i)]: j })}
                  >
                    {String.fromCharCode(65 + j)}. {c}
                  </button>
                ))}
                {answers[key(i)] !== undefined && (
                  <p role="status">
                    <b>
                      {answers[key(i)] === q.answer
                        ? "Correct."
                        : "Correct answer: " + q.choices[q.answer] + "."}
                    </b>{" "}
                    {q.reasoning}
                  </p>
                )}
              </section>
            ))}
            <button onClick={() => save({})}>
              <RotateCcw size={16} /> Restart practice
            </button>
          </>
        ) : (
          <section>
            <h2>Closed-book recall</h2>
            {guide.recall.map((r, i) => (
              <label className="recall" key={i}>
                <input type="checkbox" />
                {r}
              </label>
            ))}
            <button onClick={() => setTab("Lesson")}>
              <Check size={16} /> Review lesson
            </button>
          </section>
        )}
      </main>
    </>
  );
}
