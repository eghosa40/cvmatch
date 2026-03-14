import { auth } from '@clerk/nextjs/server'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { PlusCircle, ArrowRight } from 'lucide-react'

interface AnalysisRow {
  id: string
  overall_score: number
  job_description: string
  created_at: string
}

export default async function DashboardPage() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')

  const { data } = await supabase
    .from('analyses')
    .select('id, overall_score, job_description, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50)

  const rows = (data ?? []) as AnalysisRow[]

  function scoreColour(s: number) {
    if (s >= 75) return 'text-green-600'
    if (s >= 50) return 'text-yellow-500'
    return 'text-red-500'
  }

  function jobTitle(desc: string) {
    // Return first non-empty line, truncated
    const first = desc.split('\n').find((l) => l.trim().length > 0) ?? desc
    return first.length > 80 ? first.slice(0, 80) + '…' : first
  }

  return (
    <main className="min-h-screen bg-background">
      <nav className="flex items-center justify-between border-b px-6 py-4">
        <span className="text-lg font-bold tracking-tight">CVMatch</span>
        <Link href="/">
          <Button size="sm">
            <PlusCircle className="mr-1.5 h-4 w-4" />
            New analysis
          </Button>
        </Link>
      </nav>

      <div className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Past Analyses</h1>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed p-16 text-center">
            <p className="text-muted-foreground">No analyses yet.</p>
            <Link href="/">
              <Button>
                <PlusCircle className="mr-1.5 h-4 w-4" />
                Analyse your first CV
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {rows.map((row) => (
              <Link key={row.id} href={`/results/${row.id}`}>
                <Card className="transition-shadow hover:shadow-md">
                  <CardContent className="flex items-center justify-between p-5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{jobTitle(row.job_description)}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {new Date(row.created_at).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div className="ml-4 flex items-center gap-3">
                      <span className={`text-lg font-bold tabular-nums ${scoreColour(row.overall_score)}`}>
                        {row.overall_score}
                      </span>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
