import { notFound } from 'next/navigation'
import { auth } from '@clerk/nextjs/server'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import ScoreCard from '@/components/ScoreCard'
import GapList from '@/components/GapList'
import RewriteSuggestion from '@/components/RewriteSuggestion'
import { Button } from '@/components/ui/button'
import { ArrowLeft, LayoutDashboard } from 'lucide-react'

interface AnalysisRow {
  id: string
  user_id: string
  overall_score: number
  result_json: {
    overall_score: number
    verdict: string
    category_scores: {
      technical_skills: { score: number; reasoning: string }
      experience: { score: number; reasoning: string }
      education: { score: number; reasoning: string }
      project_relevance: { score: number; reasoning: string }
    }
    strengths: string[]
    gaps: string[]
    cv_rewrites: { section: string; original: string; improved: string; reason: string }[]
    quick_wins: string[]
  }
  created_at: string
}

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { userId } = await auth()

  const { data, error } = await supabase
    .from('analyses')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !data) notFound()

  const row = data as AnalysisRow

  // Ensure the row belongs to the signed-in user
  if (row.user_id !== userId) notFound()

  const result = row.result_json

  return (
    <main className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="flex items-center justify-between border-b px-6 py-4">
        <span className="text-lg font-bold tracking-tight">CVMatch</span>
        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="outline" size="sm">
              <LayoutDashboard className="mr-1.5 h-4 w-4" />
              Dashboard
            </Button>
          </Link>
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-1.5 h-4 w-4" />
              New analysis
            </Button>
          </Link>
        </div>
      </nav>

      <div className="mx-auto max-w-3xl space-y-6 px-6 py-12">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your CV Analysis</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {new Date(row.created_at).toLocaleDateString('en-GB', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>

        <ScoreCard
          overallScore={result.overall_score}
          verdict={result.verdict}
          categoryScores={result.category_scores}
        />

        <GapList
          strengths={result.strengths}
          gaps={result.gaps}
          quickWins={result.quick_wins}
        />

        <RewriteSuggestion rewrites={result.cv_rewrites} />
      </div>
    </main>
  )
}
