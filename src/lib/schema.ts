import { z } from 'zod/v4'

export const MARKER_COLORS = ['black', 'blue', 'red', 'green'] as const
export const MARKS = ['circle', 'underline', 'arrow', 'highlight', 'tick'] as const
export const ACTIONS = ['title', 'write', 'formula', 'sketch', 'plot', 'point', 'talk'] as const

export type MarkerColor = (typeof MARKER_COLORS)[number]
export type MarkKind = (typeof MARKS)[number]

/** One thing the teacher does on the board while saying one beat's words. */
export const ActionSchema = z.object({
  type: z
    .enum(ACTIONS)
    .describe(
      'title: write the board title. write: write a short note. formula: write one formula. ' +
        'sketch: draw a simple diagram, or add parts to a diagram already on this board. plot: draw a graph of functions. ' +
        'point: point at something already on this board. talk: only speak, the board does not change.',
    ),
  id: z
    .string()
    .describe(
      'A short name for what you put on the board, so you can point at it later, e.g. "t1", "eq1", "d1". ' +
        'For sketch, reuse the id of a diagram already on this board to add more parts to it. Empty for point and talk.',
    ),
  text: z
    .string()
    .describe(
      'title / write: the words written on the board, short like real board notes (at most about 40 characters; inline math as $...$; start with "- " for a list item). ' +
        'formula: one LaTeX expression without $. sketch / plot: a short label or empty. point / talk: empty.',
    ),
  svg: z
    .string()
    .describe(
      'sketch only: an <svg viewBox="0 0 400 300"> holding only the NEW parts drawn in this beat, in drawing order, using the same coordinates as earlier parts of the same diagram. ' +
        'Very simple line drawing: line, path, circle, ellipse, rect, polygon, polyline, text. stroke="black", "blue", "red" or "green", fill="none" for outlines, stroke-width 2 to 3, ' +
        'text labels font-size 16 to 22. For an arrow add marker-end="url(#arrow)" to a line or path. ' +
        'Give an id to each part you will point at, e.g. <circle id="input1" ...>. At most about 8 shapes per beat. Empty otherwise.',
    ),
  exprs: z
    .array(z.string())
    .describe(
      'plot only: 1 to 3 expressions in x such as "x^2", "2*sin(x)", "exp(-x)" (operators + - * / ^; sin cos tan asin acos atan exp ln log sqrt abs; pi, e). Empty otherwise.',
    ),
  x_range: z.array(z.number()).describe('plot only: [min, max] of x, e.g. [-5, 5]. Empty otherwise.'),
  target: z
    .string()
    .describe(
      'point only: the id of something already on this board, or "diagramId.partId" for a part of a diagram that has that id in its SVG. Empty otherwise.',
    ),
  mark: z
    .enum(MARKS)
    .describe('point only: how to point: circle it, underline it, an arrow to it, highlight it, or tick it. Use circle for anything else.'),
  color: z.enum(MARKER_COLORS).describe('Marker colour. Mostly black or blue; red or green to stand out.'),
})

export const BeatSchema = z.object({
  say: z
    .string()
    .describe(
      'What you say out loud while doing this action: one or two short, natural spoken sentences (at most about 30 words). ' +
        'Explain, do not read the board. Say math in words, never LaTeX.',
    ),
  action: ActionSchema,
})

export const PageSchema = z.object({
  title: z.string().describe('Short name of this board, 2 to 6 words.'),
  beats: z.array(BeatSchema).describe('The beats of this board in order, usually 7 to 12. The first beat writes the title.'),
  check: z
    .string()
    .describe('Optional quick multiple-choice question after this board, to check understanding. Empty string if none.'),
  options: z.array(z.string()).describe('The 3 or 4 answer options of the check question. Empty if there is no question.'),
  answer: z.number().int().describe('Index (from 0) of the correct option. 0 if there is no question.'),
  why: z.string().describe('One or two spoken sentences on why that option is right. Empty if there is no question.'),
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
    .describe('6 to 8 multiple-choice questions that test understanding, not just recall.'),
  summary: z.array(z.string()).describe('4 to 8 short key takeaways from the lesson.'),
})

export const LessonSchema = z.object({
  title: z.string(),
  language: z.string().describe('BCP 47 code of the language you teach in, e.g. "en", "de", "hi".'),
  pages: z.array(PageSchema).describe('The boards of the lesson, building on each other.'),
  quiz: QuizSchema.describe('A short quiz for the end of the lesson. Vary which option is correct.'),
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
    .describe('4 to 12 topics, in a sensible learning order.'),
})

export type Action = z.infer<typeof ActionSchema>
export type Beat = z.infer<typeof BeatSchema>
/** Boards saved by earlier versions have no answer options. */
export type Page = Omit<z.infer<typeof PageSchema>, 'options' | 'answer' | 'why'> & { options?: string[]; answer?: number; why?: string }
export type Lesson = Omit<z.infer<typeof LessonSchema>, 'pages' | 'quiz'> & { pages: Page[]; quiz?: Quiz }
export type Outline = z.infer<typeof OutlineSchema>
export type Quiz = z.infer<typeof QuizSchema>
