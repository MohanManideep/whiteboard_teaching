import { keyStems, stem } from '../lib/teacher/text'
import type { ReadyTopic } from './kit'

/** Lessons written by hand. They need no key, no AI and no internet. */
export interface ReadyCourse {
  id: string
  title: string
  subject: string
  summary: string
  /** Other names people type for it, in lower case. */
  names: string[]
  load: () => Promise<ReadyTopic[]>
}

export const READY: ReadyCourse[] = [
  {
    id: 'neural-networks',
    title: 'How neural networks learn',
    subject: 'Computing',
    summary: 'From one artificial neuron to a network that learns from its own mistakes.',
    names: ['neural net', 'neural network', 'neural networks', 'artificial neuron', 'artificial neural network', 'artificial neural networks', 'neuron in ai', 'perceptron', 'deep learning', 'how neural networks learn', 'how neural networks work', 'backpropagation', 'gradient descent'],
    load: () => import('./neural').then((m) => m.default),
  },
  {
    id: 'photosynthesis',
    title: 'Photosynthesis',
    subject: 'Biology',
    summary: 'How a leaf turns light, water and air into food, and why you can breathe because of it.',
    names: ['photosynthesis', 'how plants make food', 'how do plants make food', 'light reactions', 'chlorophyll', 'calvin cycle'],
    load: () => import('./photosynthesis').then((m) => m.default),
  },
  {
    id: 'derivatives',
    title: 'Derivatives',
    subject: 'Maths',
    summary: 'What a derivative really is, and the few rules that find almost all of them.',
    names: ['derivative', 'derivatives', 'differentiation', 'calculus', 'differential calculus', 'chain rule', 'derivative rules', 'rate of change', 'power rule'],
    load: () => import('./derivatives').then((m) => m.default),
  },
  {
    id: 'pythagoras',
    title: 'The Pythagorean theorem',
    subject: 'Maths',
    summary: 'Three squares on a triangle, why they fit together, and what you can do with it.',
    names: ['pythagoras', 'pythagorean', 'pythagoras theorem', 'pythagorean theorem', 'right triangle', 'right triangles', 'hypotenuse'],
    load: () => import('./pythagoras').then((m) => m.default),
  },
  {
    id: 'bayes',
    title: "Bayes' theorem",
    subject: 'Maths',
    summary: 'How to change your mind by the right amount when new evidence comes in.',
    names: ['bayes', 'bayes theorem', "bayes' theorem", "bayes's theorem", 'bayes rule', "bayes' rule", 'conditional probability', 'base rate fallacy'],
    load: () => import('./bayes').then((m) => m.default),
  },
  {
    id: 'newton',
    title: "Newton's laws of motion",
    subject: 'Physics',
    summary: 'Three short rules behind every push, pull, crash and rocket launch.',
    names: ['newton', 'force', 'forces', 'friction', "newton's laws", 'newtons laws', "newton's laws of motion", 'newtons laws of motion', 'laws of motion', "newton's second law", "newton's first law", "newton's third law", 'force and motion', 'inertia'],
    load: () => import('./newton').then((m) => m.default),
  },
  {
    id: 'supply-demand',
    title: 'Supply and demand',
    subject: 'Economics',
    summary: 'Why things cost what they cost, and what happens when the world changes.',
    names: ['supply and demand', 'supply demand', 'demand', 'demand and supply', 'supply & demand', 'market equilibrium', 'equilibrium price', 'how prices work'],
    load: () => import('./supply').then((m) => m.default),
  },
  {
    id: 'french-revolution',
    title: 'The French Revolution',
    subject: 'History',
    summary: 'How an empty treasury and expensive bread brought down a king.',
    names: ['french revolution', 'the french revolution', 'storming of the bastille', 'reign of terror'],
    load: () => import('./french').then((m) => m.default),
  },
]

export const readyCourse = (id: string | undefined) => READY.find((c) => c.id === id)

/** Words that change nothing about which course is meant. */
const FILLER = new Set(
  (
    'please teach me us about explain tell learn learning show give introduction intro to basics basic of what is are was were the a an how does do did work works working why when who where in on for and with simple simply easy ' +
    'example examples process causes cause rules rule laws law theorem theory class grade year chapter lesson topic course unit exam notes summary overview explained definition meaning kids beginners beginner plants plant humans human history timeline facts mean means can you i want understand help my homework school'
  ).split(' '),
)
const wordsOf = (s: string) => s.toLowerCase().replace(/[’`]/g, "'").replace(/'s?\b/g, '').match(/[\p{L}\p{N}&]+/gu) ?? []

/** One slip of the finger in a word of six letters or more is forgiven, two in a long word. */
function alike(a: string, b: string): boolean {
  if (a === b) return true
  const slips = Math.min(a.length, b.length) >= 10 ? 2 : Math.min(a.length, b.length) >= 6 ? 1 : 0
  if (!slips || Math.abs(a.length - b.length) > slips || a[0] !== b[0]) return false
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length] <= slips
}

/** The ready-made course for a topic someone typed, if there is one. */
export function matchReady(topic: string): ReadyCourse | undefined {
  const typed = wordsOf(topic)
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((w, i) => w === b[i])
  const exact = READY.find((c) => [c.title, ...c.names].some((n) => same(wordsOf(n), typed)))
  if (exact) return exact
  const key = typed.map((w) => stem(w))
  const matters = key.filter((_, i) => !FILLER.has(typed[i]) && !/^\d+(?:st|nd|rd|th)?$/.test(typed[i]))
  if (!matters.length) return undefined
  // Everything that matters in the topic must be in the name, and the name must be in the topic.
  return READY.find((c) =>
    [c.title, ...c.names].some((n) => {
      const name = wordsOf(n)
      const need = name.filter((w) => !FILLER.has(w)).map((w) => stem(w))
      return need.length > 0 && need.every((w) => key.some((k) => alike(k, w))) && matters.every((k) => need.some((w) => alike(k, w)))
    }),
  )
}

/** The lesson of a course that fits a topic best; the first one when none stands out. */
export function pickTopic(topics: ReadyTopic[], topic: string): ReadyTopic {
  const wanted = keyStems(topic)
  const score = (t: ReadyTopic) => {
    const title = new Set(keyStems(t.title))
    const text = new Set(keyStems(`${t.description} ${t.lesson.pages.map((p) => p.title).join(' ')}`))
    return wanted.reduce((n, w) => n + (title.has(w) ? 2 : text.has(w) ? 1 : 0), 0)
  }
  return topics.reduce((best, t) => (score(t) > score(best) ? t : best), topics[0])
}
