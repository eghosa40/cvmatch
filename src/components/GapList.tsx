import { CheckCircle2, XCircle, Zap } from 'lucide-react'

interface GapListProps {
  strengths: string[]
  gaps: string[]
  quickWins: string[]
}

export default function GapList({ strengths, gaps, quickWins }: GapListProps) {
  return (
    <div className="space-y-4">
      {/* Strengths */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-green-500" />
          Strengths
        </h2>
        <ul className="space-y-2">
          {strengths.map((s, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-500" />
              {s}
            </li>
          ))}
        </ul>
      </div>

      {/* Gaps */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          <XCircle className="h-4 w-4 text-red-500" />
          Gaps
        </h2>
        <ul className="space-y-2">
          {gaps.map((g, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              {g}
            </li>
          ))}
        </ul>
      </div>

      {/* Quick wins */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          <Zap className="h-4 w-4 text-yellow-500" />
          Quick Wins
        </h2>
        <ul className="space-y-2">
          {quickWins.map((w, i) => (
            <li key={i} className="flex items-start gap-2 text-sm">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-yellow-500" />
              {w}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
