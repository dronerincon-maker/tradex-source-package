import { describe, expect, test } from 'vitest'
import { chunkMarkdown, citationId, normalizeText } from '@/lib/oracle/chunker'

describe('chunker', () => {
  test('normalization is stable', () => { expect(normalizeText('# A\r\n\r\nText   \r\n\r\n\r\n\r\nNext')).toBe('# A\n\nText\n\n\nNext') })
  test('headings are carried into chunks', () => {
    const chunks = chunkMarkdown('# Product\n\nPrice facts.\n\n## Billing\n\nAnnual billing.')
    expect(chunks).toHaveLength(2); expect(chunks[0].headingPath).toEqual(['Product']); expect(chunks[1].headingPath).toEqual(['Product', 'Billing'])
  })
  test('chunks respect hard maximum', () => {
    const chunks = chunkMarkdown(`# Long\n\n${'word '.repeat(2000)}`, { maxCharacters: 800, overlapCharacters: 80 })
    expect(chunks.length).toBeGreaterThan(1)
    expect(chunks.every((c) => c.content.length <= 800)).toBe(true)
    expect(chunks.every((c) => /^[0-9a-f]{64}$/.test(c.contentSha256))).toBe(true)
  })
  test('citation ids are stable per version', () => { expect(citationId('30000000-0000-4000-8000-000000000005', 3)).toBe('sv_30000000000040008000000000000005_c_00003') })
})
