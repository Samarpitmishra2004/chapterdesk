import type { Guide, Concept, Question } from "./lesson";

// Extractive study aids use only the supplied text and retain location labels.
export function quickGuide(source: string): Guide {
  const passages: { ref: string; text: string }[] = [];
  let ref = "Source";
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(/^\[([^\]]{1,60})\]\s*/);
    if (match) ref = match[0].trim();
    const body = line.slice(match?.[0].length || 0);
    for (const s of body.split(/(?<=[.!?])\s+(?=[A-Z0-9₹(])/)) {
      const text = s.replace(/\s+/g, " ").trim();
      if (
        text.length >= 35 &&
        text.length <= 650 &&
        !passages.some((p) => p.text === text)
      )
        passages.push({ ref, text });
    }
  }
  if (passages.length < 2)
    throw Error(
      "Quick study needs two distinct readable sentences. Add more text or use AI chat.",
    );
  const count = Math.min(passages.length, 10);
  const chosen = Array.from(
    { length: count },
    (_, i) => passages[Math.round((i * (passages.length - 1)) / (count - 1))],
  );
  const concepts: Concept[] = chosen.map((p, i) => ({
    title: "Reading point " + (i + 1),
    explanation: p.text,
    source: p.ref,
    focus: "Cover this passage and explain it in your own words.",
  }));
  const words = (s: string) => s.match(/[A-Za-z][A-Za-z-]{4,}/g) || [];
  const keys = chosen.map(
    (p) => [...words(p.text)].sort((a, b) => b.length - a.length)[0],
  );
  const questions: Question[] = [];
  for (const [i, p] of chosen.entries()) {
    const word = keys[i];
    if (!word) continue;
    const pool = [
      ...new Set(
        keys.filter(
          (k): k is string => !!k && k.toLowerCase() !== word.toLowerCase(),
        ),
      ),
    ];
    if (!pool.length) continue;
    const choices = pool.slice(0, 2);
    const answer = i % (choices.length + 1);
    choices.splice(answer, 0, word);
    questions.push({
      question: "Complete the source passage: " + p.text.replace(word, "_____"),
      choices,
      answer,
      reasoning: p.ref + " " + p.text,
    });
  }
  if (!questions.length)
    throw Error(
      "This source needs AI chat or a fuller passage to build practice questions.",
    );
  return {
    overview:
      "A quick reading guide built from selected passages across this chapter. Check the source for full context.",
    concepts,
    formulas: [],
    examples: [
      {
        problem:
          "Explain the first selected passage from memory, then compare your wording with the source.",
        solution: chosen[0].ref + " " + chosen[0].text,
      },
    ],
    questions,
    recall: chosen
      .slice(0, 5)
      .map(
        (p, i) =>
          "Explain reading point " +
          (i + 1) +
          " and check it against " +
          p.ref +
          ".",
      ),
  };
}
