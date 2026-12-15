import { z } from 'zod/v4'

export const MARKER_COLORS = ['black', 'blue', 'red', 'green'] as const

export const BoardItemSchema = z.object({
  kind: z
    .enum(['heading', 'text', 'bullets', 'formula', 'flow', 'compare', 'note', 'plot', 'sketch'])
    .describe(
      'heading: short title. text: a sentence or two. bullets: list in items. ' +
        'formula: one LaTeX expression in text (no $). flow: a chain of steps in items, drawn as boxes joined by arrows. ' +
        'compare: a two-column table; each entry in items is "left | right", the first entry is the header row. ' +
        'note: a highlighted tip or warning. ' +
        'plot: a graph of functions of x; items are plain expressions such as "x^2", "2*sin(x)", "exp(-x)" ' +
        '(operators + - * / ^, functions sin cos tan asin acos atan exp ln log sqrt abs, constants pi e); text is a short caption; set x_range. ' +
        'sketch: a simple labelled line drawing (a diagram, shape, cycle, circuit, tree, number line, cell, force diagram...) as SVG in svg; text is a short caption. ' +
        'Use plot and sketch whenever a picture explains better than words.',
    ),
  text: z.string().describe('Main text. Inline math may use $...$. Empty string for bullets/flow/compare if not needed.'),
  items: z.array(z.string()).describe('Used by bullets, flow and compare. Empty array otherwise.'),
  color: z.enum(MARKER_COLORS).describe('Marker colour. Use colour sparingly to highlight key ideas.'),
  x_range: z.array(z.number()).describe('plot only: [min, max] of x, e.g. [-5, 5]. Empty array otherwise.'),
  svg: z
    .string()
    .describe(
      'sketch only: one <svg viewBox="0 0 400 240"> element using only line, path, circle, ellipse, rect, polygon, polyline, text and g, ' +
        'with stroke="currentColor" or the colours black, blue, red, green, and fill="none" for outlines. Short text labels (font-size 14 to 18). ' +
        'Draw in a hand-drawn whiteboard style, in the order it should be drawn. Empty string otherwise.',
    ),
})

export const StepSchema = z.object({
  title: z.string().describe('Short step title, at most 8 words.'),
  narration: z
    .string()
    .describe('What the tutor says out loud while drawing this step: 2 to 5 friendly, clear sentences.'),
  board: z.array(BoardItemSchema).describe('2 to 6 whiteboard items, in drawing order. Keep text short, like real board notes.'),
  check: z.string().describe('Optional quick question to check understanding. Empty string if none.'),
})

export const OutlineSchema = z.object({
  title: z.string().describe('Title of the material.'),
  summary: z.string().describe('One or two sentences about what the material covers.'),
  topics: z
    .array(
      z.object({
        title: z.string(),
        description: z.string().describe('One sentence on what this topic teaches.'),
      }),
    )
    .describe('3 to 10 topics, in a sensible learning order.'),
})

export const LessonSchema = z.object({
  title: z.string(),
  steps: z.array(StepSchema).describe('5 to 10 steps that build on each other, from basics to the full idea.'),
})

export const AnswerSchema = z.object({
  reply: z.string().describe('The spoken answer: clear, encouraging, 2 to 6 sentences.'),
  board: z
    .array(BoardItemSchema)
    .describe('0 to 5 whiteboard items that illustrate the answer. Empty if a drawing would not help.'),
})

export type BoardItem = z.infer<typeof BoardItemSchema>
export type Step = z.infer<typeof StepSchema>
export type Outline = z.infer<typeof OutlineSchema>
export type Lesson = z.infer<typeof LessonSchema>
export type Answer = z.infer<typeof AnswerSchema>

export const GradeSchema = z.object({
  verdict: z.enum(['correct', 'partly', 'incorrect']),
  feedback: z.string().describe('Spoken feedback on the answer: what was right, what was missing, and the correct idea. 2 to 5 sentences.'),
  board: z.array(BoardItemSchema).describe('0 to 4 whiteboard items that show the correct answer. Empty if not needed.'),
})

export const QuizSchema = z.object({
  questions: z
    .array(
      z.object({
        question: z.string(),
        options: z.array(z.string()).describe('Exactly 4 answer options.'),
        answer: z.number().int().describe('Index (0 to 3) of the correct option.'),
        explanation: z.string().describe('One or two sentences on why that answer is right.'),
      }),
    )
    .describe('4 to 6 multiple-choice questions that test understanding, not just recall.'),
  summary: z.array(z.string()).describe('3 to 6 short key takeaways from the lesson.'),
})

export type Grade = z.infer<typeof GradeSchema>
export type Quiz = z.infer<typeof QuizSchema>
