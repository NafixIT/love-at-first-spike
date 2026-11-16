import SpikeButton from "./SpikeButton.jsx";
import { useState } from "react";
import { useAuth } from "../AuthContext.jsx";
import { DEFAULT_COUNTRY, normalizePhone } from "../lib/phone.js";
import { DEMO_PASSWORD, findUserByPhone } from "../lib/db.js";
import PhoneField from "./PhoneField.jsx";
import ProfileForm from "./ProfileForm.jsx";
import { Button, Card, Field, Logo, inputClass } from "./ui.jsx";

const emptyPhone = { countryCode: DEFAULT_COUNTRY, national: "" };
export default function AuthScreen({ onQuickMatch, onBackToWelcome }) {
  const [mode, setMode] = useState("login");

  return (
    <main className="lafs relative min-h-screen overflow-hidden bg-court-950 px-4 py-6 text-white sm:px-6 lg:px-10">
      {/* Manga-style background details */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "repeating-linear-gradient(125deg, transparent 0px, transparent 34px, rgba(255,255,255,.12) 35px, transparent 37px)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-20 h-96 w-96 rounded-full bg-coral/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-6xl">
        {/* Header */}
        <header className="mb-8 flex items-center justify-between">
          <Logo />
          {onBackToWelcome && (
            <button
              type="button"
              onClick={onBackToWelcome}
              className="border-2 border-white/20 bg-white/5 px-4 py-2 text-sm font-black uppercase tracking-wide transition hover:border-gold hover:text-gold"
            >
              ← Back to Home
            </button>
          )}
        </header>

        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
          {/* Anime introduction */}
          <section className="space-y-5">
            <div className="inline-flex -rotate-2 items-center border-2 border-gold bg-gold px-4 py-2 text-xs font-black uppercase tracking-[0.2em] text-court-950 shadow-[4px_4px_0_#020617]">
              THE COURT IS CALLING
            </div>

            <h1 className="max-w-xl text-4xl font-black uppercase italic leading-[0.95] tracking-tight sm:text-6xl">
              YOUR
              <span className="block text-coral">NEXT</span>
              <span className="block text-white">VOLLEYBALL</span>
              <span className="block text-gold">CHAPTER.</span>
            </h1>

            <p className="max-w-md border-l-4 border-coral pl-4 text-sm leading-relaxed text-white/65 sm:text-base">
              Create tournaments. Build your squad. Step onto the court. Your
              Love at First Spike journey starts here.
            </p>

            <div className="overflow-hidden border-[3px] border-court-700 bg-court-900 shadow-[8px_8px_0_#020617]">
              <img
                src={`${import.meta.env.BASE_URL}images/lafs-character-universe.png`}
                alt="Original Love at First Spike volleyball characters"
                className="block max-h-72 w-full object-cover object-center sm:max-h-96"
              />
              <div className="flex items-center justify-between border-t-2 border-court-700 px-4 py-3">
                <span className="text-xs font-black uppercase tracking-widest text-gold">
                  LAFS CHARACTER UNIVERSE
                </span>
                <span className="text-xs font-black italic text-white/40">
                  VOL. 01
                </span>
              </div>
            </div>

            <div className="hidden flex-wrap gap-2 sm:flex">
              {["CREATE", "COMPETE", "CONNECT"].map((item, index) => (
                <span
                  key={item}
                  className="border border-white/20 bg-white/5 px-3 py-2 text-[10px] font-black tracking-[0.2em] text-white/65"
                >
                  0{index + 1} / {item}
                </span>
              ))}
            </div>
          </section>

          {/* Login / Signup panel */}
          <section className="relative">
            <div className="absolute -right-2 -top-3 z-20 rotate-6 border-2 border-court-950 bg-gold px-3 py-1 text-[10px] font-black uppercase tracking-widest text-court-950 shadow-[3px_3px_0_#020617]">
              PLAYER ACCESS
            </div>

            <div className="border-[3px] border-court-700 bg-court-900 p-4 shadow-[8px_8px_0_#020617] sm:p-6">
              <div className="mb-5 border-b-2 border-white/10 pb-4">
                <p className="text-xs font-black uppercase tracking-[0.25em] text-coral">
                  LOVE AT FIRST SPIKE
                </p>
                <h2 className="mt-2 text-2xl font-black uppercase italic">
                  {mode === "login" ? "WELCOME BACK!" : "JOIN THE SQUAD!"}
                </h2>
                <p className="mt-1 text-xs text-white/45">
                  {mode === "login"
                    ? "Your court is waiting for you."
                    : "Every great player starts somewhere."}
                </p>
              </div>

              <div className="mb-5 grid grid-cols-2 gap-2 border-2 border-court-950 bg-court-950 p-1.5">
                {[
                  ["login", "LOG IN"],
                  ["signup", "SIGN UP"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMode(id)}
                    aria-pressed={mode === id}
                    className={`py-3 text-sm font-black uppercase italic tracking-wider transition ${
                      mode === id
                        ? "bg-gradient-to-r from-gold to-coral text-court-950 shadow-[3px_3px_0_#020617]"
                        : "text-white/45 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="min-w-0">
                {mode === "login" ? <LoginForm /> : <SignupFlow />}
              </div>
            </div>

            {onQuickMatch && (
              <button
                type="button"
                onClick={onQuickMatch}
                className="mt-5 w-full border-2 border-white/20 bg-white/5 px-4 py-3 text-sm font-black uppercase tracking-wide text-white/70 transition hover:border-sky-400 hover:text-sky-300"
              >
                Skip login: Start a quick match →
              </button>
            )}
          </section>
        </div>

        <footer className="mt-10 border-t border-white/10 pt-4 text-center text-[10px] font-bold uppercase tracking-[0.25em] text-white/30">
          LOVE AT FIRST SPIKE · EVERY POINT TELLS A STORY
        </footer>
      </div>
    </main>
  );
}

function LoginForm() {
  const { login } = useAuth();
  const [phone, setPhone] = useState(emptyPhone);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const p = normalizePhone(phone.countryCode, phone.national);
    if (!p.ok) return setError(p.error);
    if (!password) return setError("Enter your password.");
    setBusy(true);
    const res = await login(p.e164, password);
    setBusy(false);
    if (!res.ok) setError(res.error);
  };

  const fillDemo = async (national) => {
    setPhone({ countryCode: "880", national });
    setPassword(DEMO_PASSWORD);
    setError("");
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <h1 className="text-xl font-black uppercase italic">Welcome back</h1>
      <PhoneField value={phone} onChange={setPhone} />
      <Field label="Password">
        <input
          type="password"
          autoComplete="current-password"
          className={inputClass}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      {error && (
        <p className="rounded-lg bg-crimson/10 px-3 py-2 text-sm font-semibold text-crimson">
          {error}
        </p>
      )}
      <SpikeButton type="submit" className="w-full" disabled={busy}>
        {busy ? "Logging in…" : "Log in"}
      </SpikeButton>

      <div className="rounded-xl bg-gold/20 p-3 text-xs text-court-800">
        <div className="mb-2 font-bold">
          Demo accounts (password: {DEMO_PASSWORD})
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="light"
            onClick={() => fillDemo("1700000000")}
          >
            Host + Player
          </Button>
          <Button
            size="sm"
            variant="light"
            onClick={() => fillDemo("1711000001")}
          >
            Player (Tanvir)
          </Button>
        </div>
      </div>
    </form>
  );
}

function SignupFlow() {
  const { signup } = useAuth();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState(emptyPhone);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState("player"); // player | host
  const [alsoPlaying, setAlsoPlaying] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const roles =
    role === "player"
      ? ["player"]
      : alsoPlaying
        ? ["host", "player"]
        : ["host"];
  const needsProfile = roles.includes("player");

  const finish = async (profile) => {
    const p = normalizePhone(phone.countryCode, phone.national);
    setBusy(true);
    const res = await signup({
      phone: p.e164,
      password,
      displayName: name,
      roles,
      profile,
    });
    setBusy(false);
    if (!res.ok) {
      setErrors({ form: res.error });
      setStep(1);
    }
  };

  const next = async (e) => {
    e.preventDefault();
    const found = {};
    const p = normalizePhone(phone.countryCode, phone.national);
    if (!name.trim()) found.name = "Enter your name.";
    if (!p.ok) found.phone = p.error;
    else if (findUserByPhone(p.e164))
      found.phone = "That number already has an account. Log in instead.";
    if (password.length < 6) found.password = "Use at least 6 characters.";
    if (confirm !== password) found.confirm = "Passwords do not match.";
    setErrors(found);
    if (Object.keys(found).length) return;
    if (needsProfile) setStep(2);
    else finish(null);
  };

  if (step === 2) {
    return (
      <div className="space-y-4">
        <h1 className="text-xl font-black uppercase italic">
          Your player profile
        </h1>
        <p className="text-sm text-court-600">
          Hosts see this when you register for a tournament.
        </p>
        <ProfileForm
          defaultName={name}
          defaultPhone={phone}
          submitLabel={busy ? "Creating account…" : "Create account"}
          onBack={() => setStep(1)}
          onSubmit={finish}
        />
      </div>
    );
  }

  return (
    <form onSubmit={next} className="space-y-4">
      <h1 className="text-xl font-black uppercase italic">Join the squad</h1>
      {errors.form && (
        <p className="rounded-lg bg-crimson/10 px-3 py-2 text-sm font-semibold text-crimson">
          {errors.form}
        </p>
      )}

      <Field label="Your name" error={errors.name}>
        <input
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          autoComplete="name"
        />
      </Field>
      <PhoneField value={phone} onChange={setPhone} error={errors.phone} />
      <Field
        label="Password"
        error={errors.password}
        hint="At least 6 characters."
      >
        <input
          type="password"
          autoComplete="new-password"
          className={inputClass}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Field label="Confirm password" error={errors.confirm}>
        <input
          type="password"
          autoComplete="new-password"
          className={inputClass}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </Field>

      <div>
        <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-court-600">
          I am a…
        </span>
        <div className="grid grid-cols-2 gap-3">
          {[
            ["player", "🏐", "Player", "Join tournaments"],
            ["host", "📋", "Host", "Run tournaments"],
          ].map(([id, icon, title, sub]) => (
            <button
              key={id}
              type="button"
              onClick={() => setRole(id)}
              className={`rounded-2xl border-2 p-3 text-left transition ${
                role === id
                  ? "border-coral bg-coral/10"
                  : "border-court-900/10 bg-chalk hover:border-coral/50"
              }`}
            >
              <div className="text-2xl">{icon}</div>
              <div className="font-black">{title}</div>
              <div className="text-xs text-court-600">{sub}</div>
            </button>
          ))}
        </div>
        {role === "host" && (
          <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl bg-gold/20 p-3">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 accent-crimson"
              checked={alsoPlaying}
              onChange={(e) => setAlsoPlaying(e.target.checked)}
            />
            <span className="text-sm font-semibold text-court-900">
              I am also playing in tournaments
              <span className="block text-xs font-normal text-court-600">
                One account: switch between Host View and Player View any time.
              </span>
            </span>
          </label>
        )}
      </div>

      <SpikeButton type="submit" className="w-full" disabled={busy}>
        {needsProfile ? "Next: player profile" : "Create host account"}
      </SpikeButton>
    </form>
  );
}
