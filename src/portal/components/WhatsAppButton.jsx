
import { motion, useReducedMotion } from "framer-motion";

export default function WhatsAppButton({
  phone,
  message = "Hello! I would like to know more about the tournament.",
  children = "Contact on WhatsApp",
  className = "",
  disabled = false,
}) {
  const reduceMotion = useReducedMotion();

  const number = String(phone ?? "").replace(/\D/g, "");

  const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

  const handleClick = () => {
    if (!disabled && number) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <motion.button
      type="button"
      disabled={disabled || !number}
      onClick={handleClick}
      whileHover={
        !reduceMotion && !disabled
          ? { scale: 1.035 }
          : undefined
      }
      whileTap={
        !reduceMotion && !disabled
          ? { scale: 0.95 }
          : undefined
      }
      animate={
        !reduceMotion && !disabled
          ? { boxShadow: [
              "0 0 0 0 rgba(34,197,94,0)",
              "0 0 0 5px rgba(34,197,94,0.12)",
              "0 0 0 0 rgba(34,197,94,0)",
            ] }
          : undefined
      }
      transition={
        reduceMotion
          ? { duration: 0 }
          : {
              boxShadow: {
                duration: 2.4,
                repeat: Infinity,
                ease: "easeInOut",
              },
            }
      }
      className={`
        inline-flex min-h-11 items-center justify-center
        gap-2 rounded-xl border border-emerald-300/20
        bg-emerald-600 px-5 py-3
        text-sm font-black text-white
        shadow-[0_4px_0_#065f46]
        transition-colors hover:bg-emerald-500
        focus-visible:outline focus-visible:outline-2
        focus-visible:outline-offset-4 focus-visible:outline-gold
        disabled:cursor-not-allowed disabled:opacity-40
        ${className}
      `}
    >
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.48 0 .13 5.35.13 11.93c0 2.1.55 4.15 1.6 5.96L0 24l6.28-1.65a11.9 11.9 0 0 0 5.78 1.48h.01c6.58 0 11.93-5.35 11.93-11.93 0-3.19-1.24-6.19-3.48-8.42ZM12.07 21.8a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.73.98.99-3.64-.24-.37a9.88 9.88 0 0 1-1.52-5.25c0-5.47 4.45-9.92 9.92-9.92a9.86 9.86 0 0 1 7.02 2.91 9.86 9.86 0 0 1 2.9 7.02c0 5.47-4.45 9.92-9.94 9.92Zm5.44-7.42c-.3-.15-1.77-.87-2.04-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.8-1.49-1.78-1.66-2.08-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.21 5.08 4.5.71.31 1.27.5 1.7.64.71.23 1.36.2 1.87.12.57-.08 1.77-.72 2.02-1.42.25-.7.25-1.3.17-1.42-.07-.13-.27-.2-.57-.35Z" />
      </svg>

      {children}
    </motion.button>
  );
}
