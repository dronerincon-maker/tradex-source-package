import { createHash } from 'node:crypto'

export const CHUNKER_VERSION = 'markdown-chunker-v1.0.0'

export function normalizeText(input: string): string {
  return input.normalize('NFC').replace(/\r\n?/g, '\n').split('\n').map((line) => line.replace(/[ \t]+$/g, '')).join('\n').replace(/\n{4,}/g, '\n\n\n').trim()
}

export const sha256Text = (value: string) => createHash('sha256').update(value, 'utf8').digest('hex')

type Section = { headingPath: string[]; content: string }

function parseSections(text: string): Section[] {
  const sections: Section[] = []
  let headingPath: string[] = []
  let currentLines: string[] = []
  const flush = () => { const content = currentLines.join('\n').trim(); if (content) sections.push({ headingPath: [...headingPath], content }); currentLines = [] }
  for (const line of text.split('\n')) {
    const match = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/)
    if (!match) { currentLines.push(line); continue }
    flush()
    const level = match[1].length, title = match[2].trim()
    headingPath = headingPath.slice(0, level - 1)
    while (headingPath.length < level - 1) headingPath.push('Untitled section')
    headingPath[level - 1] = title
  }
  flush()
  return sections
}

const paragraphUnits = (content: string) => content.split(/\n{2,}/).map((v) => v.trim()).filter(Boolean)

function splitLongUnit(unit: string, maxCharacters: number, overlapCharacters: number): string[] {
  const pieces: string[] = []
  let start = 0
  while (start < unit.length) {
    let end = Math.min(start + maxCharacters, unit.length)
    if (end < unit.length) {
      const boundary = Math.max(unit.lastIndexOf('\n', end), unit.lastIndexOf('. ', end), unit.lastIndexOf('; ', end), unit.lastIndexOf(' ', end))
      if (boundary > start + Math.floor(maxCharacters * 0.6)) end = boundary + 1
    }
    pieces.push(unit.slice(start, end).trim())
    if (end >= unit.length) break
    start = Math.max(start + 1, end - overlapCharacters)
  }
  return pieces.filter(Boolean)
}

export type Chunk = { chunkIndex: number; headingPath: string[]; locator: string; content: string; contentSha256: string; tokenCountEstimate: number }

export function chunkMarkdown(input: string, { maxCharacters = 4000, overlapCharacters = 400 }: { maxCharacters?: number; overlapCharacters?: number } = {}): Chunk[] {
  if (!Number.isInteger(maxCharacters) || maxCharacters < 500) throw new TypeError('maxCharacters must be an integer of at least 500')
  if (!Number.isInteger(overlapCharacters) || overlapCharacters < 0 || overlapCharacters >= maxCharacters) throw new TypeError('overlapCharacters must be a non-negative integer below maxCharacters')
  const normalized = normalizeText(input)
  if (!normalized) return []
  const chunks: Section[] = []
  for (const section of parseSections(normalized)) {
    const expanded = paragraphUnits(section.content).flatMap((unit) => (unit.length > maxCharacters ? splitLongUnit(unit, maxCharacters, overlapCharacters) : [unit]))
    let buffer = ''
    const flush = () => { const content = buffer.trim(); if (content) chunks.push({ headingPath: section.headingPath, content }); buffer = '' }
    for (const unit of expanded) {
      const candidate = buffer ? `${buffer}\n\n${unit}` : unit
      if (candidate.length <= maxCharacters) buffer = candidate
      else { flush(); buffer = unit }
    }
    flush()
  }
  return chunks.map((chunk, index) => ({
    chunkIndex: index,
    headingPath: chunk.headingPath,
    locator: `${chunk.headingPath.length ? chunk.headingPath.join(' > ') : 'Body'} · Part ${index + 1}`,
    content: chunk.content,
    contentSha256: sha256Text(chunk.content),
    tokenCountEstimate: Math.max(1, Math.ceil(chunk.content.length / 4)),
  }))
}

/** Stable citation id: sv_{uuid without hyphens}_c_{index padded to 5}. */
export const citationId = (sourceVersionId: string, index: number) => `sv_${sourceVersionId.replaceAll('-', '')}_c_${String(index).padStart(5, '0')}`
