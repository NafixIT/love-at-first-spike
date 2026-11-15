
import { motion, useReducedMotion } from "framer-motion";
import { POSITIONS } from "../lib/constants.js";
export default function PositionSelector({
  primaryPosition,
  secondaryPositions = [],
  onPrimaryChange,
  onSecondaryChange,
  disabled = false,
}) {
  const reduceMotion = useReducedMotion();

  const selected = new Set([
    primaryPosition,
    ...secondaryPositions,
  ].filter(Boolean));

  const handleSelect = (position) => {
    if (disabled) return;

    if (position === primaryPosition) {
      onPrimaryChange?.("");
      return;
    }

    if (selected.has(position)) {
      onSecondaryChange?.(
        secondaryPositions.filter((item) => item !== position)
      );
      return;
    }

    if (!primaryPosition) {
      onPrimaryChange?.(position);
      return;
    }

    onSecondaryChange?.([...secondaryPositions, position]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {POSITIONS.map((position) => {
          const id = typeof position === "string"
            ? position
            : position.value ?? position.id;

          const label = typeof position === "string"
            ? position
            : position.label ?? position.name ?? id;

          const isPrimary = primaryPosition === id;
          const isSelected = selected.has(id);

          return (
            <motion.button
              key={id}
              type="button"
              disabled={disabled}
              onClick={() => handleSelect(id)}
              whileTap={
                !reduceMotion && !disabled
                  ? { scale: 0.94 }
                  : undefined
              }
              className={`
                rounded-lg border px-4 py-2
                text-sm font-bold transition-colors
                disabled:cursor-not-allowed disabled:opacity-50
                ${
                  isPrimary
                    ? "border-gold bg-gold/15 text-gold shadow-[0_0_12px_rgba(245,184,46,0.15)]"
                    : isSelected
                      ? "border-coral/70 bg-coral/10 text-coral"
                      : "border-white/15 bg-court-900 text-white/65 hover:border-gold/50 hover:text-white"
                }
              `}
            >
              {label}
              {isPrimary && (
                <span className="ml-2 text-[10px] uppercase tracking-wider">
                  Primary
                </span>
              )}
            </motion.button>
          );
        })}
      </div>

      <p className="text-xs text-white/45">
        Select one primary position and any number of secondary positions.
      </p>
    </div>
  );
}
