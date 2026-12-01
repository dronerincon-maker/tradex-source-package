'use client';
import {useEffect, useId, useRef, useState} from 'react';
import {ArrowUpRight, Play, Pause, RotateCcw, Volume2, VolumeX} from 'lucide-react';
import {Button, ButtonLink} from './button';
import {AssistantLink} from './assistant-link';
import ScrollExpansionHero from './scroll-expansion-hero';

function loadFilm(media: HTMLVideoElement) {
  if (!media.getAttribute('src')) media.src = matchMedia('(max-width: 700px)').matches ? '/assets/founder-explainer-720.mp4' : '/assets/founder-explainer.mp4';
}

/** Scroll starts a muted preview. Audio remains an explicit visitor choice. */
export function ExplainerVideo() {
  const video = useRef<HTMLVideoElement>(null), frame = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null), userPaused = useRef(false), automaticPause = useRef(false);
  const videoId = useId();
  const [started, setStarted] = useState(false), [ended, setEnded] = useState(false);
  const [playing, setPlaying] = useState(false), [error, setError] = useState('');
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, disposed = false;
    const pause = () => {automaticPause.current = true; video.current?.pause();};
    const startPreview = () => {
      const media = video.current;
      if (!media || !visible || document.hidden || motion.matches || userPaused.current || media.ended || !media.paused) return;
      loadFilm(media); media.muted = true; setMuted(true); automaticPause.current = false;
      void media.play().catch(() => {if (!disposed) setPlaying(false);});
    };
    const hidden = () => {if (document.hidden) pause(); else startPreview();};
    const preference = () => {if (motion.matches) pause(); else startPreview();};
    const takeover = () => {userPaused.current = true; pause();};
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .55;
      if (visible) startPreview(); else pause();
    }, {threshold: [0, .55]});
    if (stage.current) observer.observe(stage.current);
    document.addEventListener('visibilitychange', hidden);
    motion.addEventListener('change', preference);
    window.addEventListener('tradex-voice-takeover', takeover);
    window.addEventListener('tradex-fit-stop', takeover);
    return () => {disposed = true; observer.disconnect(); document.removeEventListener('visibilitychange', hidden); motion.removeEventListener('change', preference); window.removeEventListener('tradex-voice-takeover', takeover); window.removeEventListener('tradex-fit-stop', takeover);};
  }, []);
  async function playFrom(time?: number) {
    const media = video.current;
    if (!media) return;
    userPaused.current = false; automaticPause.current = false;
    media.muted = false; setMuted(false);
    setError(''); setEnded(false); setStarted(true);
    loadFilm(media);
    // Before metadata loads, currentTime sets the browser's default playback start.
    if (time !== undefined) media.currentTime = time;
    try {await media.play();} catch {setError('Playback paused. Use the video controls to play, or try again.');}
  }
  function togglePlayback() {
    const media = video.current;
    if (!media) return;
    if (media.paused) {userPaused.current = false; automaticPause.current = false; void media.play().catch(() => setError('Press play to resume the film.'));}
    else {userPaused.current = true; media.pause();}
  }
  return <div className={`founder-film ${playing ? 'is-playing' : ''}`}>
    <ScrollExpansionHero stageRef={stage}>
    <div className="founder-film-frame" ref={frame}>
      <video id={videoId} ref={video} controls={started && !ended} muted={muted} playsInline preload="none" width={1920} height={1080}
        poster="/assets/founder-explainer-poster.jpg" aria-label="TradeXLabs: The rules you wrote. 32-second explainer"
        onPlay={() => {setPlaying(true); setStarted(true); setEnded(false); automaticPause.current = false; window.dispatchEvent(new Event('tradex-film-play'));}}
        onPause={() => {setPlaying(false); if (!automaticPause.current) userPaused.current = true;}}
        onVolumeChange={event => setMuted(event.currentTarget.muted)}
        onEnded={() => {setEnded(true); setPlaying(false);}} onError={() => setError('The film could not load. Try again or open the video directly.')}>
        <track kind="captions" src="/assets/founder-explainer.vtt" srcLang="en" label="English"/>
        <p><a href="/assets/founder-explainer.mp4">Open the TradeXLabs explainer</a>.</p>
      </video>
      {!started && <div className="founder-film-cover"><span className="founder-film-runtime">THE OPERATOR’S OVERVIEW / 00:32</span>
        <Button className="founder-film-play" onClick={() => void playFrom()} aria-label="Play the 32-second TradeXLabs film with sound" aria-controls={videoId}>
          <span className="founder-film-play-icon"><Play size={23} fill="currentColor" aria-hidden="true"/></span><span>Watch the film<small><Volume2 size={12} aria-hidden="true"/> Sound on · 32 seconds</small></span>
        </Button></div>}
      {started && !ended && <div className="film-playback-actions"><Button onClick={togglePlayback} aria-label={playing ? 'Pause film' : 'Resume film'}>{playing ? <Pause size={16}/> : <Play size={16}/>}</Button><Button onClick={() => {if (video.current) {video.current.muted = !muted; setMuted(!muted);}}} aria-label={muted ? 'Turn film sound on' : 'Mute film'}>{muted ? <VolumeX size={16}/> : <Volume2 size={16}/>}<span>{muted ? 'Sound on' : 'Mute'}</span></Button></div>}
      {ended && <div className="founder-film-end" role="group" aria-label="Your next step after the film"><p className="eyebrow">MAKE THE NEXT SESSION DIFFERENT</p><h3>Less hesitation.<br/>A clearer process.</h3>
        <ButtonLink className="button" href="#founder-seat">Find my setup <ArrowUpRight size={16}/></ButtonLink>
        <Button className="founder-film-replay" onClick={() => void playFrom(0)}><RotateCcw size={14}/> Watch again</Button></div>}
    </div>
    </ScrollExpansionHero>
    <div className="film-details">
    {error && <p className="founder-film-error" role="status">{error} <a href="/assets/founder-explainer.mp4">Open video ↗</a></p>}
    <div className="film-assistants"><span className="film-visual-label">Illustrative product film</span><div className="assistant-actions"><AssistantLink>Talk setup with Alex</AssistantLink><AssistantLink surface="prop-oracle">Ask Prop Oracle</AssistantLink></div></div>
    </div>
  </div>;
}
