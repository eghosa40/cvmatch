import { ArrowRight } from 'lucide-react'

interface Rewrite {
  section: string
  original: string
  improved: string
  reason: string
}

interface RewriteSuggestionProps {
  rewrites: Rewrite[]
}

export default function RewriteSuggestion({ rewrites }: RewriteSuggestionProps) {
  if (!rewrites || rewrites.length === 0) return null

  return (
    <div className="rounded-xl border bg-card p-6 shadow-sm">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-muted-foreground">
        CV Rewrite Suggestions
      </h2>
      <div className="space-y-6">
        {rewrites.map((r, i) => (
          <div key={i} className="space-y-3">
            <p className="text-sm font-semibold text-foreground">{r.section}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-red-50 p-3 dark:bg-red-950/20">
                <p className="mb-1 text-xs font-medium text-red-600 dark:text-red-400">Before</p>
                <p className="text-sm text-foreground/80">{r.original}</p>
              </div>
              <div className="flex items-stretch gap-2">
                <ArrowRight className="mt-3 hidden h-4 w-4 shrink-0 text-muted-foreground sm:block" />
                <div className="flex-1 rounded-lg bg-green-50 p-3 dark:bg-green-950/20">
                  <p className="mb-1 text-xs font-medium text-green-600 dark:text-green-400">After</p>
                  <p className="text-sm text-foreground/80">{r.improved}</p>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground italic">{r.reason}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
