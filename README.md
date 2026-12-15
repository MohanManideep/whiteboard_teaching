# Whiteboard Tutor

Upload your study material, add your own Anthropic API key, and an AI tutor teaches it to you step by step on an animated whiteboard.

**Live app:** https://mohanmanideep.github.io/whiteboard_teaching/

## Features

- **Learn from anything:** just type a topic, upload PDFs, PowerPoint slides (.pptx), Word (.docx) or text files, paste notes, or add web links. Mix several sources in one course.
- The tutor plans the topics. Pick one to learn, or name your own.
- Lessons stream in: the first steps appear while the rest are still being written.
- Each step is "handwritten" on the whiteboard: headings, notes, formulas (LaTeX), flow diagrams and comparison tables.
- Next, back, replay, "show all", speed, autoplay and keyboard controls (arrows / space, R to replay).
- Read-aloud with a choice of voice; the drawing keeps pace with the voice.
- Ask a question at any step, or answer the quick-check questions and get graded feedback.
- End-of-topic quiz with key takeaways; finished topics are ticked off.
- Everything is saved in your browser: reload or come back later and continue where you left off.
- Download lesson notes (Markdown) or print / save them as PDF.
- Test your key before starting, and see the estimated API cost of your session.

## Privacy

- Runs entirely in the browser. There is no backend.
- Courses and lessons are saved in your browser's IndexedDB, on this device only.
- Your API key is kept in the browser (session storage, or local storage if you tick "remember") and is sent only to `api.anthropic.com`.
- Your material is sent to the Anthropic API to create the lessons. Web links are read by Anthropic's web fetch tool.

## Run locally

Needs [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/MohanManideep/whiteboard_teaching.git
cd whiteboard_teaching
npm install
npm run dev
```

Then open http://localhost:5173.

## Build

```bash
npm run build
```

The static site is written to `dist/` and can be hosted anywhere.

## Deploy

Every push to `main` is deployed to GitHub Pages by `.github/workflows/deploy.yml`.
One-time setup: repo **Settings → Pages → Source: GitHub Actions**.

## Project structure

- `src/lib/ai.ts` – requests to the Anthropic API (outline, lesson, questions).
- `src/lib/schema.ts` – the structured lesson format the tutor returns.
- `src/lib/material.ts` – reading uploaded files.
- `src/components/Whiteboard.tsx`, `BoardItemView.tsx` – the animated whiteboard.
- `src/components/LessonView.tsx` – lesson screen, controls and questions.

## Roadmap

- More AI providers (OpenAI, Gemini).
- Save and resume lessons.
- Use diagrams and images from the PDF on the board.
