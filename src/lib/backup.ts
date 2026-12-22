import type { Source } from './material'
import { listCourses, loadCourse, saveCourse, type Course, type TopicProgress } from './library'

/** One file with every course, to keep or to move to another device. AI keys are never part of it. */
interface BackupFile {
  app: 'whiteboard-tutor'
  version: 1
  savedAt: string
  courses: Course[]
}

export async function makeBackup(): Promise<{ name: string; blob: Blob; count: number }> {
  const courses: Course[] = []
  for (const { id } of await listCourses()) {
    const c = await loadCourse(id).catch(() => null)
    if (c) courses.push(c)
  }
  const now = new Date()
  const file: BackupFile = { app: 'whiteboard-tutor', version: 1, savedAt: now.toISOString(), courses }
  return { name: `whiteboard-lessons-${now.toISOString().slice(0, 10)}.json`, blob: new Blob([JSON.stringify(file)], { type: 'application/json' }), count: courses.length }
}

const text = (v: unknown): v is string => typeof v === 'string'
const web = (v: unknown) => (text(v) && /^https?:\/\//i.test(v) ? v : undefined)

/** Reads the courses out of a backup and leaves out whatever is broken. */
export async function readBackup(json: string): Promise<Course[]> {
  let file: Partial<BackupFile>
  try {
    file = JSON.parse(json) as Partial<BackupFile>
  } catch {
    throw new Error('This file is not a backup of your lessons.')
  }
  if (file?.app !== 'whiteboard-tutor' || !Array.isArray(file.courses)) throw new Error('This file is not a backup of your lessons.')
  if (file.version !== 1) throw new Error('This backup comes from a newer version of the app. Reload the page and try again.')
  const { PageSchema, QuizSchema } = await import('./schema')
  const pagesFit = (v: unknown) => Array.isArray(v) && v.length > 0 && v.every((p) => PageSchema.safeParse(p).success)
  const topicFits = (p: TopicProgress) =>
    text(p?.lesson?.title) && pagesFit(p.lesson.pages) && pagesFit(p.pages) && Array.isArray(p.qa) && Number.isInteger(p.index) && p.index >= 0 && p.index < p.pages.length
  const courses: Course[] = []
  for (const c of file.courses) {
    if (!text(c?.id) || !text(c.title) || !text(c.outline?.title) || !Array.isArray(c.outline.topics) || !Array.isArray(c.material?.sources)) continue
    const topics: Course['topics'] = {}
    for (const [name, p] of Object.entries(c.topics ?? {})) {
      if (!topicFits(p)) continue
      const { quiz, more, ...rest } = p
      const own = p.lesson.quiz
      topics[name] = {
        ...rest,
        lesson: { ...p.lesson, quiz: own && QuizSchema.safeParse(own).success ? own : undefined },
        ...(quiz && QuizSchema.safeParse(quiz).success && { quiz }),
        ...(more && pagesFit(more) && { more }),
      }
    }
    courses.push({
      ...c,
      outline: { title: c.outline.title, summary: text(c.outline.summary) ? c.outline.summary : '', topics: c.outline.topics.filter((t) => text(t?.title)).map((t) => ({ title: t.title, description: text(t.description) ? t.description : '' })) },
      material: {
        sources: c.material.sources.flatMap((s): Source[] => {
          if (s?.kind === 'link') return web(s.url) && text(s.name) ? [s] : []
          if (s?.kind === 'text') return text(s.data) && text(s.name) ? [{ ...s, url: web(s.url) }] : []
          if (s?.kind === 'pdf') return text(s.data) && text(s.name) ? [s] : []
          return s?.kind === 'topic' && text(s.name) ? [s] : []
        }),
      },
      topics,
      createdAt: Number(c.createdAt) || Date.now(),
      updatedAt: Number(c.updatedAt) || Date.now(),
    })
  }
  if (!courses.length) throw new Error('There are no lessons in this backup.')
  return courses
}

/** Adds the courses of a backup. A course that is here already is kept when it is newer. */
export async function restoreBackup(json: string): Promise<{ added: number; kept: number }> {
  const courses = await readBackup(json)
  const here = await listCourses()
  let added = 0
  let kept = 0
  // The oldest first, so the list ends up in the same order.
  for (const c of courses.sort((a, b) => a.updatedAt - b.updatedAt)) {
    const own = here.find((x) => x.id === c.id || (c.readyId && x.readyId === c.readyId))
    if (own && own.updatedAt >= c.updatedAt) {
      kept++
      continue
    }
    if (!(await saveCourse({ ...c, id: own?.id ?? c.id }, c.updatedAt))) throw new Error('This browser could not store the lessons. Its storage may be full or turned off.')
    added++
  }
  return { added, kept }
}
