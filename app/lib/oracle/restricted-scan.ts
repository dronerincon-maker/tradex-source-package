const detectors: { type: string; pattern: RegExp }[] = [
  { type: 'private_key', pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { type: 'openai_or_similar_secret', pattern: /\bsk-[A-Za-z0-9_-]{20,}\b/ },
  { type: 'aws_access_key', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { type: 'jwt', pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/ },
  { type: 'seed_phrase', pattern: /\b(?:seed|recovery|mnemonic) phrase\s*[:=]\s*(?:[a-z]+\s+){11,23}[a-z]+\b/i },
  { type: 'payment_card_candidate', pattern: /\b(?:\d[ -]*?){13,19}\b/ },
]

/** Guardrail before embedding: block secrets and card-like numbers. A guardrail, not a guarantee. */
export function scanRestrictedData(text: string): { type: string; offset: number }[] {
  const findings: { type: string; offset: number }[] = []
  for (const detector of detectors) {
    const match = detector.pattern.exec(text)
    if (match) findings.push({ type: detector.type, offset: match.index })
  }
  return findings
}
