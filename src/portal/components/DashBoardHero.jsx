import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useAuth } from "../AuthContext.jsx";

const QUOTES = [
  "Every rally is another chance to rise.",
  "The next point belongs to those who keep fighting.",
  "A team becomes unstoppable when everyone moves as one.",
  "Your limits are just another starting line.",
  "One court. One team. One more point.",
  "Great victories begin with small acts of dedication.",
];

export default function DashboardHero({ role = "player" }) {
  const { user } = useAuth();
  const [quoteIndex, setQuoteIndex] = useState(0);
  const reduceMotion = useReducedMotion();

  const name = user?.displayName || "Player";
  const isPlayer = role === "player";
  const roleLabel = role.toUpperCase();
  useEffect(() => {
    if (reduceMotion) return undefined;

    const interval = setInterval(() => {
      setQuoteIndex((current) => (current + 1) % QUOTES.length);
    }, 6500);

    return () => clearInterval(interval);
  }, [reduceMotion]);

  const entrance = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.65, ease: "easeOut" },
      };

  return (
    <motion.section
      {...entrance}
      className="relative isolate overflow-hidden border-[3px] border-court-700 bg-court-900 shadow-[8px_8px_0_#020617]"
      aria-label="Dashboard welcome"
    >
      {/* Background effects */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-30"
        style={{
          backgroundImage:
            "repeating-linear-gradient(125deg, transparent 0px, transparent 30px, rgba(255,255,255,.12) 31px, transparent 33px)",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-coral/20 blur-3xl"
      />

      <div className="grid items-center gap-2 md:grid-cols-[1.1fr_.9fr]">
        {/* Welcome text */}
        <div className="relative z-10 space-y-4 p-5 sm:p-7 lg:p-9">
          <div className="inline-flex -rotate-2 items-center border-2 border-gold bg-gold px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] text-court-950 shadow-[3px_3px_0_#020617]">
            {roleLabel} HEADQUARTERS
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-coral">
              YOUR NEXT CHAPTER STARTS NOW
            </p>

            <h1 className="text-3xl font-black uppercase italic leading-[0.95] tracking-tight text-white sm:text-4xl lg:text-5xl">
              WELCOME BACK,
              <span className="mt-2 block break-words text-gold">{name}!</span>
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-white/65">
              {isPlayer
                ? "Your next rally, your next team, your next victory. Get back on the court."
                : "Build your squad, organize the competition and give every player a chance to shine."}
            </p>
          </div>

          {/* Rotating motivational quote */}
          <div className="min-h-[76px] border-l-4 border-coral bg-white/5 px-4 py-3">
            <p className="mb-1 text-[9px] font-black uppercase tracking-[0.2em] text-coral">
              TODAY'S COURT MOTTO
            </p>

            <div aria-live="polite" aria-atomic="true">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={quoteIndex}
                  initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: reduceMotion ? 0 : 0.35 }}
                  className="text-sm font-bold italic leading-relaxed text-white sm:text-base"
                >
                  "{QUOTES[quoteIndex]}"
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="border border-white/15 bg-white/5 px-3 py-1.5 text-[9px] font-black tracking-[0.18em] text-white/60">
              CREATE
            </span>
            <span className="border border-white/15 bg-white/5 px-3 py-1.5 text-[9px] font-black tracking-[0.18em] text-white/60">
              COMPETE
            </span>
            <span className="border border-white/15 bg-white/5 px-3 py-1.5 text-[9px] font-black tracking-[0.18em] text-white/60">
              CONNECT
            </span>
          </div>
        </div>

        {/* Original LAFS character artwork */}
        <motion.div
          aria-hidden="true"
          className="relative flex min-h-48 items-end justify-center px-3 pt-2 md:min-h-72 md:self-stretch"
          animate={reduceMotion ? undefined : { y: [0, -7, 0] }}
          transition={
            reduceMotion
              ? undefined
              : { duration: 5, repeat: Infinity, ease: "easeInOut" }
          }
        >
          <div className="absolute inset-x-4 bottom-3 top-5 border-2 border-white/10 bg-court-800/50" />

          <img
            src={`${import.meta.env.BASE_URL}images/lafs-character-universe.png`}
            alt=""
            className="relative z-10 block max-h-56 w-full object-contain object-bottom md:max-h-80"
          />

          <div className="absolute bottom-3 right-4 z-20 rotate-3 border-2 border-court-950 bg-coral px-3 py-1 text-[9px] font-black uppercase tracking-widest text-white shadow-[3px_3px_0_#020617]">
            LOVE AT FIRST SPIKE
          </div>
        </motion.div>
      </div>
    </motion.section>
    
  );
}


