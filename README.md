# Whiteboard Tutor

Give it a topic, your slides, notes or web links, add your own AI key (Anthropic, OpenAI or Google Gemini), and an AI teacher teaches it to you on a classroom whiteboard: talking you through it while writing, drawing and pointing.

**Live app:** https://mohanmanideep.github.io/whiteboard_teaching/

## Features

- **Learn from anything:** just type a topic, upload PDFs, PowerPoint slides (.pptx), Word (.docx) or text files, paste notes, or add web links. Mix several sources in one course.
- The tutor plans the topics. Pick one to learn, or name your own.
- **A live classroom board:** the teacher explains out loud while the marker writes notes and formulas, draws simple diagrams piece by piece, and then circles, underlines, ticks or points with arrows at what it is talking about. Voice and writing stay in sync.
- Graphs of functions and small labelled sketches (cycles, circuits, shapes, networks...).
- Lessons stream in: the first board starts while the rest are still being written.
- Long PDFs: pick the pages to use (e.g. one chapter); very long files get a cost warning.
- Simple controls: play / pause (or tap the board), previous / next board, captions, speed, and keyboard (space, arrows, R to replay a board).
- **Keeps going when Gemini is busy:** if the chosen Gemini model is overloaded or out of free quota, a backup Gemini model (3.5 Flash-Lite, or Flash-Lite TTS for the voice) answers instead, and the loading screen says so.
- **A natural teacher's voice:** with a Google Gemini key, each board is spoken by a Gemini voice (Sulafat by default; others in Settings), and the writing follows the voice sentence by sentence. Clips are kept on the device, so replaying a board is free. Free Gemini keys allow only a few voice clips a day; after that, or without a Gemini key, the most natural voice your device has for the lesson's language is used.
- Raise your hand at any moment to ask a question (typed or spoken). The teacher answers on a new board, then carries on where it left off.
- Quick-check questions after a board, with graded feedback.
- End-of-topic quiz with key takeaways; finished topics are ticked off.
- Everything is saved in your browser: reload or come back later and continue where you left off.
- Download lesson notes (Markdown) or print / save them as PDF.
- Works with Anthropic (Claude), OpenAI (GPT) or Google (Gemini) keys, with a recommended, best and cheapest model for each, or any model ID.
- Test your key before starting, and see the estimated API cost of your session.

## Privacy

- Runs entirely in the browser. There is no backend.
- Courses and lessons are saved in your browser's IndexedDB, on this device only.
- Your API key is kept in the browser (session storage, or local storage if you tick "remember") and is sent only to that provider's API (`api.anthropic.com`, `api.openai.com` or `generativelanguage.googleapis.com`).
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

- `src/lib/ai.ts` – lesson requests (outline, streamed lessons, questions, grading, quizzes, reading links).
- `src/lib/providers.ts` – OpenAI and Gemini support.
- `src/lib/library.ts` – saved courses (IndexedDB).
- `src/lib/schema.ts` – the lesson format: boards made of beats, each one spoken sentence plus one board action (write, formula, sketch, plot, point, talk).
- `src/lib/board.ts` – lays out a board, timing of each beat, hand-drawn marks.
- `src/components/board/` – the whiteboard: handwriting, diagrams drawn stroke by stroke, graphs, marks and the marker pen.
- `src/components/LessonPlayer.tsx` – plays a lesson: voice, captions, controls, questions.
- `src/lib/speech.ts` – picking a natural voice and speaking each beat.
- `src/lib/voice.ts` – the Gemini voice: one clip per board, where each sentence starts in it, and clips saved on the device.
- `src/lib/expr.ts` – safe maths for graphs.
- `src/lib/material.ts` – reading PDFs, slides, Word and text files, links and topics; PDF page ranges.

## Roadmap

- Use diagrams and images from the PDF on the board.
- Sync saved courses across devices.
