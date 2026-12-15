# Whiteboard Tutor

Upload your study material, add your own Anthropic API key, and an AI tutor teaches it to you step by step on an animated whiteboard.

**Live app:** https://mohanmanideep.github.io/whiteboard_teaching/

## Features

- Upload a PDF or text file, or paste notes.
- The tutor splits the material into topics. Pick one to learn.
- Each step is "handwritten" on the whiteboard: headings, notes, formulas (LaTeX), flow diagrams and comparison tables.
- Next, back, replay, "show all", and drawing speed controls. Arrow keys move between steps.
- Ask a question at any step. The answer is drawn as a new step.
- Optional read-aloud using your browser's built-in voices.
- Choose the learner level and the model (Opus, Sonnet or Haiku).

## Privacy

- Runs entirely in the browser. There is no backend.
- Your API key is kept in the browser (session storage, or local storage if you tick "remember") and is sent only to `api.anthropic.com`.
- Your material is sent to the Anthropic API to create the lessons.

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
