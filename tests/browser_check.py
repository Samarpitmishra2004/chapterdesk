"""Run directly after installing test dependencies and Playwright Chromium."""
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
from contextlib import contextmanager
from urllib.request import urlopen

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


@contextmanager
def server(home, port):
    proc = subprocess.Popen([sys.executable, "-m", "uvicorn", "app:app", "--port", str(port)],
                            cwd=ROOT, env=os.environ | {"CHAPTERDESK_HOME":home})
    url = f"http://127.0.0.1:{port}"
    try:
        for _ in range(100):
            try:
                with urlopen(url, timeout=1):
                    break
            except OSError:
                time.sleep(.1)
        else:
            raise RuntimeError("Server failed to start")
        yield url
    finally:
        proc.terminate()
        proc.wait(timeout=10)


with tempfile.TemporaryDirectory() as home, sync_playwright() as p:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1",0))
        port = sock.getsockname()[1]
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page()
    errors = []
    page.on("pageerror",lambda err: errors.append(str(err)))
    with server(home,port) as url:
        page.goto(url)
        page.get_by_label("Topic",exact=True).fill("Quantitative Methods")
        page.get_by_label("Chapter title").fill("Discounting")
        page.get_by_label("Chapter file").set_input_files(ROOT/"examples/discounting.txt")
        page.get_by_role("button",name="Prepare chapter").click()
        page.get_by_text("Use my existing AI chat").click()
        assert "[¶3]" in page.get_by_label("Study prompt").input_value()
        page.get_by_label("AI response").fill("incomplete")
        page.get_by_role("button",name="Save response").click()
        expect(page.get_by_role("status")).to_contain_text("eight exact")
        guide = (ROOT/"examples/discounting-guide.md").read_text(encoding="utf-8")
        page.get_by_label("AI response").fill(guide)
        page.get_by_role("button",name="Save response").click()
        expect(page.get_by_role("heading",name="Practice questions")).to_be_visible()
        page.get_by_text("Reveal answers and reasoning").click()
        expect(page.get_by_text("3. Use 10%.",exact=False)).to_be_visible()
        with page.expect_download() as event:
            page.get_by_text("Export Markdown").click()
        assert "₹5,000" in Path(event.value.path()).read_text(encoding="utf-8")
    with server(home,port) as url:
        page.set_viewport_size({"width":390,"height":844})
        page.goto(url)
        page.get_by_label("Browse by level").select_option("FRM Part II")
        expect(page.get_by_text("No chapters here yet.")).to_be_visible()
        page.get_by_label("Browse by level").select_option("CFA Level I")
        page.get_by_role("button",name="Discounting").click()
        expect(page.get_by_role("heading",name="Revision checklist")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
print("PASS: upload, validation, save, reveal, export, process restart, level filter, mobile layout.")
