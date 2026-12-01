'use client';

import {ArrowUpRight} from 'lucide-react';
import {HorizontalScroll} from '@/components/ui/horizontal-scroll';
import {ButtonLink} from '@/components/ui/button';
import {ProofPair,type ProofAsset} from '@/components/ui/proof-pair';

const assets='https://www.tradexlabs.io/assets/';
const profitProofs:[ProofAsset,ProofAsset]=[
 {src:'/proof/community-evaluations-anonymous.png',width:570,height:465,label:'$13,812.50 account P&L',caption:'Tradesyncer · February 13, 2026',alt:'Name-obscured member post with Tradesyncer showing $13,812.50 profit across four evaluation accounts',source:assets+'discord-screenshot-1-RyVlt_If.svg'},
 {src:'/proof/community-session-anonymous.png',width:558,height:443,label:'$5,587.08 account P&L',caption:'Tradesyncer · February 11, 2026',alt:'Name-obscured ORB and Pivots member post with Tradesyncer showing $5,587.08 across sixteen accounts',source:assets+'discord-screenshot-5-BOQhznGl.svg'},
];
const payoutProofs:[ProofAsset,ProofAsset]=[
 {src:'/proof/payout-certificates-original.png',width:1800,height:1000,window:[126,134,473,324],label:'Tradeify · $3,500',caption:'Payout certificate · June 19, 2025',alt:'Original Tradeify $3,500 payout certificate with the recipient name already obscured',source:assets+'payouts-collage-new-BCwgx5-9.png'},
 {src:'/proof/payout-certificates-original.png',width:1800,height:1000,window:[1207,543,475,323],label:'MyFundedFutures · $1,200',caption:'Payout certificate · Name obscured',alt:'Original MyFundedFutures $1,200 payout certificate with the recipient name already obscured',source:assets+'payouts-collage-new-BCwgx5-9.png'},
];
const evaluationProofs:[ProofAsset,ProofAsset]=[
 {src:'/proof/takeprofit-evaluation-original.png',width:1800,height:1000,window:[365,112,1070,776],label:'Take Profit Trader',caption:'Evaluation passed · November 15, 2025',alt:'Original Take Profit Trader professional funded trader certificate confirming a passed evaluation, name obscured',source:assets+'cert-takeprofit-pro-AtMDXPeY.png'},
 {src:'/proof/apex-funding-original.png',width:1800,height:1000,window:[948,109,522,726],label:'Apex · 50K account',caption:'Funding certificate · January 26, 2026',alt:'Original Apex 50K Tradovate account funding certificate, name obscured. Account size is not a profit or payout.',source:assets+'cert-apex-duo-C7x5pF3k.png'},
];

function Context({children}:{children:string}){return <><p className="chapter-note">{children}</p><ButtonLink className="text-link chapter-link" href="https://discord.gg/xqt4NpQ82T" target="_blank" rel="noopener noreferrer">Explore the community <ArrowUpRight size={16}/></ButtonLink></>}

export function SetupChapters(){
 return <HorizontalScroll id="setup" label="02 / COMMUNITY PROOF" nextId="algorithm-portfolio" panels={[
  {id:'setup-server',label:'Trading profits',kicker:'MEMBER-SHARED RESULTS',title:'The trades.\nThe results.',description:'Two original account snapshots.',body:<Context>Member-reported account P&L. Not payouts or independently audited results.</Context>,visual:<ProofPair items={profitProofs}/>},
  {id:'setup-orb',label:'Payout certificates',kicker:'PROP-FIRM PAYOUTS',tone:'mist',title:'Payouts.\nOn the record.',description:'Tradeify + MyFundedFutures.',body:<Context>Original member-shared certificates. Selected outcomes, not typical or guaranteed results.</Context>,visual:<ProofPair items={payoutProofs}/>},
  {id:'community-proof-3',label:'Evaluations + funding',kicker:'EVALUATIONS / FUNDING',tone:'steel',title:'Evaluation passed.\nAccount funded.',description:'Take Profit Trader + Apex.',body:<Context>Selected member milestones. Account sizes are not earnings. Not verified Founder Pro results.</Context>,visual:<ProofPair items={evaluationProofs}/>},
 ]}/>;
}
