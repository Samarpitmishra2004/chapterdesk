"""Run with python app.py. Data lives outside the checkout."""
from contextlib import contextmanager
import os
from pathlib import Path
import sqlite3

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from starlette.concurrency import run_in_threadpool
import uvicorn

from study import TRACKS, MAX_CHARS, chunks, extract, generate, prompt, validate_guide

WEB = Path(__file__).parent / "web"
app = FastAPI(docs_url=None, redoc_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"])
app.mount("/assets", StaticFiles(directory=WEB), name="assets")


@contextmanager
def database():
    directory = Path(os.getenv("CHAPTERDESK_HOME", str(Path.home() / ".chapterdesk")))
    directory.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(directory / "chapters.sqlite", timeout=15)
    db.row_factory = sqlite3.Row
    try:
        with db:
            db.execute("""CREATE TABLE IF NOT EXISTS chapter (
                id INTEGER PRIMARY KEY, track TEXT, topic TEXT, title TEXT, source TEXT)""")
            db.execute("""CREATE TABLE IF NOT EXISTS segment (
                chapter_id INTEGER, n INTEGER, material TEXT, guide TEXT,
                PRIMARY KEY(chapter_id,n))""")
            yield db
    finally:
        db.close()


@app.middleware("http")
async def local_writes(request: Request, call_next):
    if request.method == "POST" and request.headers.get("x-chapterdesk") != "1":
        return PlainTextResponse("Use the local app to submit.", status_code=403)
    return await call_next(request)


@app.get("/")
def home():
    return FileResponse(WEB / "index.html")


@app.get("/api/chapters")
def library():
    with database() as db:
        return {"tracks": TRACKS, "chapters": [dict(r) for r in db.execute("""
            SELECT c.*, count(s.n) AS parts, count(s.guide) AS ready FROM chapter c
            JOIN segment s ON s.chapter_id=c.id GROUP BY c.id ORDER BY c.id DESC""")]}


@app.post("/api/chapters")
async def create(track: str = Form(), topic: str = Form(), title: str = Form(),
                 notes: str = Form(""), file: UploadFile | None = File(None)):
    if track not in TRACKS or not all(0 < len(s.strip()) <= 180 for s in (topic, title)):
        raise HTTPException(400, "Choose an exam and enter a topic and chapter title (1–180 characters).")
    filename = file.filename if file else ""
    if bool(filename) == bool(notes.strip()):
        raise HTTPException(400, "Upload one chapter file or paste its text.")
    if filename:
        data = await file.read(12_000_001)
        if len(data) > 12_000_000:
            raise HTTPException(413, "File exceeds 12 MB.")
        try:
            blocks = await run_in_threadpool(extract, filename, data)
        except (ValueError, UnicodeError) as error:
            raise HTTPException(400, str(error)) from error
        except Exception as error:
            raise HTTPException(400, "Could not read this document. Check the format and re-export it.") from error
    else:
        blocks = extract("notes.txt", notes.encode())
    if not blocks or not any(v.strip() for _, v in blocks):
        raise HTTPException(400, "No readable text found.")
    if sum(len(v) + len(k) + 4 for k, v in blocks) > MAX_CHARS:
        raise HTTPException(413, "Chapter exceeds 160,000 extracted characters. Divide it into smaller chapters.")
    with database() as db:
        cid = db.execute("INSERT INTO chapter(track,topic,title,source) VALUES (?,?,?,?)",
                         (track, topic.strip(), title.strip(), filename or "Pasted notes")).lastrowid
        db.executemany("INSERT INTO segment(chapter_id,n,material) VALUES (?,?,?)",
                       ((cid, i, text) for i, text in enumerate(chunks(blocks), 1)))
    return {"id": cid}


@app.get("/api/chapters/{cid}")
def chapter(cid: int):
    with database() as db:
        row = db.execute("SELECT * FROM chapter WHERE id=?", (cid,)).fetchone()
        if not row:
            raise HTTPException(404, "Chapter not found.")
        parts = [dict(r) for r in db.execute("SELECT n, material, guide FROM segment WHERE chapter_id=? ORDER BY n", (cid,))]
    for part in parts:
        part["prompt"] = prompt(row["track"], row["topic"], row["title"], part["material"], part["n"], len(parts))
    return dict(row) | {"segments": parts}


@app.post("/api/chapters/{cid}/{n}")
def save(cid: int, n: int, mode: str = Form(), guide: str = Form(""), model: str = Form("qwen2.5:7b")):
    parts = chapter(cid)["segments"]
    if not 1 <= n <= len(parts):
        raise HTTPException(404, "Segment not found.")
    if parts[n-1]["guide"]:
        raise HTTPException(409, "This lesson is already saved. Reopen the chapter.")
    try:
        if mode == "ollama":
            guide = generate(parts[n-1]["prompt"], model.strip())
        elif mode == "import" and len(guide) <= 200000:
            guide = validate_guide(guide)
        else:
            raise ValueError("Invalid generation mode or guide exceeds 200,000 characters.")
    except ValueError as error:
        raise HTTPException(400, str(error)) from error
    with database() as db:
        updated = db.execute("UPDATE segment SET guide=? WHERE chapter_id=? AND n=? AND guide IS NULL", (guide, cid, n))
        if not updated.rowcount:
            raise HTTPException(409, "Another request saved this lesson. Reopen the chapter.")
    return {"saved": True}


@app.get("/api/chapters/{cid}/export")
def export(cid: int):
    data = chapter(cid)
    sections = [f"# {data['title']}", f"{data['track']} · {data['topic']}\n\nSource: {data['source']}"]
    for p in data["segments"]:
        sections.extend([f"# Segment {p['n']}", p["guide"] or "_Awaiting generation._"])
    return PlainTextResponse("\n\n".join(sections), headers={"Content-Disposition": f'attachment; filename="chapter-{cid}.md"'})


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8765)
