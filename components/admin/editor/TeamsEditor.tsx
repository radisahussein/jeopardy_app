"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { Check, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Team } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { useConfirm } from "@/components/ui/confirm-dialog";
import type { Save } from "./save-status";

const COLOURS = [
  { hex: "#EF4444", name: "Red" },
  { hex: "#F97316", name: "Orange" },
  { hex: "#EAB308", name: "Yellow" },
  { hex: "#22C55E", name: "Green" },
  { hex: "#3B82F6", name: "Blue" },
  { hex: "#8B5CF6", name: "Purple" },
  { hex: "#EC4899", name: "Pink" },
  { hex: "#06B6D4", name: "Cyan" },
];
const MAX_TEAMS = 8;

const colourName = (hex: string) => COLOURS.find((c) => c.hex.toLowerCase() === hex.toLowerCase())?.name ?? "Custom colour";

type Props = {
  gameId: string;
  teams: Team[];
  setTeams: (update: (teams: Team[]) => Team[]) => void;
  save: Save;
  confirm: ReturnType<typeof useConfirm>[0];
};

export default function TeamsEditor({ gameId, teams, setTeams, save, confirm }: Props) {
  const supabase = createClient();
  // A name saves when its field loses focus, so what the host is typing lives here until then.
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  function addTeam() {
    const order = teams.length;
    const color = COLOURS.find((c) => !teams.some((t) => t.color.toLowerCase() === c.hex.toLowerCase()))?.hex ?? COLOURS[0].hex;
    void save(async () => {
      const { data, error } = await supabase
        .from("teams")
        .insert({ game_id: gameId, name: `Team ${order + 1}`, color, order })
        .select()
        .single();
      if (error || !data) return false;
      setTeams((t) => [...t, data]);
      return true;
    });
  }

  function removeTeam(team: Team) {
    confirm({
      title: `Delete ${team.name}?`,
      description: "Its scores and answers in past games are deleted too.",
      confirm: "Delete",
      onConfirm: () =>
        save(async () => {
          const { error } = await supabase.from("teams").delete().eq("id", team.id);
          if (error) return false;
          setTeams((t) => t.filter((x) => x.id !== team.id));
          return true;
        }),
    });
  }

  function saveName(team: Team) {
    const name = drafts[team.id]?.trim();
    setDrafts((d) => {
      const rest = { ...d };
      delete rest[team.id];
      return rest;
    });
    if (!name || name === team.name) return;
    setTeams((t) => t.map((x) => (x.id === team.id ? { ...x, name } : x)));
    void save(async () => !(await supabase.from("teams").update({ name }).eq("id", team.id)).error);
  }

  function saveColour(team: Team, color: string) {
    setTeams((t) => t.map((x) => (x.id === team.id ? { ...x, color } : x)));
    void save(async () => !(await supabase.from("teams").update({ color }).eq("id", team.id)).error);
  }

  return (
    <section aria-labelledby="teams-heading" className="flex flex-col gap-2">
      <h2 id="teams-heading" className="text-sm font-semibold text-fg-2">
        Teams <span className="font-normal text-fg-3">({teams.length})</span>
      </h2>
      <ul className="flex flex-col gap-2">
        {teams.map((team, i) => (
          <li key={team.id} className="flex items-center gap-1">
            <ColourPicker team={team} onPick={(c) => saveColour(team, c)} />
            <Input
              aria-label={`Team ${i + 1} name`}
              value={drafts[team.id] ?? team.name}
              onChange={(e) => setDrafts((d) => ({ ...d, [team.id]: e.target.value }))}
              onBlur={() => saveName(team)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
              className="h-10 flex-1 pointer-coarse:h-12"
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete team ${team.name}`}
              onClick={() => removeTeam(team)}
              className="size-8 pointer-coarse:size-10"
            >
              <Trash2 aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="ghost" onClick={addTeam} disabled={teams.length >= MAX_TEAMS} className="justify-start" aria-describedby="teams-note">
        <Plus aria-hidden />
        Add team
      </Button>
      <p id="teams-note" className="text-sm text-fg-2">
        {teams.length < 2
          ? "Need at least 2 teams to launch."
          : teams.length >= MAX_TEAMS
            ? `A game can have up to ${MAX_TEAMS} teams.`
            : null}
      </p>
    </section>
  );
}

/** Eight colours that read apart on the TV, chosen from a small panel instead of a free colour picker. */
function ColourPicker({ team, onPick }: { team: Team; onPick: (hex: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={`Team colour for ${team.name}: ${colourName(team.color)}`}
        className="grid size-10 shrink-0 place-items-center rounded-md transition-colors duration-150 ease-out hover:bg-ink-800 pointer-coarse:size-12"
      >
        <span aria-hidden className="size-6 rounded-full border border-line-strong" style={{ backgroundColor: team.color }} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={4} className="z-50">
          <Popover.Popup className="flex origin-(--transform-origin) flex-col gap-2 rounded-lg bg-card p-3 shadow-float transition-[transform,opacity] duration-150 ease-out data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <Popover.Title className="text-sm font-semibold text-fg-2">Team colour</Popover.Title>
            <div className="grid grid-cols-4 gap-1">
              {COLOURS.map((c) => {
                const selected = c.hex.toLowerCase() === team.color.toLowerCase();
                return (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.name}
                    aria-pressed={selected}
                    onClick={() => {
                      onPick(c.hex);
                      setOpen(false);
                    }}
                    className={`grid size-10 place-items-center rounded-md transition-colors duration-150 ease-out hover:bg-ink-700 ${
                      selected ? "bg-ink-700 shadow-[inset_0_0_0_2px_var(--color-gold)]" : ""
                    }`}
                  >
                    <span aria-hidden className="grid size-7 place-items-center rounded-full" style={{ backgroundColor: c.hex }}>
                      {selected && <Check className="size-4 text-ink-950" strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
