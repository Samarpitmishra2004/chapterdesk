import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from docx import Document
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

from app import app
from study import LIMIT, TRACKS, chunks, extract, generate, validate_guide

ROOT = Path(__file__).resolve().parents[1]
GUIDE = (ROOT / "examples/discounting-guide.md").read_text(encoding="utf-8")
NOTES = (ROOT / "examples/discounting.txt").read_text(encoding="utf-8")


def pdf(text=True, encrypted=False):
    writer = PdfWriter()
    page = writer.add_blank_page(300, 300)
    if text:
        stream = DecodedStreamObject()
        stream.set_data(b"BT /F1 12 Tf 20 200 Td (Discount rate) Tj ET")
        font = DictionaryObject({NameObject("/Type"): NameObject("/Font"),
                                 NameObject("/Subtype"): NameObject("/Type1"),
                                 NameObject("/BaseFont"): NameObject("/Helvetica")})
        page[NameObject("/Resources")] = DictionaryObject({NameObject("/Font"): DictionaryObject({NameObject("/F1"):font})})
        page[NameObject("/Contents")] = writer._add_object(stream)
    if encrypted:
        writer.encrypt("test")
    output = io.BytesIO()
    writer.write(output)
    return output.getvalue()


class StudyTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        env = patch.dict(os.environ, CHAPTERDESK_HOME=directory.name)
        env.start()
        self.addCleanup(env.stop)
        self.client = TestClient(app, headers={"x-chapterdesk":"1"})
        self.base = dict(track=TRACKS[0], topic="Quant", title="Discounting")

    def add(self, **kwargs):
        return self.client.post("/api/chapters", data=self.base | kwargs)

    def test_all_levels_persist_and_export(self):
        for track in TRACKS:
            cid = self.add(track=track, notes=NOTES).json()["id"]
            url = f"/api/chapters/{cid}"
            part = self.client.get(url).json()["segments"][0]
            self.assertIn(track, part["prompt"])
            self.assertIn("[¶3]", part["material"])
            for status in (200,409):
                self.assertEqual(self.client.post(url+"/1",data=dict(mode="import",guide=GUIDE)).status_code,status)
            self.assertIn(GUIDE.strip(), TestClient(app).get(url+"/export").text)
        self.assertEqual([r["ready"] for r in self.client.get("/api/chapters").json()["chapters"]],[1]*5)

    def test_file_uploads(self):
        doc = Document()
        doc.add_paragraph("Discounting")
        doc.add_table(rows=1, cols=1).cell(0,0).text = "Rate"
        data = io.BytesIO()
        doc.save(data)
        for filename, body, expected in [("test.docx",data.getvalue(),"[block 2] Rate"),
                                         ("test.pdf",pdf(),"[p. 1] Discount rate"),
                                         ("test.txt",NOTES.encode(),"[¶3]"),
                                         ("test.md",b"Rates","[¶1] Rates")]:
            res = self.client.post("/api/chapters", data=self.base, files={"file":(filename,body)})
            cid = res.json()["id"]
            self.assertIn(expected,self.client.get(f"/api/chapters/{cid}").json()["segments"][0]["material"])

    def test_bad_files(self):
        for filename, body in [("scan.pdf",pdf(False)),("locked.pdf",pdf(encrypted=True)),
                               ("bad.pdf",b"broken"),("bad.docx",b"broken"),("bad.txt",b"\xff"),
                               ("empty.txt",b"   "),("old.doc",b"data")]:
            self.assertEqual(self.client.post("/api/chapters",data=self.base,files={"file":(filename,body)}).status_code,400)
        self.assertEqual(self.client.get("/api/chapters").json()["chapters"],[])

    def test_boundaries(self):
        self.assertEqual(self.add(notes="").status_code,400)
        self.assertEqual(self.add(notes="hi",track="invalid").status_code,400)
        self.assertEqual(self.add(notes="x"*160001).status_code,413)
        self.assertEqual(self.client.post("/api/chapters",data=self.base|dict(notes="hi"),files={"file":("x.txt",b"x")}).status_code,400)
        self.assertEqual(self.client.get("/api/chapters/999").status_code,404)
        self.assertEqual(TestClient(app).post("/api/chapters").status_code,403)

    def test_long_material_and_resume(self):
        blocks = [("p. 1","x"*17000),("p. 2","LAST")]
        parts = chunks(blocks)
        self.assertLessEqual(max(map(len,parts)),LIMIT)
        self.assertEqual(sum(p.count("x") for p in parts),17000)
        self.assertIn("[p. 2] LAST",parts[-1])
        cid = self.add(notes="x"*17000).json()["id"]
        url = f"/api/chapters/{cid}"
        self.assertEqual(self.client.post(url+"/2",data=dict(mode="import",guide=GUIDE)).status_code,200)
        self.assertEqual(self.client.get("/api/chapters").json()["chapters"][0]["ready"],1)
        self.assertIn("Awaiting generation",self.client.get(url+"/export").text)

    def test_incomplete_lesson(self):
        cid = self.add(notes=NOTES).json()["id"]
        url = f"/api/chapters/{cid}/1"
        for bad in ["",GUIDE.split("## Revision checklist")[0],GUIDE.replace("## The big picture","## Intro")]:
            self.assertEqual(self.client.post(url,data=dict(mode="import",guide=bad)).status_code,400)
        self.assertIsNone(self.client.get(f"/api/chapters/{cid}").json()["segments"][0]["guide"])

    def test_model_protocol(self):
        cid = self.add(notes=NOTES).json()["id"]
        url = f"/api/chapters/{cid}/1"
        with patch("study.urlopen",return_value=io.BytesIO(json.dumps({"done_reason":"length"}).encode())):
            self.assertEqual(self.client.post(url,data=dict(mode="ollama")).status_code,400)
        with patch("study.urlopen",return_value=io.BytesIO(json.dumps({"message":{"content":GUIDE}}).encode())) as http:
            self.assertEqual(self.client.post(url,data=dict(mode="ollama")).status_code,200)
            req = http.call_args.args[0]
            self.assertEqual(req.full_url,"http://127.0.0.1:11434/api/chat")
            self.assertIn(NOTES.splitlines()[0],json.loads(req.data)["messages"][0]["content"])
