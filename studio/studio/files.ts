const maximum = 160000;
const limit = (text: string) => {
  if (text.length > maximum)
    throw Error(
      "This reading exceeds 160,000 characters. Upload a smaller chapter.",
    );
  return text;
};
export async function extractFile(file: File) {
  if (file.size > 12e6) throw Error("Choose a chapter under 12 MB.");
  const ext = file.name.toLowerCase().split(".").pop();
  if (ext === "pdf") {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    const doc = await pdfjs.getDocument({
      data: await file.arrayBuffer(),
      isEvalSupported: false,
      useSystemFonts: true,
    }).promise;
    let result = "";
    try {
      for (let page = 1; page <= doc.numPages; page++) {
        const p = await doc.getPage(page);
        const content = await p.getTextContent();
        const text = content.items
          .map((item) =>
            "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "",
          )
          .join("")
          .trim();
        if (!text)
          throw Error(
            "Page " +
              page +
              " has no readable text. Apply OCR or remove blank pages and retry.",
          );
        result = limit(result + "[p. " + page + "] " + text + "\n");
        p.cleanup();
      }
    } finally {
      await doc.destroy();
    }
    return result.trim();
  }
  if (ext === "docx") {
    const { default: JSZip } = await import("jszip");
    const zip = await JSZip.loadAsync(file);
    const entry = zip.file("word/document.xml");
    if (!entry) throw Error("This file is missing its Word document body.");
    const expanded = (
      entry as unknown as { _data: { uncompressedSize: number } }
    )._data.uncompressedSize;
    if (expanded > 8e6)
      throw Error("This Word document is too large. Split it into chapters.");
    const xml = new DOMParser().parseFromString(
      await entry.async("string"),
      "application/xml",
    );
    if (xml.querySelector("parsererror"))
      throw Error("Could not read this Word document.");
    return limit(
      Array.from(xml.getElementsByTagNameNS("*", "p"))
        .map((p, i) => {
          const text = Array.from(p.getElementsByTagNameNS("*", "t"))
            .map((t) => t.textContent)
            .join("");
          return text.trim() ? "[block " + (i + 1) + "] " + text : "";
        })
        .filter(Boolean)
        .join("\n"),
    );
  }
  if (ext === "md" || ext === "txt") return labelText(await file.text());
  throw Error("Choose a PDF, DOCX, TXT or Markdown file.");
}
export function labelText(text: string) {
  return limit(
    text
      .split(/\r?\n/)
      .map((v, i) => (v.trim() ? "[line " + (i + 1) + "] " + v.trim() : ""))
      .filter(Boolean)
      .join("\n"),
  );
}
