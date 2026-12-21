"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Team } from "@/lib/types";
import { toast } from "sonner";
import { Plus, Trash2, Users, AlertTriangle } from "lucide-react";

const TEAM_COLORS = [
  "#EF4444", "#F97316", "#EAB308", "#22C55E",
  "#3B82F6", "#8B5CF6", "#EC4899", "#06B6D4",
];

type Props = {
  gameId: string;
  teams: Team[];
  setTeams: (update: (teams: Team[]) => Team[]) => void;
};

export default function TeamsEditor({ gameId, teams, setTeams }: Props) {
  const supabase = createClient();

  // A name saves on blur, so its draft lives here; a color saves on every change.
  const [teamEdits, setTeamEdits] = useState<Record<string, { name: string; color: string }>>(
    () => Object.fromEntries(teams.map((t) => [t.id, { name: t.name, color: t.color }]))
  );

  async function addTeam() {
    const order = teams.length;
    const color = TEAM_COLORS[order % TEAM_COLORS.length];
    const name = `Team ${order + 1}`;

    const { data, error } = await supabase
      .from("teams")
      .insert({ game_id: gameId, name, color, order })
      .select()
      .single();

    if (error || !data) { toast.error("Failed to add team"); return; }

    setTeams((t) => [...t, data]);
    setTeamEdits((e) => ({ ...e, [data.id]: { name: data.name, color: data.color } }));
  }

  async function removeTeam(teamId: string) {
    const team = teams.find((t) => t.id === teamId);
    if (!confirm(`Remove "${team?.name}"? Its scores and answers in past sessions are deleted too.`)) return;
    const { error } = await supabase.from("teams").delete().eq("id", teamId);
    if (error) { toast.error("Failed to remove team"); return; }

    setTeams((t) => t.filter((team) => team.id !== teamId));
    setTeamEdits((e) => {
      const copy = { ...e };
      delete copy[teamId];
      return copy;
    });
  }

  async function saveTeamName(teamId: string) {
    const edit = teamEdits[teamId];
    const team = teams.find((t) => t.id === teamId);
    if (!edit || !team || edit.name === team.name) return;
    if (!edit.name.trim()) { setTeamEdits((e) => ({ ...e, [teamId]: { ...e[teamId], name: team.name } })); return; }

    const { error } = await supabase.from("teams").update({ name: edit.name.trim() }).eq("id", teamId);
    if (error) { toast.error("Failed to save team name"); return; }
    setTeams((t) => t.map((team) => team.id === teamId ? { ...team, name: edit.name.trim() } : team));
  }

  async function saveTeamColor(teamId: string, color: string) {
    setTeamEdits((e) => ({ ...e, [teamId]: { ...e[teamId], color } }));
    const { error } = await supabase.from("teams").update({ color }).eq("id", teamId);
    if (error) { toast.error("Failed to save team color"); return; }
    setTeams((t) => t.map((team) => team.id === teamId ? { ...team, color } : team));
  }

  return (
    <div className="border-t border-white/8 px-3 py-2.5">
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5">
          <Users className="w-3 h-3 text-[#FFDB58]/50" />
          <span className="text-[10px] font-russo text-[#FFDB58]/70 uppercase tracking-widest">
            Teams ({teams.length})
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        {teams.map((team) => {
          const edit = teamEdits[team.id] ?? { name: team.name, color: team.color };
          return (
            <div key={team.id} className="flex items-center gap-1.5">
              <div className="relative flex-shrink-0">
                <div
                  className="w-5 h-5 rounded-md border border-white/20 cursor-pointer hover:scale-110 transition-transform"
                  style={{ backgroundColor: edit.color }}
                />
                <input
                  type="color"
                  value={edit.color}
                  onChange={(e) => saveTeamColor(team.id, e.target.value)}
                  className="absolute inset-0 opacity-0 w-full h-full cursor-pointer rounded-md"
                />
              </div>

              <input
                value={edit.name}
                onChange={(e) => setTeamEdits((prev) => ({
                  ...prev,
                  [team.id]: { ...prev[team.id], name: e.target.value },
                }))}
                onBlur={() => saveTeamName(team.id)}
                onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                className="flex-1 min-w-0 bg-white/5 border border-white/10 rounded px-1.5 py-0.5 text-xs text-white font-chakra focus:outline-none focus:border-[#FFDB58]/40 focus:bg-white/8"
                style={{ borderLeftColor: edit.color, borderLeftWidth: 2 }}
              />

              <button
                onClick={() => removeTeam(team.id)}
                className="flex-shrink-0 text-white/20 hover:text-red-400 transition-colors"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      <button
        onClick={addTeam}
        className="mt-2 w-full flex items-center justify-center gap-1 py-1.5 rounded-lg border border-dashed border-white/10 text-white/25 text-[10px] hover:border-[#FFDB58]/30 hover:text-[#FFDB58]/50 transition-all font-chakra"
      >
        <Plus className="w-3 h-3" />
        Add Team
      </button>

      {teams.length < 2 && (
        <p className="mt-1.5 text-[9px] text-[#E0115F]/60 font-chakra flex items-center gap-1">
          <AlertTriangle className="w-2.5 h-2.5" />
          Need at least 2 teams to start
        </p>
      )}
    </div>
  );
}
