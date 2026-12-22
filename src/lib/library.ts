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
  /** Who wrote it: by hand, by the built-in teacher, or by AI. Missing on lessons saved by earlier versions (AI). */
  by?: 'ready' | 'builtin' | 'ai'
  /** When this version of the lesson was written. */
  written?: number
  /** Boards with more detail that the learner can still ask for. */
  more?: Page[]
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
  /** Set for the ready-made courses. */
  readyId?: string
  createdAt: number
  updatedAt: number
}

const DB = 'whiteboard-tutor'
const STORE = 'courses'
/** Uploaded files can be many megabytes, so they are kept apart and not rewritten with every board. */
const MATERIALS = 'materials'

/** The material without its contents, enough to list a course. */
export const light = (m: Material): Material => ({
  sources: m.sources.map((s) => (s.kind === 'pdf' ? { ...s, data: '', text: undefined } : s.kind === 'text' ? { ...s, data: '' } : s)),
})

let opening: Promise<IDBDatabase> | null = null
function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 2)
    req.onupgradeneeded = (e) => {
      const db = req.result
      if (e.oldVersion < 1) db.createObjectStore(STORE, { keyPath: 'id' })
      const materials = db.createObjectStore(MATERIALS, { keyPath: 'id' })
      if (e.oldVersion !== 1 || !req.transaction) return
      // Version 1 kept the files inside the course.
      const walk = req.transaction.objectStore(STORE).openCursor()
      walk.onsuccess = () => {
        const cursor = walk.result
        if (!cursor) return
        const course = cursor.value as Course
        if (course.material) {
          materials.put({ id: course.id, material: course.material })
          cursor.update({ ...course, material: light(course.material) })
        }
        cursor.continue()
      }
    }
    req.onsuccess = () => {
      const db = req.result
      // Another tab with a newer version of the app may need to upgrade.
      db.onversionchange = () => {
        db.close()
        opening = null
      }
      resolve(db)
    }
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(new Error('Close other tabs of this app and reload.'))
  }).catch((e) => {
    opening = null
    throw e
  })
  return opening
}

async function run<T>(stores: string[], mode: IDBTransactionMode, fn: (tx: IDBTransaction) => IDBRequest | void): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode)
    const req = fn(tx)
    tx.oncomplete = () => resolve(req?.result as T)
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

/** What the outline says about a topic the learner added. */
export const OWN_TOPIC = 'Added by you.'

/** Lessons saved by the older step-by-step version can't be played on the board; they are made again when opened. */
function dropOldLessons(course: Course): Course {
  const topics: Record<string, TopicProgress> = {}
  for (const [name, p] of Object.entries(course.topics ?? {})) {
    if (Array.isArray(p?.pages) && Array.isArray(p.lesson?.pages)) topics[name] = p
  }
  // Topics the learner named belong in the list as well; earlier versions left them out.
  const known = new Set(course.outline.topics.map((t) => t.title))
  const own = Object.keys(topics).filter((name) => !known.has(name))
  const outline = own.length ? { ...course.outline, topics: [...course.outline.topics, ...own.map((title) => ({ title, description: OWN_TOPIC }))] } : course.outline
  return { ...course, topics, outline }
}

/** Every saved course, without the contents of its material (see loadCourse). */
export async function listCourses(): Promise<Course[]> {
  try {
    const all = await run<Course[]>([STORE], 'readonly', (tx) => tx.objectStore(STORE).getAll())
    return all.map(dropOldLessons).sort((a, b) => b.updatedAt - a.updatedAt)
  } catch {
    return []
  }
}

/** The material each course was last saved with, so unchanged files are not written again. */
const saved = new Map<string, Material>()

/** A course with its material. */
export async function loadCourse(id: string): Promise<Course | null> {
  const course = await run<Course | undefined>([STORE], 'readonly', (tx) => tx.objectStore(STORE).get(id))
  if (!course) return null
  const kept = await run<{ material: Material } | undefined>([MATERIALS], 'readonly', (tx) => tx.objectStore(MATERIALS).get(id))
  const material = kept?.material ?? course.material
  saved.set(id, material)
  return { ...dropOldLessons(course), material }
}

/** Changes are written one after the other, so a late one never overwrites a newer one. */
let last: Promise<unknown> = Promise.resolve()
function inTurn<T>(task: () => Promise<T>): Promise<T> {
  const next = last.then(task, task)
  last = next.catch(() => {})
  return next
}

/** Resolves false when the browser would not store it (for example because it is full). */
export const saveCourse = (course: Course, at?: number): Promise<boolean> => inTurn(() => write(course, at))

async function write(course: Course, at = Date.now()): Promise<boolean> {
  try {
    await run([STORE, MATERIALS], 'readwrite', (tx) => {
      if (saved.get(course.id) !== course.material) tx.objectStore(MATERIALS).put({ id: course.id, material: course.material })
      return tx.objectStore(STORE).put({ ...course, material: light(course.material), updatedAt: at })
    })
    saved.set(course.id, course.material)
    return true
  } catch (e) {
    console.warn('Could not save the course', e)
    return false
  }
}

/** Changes a course that is not open, for example when its lesson arrives after the learner has moved on. */
export const changeCourse = (id: string, change: (c: Course) => Course): Promise<Course | null> =>
  inTurn(async () => {
    const course = await loadCourse(id)
    if (!course) return null
    const next = change(course)
    await write(next)
    return next
  })

export const deleteCourse = (id: string): Promise<void> =>
  inTurn(async () => {
    saved.delete(id)
    await run([STORE, MATERIALS], 'readwrite', (tx) => {
      tx.objectStore(MATERIALS).delete(id)
      return tx.objectStore(STORE).delete(id)
    })
  })

const LAST = 'wbt.lastCourse'
export const rememberLastCourse = (id: string | null) =>
  id ? localStorage.setItem(LAST, id) : localStorage.removeItem(LAST)
export const lastCourseId = () => localStorage.getItem(LAST)
