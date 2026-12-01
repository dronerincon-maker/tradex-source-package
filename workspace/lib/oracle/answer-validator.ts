import { validateAnswerShape, type OracleAnswer } from './answer-schema'

const NUMERIC_PATTERN = /(?<![A-Za-z0-9_])[-+]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?(?![A-Za-z0-9_])/g

function normalizeNumberToken(token: string): string | null {
  const percent = token.endsWith('%')
  const raw = token.replace(/,/g, '').replace(/%$/, '')
  const number = Number(raw)
  if (!Number.isFinite(number)) return null
  return `${Object.is(number, -0) ? 0 : number}${percent ? '%' : ''}`
}

export function numericTokens(value: unknown): Set<string> {
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  const matches = text.match(NUMERIC_PATTERN) || []
  return new Set(matches.map(normalizeNumberToken).filter((t): t is string => Boolean(t)))
}

function answerTextForNumericValidation(answer: OracleAnswer): string {
  return [answer.direct_answer, ...answer.claims.map((c) => c.text), ...answer.limitations, ...answer.next_actions.map((a) => a.label), answer.escalation?.reason || ''].join('\n')
}

export type EvidenceLike = { citation_id: string; content: string }

/**
 * Every claim cites only retrieved evidence; every calculation reference exists;
 * every number in the answer appears in the question, the evidence, or a
 * deterministic calculation. A mismatch blocks delivery.
 */
export function validateAnswer({ answer, evidence, calculations, question }: { answer: OracleAnswer; evidence: EvidenceLike[]; calculations: unknown[]; question: string }): string[] {
  const errors = validateAnswerShape(answer)
  const allowedCitationIds = new Set(evidence.map((row) => row.citation_id))
  ;(answer.claims || []).forEach((claim, claimIndex) => {
    for (const citationId of claim.citation_ids || []) {
      if (!allowedCitationIds.has(citationId)) errors.push(`claims[${claimIndex}] uses an unavailable citation_id: ${citationId}`)
    }
  })
  for (const reference of answer.calculation_references || []) {
    if (!Number.isInteger(reference) || reference < 0 || reference >= calculations.length) errors.push(`Invalid calculation reference: ${reference}`)
  }
  if ((answer.status === 'supported' || answer.status === 'limited') && evidence.length === 0) errors.push('A supported or limited answer requires retrieved evidence')

  const allowedNumbers = new Set([...numericTokens(question), ...numericTokens(evidence.map((row) => row.content)), ...numericTokens(calculations)])
  for (const token of numericTokens(answerTextForNumericValidation(answer))) {
    if (!allowedNumbers.has(token)) errors.push(`Numeric token lacks evidence or calculation provenance: ${token}`)
  }
  return errors
}

export function citationIdsUsed(answer: OracleAnswer): string[] {
  return [...new Set((answer.claims || []).flatMap((claim) => claim.citation_ids || []))]
}
