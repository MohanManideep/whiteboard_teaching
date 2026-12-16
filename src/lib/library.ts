import type { Material } from './material'
import type { Lesson, Outline, Page, Quiz } from './schema'

/** A board of the lesson, or one added while learning. */
export interface LessonPage extends Page {
  /** Set for boards added to answer a learner's question. */
  question?: string
  /** Set for boards that give feedback on the learner's answer to a check question. */
  verdict?: 'correct' | 'partly' | 'incorrect'
}

export interface TopicProgress {
  lesson: Lesson
  pages: LessonPage[]
  /** The board the learner is on. */
  index: number
  qa: { question: string; reply: string }[]
  quiz?: Quiz
  quizScore?: { right: number; total: number }
  done?: boolean
}

/** A saved course: the material, its outline and every lesson taken so far. */
export interface Course {
  id: string
  title: string
  material: Material
  outline: Outline
  topics: Record<string, TopicProgress>
  createdAt: number
  updatedAt: number
}

const DB = 'whiteboard-tutor'
const STORE = 'courses'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = fn(tx.objectStore(STORE))
    tx.oncomplete = () => resolve(req.result as T)
    tx.onerror = () => reject(tx.error)
  })
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

/** Lessons saved by the older step-by-step version can't be played on the board; they are made again when opened. */
function dropOldLessons(course: Course): Course {
  const topics: Record<string, TopicProgress> = {}
  for (const [name, p] of Object.entries(course.topics ?? {})) {
    if (Array.isArray(p?.pages) && Array.isArray(p.lesson?.pages)) topics[name] = p
  }
  return { ...course, topics }
}

export async function listCourses(): Promise<Course[]> {
  try {
    const all = await run<Course[]>('readonly', (s) => s.getAll())
    return all.map(dropOldLessons).sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}

export async function saveCourse(course: Course): Promise<void> {
  try {
    await run('readwrite', (s) => s.put({ ...course, updatedAt: Date.now() }))
  } catch (e) {
    console.warn('Could not save the course', e)
  }
}

export async function deleteCourse(id: string): Promise<void> {
  await run('readwrite', (s) => s.delete(id))
}

const LAST = 'wbt.lastCourse'
export const rememberLastCourse = (id: string | null) =>
  id ? localStorage.setItem(LAST, id) : localStorage.removeItem(LAST)
export const lastCourseId = () => localStorage.getItem(LAST)
