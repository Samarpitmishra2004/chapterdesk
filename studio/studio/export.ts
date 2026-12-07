import type { Guide } from "./lesson";
export function markdown(
  title: string,
  track: string,
  topic: string,
  g: Guide,
) {
  return [
    "# " + title,
    track + " · " + topic,
    "## The big picture",
    g.overview,
    "## Concepts and priorities",
    ...g.concepts.flatMap((c) => [
      "### " + c.title,
      c.explanation + " " + c.source,
      "Focus: " + c.focus,
    ]),
    "## Formulas",
    ...g.formulas,
    "## Worked examples",
    ...g.examples.flatMap((e) => [e.problem, e.solution]),
    "## Practice questions",
    ...g.questions.map(
      (q, i) =>
        i +
        1 +
        ". " +
        q.question +
        "\n" +
        q.choices
          .map((v, j) => "   " + String.fromCharCode(65 + j) + ". " + v)
          .join("\n"),
    ),
    "## Answers and reasoning",
    ...g.questions.map(
      (q, i) => i + 1 + ". " + q.choices[q.answer] + " — " + q.reasoning,
    ),
    "## Revision checklist",
    ...g.recall.map((r) => "- [ ] " + r),
  ].join("\n\n");
}
export function downloadGuide(
  title: string,
  track: string,
  topic: string,
  g: Guide,
) {
  const url = URL.createObjectURL(
    new Blob([markdown(title, track, topic, g)], {
      type: "text/markdown;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download =
    (title.replace(/[^\p{L}\p{N}_-]+/gu, "-").slice(0, 80) || "study-guide") +
    ".md";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
