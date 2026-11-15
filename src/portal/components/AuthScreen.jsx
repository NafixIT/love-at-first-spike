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
  const [mode, setMode] = useState("login"); // login | signup

  return (
    <main className="lafs min-h-screen bg-gradient-to-b from-court-950 via-court-900 to-court-800 px-4 py-8 text-white">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Logo />
          {onBackToWelcome && (
            <button
              type="button"
              onClick={onBackToWelcome}
              className="text-sm text-white/60 hover:text-white"
            >
              ← Home
            </button>
          )}
        </div>

        <div className="mb-4 grid grid-cols-2 rounded-2xl bg-white/10 p-1">
          {[
            ["login", "Log in"],
            ["signup", "Sign up"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`rounded-xl py-2.5 text-sm font-black uppercase tracking-wide transition ${
                mode === id
                  ? "bg-gold text-court-900"
                  : "text-white/70 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <Card className="p-5">
          {mode === "login" ? <LoginForm /> : <SignupFlow />}
        </Card>

        {onQuickMatch && (
          <button
            type="button"
            onClick={onQuickMatch}
            className="mt-5 w-full rounded-2xl border border-white/20 py-3 text-sm font-bold text-white/80 hover:bg-white/10"
          >
            Skip login: start a quick match →
          </button>
        )}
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
