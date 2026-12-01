'use client';

import {useState} from 'react';
import {ArrowUpRight,Layers3,MessagesSquare,SlidersHorizontal} from 'lucide-react';
import {Button,ButtonLink} from '@/components/ui/button';
import {CommunityArtifact} from '@/components/ui/community-artifact';
import './community.css';

const channels = [
 {name:'Setups',icon:SlidersHorizontal,copy:'Get set up. Get moving.'},
 {name:'Research',icon:Layers3,copy:'Compare systems. Share what you learn.'},
 {name:'Support',icon:MessagesSquare,copy:'Ask the question. Work through it together.'},
];

export function Community(){
 const [channel,setChannel]=useState(0);
 return <section id="community" className="community-hub" aria-labelledby="community-heading">
  <div className="community-hub-inner">
   <div className="community-hub-copy">
    <p className="eyebrow">THE TRADEX COMMUNITY</p>
    <h2 id="community-heading">Same systems.<br/><span>Your people.</span></h2>
    <a className="community-member-count" href="https://discord.gg/xqt4NpQ82T" target="_blank" rel="noopener noreferrer" title="Discord public member count checked September 29, 2026"><strong>5,700+</strong><span>members on Discord</span></a>
    <p className="community-hub-lead">Automated execution. Human support.</p>
    <div className="community-channel-picker" role="group" aria-label="Explore the community">
     {channels.map(({name,icon:Icon},index)=><Button key={name} aria-pressed={channel===index} aria-controls="community-channel-detail" onClick={()=>setChannel(index)}><Icon size={15}/>{name}</Button>)}
    </div>
    <p id="community-channel-detail" className="community-channel-detail" aria-live="polite" aria-atomic="true">{channels[channel].copy}</p>
    <ButtonLink className="community-join" href="https://discord.gg/xqt4NpQ82T" target="_blank" rel="noopener noreferrer">Join Discord <ArrowUpRight size={18}/></ButtonLink>
   </div>
   <CommunityArtifact channel={channel}/>
   <div className="community-independent" id="community-reviews">
    <span>Read the product reviews</span>
    <a href="https://whop.com/tradex-orb/orb-premium-9c/" target="_blank" rel="noopener noreferrer">ORB on Whop <ArrowUpRight size={13}/></a>
    <a href="https://whop.com/tradexpivots/pivots-premium/" target="_blank" rel="noopener noreferrer">Pivots on Whop <ArrowUpRight size={13}/></a>
   </div>
  </div>
 </section>;
}
