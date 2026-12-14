import type Anthropic from '@anthropic-ai/sdk'

export interface Material {
  name: string
  kind: 'pdf' | 'text'
  /** base64 for PDFs, raw text otherwise */
  data: string
  sizeBytes: number
}

const MAX_PDF_BYTES = 30 * 1024 * 1024

const TEXT_EXTENSIONS = ['.txt', '.md', '.markdown', '.csv', '.json', '.html', '.htm', '.tex', '.rst']

export function isSupported(file: File): boolean {
  const name = file.name.toLowerCase()
  return name.endsWith('.pdf') || TEXT_EXTENSIONS.some((ext) => name.endsWith(ext)) || file.type.startsWith('text/')
}

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export async function readMaterial(file: File): Promise<Material> {
  if (!isSupported(file)) {
    throw new Error('Please upload a PDF or a text file (.txt, .md).')
  }
  if (file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf') {
    if (file.size > MAX_PDF_BYTES) throw new Error('This PDF is larger than 30 MB. Please split it into smaller parts.')
    return { name: file.name, kind: 'pdf', data: toBase64(await file.arrayBuffer()), sizeBytes: file.size }
  }
  const text = await file.text()
  if (!text.trim()) throw new Error('This file looks empty.')
  return { name: file.name, kind: 'text', data: text, sizeBytes: file.size }
}

export function materialFromText(text: string): Material {
  return { name: 'Pasted notes', kind: 'text', data: text, sizeBytes: new Blob([text]).size }
}

/** The study material as a document block, cached so follow-up requests are cheaper. */
export function documentBlock(material: Material): Anthropic.DocumentBlockParam {
  const source: Anthropic.DocumentBlockParam['source'] =
    material.kind === 'pdf'
      ? { type: 'base64', media_type: 'application/pdf', data: material.data }
      : { type: 'text', media_type: 'text/plain', data: material.data }
  return { type: 'document', source, title: material.name, cache_control: { type: 'ephemeral' } }
}
