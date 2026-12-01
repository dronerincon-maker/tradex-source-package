import Image from 'next/image';
import HumanVariableAssessment from './assessment';

const offer = [
  { name: 'ORB + PIVOTS', label: 'The strategy layer', text: 'Two established engine families at the center of the Founder Pro offer. Review their conditions and configuration before enabling execution.' },
  { name: 'Setup support', label: 'The operating layer', text: 'Help with the setup around the strategies. Use the fit assessment to discuss your platform, current workflow, and implementation needs.' },
  { name: 'You, the operator', label: 'The human variable', text: 'You operate the setup. Monitoring, configuration decisions, and trading risk remain your responsibility.' },
];

export default function HumanVariablePage() {
  return <>
    <a className="hv-skip" href="#fit-assessment">Skip to fit assessment</a>
    <header className="hv-nav hv-wrap">
      <a href="#top" aria-label="TradeXLabs, top of page"><Image src="/brand/logo-lockup.png" alt="TradeXLabs" width={937} height={140} className="hv-logo" /></a>
      <span className="hv-mono">Founder Pro</span>
      <a className="hv-nav-link" href="#fit-assessment">Assess the fit <span aria-hidden="true">↗</span></a>
    </header>
    <main id="top">
      <section className="hv-hero hv-wrap" aria-labelledby="human-variable-title">
        <div className="hv-hero-copy">
          <p className="hv-kicker">The human variable / Founder Pro</p>
          <h1 id="human-variable-title">Every trade<br />has a <span>human<br />variable.</span></h1>
          <p className="hv-lead">A strategy is only part of the system.</p>
          <p className="hv-body">Explore ORB + PIVOTS and setup support for the way you operate. Your decisions, monitoring, and risk remain yours.</p>
          <a className="hv-button" href="#fit-assessment">Start my fit assessment <span aria-hidden="true">↗</span></a>
          <p className="hv-micro">Review before sending. No payment in the assessment.</p>
          <p className="hv-risk">Futures trading involves substantial risk of loss.</p>
        </div>
        <figure className="hv-art">
          <Image src="/campaigns/human-variable/01-human-variable.png" alt="A magenta fingerprint bends paths labeled Entry, Stop, and Exit. Every trade has a human variable. ORB + PIVOTS. Setup support." width={1122} height={1402} sizes="(max-width: 760px) 90vw, 45vw" priority />
          <figcaption>Conceptual illustration. No trading data or real biometric record.</figcaption>
        </figure>
      </section>

      <section className="hv-operation" aria-labelledby="operation-title">
        <div className="hv-wrap">
          <div className="hv-section-heading"><p className="hv-kicker">From strategy to operation</p><h2 id="operation-title">The setup matters.<br /><span>So does who operates it.</span></h2></div>
          <div className="hv-offer-grid">{offer.map(item => <article key={item.name}><p className="hv-mono">{item.label}</p><h3>{item.name}</h3><p>{item.text}</p></article>)}</div>
        </div>
      </section>

      <section className="hv-evidence hv-wrap" aria-labelledby="evidence-title">
        <div><p className="hv-kicker">Look closely</p><h2 id="evidence-title">Know what<br />you’re evaluating.</h2><p className="hv-body">Start with the offer and the responsibilities. Ask the team to walk through the setup against your actual workflow.</p></div>
        <div className="hv-evidence-details">
          <p className="hv-evidence-label">Confirmed offer scope</p>
          <h3>ORB + PIVOTS.<br />Setup support.</h3>
          <p>These are the inclusions stated in the Founder Pro campaign. They describe the offer, not a trading outcome or a measure of service performance.</p>
          <details><summary>View the source and its limits <span aria-hidden="true">+</span></summary><div><p>Source: TradeXLabs Founder Pro campaign, “The human variable,” September 28, 2026. The approved copy names ORB + PIVOTS, setup support, and the operator’s continuing responsibility.</p><a href="/campaigns/human-variable/01-human-variable.png" target="_blank" rel="noreferrer">Open the original campaign artwork ↗</a><p>No independently verified Founder Pro performance evidence is presented here. The illustration is conceptual.</p></div></details>
        </div>
      </section>

      <section className="hv-fit-context hv-wrap" aria-labelledby="fit-context-title">
        <p className="hv-kicker">Before the assessment</p>
        <h2 id="fit-context-title">Bring your workflow.<br /><span>We’ll start there.</span></h2>
        <div className="hv-context-grid"><div><h3>A clear starting point</h3><p>You have futures trading experience, a process to discuss, and a specific setup or execution problem. You’re prepared to review the configuration and remain involved.</p></div><div><h3>A considered commitment</h3><p>Founder Pro is an annual software commitment. Confirm scope and current terms with the team. Firm permissions, account type, platform, and hosted setup need review for your situation.</p></div></div>
        <p className="hv-responsibility">TradeXLabs provides software, infrastructure, and education. You remain responsible for monitoring and trading risk. Futures trading involves substantial risk of loss.</p>
      </section>

      <section id="fit-assessment" className="hv-assessment-section" aria-labelledby="assessment-title">
        <div className="hv-wrap"><div className="hv-assessment-heading"><p className="hv-kicker">Your next step</p><h2 id="assessment-title">Is Founder Pro<br /><span>the right fit?</span></h2><p>Tell us how you trade and where you need setup support. Review your answers before choosing whether to contact the team.</p></div><HumanVariableAssessment /></div>
      </section>
    </main>
    <footer className="hv-footer hv-wrap"><span>© {new Date().getFullYear()} TradeXLabs</span><span>Futures trading involves substantial risk of loss.</span><a href="https://www.tradexlabs.io/privacy" target="_blank" rel="noreferrer">Privacy ↗</a><a href="https://www.tradexlabs.io/terms" target="_blank" rel="noreferrer">Terms ↗</a></footer>
  </>;
}
