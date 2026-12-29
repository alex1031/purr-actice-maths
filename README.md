# Purr-actice maths

## Preview on your computer
In this folder run `python3 -m http.server`, then open http://localhost:8000. Opening `index.html` directly won’t load the data.

## Deploy to GitHub Pages
1. Create a repository on github.com, for example `maths-cats`.
2. Choose **Add file → Upload files** and drag in the *contents* of this folder (`index.html` must be at the top level). Commit.
3. Go to **Settings → Pages**. Under **Build and deployment**, pick **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. Wait a minute or two, then open `https://USERNAME.github.io/maths-cats/`.

The published site is public, including the textbook pages shown in it, so check that you’re allowed to share them.

## Add a chapter
**Option A, with the build script (recommended):**
1. Copy `tools/chapter-3d.txt` and edit it.
   - `@crop name page x y width height` cuts a picture from the PDF. Measure with the page scaled to 920 px wide. Names starting `ex` show as worked examples.
   - `@s Section title`
   - `@q number bookPage helpCrop1,helpCrop2 Shared question wording`
   - `label|question|answer|accepted1;accepted2` (label `-` means no sub-part; accepted `-` means self-check; leave the last field off to accept the answer as written)
   - `{3/4}` is a fraction, `2{3/4}` a mixed number, `[name]` a picture, `\n` a new line.
2. Install Poppler (provides `pdftoppm`), then run `python3 tools/build.py tools/your-chapter.txt your-chapter.pdf`.

**Option B, JSON by hand or from your extraction prompt:** follow `data/template.json`, save as `data/chapter-xx.json`, and add `"chapter-xx"` to `data/index.json`. Tell the extraction prompt to write fractions as `{a/b}` instead of LaTeX.

Set `@hardest last` (`"hardest": "last"`) if Question 1 is the easiest, or `first` if it is the hardest.

Upload the new files in `data/` to GitHub. The PDF itself doesn’t need uploading.
