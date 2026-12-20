// The JSON import file (format in prd.md and public/jeopardy-template.json), checked before the editor
// sends it to the import_game database function.
interface ImportQuestion {
  text: string;
  answer?: string;
  points: number;
  is_double?: boolean;
  double_type?: "wagerable" | "static_max";
  double_max_wager?: number;
}
interface ImportCategory { name: string; questions: ImportQuestion[] }
interface ImportRound { name: string; categories: ImportCategory[] }
interface ImportFinalJeopardy { category: string; text: string; answer: string }
export interface ImportData { rounds: ImportRound[]; final_jeopardy?: ImportFinalJeopardy }

export function validateImportData(raw: unknown): ImportData {
  if (!raw || typeof raw !== "object") throw new Error("Invalid JSON: expected an object");
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.rounds)) throw new Error("JSON must have a top-level \"rounds\" array");
  if (obj.rounds.length === 0) throw new Error("\"rounds\" array is empty");

  for (let ri = 0; ri < obj.rounds.length; ri++) {
    const r = obj.rounds[ri] as Record<string, unknown>;
    if (!r.name || typeof r.name !== "string") throw new Error(`rounds[${ri}] missing \"name\"`);
    if (!Array.isArray(r.categories)) throw new Error(`rounds[${ri}] missing \"categories\" array`);

    for (let ci = 0; ci < (r.categories as unknown[]).length; ci++) {
      const c = (r.categories as Record<string, unknown>[])[ci];
      if (!c.name || typeof c.name !== "string") throw new Error(`rounds[${ri}].categories[${ci}] missing \"name\"`);
      if (!Array.isArray(c.questions)) throw new Error(`rounds[${ri}].categories[${ci}] missing \"questions\" array`);

      for (let qi = 0; qi < (c.questions as unknown[]).length; qi++) {
        const q = (c.questions as Record<string, unknown>[])[qi];
        const at = `rounds[${ri}].categories[${ci}].questions[${qi}]`;
        if (typeof q.text !== "string" || !q.text) throw new Error(`${at} missing \"text\"`);
        if (!Number.isInteger(q.points) || (q.points as number) < 0) throw new Error(`${at} needs whole-number \"points\" >= 0`);
        if (q.double_type !== undefined && q.double_type !== "wagerable" && q.double_type !== "static_max") {
          throw new Error(`${at} \"double_type\" must be "wagerable" or "static_max"`);
        }
      }
    }
  }

  if (obj.final_jeopardy !== undefined && obj.final_jeopardy !== null) {
    const fj = obj.final_jeopardy as Record<string, unknown>;
    if (typeof fj.category !== "string" || !fj.category) throw new Error("final_jeopardy.category must be a non-empty string");
    if (typeof fj.text !== "string" || !fj.text) throw new Error("final_jeopardy.text must be a non-empty string");
    if (typeof fj.answer !== "string" || !fj.answer) throw new Error("final_jeopardy.answer must be a non-empty string");
  }

  return obj as unknown as ImportData;
}
