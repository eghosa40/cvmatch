interface CategoryScore {
  score: number
  reasoning: string
}

interface ScoreCardProps {
  overallScore: number
  verdict: string
  categoryScores: {
    technical_skills: CategoryScore
    experience: CategoryScore
    education: CategoryScore
    project_relevance: CategoryScore
  }
}

function ScoreRing({ score }: { score: number }) {
  const colour =
    score >= 75 ? 'text-green-600' : score >= 50 ? 'text-yellow-500' : 'text-red-500'
  return (
    <span className={`text-5xl font-bold tabular-nums ${colour}`}>
      {score}
      <span className="text-2xl text-muted-foreground">/100</span>
    </span>
  )
}

function Bar({ score, label, reasoning }: { score: number; label: string; reasoning: string }) {
  const colour =
    score >= 75 ? 'bg-green-500' : score >= 50 ? 'bg-yellow-400' : 'bg-red-400'
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium capitalize">{label.replace('_', ' ')}</span>
        <span className="tabular-nums text-muted-foreground">{score}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted">
        <div
          className={`h-2 rounded-full transition-all ${colour}`}
          style={{ width: `${score}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground">{reasoning}</p>
    </div>
  )
}

export default function ScoreCard({ overallScore, verdict, categoryScores }: ScoreCardProps) {
  const categories = Object.entries(categoryScores) as [string, CategoryScore][]

  return (
    <div className="space-y-6">
      {/* Overall */}
      <div className="flex flex-col items-center gap-2 rounded-xl border bg-card p-8 text-center shadow-sm">
        <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
          Match Score
        </p>
        <ScoreRing score={overallScore} />
        <p className="mt-2 text-base text-foreground">{verdict}</p>
      </div>

      {/* Category breakdown */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
          Category Breakdown
        </h2>
        <div className="space-y-5">
          {categories.map(([key, val]) => (
            <Bar key={key} score={val.score} label={key} reasoning={val.reasoning} />
          ))}
        </div>
      </div>
    </div>
  )
}
