# Whiteboard Tutor

Give it a topic, your slides, notes or web links, and a teacher explains it to you on a classroom whiteboard: talking you through it while writing, drawing and pointing. It works without an account, a key or any AI. If you want, you can add your own AI key (Anthropic, OpenAI or Google Gemini) for lessons written by AI.

**Live app:** https://mohanmanideep.github.io/whiteboard_teaching/

## Two teachers

| | Built-in teacher (without a key) | AI teacher (with a key) |
|---|---|---|
| Needs | nothing | your own API key |
| Lessons | short, from what the text says | detailed: reasons, worked examples, common mistakes |
| AI requests | none | one per lesson, which is then kept |
| Teaches from | your files, Wikipedia, ready-made lessons, worked maths | your files and the AI's knowledge |
| Cost | free | paid to the AI provider (Gemini has a free tier) |
| Questions | answered from the lesson, by calculating, or from Wikipedia | answered freely |

- **Ready-made lessons:** 16 subjects, from fractions, atoms and electric circuits to volcanoes, black holes, the human heart, machine learning and World War II. Each has worked examples, common mistakes and "Go deeper" boards with more detail. They work offline and never use AI, even when a key is saved.
- **Maths:** type `2x + 3 = 7`, `x^2 - 5x + 6 = 0`, `derivative of x^2 sin(x)`, `integral of x^2`, `plot x^2 - 4`, `2x + 3 > 7`, `2x + y = 7, x - y = 2` or `1/2 + 1/3` and it is worked out step by step, with exact fractions. Beginners get the idea behind it first.
- **If the AI fails** (busy, out of quota, no internet), the built-in teacher steps in. You can also cancel, or hand the work to the built-in teacher yourself.
- Quick checks, feedback and quizzes never need an extra AI request.

The built-in teacher picks out and explains what your material says. It does not invent explanations, so for a topic that needs re-explaining in other words, the AI teacher is better.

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
- Quick multiple-choice checks after a board, with feedback.
- End-of-topic quiz with key takeaways; finished topics are ticked off.
- **Works offline** once opened: ready-made lessons, maths, your own files and saved lessons.
- Everything is saved in your browser: reload or come back later and continue where you left off.
- **Backup:** save all your courses to a file and restore them on another device. Your AI key is never in the file.
- Download lesson notes (Markdown) or print / save them as PDF.
- Works with Anthropic (Claude), OpenAI (GPT) or Google (Gemini) keys, with a recommended, best and cheapest model for each, or any model ID.
- Test your key before starting, and see the estimated API cost of your session.

## Privacy

- Runs entirely in the browser. There is no backend.
- Courses and lessons are saved in your browser's IndexedDB, on this device only.
- Your API key is kept in the browser (session storage, or local storage if you tick "remember") and is sent only to that provider's API (`api.anthropic.com`, `api.openai.com` or `generativelanguage.googleapis.com`).
- With the built-in teacher your files never leave your device. Topics you type and questions the lesson cannot answer are looked up on Wikipedia; links are opened from your browser.
- With the AI teacher, your material is sent to the AI provider you chose.
- With a Gemini key and the natural voice, the words of each board are sent to Google to be spoken. Pick a device voice in Settings to avoid that.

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

## Test

```bash
npm test
```

## Deploy

Every push to `main` is deployed to GitHub Pages by `.github/workflows/deploy.yml`.
One-time setup: repo **Settings → Pages → Source: GitHub Actions**.

## Project structure

- `src/lib/teacher/` – the built-in teacher:
  - `tutor.ts` – plans courses, writes lessons, answers questions.
  - `doc.ts`, `text.ts` – headings, sentences and key terms of a text.
  - `lesson.ts`, `sketch.ts` – picks the points worth teaching and turns them into boards, drawings and questions.
  - `solver.ts`, `equations.ts`, `maths.ts`, `warmup.ts` – worked maths. `answer.ts` – finds answers in the material.
  - `wiki.ts`, `html.ts`, `pdf.ts` – read Wikipedia, web pages and PDFs.
- `src/ready/` – ready-made lessons, written by hand.
- `src/lib/ai.ts` – AI requests (outline, streamed lessons, questions, reading links).
- `src/lib/providers.ts` – OpenAI and Gemini support.
- `src/lib/library.ts` – saved courses (IndexedDB). `backup.ts` – saving them to a file.
- `src/lib/back.ts` – the Back button goes up one screen inside the app.
- `src/lib/schema.ts` – the lesson format: boards made of beats, each one spoken sentence plus one board action (write, formula, sketch, plot, point, talk).
- `src/lib/board.ts` – lays out a board, timing of each beat, hand-drawn marks.
- `src/components/board/` – the whiteboard: handwriting, diagrams drawn stroke by stroke, graphs, marks and the marker pen.
- `src/components/LessonPlayer.tsx` – plays a lesson: voice, captions, controls, questions.
- `src/lib/speech.ts` – picking a natural voice and speaking each beat.
- `src/lib/voice.ts` – the Gemini voice: one clip per board, where each sentence starts in it, and clips saved on the device.
- `src/lib/expr.ts`, `algebra.ts`, `calculus.ts` – safe maths for graphs and the solver.
- `src/lib/material.ts` – reading PDFs, slides, Word and text files, links and topics; PDF page ranges.

## Roadmap

- Use diagrams and images from the PDF on the board.
- Sync saved courses across devices.
