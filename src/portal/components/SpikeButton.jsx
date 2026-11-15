
import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export default function SpikeButton({
  children,
  className = "",
  type = "button",
  disabled = false,
  success = false,
  onClick,
  ...props
}) {
  const [ripple, setRipple] = useState(null);
  const reduceMotion = useReducedMotion();

  const handleClick = (event) => {
    if (!disabled && !reduceMotion) {
      const rect = event.currentTarget.getBoundingClientRect();

      setRipple({
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        id: Date.now(),
      });
    }

    onClick?.(event);
  };

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={handleClick}
      whileHover={
        !reduceMotion && !disabled
          ? { y: -3 }
          : undefined
      }
      whileTap={
        !reduceMotion && !disabled
          ? { scale: 0.95, y: 2 }
          : undefined
      }
      animate={
        success && !reduceMotion
          ? { scale: [1, 1.035, 1] }
          : { scale: 1 }
      }
      transition={{
        duration: 0.22,
        ease: "easeOut",
      }}
      className={`
        relative isolate inline-flex min-h-12
        items-center justify-center gap-2
        overflow-hidden rounded-xl
        border border-white/15
        bg-gradient-to-r from-coral to-crimson
        px-6 py-3
        font-black tracking-wide text-white
        shadow-[0_5px_0_#881337,0_12px_24px_rgba(225,29,72,0.25)]
        transition-shadow duration-200
        hover:brightness-110
        active:shadow-[0_2px_0_#881337]
        focus-visible:outline focus-visible:outline-2
        focus-visible:outline-offset-4 focus-visible:outline-gold
        disabled:cursor-not-allowed disabled:opacity-50
        ${className}
      `}
      {...props}
    >
      {ripple && (
        <motion.span
          key={ripple.id}
          initial={{ scale: 0, opacity: 0.45 }}
          animate={{ scale: 18, opacity: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          onAnimationComplete={() => setRipple(null)}
          className="pointer-events-none absolute z-[-1] h-3 w-3 rounded-full bg-white"
          style={{
            left: ripple.x,
            top: ripple.y,
          }}
        />
      )}

      <span className="relative z-10">{children}</span>
    </motion.button>
  );
}
