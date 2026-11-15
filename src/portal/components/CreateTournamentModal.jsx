import { useState } from "react";
import { BEST_OF, FORMATS, TEAM_SIZES } from "../lib/constants.js";
import { Button, Chip, Field, Modal, inputClass } from "./ui.jsx";

const today = () => new Date().toISOString().slice(0, 10);

export default function CreateTournamentModal({ onClose, onCreate }) {
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [format, setFormat] = useState(FORMATS[0]);
  const [teamSize, setTeamSize] = useState("6v6");
  const [bestOf, setBestOf] = useState(3);
  const [entryFee, setEntryFee] = useState("");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState({});

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!name.trim()) next.name = "Give the tournament a name.";
    if (!date) next.date = "Pick a date.";
    else if (date < today()) next.date = "The date is in the past.";
    setErrors(next);
    if (Object.keys(next).length) return;
    onCreate({ name, date, format, teamSize, bestOf, entryFee, notes });
  };

  return (
    <Modal title="Create new tournament" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Tournament name" error={errors.name}>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dhaka Spike Open" />
        </Field>
        <Field label="Date" error={errors.date}>
          <input type="date" className={inputClass} min={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field group label="Format">
          <div className="flex flex-wrap gap-2">
            {FORMATS.map((f) => (
              <Chip key={f} active={format === f} onClick={() => setFormat(f)}>{f}</Chip>
            ))}
          </div>
        </Field>
        <Field group label="Team size" hint="The live match engine currently supports 6v6 only.">
          <div className="flex gap-2">
            {TEAM_SIZES.map((s) => (
              <Chip key={s} active={teamSize === s} onClick={() => setTeamSize(s)}>{s}</Chip>
            ))}
          </div>
        </Field>
        <Field group label="Sets per match">
          <div className="flex gap-2">
            {BEST_OF.map((n) => (
              <Chip key={n} active={bestOf === n} onClick={() => setBestOf(n)}>Best of {n}</Chip>
            ))}
          </div>
        </Field>
        <Field label="Entry fee (optional)">
          <input className={inputClass} value={entryFee} onChange={(e) => setEntryFee(e.target.value)} placeholder="e.g. ৳500 per player, or Free" />
        </Field>
        <Field label="Notes (optional)">
          <textarea className={`${inputClass} min-h-20`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} placeholder="Venue, what to bring, schedule…" />
        </Field>
        <Button type="submit" size="lg" className="w-full">Create tournament</Button>
      </form>
    </Modal>
  );
}
