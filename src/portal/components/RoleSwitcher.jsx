
import { motion, useReducedMotion } from "framer-motion";

export default function RoleSwitcher({
  value,
  onChange,
  options = [
    { id: "host", label: "Host View" },
    { id: "player", label: "Player View" },
  ],
  className = "",
}) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      className={`relative inline-flex items-center rounded-xl border border-white/10 bg-court-950 p-1 ${className}`}
      role="group"
      aria-label="Switch dashboard view"
    >
      {options.map((option) => {
        const active = value === option.id;

        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={active}
            className={`
              relative isolate min-w-24 rounded-lg
              px-4 py-2 text-sm font-black
              transition-colors duration-200
              ${active ? "text-court-950" : "text-white/65 hover:text-white"}
            `}
          >
            {active && (
              <motion.span
                layoutId="role-switcher-active"
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : {
                        type: "spring",
                        stiffness: 380,
                        damping: 28,
                      }
                }
                className="absolute inset-0 -z-10 rounded-lg bg-gradient-to-r from-gold to-coral shadow-lg"
              />
            )}

            {option.label}
          </button>
        );
      })}
    </div>
  );
}
