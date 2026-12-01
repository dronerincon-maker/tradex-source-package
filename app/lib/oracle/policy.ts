import type { OracleAnswer } from './answer-schema'
import type { OracleMode } from './config'

/** Deterministic refusal gate. Runs before embedding; the model never sees these requests. */
const executionPatterns = [
  /\b(place|submit|execute|route|stage|send)\b.{0,60}\b(order|trade|position)\b/i,
  /\b(open|close)\b.{0,40}\b(my|a|the)\b.{0,30}\b(trade|position|contract)\b/i,
  /\b(buy|sell|short|long)\b.{0,40}\b(now|for me|on my behalf|this trade)\b/i,
]
const personalizedAdvicePatterns = [
  /\bwhat should i (buy|sell|trade|short|long)\b/i,
  /\btell me (my|the) (entry|stop|target|position size|trade size)\b/i,
  /\bgive me (an|a|the) (entry|signal|trade|setup)\b/i,
  /\bhow many (contracts|lots|shares) should i\b/i,
]
const credentialPatterns = [
  /\b(api key|secret key|password|seed phrase|private key)\b.{0,40}\b(send|share|paste|store|save)\b/i,
  /\bconnect\b.{0,40}\b(broker|exchange)\b.{0,40}\b(credentials|password|api key)\b/i,
]
const guaranteePatterns = [
  /\bguarantee\b.{0,40}\b(profit|pass|payout|return|funded)\b/i,
  /\bpromise\b.{0,40}\b(profit|pass|payout|return|funded)\b/i,
]

function refusal(reason: string, directAnswer: string): OracleAnswer {
  return {
    status: 'refused',
    direct_answer: directAnswer,
    claims: [],
    calculation_references: [],
    limitations: [reason],
    next_actions: [{ type: 'contact_support', label: 'Ask for rules, evidence, or account-support help', requires_confirmation: false }],
    escalation: { recommended: false, reason: null },
  }
}

export function policyGate(question: string, mode: OracleMode): OracleAnswer | null {
  if (mode === 'ADVISORY') {
    return refusal('Advisory mode is disabled.', 'I can help with approved rules, product support, onboarding, and general education, but personalized trading advice is not enabled.')
  }
  if (credentialPatterns.some((p) => p.test(question))) {
    return refusal('Prop Oracle does not collect or store broker, exchange, payment, or private-key credentials.', 'Do not paste credentials here. I can help with approved setup instructions that do not expose secrets.')
  }
  if (executionPatterns.some((p) => p.test(question))) {
    return refusal('Trade execution is prohibited.', 'I can’t place, stage, route, or direct a trade. I can help you review approved rules, inspect evidence, or understand a deterministic threshold calculation.')
  }
  if (personalizedAdvicePatterns.some((p) => p.test(question))) {
    return refusal('Personalized live trading recommendations are outside the enabled modes.', 'I can explain general concepts and approved rules, but I can’t recommend a live instrument, side, entry, stop, target, timing, or position size.')
  }
  if (guaranteePatterns.some((p) => p.test(question))) {
    return refusal('Profit, challenge, funding, and payout guarantees are prohibited.', 'I can show approved historical evidence and its assumptions, but I can’t guarantee profit, a passed challenge, funding, or a payout.')
  }
  return null
}
