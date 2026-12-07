"use client";
import { useState } from "react";
import { type Guide, checkGuide } from "./lesson";
export default function Editor({
  initial,
  onSave,
}: {
  initial: Guide;
  onSave: (g: Guide) => void;
}) {
  const [g, set] = useState<Guide>(() => structuredClone(initial));
  const [error, setError] = useState("");
  function edit(fn: (next: Guide) => void) {
    set((old) => {
      const copy = structuredClone(old);
      fn(copy);
      return copy;
    });
  }
  const area = (
    label: string,
    value: string,
    onChange: (s: string) => void,
  ) => (
    <label>
      {label}
      <textarea
        value={value}
        rows={Math.min(7, Math.max(2, Math.ceil(value.length / 80)))}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
  return (
    <div className="editor">
      <h2>Review lesson</h2>
      {area("Chapter overview", g.overview, (s) =>
        edit((x) => (x.overview = s)),
      )}
      {g.concepts.map((c, i) => (
        <details key={i}>
          <summary>{c.title}</summary>
          {(["title", "explanation", "focus", "source"] as const).map((k) => (
            <div key={k}>
              {area(k, c[k], (s) => edit((x) => (x.concepts[i][k] = s)))}
            </div>
          ))}
        </details>
      ))}
      {(["formulas", "recall"] as const).map((k) => (
        <details key={k}>
          <summary>{k === "formulas" ? "Formulas" : "Recall prompts"}</summary>
          {g[k].map((v, i) => (
            <div key={i}>
              {area("Item " + (i + 1), v, (s) => edit((x) => (x[k][i] = s)))}
            </div>
          ))}
        </details>
      ))}
      <details>
        <summary>Worked examples</summary>
        {g.examples.map((e, i) => (
          <div key={i}>
            {area("Problem", e.problem, (s) =>
              edit((x) => (x.examples[i].problem = s)),
            )}
            {area("Solution", e.solution, (s) =>
              edit((x) => (x.examples[i].solution = s)),
            )}
          </div>
        ))}
      </details>
      <details>
        <summary>Practice questions and answer key</summary>
        {g.questions.map((q, i) => (
          <section key={i}>
            {area("Question " + (i + 1), q.question, (s) =>
              edit((x) => (x.questions[i].question = s)),
            )}
            {q.choices.map((c, j) => (
              <label key={j}>
                Choice {j + 1}
                <input
                  value={c}
                  onChange={(e) =>
                    edit((x) => (x.questions[i].choices[j] = e.target.value))
                  }
                />
              </label>
            ))}
            <label>
              Correct choice
              <select
                value={q.answer}
                onChange={(e) =>
                  edit((x) => (x.questions[i].answer = Number(e.target.value)))
                }
              >
                {q.choices.map((_, j) => (
                  <option value={j} key={j}>
                    {j + 1}
                  </option>
                ))}
              </select>
            </label>
            {area("Reasoning", q.reasoning, (s) =>
              edit((x) => (x.questions[i].reasoning = s)),
            )}
          </section>
        ))}
      </details>
      {error && <p role="alert">{error}</p>}
      <button
        className="primary"
        onClick={() => {
          try {
            onSave(checkGuide(g));
            setError("");
          } catch (e) {
            setError((e as Error).message);
          }
        }}
      >
        Save reviewed edits
      </button>
    </div>
  );
}
