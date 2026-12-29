#!/usr/bin/env python3
"""Usage: python3 tools/build.py tools/chapter-3d.txt chapter.pdf   (needs poppler's pdftoppm)"""
import sys, json, re, subprocess, pathlib
src, pdf = sys.argv[1:3]
data = pathlib.Path(__file__).resolve().parent.parent / "data"
(data / "img").mkdir(parents=True, exist_ok=True)
ch = {"sections": []}; crops = []
plain = lambda s: " ".join(s.replace("{", " ").replace("}", " ").split())
for line in open(src, encoding="utf-8").read().splitlines():
    if not line.strip(): continue
    key, _, rest = line.partition(" ")
    if key == "@id": ch["chapterId"] = rest
    elif key == "@title": ch["chapterTitle"] = rest
    elif key == "@hardest": ch["hardest"] = rest
    elif key == "@crop": crops.append(rest.split())
    elif key == "@s": ch["sections"].append({"sectionId": f"sec-{len(ch['sections'])+1}", "sectionTitle": rest, "questions": []})
    elif key == "@q": num, page, helps, stem = rest.split(" ", 3)
    else:
        part, text, ans, *acc = line.split("|")
        acc = acc[0] if acc else plain(ans)
        h = helps.split(",")
        tags = lambda ex: "".join(f"[{x}]" for x in h if x.startswith("ex") == ex) or None
        ch["sections"][-1]["questions"].append({
            "number": int(num), "part": "" if part == "-" else part,
            "question": text if stem == "Challenge" else stem + "\n" + text,
            "answer": ans or None, "accept": None if acc in ("-", "") else acc.split(";"),
            "helpExplanation": tags(False), "workedExample": tags(True), "sourcePage": int(page)})
        q = ch["sections"][-1]["questions"][-1]
        q["question"] = q["question"].replace("\\n", "\n")
        if q["answer"]: q["answer"] = q["answer"].replace("\\n", "\n")
cid = ch["chapterId"]
for name, page, *box in crops:
    x, y, w, h = (str(int(v) * 2) for v in box)
    subprocess.run(["pdftoppm", "-f", page, "-l", page, "-scale-to-x", "1840", "-scale-to-y", "-1", "-x", x, "-y", y,
                    "-W", w, "-H", h, "-jpeg", "-singlefile", pdf, str(data / "img" / f"{cid}-{name}")], check=True)
(data / f"{cid}.json").write_text(json.dumps(ch, ensure_ascii=False, indent=1), encoding="utf-8")
index = data / "index.json"
ids = json.loads(index.read_text()) if index.exists() else []
index.write_text(json.dumps(sorted(set(ids + [cid]))))
print("Built", cid, sum(len(s["questions"]) for s in ch["sections"]), "cards")
