"use client";
import { useEffect, useState } from "react";
import {
  BookOpen,
  LibraryBig,
  Layers3,
  Plus,
  Search,
  GraduationCap,
  NotebookPen,
  ExternalLink,
  Sparkles,
  FileUp,
  Menu,
  X,
} from "lucide-react";
import {
  tracks,
  instruction,
  parseResponse,
  type Chapter,
  type Card,
} from "./lesson";
import { samples } from "./samples";
import Editor from "./Editor";

type Workspace = { chapters: Card[]; signedIn: boolean; hasAI: boolean };
function api(): Promise<Workspace>;
function api(body: object | undefined, id?: string): Promise<Chapter>;
async function api(body?: object, id?: string): Promise<Workspace | Chapter> {
  const r = await fetch(
    "/api/studio" + (id ? "?id=" + encodeURIComponent(id) : ""),
    body
      ? {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-chapterdesk": "studio",
          },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  if (!r.ok) {
    const error = (await r.json()) as { error?: string };
    throw Error(error.error || "Request failed.");
  }
  return (await r.json()) as Workspace | Chapter;
}
function Cover({ theme }: { theme: string }) {
  return (
    <div aria-hidden="true" className={"cover " + theme}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <i key={i} style={{ "--i": i } as React.CSSProperties} />
      ))}
    </div>
  );
}
export default function Studio() {
  const [mode, setMode] = useState("library"),
    [signed, setSigned] = useState(false),
    [loaded, setLoaded] = useState(false),
    [ai, setAI] = useState(false),
    [cards, setCards] = useState<Card[]>([]),
    [chapter, setChapter] = useState<Chapter | null>(null);
  const [filter, setFilter] = useState("All tracks"),
    [search, setSearch] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [mobile, setMobile] = useState(false);
  const [response, setResponse] = useState(""),
    [copied, setCopied] = useState(false),
    [source, setSource] = useState(""),
    [fileLabel, setFileLabel] = useState(""),
    [sourceIsLabelled, setLabelled] = useState(false);
  async function refresh() {
    const data = await api();
    setCards(data.chapters);
    setSigned(data.signedIn);
    setAI(data.hasAI);
    setLoaded(true);
  }
  useEffect(() => {
    refresh().catch((e) => {
      setLoaded(true);
      setNotice(e.message);
    });
  }, []);
  async function task(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function nav(next: string) {
    setMobile(false);
    setMode(next);
    setNotice("");
    setCopied(false);
    setResponse("");
  }
  function view(c: Chapter) {
    setChapter(c);
    nav("review");
  }
  async function mutate(action: string, extra = {}) {
    if (!chapter) return;
    const updated = await api({
      action,
      id: chapter.id,
      version: chapter.version,
      ...extra,
    });
    setChapter(updated);
    await refresh();
    setNotice(
      action === "publish"
        ? "Reviewed lesson published."
        : action === "unpublish"
          ? "Student link revoked."
          : "Draft saved.",
    );
  }
  const list = cards.filter(
    (c) =>
      (filter === "All tracks" || c.track === filter) &&
      (c.title + " " + c.topic).toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="shell">
      <header className="mobilebar">
        <a className="brand" href="/">
          <BookOpen />
          Chapterdesk
        </a>
        <button
          aria-label="Toggle navigation"
          onClick={() => setMobile(!mobile)}
        >
          {mobile ? <X /> : <Menu />}
        </button>
      </header>
      <aside className={mobile ? "side open" : "side"}>
        <a href="/" className="brand">
          <span className="logo">
            <BookOpen size={22} />
          </span>
          Chapterdesk
        </a>
        <div className="navtitle">WORKSPACE</div>
        <button
          className={mode === "library" ? "active" : ""}
          onClick={() => nav("library")}
        >
          <LibraryBig /> Study library
        </button>
        <button
          className={mode === "create" ? "active" : ""}
          onClick={() => nav("create")}
        >
          <NotebookPen /> Create chapter
        </button>
        <button
          className={mode === "samples" ? "active" : ""}
          onClick={() => nav("samples")}
        >
          <GraduationCap /> Sample lessons
        </button>
        <div className="sidefoot">
          <div className="avatar">
            <BookOpen size={18} />
          </div>
          <div>
            <b>Chapterdesk Studio</b>
            <small>CFA &amp; FRM preparation</small>
          </div>
        </div>
      </aside>
      <main className="workspace">
        <div className="topline">
          <span>
            Workspace <em>/</em>{" "}
            <b>
              {mode === "review"
                ? "Review chapter"
                : mode === "create"
                  ? "Create chapter"
                  : mode === "samples"
                    ? "Sample lessons"
                    : "Study library"}
            </b>
          </span>
          {loaded && !signed ? (
            <a
              className="signin"
              href="/signin-with-chatgpt?return_to=/"
              target="_top"
            >
              Sign in
            </a>
          ) : (
            <span className="statuspill">Study studio</span>
          )}
        </div>
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button aria-label="Dismiss message" onClick={() => setNotice("")}>
              <X size={16} />
            </button>
          </div>
        )}
        <fieldset disabled={busy} className="screen">
          {(mode === "library" || mode === "samples") && (
            <>
              <div className="heading">
                <div>
                  <p className="eyebrow">CHAPTERDESK STUDIO</p>
                  <h1>
                    {mode === "samples" ? "Sample lessons" : "Study library"}
                  </h1>
                  <p>
                    {mode === "samples"
                      ? "Explore a complete lesson, then test your recall."
                      : "Your chapters, study guides and practice questions."}
                  </p>
                </div>
                <button className="primary" onClick={() => nav("create")}>
                  <Plus size={18} /> New chapter
                </button>
              </div>
              <div className="feature">
                <div>
                  <span className="tag">CFA LEVEL I</span>
                  <p className="featurelabel">Featured lesson</p>
                  <h2>
                    The time value
                    <br />
                    of money
                  </h2>
                  <a href="/lesson/time-value">
                    Open lesson <BookOpen size={16} />
                  </a>
                </div>
                <div className="plot" aria-hidden="true">
                  <span className="chartformula">FV = PV (1 + r)ⁿ</span>
                  <div className="bars">
                    {[17, 23, 30, 39, 52, 69, 90].map((h, i) => (
                      <i key={i} style={{ height: h + "%" }} />
                    ))}
                  </div>
                  <small>
                    0 <span>Time</span> n
                  </small>
                </div>
              </div>
              {mode === "library" && (
                <section className="collection">
                  <div className="sectionhead">
                    <h2>Your chapters</h2>
                    <span>{cards.length} saved</span>
                  </div>
                  <div className="tools">
                    <label className="search">
                      <Search size={17} />
                      <input
                        aria-label="Search chapters"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search chapters"
                      />
                    </label>
                    <select
                      aria-label="Filter by exam"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    >
                      {["All tracks", ...tracks].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  {list.length ? (
                    list.map((c) => (
                      <button
                        className="row"
                        key={c.id}
                        onClick={() =>
                          task(async () => view(await api(undefined, c.id)))
                        }
                      >
                        <Layers3 />
                        <span>
                          <b>{c.title}</b>
                          <small>
                            {c.track} · {c.topic}
                          </small>
                        </span>
                        <em>
                          {c.share
                            ? "Published"
                            : c.ready
                              ? "In review"
                              : "Source ready"}
                        </em>
                      </button>
                    ))
                  ) : (
                    <div className="empty">
                      <BookOpen />
                      <div>
                        <b>
                          {cards.length
                            ? "No matching chapters"
                            : signed
                              ? "Create your first chapter"
                              : "Your personal library"}
                        </b>
                        <p>
                          {cards.length
                            ? "Try another title or level."
                            : signed
                              ? "Upload a reading or paste your notes to begin."
                              : "Sign in to save readings and publish your own lessons."}
                        </p>
                      </div>
                    </div>
                  )}
                </section>
              )}
              <section>
                <div className="sectionhead">
                  <h2>Sample lessons</h2>
                  <span>2 lessons</span>
                </div>
                <div className="cards">
                  {samples.map((s) => (
                    <a href={"/lesson/" + s.id} className="card" key={s.id}>
                      <Cover theme={s.theme} />
                      <div>
                        <small>
                          {s.track} · {s.topic}
                        </small>
                        <h3>{s.title}</h3>
                        <p>{s.blurb}</p>
                        <b>
                          Study lesson <ExternalLink size={13} />
                        </b>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            </>
          )}
          {mode === "create" && (
            <>
              <p className="eyebrow">AUTHORING</p>
              <h1>Create a chapter</h1>
              {!signed ? (
                <div className="panel">
                  <h2>Save readings in your workspace</h2>
                  <p>Sign in to import a chapter and prepare a guide.</p>
                  <a
                    className="primary"
                    target="_top"
                    href="/signin-with-chatgpt?return_to=/"
                  >
                    Sign in with ChatGPT
                  </a>
                </div>
              ) : (
                <form
                  className="panel"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    task(async () => {
                      const { labelText } = await import("./files");
                      const c = await api({
                        action: "create",
                        track: f.get("track"),
                        topic: f.get("topic"),
                        title: f.get("title"),
                        source: sourceIsLabelled ? source : labelText(source),
                      });
                      setSource("");
                      setFileLabel("");
                      setLabelled(false);
                      await refresh();
                      view(c);
                    });
                  }}
                >
                  <label>
                    Chapter title
                    <input
                      name="title"
                      maxLength={160}
                      required
                      placeholder="e.g. Bond valuation"
                    />
                  </label>
                  <div className="cols">
                    <label>
                      Exam track
                      <select name="track">
                        {tracks.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Topic
                      <input
                        name="topic"
                        maxLength={100}
                        required
                        placeholder="e.g. Fixed Income"
                      />
                    </label>
                  </div>
                  <label className="upload">
                    <FileUp />
                    <span>{fileLabel || "Choose a chapter file"}</span>
                    <small>PDF, DOCX, TXT or Markdown · up to 12 MB</small>
                    <input
                      type="file"
                      accept=".pdf,.docx,.txt,.md"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f)
                          task(async () => {
                            const { extractFile } = await import("./files");
                            const text = await extractFile(f);
                            if (!text.trim())
                              throw Error("No readable text found.");
                            setSource(text);
                            setLabelled(true);
                            setFileLabel(f.name);
                          });
                      }}
                    />
                  </label>
                  <label>
                    Source text
                    <textarea
                      required
                      rows={8}
                      value={source}
                      maxLength={160000}
                      placeholder="Or paste your reading here"
                      onChange={(e) => {
                        setSource(e.target.value);
                        setFileLabel("");
                      }}
                    />
                  </label>
                  <p>
                    <small>
                      Check extracted formulas and diagrams before saving. Save
                      only material you have permission to use.
                    </small>
                  </p>
                  <button className="primary">Save chapter</button>
                </form>
              )}
            </>
          )}
          {mode === "review" && chapter && (
            <>
              <p className="eyebrow">
                {chapter.track} / {chapter.topic}
              </p>
              <h1>{chapter.title}</h1>
              <details>
                <summary>Read chapter source</summary>
                <pre>{chapter.source}</pre>
              </details>
              {chapter.draft && (
                <Editor
                  key={chapter.id + ":" + chapter.version}
                  initial={chapter.draft}
                  onSave={(guide) => task(() => mutate("save", { guide }))}
                />
              )}
              {
                <details className="panel" open={!chapter.draft}>
                  <summary>
                    {chapter.draft
                      ? "Replace saved draft"
                      : "Study guide options"}
                  </summary>
                  <h2>
                    <Sparkles size={22} /> Generate a chapter guide
                  </h2>
                  <p>
                    Prepare one lesson across the whole reading, including
                    worked examples, formulas and practice questions.
                  </p>
                  {ai && (
                    <button
                      className="primary"
                      onClick={() => task(() => mutate("generate"))}
                    >
                      Generate with AI
                    </button>
                  )}
                  <h3>Quick study</h3>
                  <p>
                    Build an instant draft with selected passages and
                    fill-in-the-blank practice. You can review it or replace it
                    with an AI guide.
                  </p>
                  <button
                    onClick={() =>
                      task(async () => {
                        const { quickGuide } = await import("./quick");
                        await mutate("save", {
                          guide: quickGuide(chapter.source),
                        });
                      })
                    }
                  >
                    Build quick study guide
                  </button>
                  <h3>Use your AI chat</h3>
                  <p>
                    Copy the reading and instructions into your preferred AI
                    chat, then paste its JSON response here.
                  </p>
                  <button
                    onClick={() =>
                      task(async () => {
                        await navigator.clipboard.writeText(
                          instruction(chapter),
                        );
                        setCopied(true);
                      })
                    }
                  >
                    {copied ? "Copied" : "Copy study prompt"}
                  </button>
                  <details>
                    <summary>View prompt</summary>
                    <textarea
                      aria-label="Study prompt"
                      readOnly
                      value={instruction(chapter)}
                      rows={4}
                    />
                  </details>
                  <label>
                    AI response
                    <textarea
                      value={response}
                      onChange={(e) => setResponse(e.target.value)}
                      rows={6}
                    />
                  </label>
                  <button
                    className="primary"
                    onClick={() =>
                      task(() =>
                        mutate("save", { guide: parseResponse(response) }),
                      )
                    }
                  >
                    Import for review
                  </button>
                </details>
              }
              {chapter.draft && (
                <div className="panel">
                  <h2>Student access</h2>
                  <p>
                    Publish your saved edits. Anyone with the student link can
                    study the published version.
                  </p>
                  <button
                    className="primary"
                    onClick={() => task(() => mutate("publish"))}
                  >
                    {chapter.share
                      ? "Publish saved edits"
                      : "Publish reviewed lesson"}
                  </button>
                  {chapter.share && (
                    <>
                      <a className="inline" href={"/lesson/" + chapter.share}>
                        Open student lesson
                      </a>
                      <button
                        onClick={() =>
                          task(async () => {
                            await navigator.clipboard.writeText(
                              location.origin + "/lesson/" + chapter.share,
                            );
                            setNotice("Student link copied.");
                          })
                        }
                      >
                        Copy link
                      </button>{" "}
                      <button onClick={() => task(() => mutate("unpublish"))}>
                        Revoke link
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </fieldset>
        {busy && (
          <div role="status" className="working">
            Working…
          </div>
        )}
      </main>
    </div>
  );
}
