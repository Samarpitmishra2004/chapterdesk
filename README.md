# Chapterdesk

[Open Chapterdesk Studio](https://chapterdesk-studio.surprisingdonkey8.chatgpt.site) to study in a browser. For the hosted edition's code, local setup and pilot limits, see [Studio](./studio/README.md).

## Desktop edition

A local study library for CFA Levels I–III and FRM Parts I–II. Import a chapter, review the extracted reading and turn it into a consistent, source-labelled lesson. Browse by exam level and topic, hide solutions while you practice, and export a chapter to Markdown.

## Run locally

Install Python 3.11 or newer. Download and extract this project or clone its repository. Open a terminal in the folder containing app.py.

**Windows PowerShell**

```powershell
py -3 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe app.py
```

**macOS / Linux**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

Open http://127.0.0.1:8765 in a browser. Keep the terminal open while studying. Press Ctrl+C to stop. On your next visit, run just the last command. If the port is busy, run the same environment's Python with `-m uvicorn app:app --host 127.0.0.1 --port 8766` and open port 8766 instead.

## Generate your first chapter

1. Choose an exam level. Enter a topic and chapter title. Upload one PDF, DOCX, UTF-8 TXT or Markdown file, or paste the text. Select **Prepare chapter**.
2. Open **Review extracted source**, especially for formulas, tables and scanned material. The reader labels PDF pages, DOCX body paragraphs/tables, or plain-text lines. Images, equation objects, charts, headers and footnotes can require manual transcription. For scans, apply OCR before uploading. To correct the source, prepare a new chapter with corrected text.
3. Choose one of the following generation methods. Both use the same eight-section prompt. No API key is required.

   - **Automatic, local generation.** Install [Ollama](https://ollama.com/download) on the same computer, start the Ollama application and run `ollama pull qwen2.5:7b` once. Select **Generate locally**. The first download is several GB. Speed and memory requirements depend on the model and hardware. You can enter another installed instruction-following model name. If a model repeatedly misses the format, use the chat method.
   - **Use your existing AI chat.** Expand **Use my existing AI chat**, copy the prompt, paste it into ChatGPT or another assistant, then paste the complete response and select **Save response**. Include the eight requested Markdown headings. The prompt contains the chapter segment, so copying it into an external service shares that text with that service.
4. For long chapters, **Generate all pending segments** runs the local model on each remaining segment in sequence. Alternatively, change **Chapter segment** and repeat generation for each pending segment. Completed segments stay saved if a later request fails. **Export Markdown** downloads all segments in order and marks any pending ones.

### Try the included example

Choose CFA Level I, enter Quantitative Methods and Discounting, and upload `examples/discounting.txt`. Generate a fresh lesson, or paste `examples/discounting-guide.md` into the chat import field to explore the finished reading experience immediately.

## Lesson format

1. The big picture
2. What to focus on
3. Concepts in plain English
4. Formulas and interpretation
5. Worked examples and illustrations
6. Practice questions
7. Answers and reasoning (collapsed in the reader)
8. Revision checklist

The prompt asks the model to explain prerequisites and assumptions, rank priorities from the provided reading, create original examples, and cite source locations. The app validates section structure. Check calculations, citations and coverage against the source and the learning outcomes for your exam year. The app does not embed an official curriculum or infer official exam weightings.

## Data and limits

The server listens on the local loopback interface. Extracted text and guides are stored in SQLite at `~/.chapterdesk/chapters.sqlite` (Windows: `%USERPROFILE%\.chapterdesk\chapters.sqlite`). Set `CHAPTERDESK_HOME` before starting to choose a different folder. Stop the app and copy that folder to back up or restore your library. Users on different computers maintain independent libraries. Keep your personal database and textbooks out of source control.

Each upload accepts up to 12 MB and 160,000 extracted characters including source labels. Long chapters split into labelled segments of approximately 8,000 characters. The model sees one segment at a time. You can divide larger books by chapter before importing them. The default 7B model may need several minutes on CPU. If generation fails, the original segment stays available to retry. Saved lessons can be exported and edited as Markdown.

## Tests

Install `requirements-test.txt` into the environment above. From the project root, use that environment's Python for each command:

```sh
python -m unittest discover -s tests -v
python -m playwright install chromium
python tests/browser_check.py
```

The integration tests exercise actual document parsers, all five exam tracks, database writes, validation, multi-segment resume and export. Model transport is mocked for repeatability. The browser smoke test starts real local servers, uploads the sample, saves and downloads the guide, restarts the server and reopens the lesson in a mobile viewport. Set CHROMIUM_PATH to use an existing Chromium executable.

For a live model check, use the included discounting chapter, select Generate locally and compare its result with the example: ₹12,100 due in two years at 10% should discount to ₹10,000.
