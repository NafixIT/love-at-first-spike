import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { gsap } from "gsap";
import "./MatchCutscene.css";

const SCENES = [
  { speaker: "hinata", mood: "excited", action: "hype", text: "Setter! One more quick attack!" },
  { speaker: "kageyama", mood: "focused", action: "set", text: "Read the court. I will put the ball exactly where you need it." },
  { speaker: "hinata", mood: "determined", action: "ready", text: "I am already moving. Just give me the window!" },
  { speaker: "kageyama", mood: "serious", action: "point", text: "Watch the blockers. The open lane is on your left." },
  { speaker: "hinata", mood: "excited", action: "jump", text: "Then let us finish this rally!" },
  { speaker: "kageyama", mood: "confident", action: "toss", text: "Timing first. Power comes after." },
];

const REACTIONS = {
  hinata: [
    "YES! That's the energy! Next point!",
    "I saw the opening! Let's go again!",
    "One more! I'll reach that ball!",
  ],
  kageyama: [
    "Reset. I have already spotted their pattern.",
    "Keep your formation. Watch the space behind the block.",
    "Stay ready. I am controlling the tempo.",
  ],
};

function Character({ type, active, mood, action, figureRef, artRef }) {
  const isHinata = type === "hinata";
  return (
    <div className={`cutscene-character ${isHinata ? "character-hinata" : "character-kageyama"} ${active ? "character-active" : ""}`} ref={figureRef}>
      <div className="character-aura" />
      <div className="character-shadow" />
      <div className="character-art" ref={artRef}>
        {isHinata ? (
          <img
            className="character-a-image"
            src={`${import.meta.env.BASE_URL}images/lafs-character-a.png`}
            alt="Character A, orange-haired number 10 volleyball spiker"
            draggable="false"
          />
        ) : (
          <img
            className="character-b-image"
            src={`${import.meta.env.BASE_URL}images/lafs-character-b.png`}
            alt="Character B, black-haired number 9 strategic volleyball setter"
            draggable="false"
          />
        )}
      </div>
      <div className="character-caption">{isHinata ? "EXPLOSIVE SPIKER" : "STRATEGIC SETTER"} <span>{isHinata ? "10" : "9"}</span></div>
      <span className="character-action-tag">{isHinata ? (action === "jump" ? "JUMP!" : action === "hype" ? "ENERGY!" : "ATTACK READY") : (action === "set" || action === "toss" ? "PRECISION SET" : action === "point" ? "READ THE BLOCK" : "COURT VISION")}</span>
    </div>
  );
}

export default function MatchCutscene({ match, children }) {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [reaction, setReaction] = useState(null);
  const [impact, setImpact] = useState(false);
  const rootRef = useRef(null);
  const hinataRef = useRef(null);
  const kageyamaRef = useRef(null);
  const hinataArtRef = useRef(null);
  const kageyamaArtRef = useRef(null);
  const ballRef = useRef(null);
  const previousPoints = useRef([match?.points?.[0] ?? 0, match?.points?.[1] ?? 0]);
  const scene = reaction || SCENES[sceneIndex];

  useEffect(() => {
    const timer = window.setInterval(() => setSceneIndex(i => (i + 1) % SCENES.length), 5200);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const a = match?.points?.[0] ?? 0;
    const b = match?.points?.[1] ?? 0;
    const [oldA, oldB] = previousPoints.current;
    if (a !== oldA || b !== oldB) {
      const side = a > oldA ? "hinata" : "kageyama";
      const count = side === "hinata" ? a : b;
      setReaction({ speaker: side, mood: "excited", action: "jump", text: REACTIONS[side][count % REACTIONS[side].length] });
      setImpact(true);
      const timer = window.setTimeout(() => { setReaction(null); setImpact(false); }, 3600);
      previousPoints.current = [a, b];
      return () => window.clearTimeout(timer);
    }
    previousPoints.current = [a, b];
  }, [match?.points?.[0], match?.points?.[1]]);

  useEffect(() => {
    if (!match?.activeTimeout) return undefined;
    const side = match.activeTimeout.team === 0 ? "hinata" : "kageyama";
    setReaction({
      speaker: side,
      mood: "focused",
      action: "ready",
      text: side === "hinata"
        ? "Reset your focus. We have already found their pattern."
        : "One point at a time. Keep your formation and stay composed.",
    });
    const timer = window.setTimeout(() => setReaction(null), 4800);
    return () => window.clearTimeout(timer);
  }, [match?.activeTimeout]);

  // Idle motion runs on the inner artwork layer. Scene actions run on the
  // outer figure layer, so the two GSAP timelines never fight over transforms.
  useLayoutEffect(() => {
    if (!rootRef.current) return undefined;
    const ctx = gsap.context(() => {
      const hArt = hinataArtRef.current;
      const kArt = kageyamaArtRef.current;
      const ball = ballRef.current;

      gsap.set([hArt, kArt], { transformOrigin: "50% 92%", willChange: "transform" });
      const idle = gsap.timeline({ repeat: -1, yoyo: true });
      idle.to(hArt, { y: -3, rotation: 0.45, duration: 1.55, ease: "sine.inOut" }, 0);
      idle.to(kArt, { y: -2.5, rotation: -0.35, duration: 1.9, ease: "sine.inOut" }, 0.2);

      if (ball) {
        gsap.to(ball, {
          y: -22,
          rotation: 360,
          duration: 1.45,
          repeat: -1,
          ease: "sine.inOut",
        });
      }
      return () => idle.kill();
    }, rootRef);
    return () => ctx.revert();
  }, []);

  useLayoutEffect(() => {
    if (!rootRef.current) return undefined;

    const active = scene.speaker === "hinata" ? hinataRef.current : kageyamaRef.current;
    const inactive = scene.speaker === "hinata" ? kageyamaRef.current : hinataRef.current;
    if (!active || !inactive) return undefined;

    const isJump = scene.action === "jump";
    const isSet = scene.action === "set" || scene.action === "toss";
    const isHype = scene.action === "hype";
    const lift = isJump ? -54 : isSet ? -24 : isHype ? -34 : scene.action === "point" ? -12 : -18;
    const lean = scene.speaker === "hinata" ? -3.5 : 2.5;

    gsap.killTweensOf([active, inactive]);
    const tl = gsap.timeline();
    tl.fromTo(
      active,
      { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 },
      {
        x: scene.speaker === "hinata" ? 7 : -7,
        y: lift,
        rotation: lean,
        scaleX: isJump ? 1.035 : 1.02,
        scaleY: isJump ? 1.045 : 1.015,
        duration: isJump ? 0.32 : 0.26,
        ease: "power3.out",
      },
      0
    )
      .to(
        active,
        {
          y: isJump ? 7 : 2,
          scaleX: isJump ? 1.07 : 1.035,
          scaleY: isJump ? 0.93 : 0.97,
          duration: 0.13,
          ease: "power2.in",
        },
        isJump ? 0.32 : 0.26
      )
      .to(
        active,
        {
          x: 0,
          y: 0,
          rotation: 0,
          scaleX: 1,
          scaleY: 1,
          duration: 0.48,
          ease: "elastic.out(1, 0.58)",
        },
        isJump ? 0.45 : 0.39
      )
      .fromTo(
        inactive,
        { x: 0, rotation: 0 },
        {
          x: scene.speaker === "hinata" ? 9 : -9,
          rotation: scene.speaker === "hinata" ? 1.3 : -1.3,
          duration: 0.22,
          yoyo: true,
          repeat: 1,
          ease: "sine.inOut",
        },
        0
      );

    return () => {
      tl.kill();
      gsap.set([active, inactive], { clearProps: "transform" });
    };
  }, [scene.speaker, scene.action, scene.text]);

  const bubbleMotion = {
    initial: { opacity: 0, y: 18, scale: .86, rotate: -2 },
    animate: { opacity: 1, y: 0, scale: 1, rotate: 0 },
    exit: { opacity: 0, y: -10, scale: .94 },
    transition: { type: "spring", stiffness: 380, damping: 23 },
  };

  return (
    <section className={`lafs-cutscene-layout ${impact ? "has-impact" : ""}`} aria-label="Explosive Spiker and Strategic Setter match cutscene" ref={rootRef}>
      <div className="cutscene-atmosphere" aria-hidden="true"><i /><i /><i /><i /><i /></div>
      <aside className="lafs-cutscene-side side-hinata">
        <AnimatePresence mode="wait">
          <motion.div key={`${scene.speaker}-${scene.text}-h`} className={`cutscene-dialogue dialogue-orange ${scene.speaker === "hinata" ? "dialogue-current" : "dialogue-quiet"}`} {...bubbleMotion}>
            <b>CHARACTER A · #10</b>
            <span>{scene.speaker === "hinata" ? scene.text : "I have already read the block. Trust the set."}</span>
          </motion.div>
        </AnimatePresence>
        <Character type="hinata" active={scene.speaker === "hinata"} mood={scene.speaker === "hinata" ? scene.mood : "determined"} action={scene.action} figureRef={hinataRef} artRef={hinataArtRef} />
        <span className="cutscene-spark spark-orange">✦</span>
      </aside>

      <div className="lafs-cutscene-scoreboard">{children}</div>

      <aside className="lafs-cutscene-side side-kageyama">
        <AnimatePresence mode="wait">
          <motion.div key={`${scene.speaker}-${scene.text}-k`} className={`cutscene-dialogue dialogue-blue ${scene.speaker === "kageyama" ? "dialogue-current" : "dialogue-quiet"}`} {...bubbleMotion}>
            <b>STRATEGIC SETTER · #9</b>
            <span>{scene.speaker === "kageyama" ? scene.text : "The court is mapped. Move on my signal."}</span>
          </motion.div>
        </AnimatePresence>
        <Character type="kageyama" active={scene.speaker === "kageyama"} mood={scene.speaker === "kageyama" ? scene.mood : "focused"} action={scene.action} figureRef={kageyamaRef} artRef={kageyamaArtRef} />
        <span className="cutscene-spark spark-blue">✦</span>
      </aside>
      <div className="cutscene-impact-flash" aria-hidden="true" />
      <div className="cutscene-ball-flight" ref={ballRef} aria-hidden="true">🏐</div>
    </section>
  );
}
