# PDF Redaction App

A small React + Vite app for loading PDFs, extracting dates and person names, and highlighting them on the current page.

## Setup Instructions

1. Install dependencies

```bash
cd pdf-redaction-app
npm install
```

2. Start the development server

```bash
npm run dev
```

3. Open the app in the browser

The terminal will show a local URL such as `http://localhost:5173`.

4. Build for production

```bash
npm run build
```

## How It Works

### PDF loading
- The app uses `pdfjs-dist` to load the selected PDF file in the browser.
- Each page is rendered to an HTML `<canvas>`.
- Text content is extracted from the active page using PDF.js `getTextContent()`.

### Entity extraction
- The extracted page text is normalized and passed through the entity extraction module in `src/utils/entityExtraction.js`.
- Two entity types are detected:
  - `dates`
  - `names`

### Highlight rendering
- The app builds a joined page text representation from PDF text items.
- It finds normalized string matches for each entity on the current page.
- A highlight overlay is drawn using absolute-positioned `<div>` elements over the rendered PDF canvas.

## Entity Extraction Approach

The extraction logic combines both regex matching and lightweight NLP.

### Date patterns matched

The app currently recognizes common date formats such as:

- `12/05/2024`
- `12-05-2024`
- `12.05.2024`
- `2024-05-12`
- `2024/05/12`
- `12 January 2024`
- `3 Jan 2024`
- `January 2024`
- `Jan-2024`
- `June, 2026`

### Name patterns matched

The app extracts person names using `compromise` plus regex fallbacks.

Example name patterns include:

- `John Smith`
- `Smith, John`
- `Smith, John A.`
- `J. Smith`
- `by John Smith`
- `John O'Brien`
- `Mary-Jane Doe`

The extraction module also filters out common false positives such as:

- single-word tokens
- stop words like `the`, `and`, `of`
- uppercase acronyms
- common academic headings like `Abstract`, `References`, `Introduction`

## Example Patterns

```js
// date examples
const p1 = /\b(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\b/g
const p4 = /\b(January|February|...|Dec)\s+(\d{1,2}),?\s+(\d{4})\b/gi

// name examples
const p1 = /\b([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*)\s+([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*(?:\s+[A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*)*)\b/g
const p2 = /\b([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)*),\s+([A-Z][a-z]+(?:[\-'][A-Z][a-z]*)?)\b/g
```

## Screenshot

Add your screenshot or screen recording here once you have one available.

![Screenshot placeholder](./screenshot-placeholder.png)

## Known Limitations

- Highlighting relies on PDF.js text extraction, which may split text into many small items. This can cause highlights to appear a bit taller or wider than the exact visual text.
- The app does not perform OCR. It only works on PDFs with embedded selectable text.
- Name extraction is heuristic and may miss unusual names or return false positives for academic text.
- Date extraction only covers the supported patterns in `src/utils/entityExtraction.js`.
- Highlighting is based on normalized string matching; if the PDF text flow breaks entity text across lines or items in unexpected ways, some matches may be missed.
- The current implementation highlights only the active page and does not support multi-page highlight persistence across the entire document view.

## Project Structure

- `src/components/CentrePanel.jsx` — main PDF viewer, render, extraction, and highlight logic
- `src/utils/entityExtraction.js` — date and name extraction patterns
- `src/utils/colors.js` — highlight colors for names and dates

## Notes

- If you want to add a screenshot manually, replace the placeholder with your own image file and update the markdown link.
- For better extraction coverage, the regex and NLP logic in `src/utils/entityExtraction.js` can be extended with more patterns or custom domain-specific rules.
