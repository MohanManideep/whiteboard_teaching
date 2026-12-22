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
    names: ['neural network', 'neural networks', 'artificial neuron', 'artificial neural network', 'artificial neural networks', 'neuron in ai', 'perceptron', 'deep learning', 'how neural networks learn', 'how neural networks work', 'backpropagation', 'gradient descent'],
    load: () => import('./neural').then((m) => m.default),
  },
  {
    id: 'photosynthesis',
    title: 'Photosynthesis',
    subject: 'Biology',
    summary: 'How a leaf turns light, water and air into food, and why you can breathe because of it.',
    names: ['photosynthesis', 'how plants make food', 'how do plants make food', 'light reactions', 'calvin cycle'],
    load: () => import('./photosynthesis').then((m) => m.default),
  },
  {
    id: 'derivatives',
    title: 'Derivatives',
    subject: 'Maths',
    summary: 'What a derivative really is, and the few rules that find almost all of them.',
    names: ['derivative', 'derivatives', 'differentiation', 'calculus', 'differential calculus', 'rate of change', 'power rule'],
    load: () => import('./derivatives').then((m) => m.default),
  },
  {
    id: 'pythagoras',
    title: 'The Pythagorean theorem',
    subject: 'Maths',
    summary: 'Three squares on a triangle, why they fit together, and what you can do with it.',
    names: ['pythagoras', 'pythagoras theorem', 'pythagorean theorem', 'right triangle', 'right triangles', 'hypotenuse'],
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
    names: ["newton's laws", 'newtons laws', "newton's laws of motion", 'newtons laws of motion', 'laws of motion', "newton's second law", "newton's first law", "newton's third law", 'force and motion', 'inertia'],
    load: () => import('./newton').then((m) => m.default),
  },
  {
    id: 'supply-demand',
    title: 'Supply and demand',
    subject: 'Economics',
    summary: 'Why things cost what they cost, and what happens when the world changes.',
    names: ['supply and demand', 'demand and supply', 'supply & demand', 'market equilibrium', 'equilibrium price', 'how prices work'],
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

/** The ready-made course for a topic someone typed, if there is one. */
export function matchReady(topic: string): ReadyCourse | undefined {
  const plain = topic
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[?!.]+$/, '')
    .trim()
    .replace(/^(?:please\s+)?(?:teach me(?: about)?|explain|tell me about|learn(?: about)?|introduction to|intro to|basics of|what (?:is|are|was|were))\s+/, '')
  const bare = plain.replace(/^(?:the|an?)\s+/, '')
  return READY.find((c) => c.title.toLowerCase() === plain || c.names.includes(plain) || c.names.includes(bare))
}
