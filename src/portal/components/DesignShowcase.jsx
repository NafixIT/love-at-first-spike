
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

import SpikeButton from "./SpikeButton.jsx";
import RoleSwitcher from "./RoleSwitcher.jsx";
import PositionSelector from "./PositionSelector.jsx";
import WhatsAppButton from "./WhatsAppButton.jsx";
import { Logo } from "./ui.jsx";

function MangaPanel({ number, eyebrow, title, children, className = "" }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 28, rotate: -1 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className={`relative overflow-hidden border-2 border-court-950 bg-[#f8fafc] p-5 text-court-950 shadow-[7px_7px_0_#020617] sm:p-7 ${className}`}
      style={{
        clipPath: "polygon(0 0, 100% 0, 100% 94%, 96% 100%, 0 100%)",
      }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.09]"
        style={{
          backgroundImage:
            "radial-gradient(#0f172a 1px, transparent 1px)",
          backgroundSize: "7px 7px",
        }}
      />

      <div className="relative">
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="bg-court-950 px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em] text-gold">
            {eyebrow}
          </span>
          <span className="text-xs font-black italic text-court-600">
            FILE {number}
          </span>
        </div>

        <h2 className="mb-5 text-2xl font-black uppercase italic tracking-tight sm:text-3xl">
          {title}
        </h2>

        {children}
      </div>
    </motion.section>
  );
}

function ActionHeading() {
  return (
    <div className="relative overflow-hidden border-y-4 border-court-950 bg-gradient-to-r from-coral via-[#ff7445] to-gold px-5 py-7 text-court-950 shadow-[0_7px_0_#020617] sm:px-8">
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(125deg, transparent 0 12px, #fff 13px 15px, transparent 16px 25px)",
        }}
      />

      <div className="relative">
        <p className="text-xs font-black uppercase tracking-[0.35em]">
          The court is calling
        </p>
        <h1 className="mt-1 text-5xl font-black italic uppercase leading-none tracking-tighter sm:text-7xl">
          Game On!
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="border-2 border-court-950 bg-court-950 px-3 py-1 text-xs font-black uppercase text-white">
            Anime × Manga
          </span>
          <span className="text-xs font-black uppercase tracking-widest">
            Love at First Spike
          </span>
        </div>
      </div>

      <span className="absolute -right-2 -top-5 rotate-12 text-8xl font-black italic text-white/20">
        VS
      </span>
    </div>
  );
}

export default function DesignShowcase() {
  const [role, setRole] = useState("host");
  const [primary, setPrimary] = useState("setter");
  const [secondary, setSecondary] = useState(["outside", "libero"]);
  const [success, setSuccess] = useState(false);

  return (
    <main className="lafs relative min-h-screen overflow-hidden bg-court-950 px-3 py-5 text-white sm:px-7 sm:py-8">
      {/* Background manga texture */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.12]"
        style={{
          backgroundImage:
            "radial-gradient(#94a3b8 1px, transparent 1px)",
          backgroundSize: "12px 12px",
        }}
      />

      <div className="relative mx-auto max-w-6xl space-y-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Logo size="lg" />
          <span className="border-2 border-gold px-3 py-2 text-[10px] font-black uppercase tracking-widest text-gold">
            Development Arena
          </span>
        </header>

        <ActionHeading />

        {/* Intro banner */}
        <div className="grid gap-5 md:grid-cols-[1.2fr_0.8fr]">
          <div className="relative border-l-[7px] border-coral bg-court-900 p-5 sm:p-7">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-gold">
              Welcome to the arena
            </p>
            <h2 className="mt-3 text-3xl font-black uppercase italic leading-tight sm:text-4xl">
              Every player has
              <span className="block text-coral">a story to spike.</span>
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60">
              Build your team, choose your position, challenge your rivals
              and create your tournament story.
            </p>
          </div>

          <div className="relative flex min-h-48 flex-col justify-between overflow-hidden border-2 border-gold bg-gradient-to-br from-[#173358] to-court-950 p-5">
            <span className="text-xs font-black uppercase tracking-widest text-gold">
              Match mentality
            </span>
            <div>
              <p className="text-5xl font-black italic tracking-tighter text-white">
                NO
                <span className="text-coral"> FEAR.</span>
              </p>
              <p className="text-5xl font-black italic tracking-tighter text-gold">
                JUST SPIKE.
              </p>
            </div>
            <span className="self-end text-xs font-black uppercase tracking-widest text-white/40">
              LAFS · VOLLEYBALL
            </span>
          </div>
        </div>


        {/* LAFS Character Universe */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-white/20 pb-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.3em] text-gold">
                Meet the squad
              </p>
              <h2 className="mt-1 text-3xl font-black uppercase italic sm:text-4xl">
                Character universe
              </h2>
            </div>

            <span className="border border-coral px-3 py-2 text-[10px] font-black uppercase tracking-widest text-coral">
              Original LAFS cast
            </span>
          </div>

          <div className="relative overflow-hidden border-[3px] border-court-950 bg-court-900 shadow-[8px_8px_0_#e11d48]">
            <img
              src={`${import.meta.env.BASE_URL}images/lafs-character-universe.png`}
              alt="Three original Love at First Spike volleyball characters: the Setter, the Ace and the Libero"
              className="block w-full object-cover"
              style={{ display: "block", minHeight: "200px" }}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-white/20 bg-court-950 px-4 py-4 sm:px-6">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.25em] text-gold">
                  Three roles. One team.
                </p>
                <p className="mt-1 text-sm font-bold text-white">
                  Every player has a story to tell.
                </p>
              </div>

              <span className="text-2xl font-black italic text-coral">
                LAFS × 01
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="border-l-4 border-sky-400 bg-court-900 p-4">
              <p className="text-xs font-black uppercase tracking-widest text-sky-300">
                #10 · The Setter
              </p>
              <h3 className="mt-2 text-xl font-black uppercase italic">
                The Strategist
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-white/55">
                Reads the court, controls the tempo and creates opportunities.
              </p>
            </div>

            <div className="border-l-4 border-coral bg-court-900 p-4">
              <p className="text-xs font-black uppercase tracking-widest text-coral">
                #1 · The Ace
              </p>
              <h3 className="mt-2 text-xl font-black uppercase italic">
                The Attacker
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-white/55">
                Brings energy, confidence and powerful attacking plays.
              </p>
            </div>

            <div className="border-l-4 border-gold bg-court-900 p-4">
              <p className="text-xs font-black uppercase tracking-widest text-gold">
                #4 · The Libero
              </p>
              <h3 className="mt-2 text-xl font-black uppercase italic">
                The Defender
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-white/55">
                Protects the court with speed, focus and determination.
              </p>
            </div>
          </div>
        </section>

        {/* Component showcase */}
        <div className="flex items-end justify-between border-b-2 border-white/20 pb-3">

          <div>
            <p className="text-xs font-black uppercase tracking-[0.3em] text-gold">
              Equipment check
            </p>
            <h2 className="mt-1 text-3xl font-black uppercase italic sm:text-4xl">
              Battle controls
            </h2>
          </div>
          <span className="hidden text-xs font-black text-white/40 sm:block">
            04 COMPONENTS
          </span>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <MangaPanel
            number="01"
            eyebrow="Power move"
            title="Spike button"
          >
            <div className="space-y-4">
              <SpikeButton
                success={success}
                onClick={() => setSuccess((v) => !v)}
              >
                {success ? "Impact achieved!" : "Launch attack"}
              </SpikeButton>

              <p className="text-xs font-semibold text-court-600">
                Click to test the impact animation.
              </p>
            </div>
          </MangaPanel>

          <MangaPanel
            number="02"
            eyebrow="Choose your side"
            title="Role switcher"
          >
            <RoleSwitcher value={role} onChange={setRole} />

            <p className="mt-5 border-l-4 border-coral pl-3 text-sm font-bold text-court-700">
              Current mode: {role === "host" ? "TEAM CAPTAIN" : "PLAYER"}
            </p>
          </MangaPanel>

          <MangaPanel
            number="03"
            eyebrow="Build your player"
            title="Position selection"
            className="md:col-span-2"
          >
            <p className="mb-5 max-w-2xl text-sm leading-relaxed text-court-600">
              Every position matters. Choose your primary position and
              build your tactical versatility.
            </p>

            <PositionSelector
              primaryPosition={primary}
              secondaryPositions={secondary}
              onPrimaryChange={setPrimary}
              onSecondaryChange={setSecondary}
            />
          </MangaPanel>

          <MangaPanel
            number="04"
            eyebrow="Team communication"
            title="Contact the squad"
            className="md:col-span-2"
          >
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div className="max-w-lg">
                <h3 className="text-xl font-black uppercase italic">
                  Ready to assemble?
                </h3>
                <p className="mt-2 text-sm text-court-600">
                  Connect with tournament participants through WhatsApp.
                </p>
              </div>

              <WhatsAppButton phone="" disabled>
                Contact the squad
              </WhatsAppButton>
            </div>
          </MangaPanel>
        </div>

        {/* Final action banner */}
        <div className="relative overflow-hidden border-2 border-coral bg-court-900 p-6 text-center shadow-[6px_6px_0_#e11d48] sm:p-9">
          <p className="text-xs font-black uppercase tracking-[0.35em] text-gold">
            Your tournament. Your story.
          </p>
          <h2 className="mt-3 text-3xl font-black uppercase italic sm:text-5xl">
            Are you ready to
            <span className="block text-coral">take the court?</span>
          </h2>
          <p className="mt-4 text-xs font-bold uppercase tracking-widest text-white/40">
            Love at First Spike · Development Preview
          </p>
        </div>
      </div>
    </main>
  );
}
