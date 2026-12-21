import { formatDollars, ordinal, ranks } from "@/lib/game-utils";
import { SAMPLE_TEAMS, sampleHistory } from "@/lib/showcase";

const W = 640;
const H = 260;
const PAD = { l: 52, r: 16, t: 16, b: 32 };

/** Running scores for one sample game, drawn as a line per team, with the final standings beside it. */
export default function ScoreChart() {
  const history = sampleHistory();
  const steps = history.length - 1;
  const all = history.flat();
  const max = Math.ceil(Math.max(...all, 100) / 200) * 200;
  const min = Math.min(...all, 0);
  const x = (i: number) => PAD.l + (i / steps) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b);
  const ticks = [min, 0, max / 2, max].filter((v, i, a) => a.indexOf(v) === i);
  const final = history[steps];
  const places = ranks([...final].sort((a, b) => b - a));
  const sorted = SAMPLE_TEAMS.map((t, i) => ({ ...t, score: final[i] })).sort((a, b) => b.score - a.score);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_16rem] lg:items-center">
      <figure>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width="100%"
          role="img"
          aria-label={`Line chart of each team's score over ${steps} answers. ${sorted
            .map((t, i) => `${ordinal(places[i])}: ${t.name}, ${formatDollars(t.score)}`)
            .join(". ")}.`}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="var(--color-line)" strokeWidth={v === 0 ? 1.5 : 1} />
              <text x={PAD.l - 8} y={y(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-fg-3)">
                {formatDollars(v)}
              </text>
            </g>
          ))}
          <text x={PAD.l} y={H - 8} fontSize="12" fill="var(--color-fg-3)">
            Start
          </text>
          <text x={W - PAD.r} y={H - 8} textAnchor="end" fontSize="12" fill="var(--color-fg-3)">
            Answer {steps}
          </text>
          {SAMPLE_TEAMS.map((t, ti) => (
            <g key={t.id}>
              <polyline
                fill="none"
                stroke={t.color}
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={history.map((h, i) => `${x(i)},${y(h[ti])}`).join(" ")}
              />
              <circle cx={x(steps)} cy={y(final[ti])} r="4.5" fill={t.color} />
            </g>
          ))}
        </svg>
        <figcaption className="mt-2 text-sm text-fg-3">
          Sample game: a miss costs points, and the double on Science $300 lets a team bet big.
        </figcaption>
      </figure>
      <ol className="flex flex-col gap-2">
        {sorted.map((t, i) => (
          <li key={t.id} className="corner-cut flex items-center justify-between rounded-sm bg-ink-850 px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: t.color }} />
              {t.name}
            </span>
            <span className="text-right">
              <span className="block font-russo text-lg text-gold">{formatDollars(t.score)}</span>
              <span className="text-xs text-fg-3">{ordinal(places[i])}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
