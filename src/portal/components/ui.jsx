// Small reusable pieces styled with Tailwind. Theme colours (court-*, coral, gold...) are
// defined in src/tailwind.css.
import { useEffect } from "react";

export function Logo({ size = "md" }) {
  const big = size === "lg";
  return (
    <div className="flex items-center gap-2 select-none">
      <span className={`${big ? "text-4xl" : "text-2xl"} leading-none`} aria-hidden>🏐</span>
      <span className={`${big ? "text-2xl" : "text-lg"} font-black italic uppercase tracking-tight leading-none text-white`}>
        Love at First <span className="text-gold">Spike</span>
        <span className="text-coral ml-1" aria-hidden>♥</span>
      </span>
    </div>
  );
}

const BUTTONS = {
  primary: "bg-gradient-to-r from-coral to-crimson text-white shadow-lg shadow-crimson/25 hover:brightness-110",
  gold: "bg-gold text-court-900 hover:brightness-105",
  ghost: "bg-white/10 text-white hover:bg-white/20",
  light: "bg-court-900/5 text-court-800 hover:bg-court-900/10",
  whatsapp: "bg-[#25D366] text-court-950 hover:brightness-105",
  danger: "bg-crimson/10 text-crimson hover:bg-crimson/20",
};

export function Button({ variant = "primary", size = "md", className = "", ...props }) {
  const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-4 py-2.5 text-sm", lg: "px-5 py-3 text-base" };
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold transition disabled:opacity-40 disabled:cursor-not-allowed ${sizes[size]} ${BUTTONS[variant]} ${className}`}
    />
  );
}

// A link that looks like a button (used for WhatsApp / wa.me).
export function LinkButton({ variant = "whatsapp", size = "sm", className = "", ...props }) {
  const sizes = { sm: "px-3 py-1.5 text-sm", md: "px-4 py-2.5 text-sm" };
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-bold transition ${sizes[size]} ${BUTTONS[variant]} ${className}`}
    />
  );
}

export function Card({ className = "", ...props }) {
  return <div {...props} className={`rounded-2xl bg-white text-court-900 shadow-xl shadow-black/20 ${className}`} />;
}

// `group` renders a <div role="group"> instead of a <label>. Use it when the children are
// several buttons (chips) or several inputs, so each control keeps its own accessible name.
export function Field({ label, hint, error, group = false, children }) {
  const Tagname = group ? "div" : "label";
  return (
    <Tagname className="block" {...(group ? { role: "group", "aria-label": label } : {})}>
      <span className="mb-1 block text-xs font-bold uppercase tracking-wide text-court-600">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-court-600/80">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-semibold text-crimson">{error}</span>}
    </Tagname>
  );
}

export const inputClass =
  "w-full rounded-xl border border-court-900/15 bg-chalk px-3 py-2.5 text-court-900 placeholder:text-court-600/50 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/30";

export function Chip({ active, onClick, children, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition disabled:opacity-30 ${
        active ? "border-coral bg-coral text-white" : "border-court-900/15 bg-chalk text-court-800 hover:border-coral/60"
      }`}
    >
      {children}
    </button>
  );
}

export function Tag({ tone = "navy", children }) {
  const tones = {
    navy: "bg-court-900/8 text-court-700",
    gold: "bg-gold/25 text-court-900",
    coral: "bg-coral/15 text-crimson",
    green: "bg-emerald-500/15 text-emerald-700",
    gray: "bg-slate-200 text-slate-600",
  };
  return <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold ${tones[tone]}`}>{children}</span>;
}

// Bottom sheet on phones, centred dialog on larger screens.
export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-court-950/80 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="lafs max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white text-court-900 shadow-2xl sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-court-900/10 bg-white px-5 py-4">
          <h2 className="text-lg font-black uppercase italic tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full bg-court-900/5 px-3 py-1 text-lg leading-none hover:bg-court-900/10">
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({ emoji = "🏐", title, children }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/20 p-8 text-center text-white/70">
      <div className="mb-2 text-3xl">{emoji}</div>
      <div className="font-bold text-white">{title}</div>
      {children && <div className="mt-1 text-sm">{children}</div>}
    </div>
  );
}
