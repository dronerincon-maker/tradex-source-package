'use client';

import { useEffect, useRef, useState } from 'react';
import { intakeQuestions, validEmail, type IntakeAnswers } from '@/lib/voice-content';

// Reuse the existing qualification topics. This campaign has a deterministic,
// local-only intake so unrelated assistant offer/scarcity copy cannot enter it.
export default function HumanVariableAssessment() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<IntakeAnswers>({});
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [notice, setNotice] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);
  const review = step === intakeQuestions.length;
  const current = intakeQuestions[step];

  useEffect(() => {
    if (mounted.current) heading.current?.focus({ preventScroll: true });
    mounted.current = true;
  }, [step]);

  function draftText() {
    return `Founder Pro fit assessment\nSource: human-variable / scroll-stoppers-v4\n\nName: ${name.trim()}\nEmail: ${email.trim()}\n\n${intakeQuestions.map(q => `${q.label}: ${answers[q.id] || ''}`).join('\n\n')}\n\nPlease review my workflow and confirm suitability, setup scope, current firm permissions, and annual terms. I remain responsible for monitoring and trading risk. This is an inquiry, not a booking or payment.`;
  }

  function openEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!consent || !name.trim() || !validEmail(email) || !intakeQuestions.every(q => answers[q.id]?.trim())) {
      setNotice('Complete each answer, check your name and email, and confirm you want to prepare a draft.');
      return;
    }
    window.location.href = `mailto:ai@tradexlabs.io?subject=${encodeURIComponent('Founder Pro fit assessment: human variable')}&body=${encodeURIComponent(draftText())}`;
    setNotice('Email draft requested. Send it from your email app to reach the team. Nothing has been sent or booked by this page.');
  }

  async function copyDraft() {
    try { await navigator.clipboard.writeText(draftText()); setNotice('Assessment copied. Paste it into an email to ai@tradexlabs.io when you are ready.'); }
    catch { setNotice('Clipboard unavailable. Select and copy the draft below.'); }
  }

  return <div className="hv-assessment">
    <div className="hv-assessment-top"><span className="hv-mono">{review ? 'Review your assessment' : `${step + 1} / ${intakeQuestions.length} · ${current.label}`}</span><span className="hv-mono">Your pace. Your decision.</span></div>
    <progress aria-label="Assessment progress" value={step} max={intakeQuestions.length} />
    {review ? <form onSubmit={openEmail}>
      <h3 ref={heading} tabIndex={-1}>Your workflow, in your words.</h3>
      <p className="hv-form-note">Check and edit your answers. The team reviews suitability. This assessment does not confirm access or an appointment.</p>
      <div className="hv-review-grid">{intakeQuestions.map(q => <label key={q.id}>{q.label}<textarea required maxLength={600} rows={3} value={answers[q.id] || ''} onChange={event => setAnswers({ ...answers, [q.id]: event.target.value })} /></label>)}</div>
      <div className="hv-contact-grid"><label>First name<input required autoComplete="given-name" maxLength={80} value={name} onChange={event => setName(event.target.value)} /></label><label>Email address<input required type="email" autoComplete="email" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} /></label></div>
      <label className="hv-consent"><input type="checkbox" required checked={consent} onChange={event => setConsent(event.target.checked)} /><span>I want to prepare an email draft with these details for TradeXLabs. I will review and send it myself.</span></label>
      <div className="hv-form-actions"><button type="submit" className="hv-button">Open assessment email <span aria-hidden="true">↗</span></button><button type="button" className="hv-secondary" onClick={copyDraft}>Copy assessment</button></div>
      <details className="hv-draft"><summary>View email draft</summary><pre>{draftText()}</pre></details>
      <p className="hv-form-note">Email: <a href="mailto:ai@tradexlabs.io">ai@tradexlabs.io</a>. Opening the draft does not send it.</p>
    </form> : <form onSubmit={event => { event.preventDefault(); if (answers[current.id]?.trim()) { setStep(step + 1); setNotice(''); } }}>
      <h3 ref={heading} tabIndex={-1}>{current.question}</h3>
      <div className="hv-answer-options" aria-label="Suggested answers">{current.options.filter(option => option !== 'I am looking for guaranteed results').map(option => <button key={option} type="button" aria-pressed={answers[current.id] === option} onClick={() => setAnswers({ ...answers, [current.id]: option })}>{option}</button>)}</div>
      <label className="hv-answer-label" htmlFor="hv-answer">Your answer. Choose above or use your own words.</label>
      <textarea id="hv-answer" required maxLength={600} rows={3} value={answers[current.id] || ''} onChange={event => setAnswers({ ...answers, [current.id]: event.target.value })} aria-describedby="hv-local-note" />
      <div className="hv-form-actions"><button className="hv-button" type="submit" disabled={!answers[current.id]?.trim()}>{step === intakeQuestions.length - 1 ? 'Review my assessment' : 'Continue'} <span aria-hidden="true">→</span></button>{step > 0 && <button className="hv-secondary" type="button" onClick={() => setStep(step - 1)}>Back</button>}</div>
    </form>}
    {notice && <p role="status" className="hv-notice">{notice}</p>}
    <p id="hv-local-note" className="hv-form-note hv-local-note">Your answers stay in this page until you copy them or open an email draft. Leaving or refreshing clears them. Do not include account credentials or payment details.</p>
  </div>;
}
