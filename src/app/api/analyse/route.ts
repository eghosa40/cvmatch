import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { analyseCV } from '@/lib/claude'
import { extractTextFromPDF } from '@/lib/pdf-parser'
import { supabase } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: { jobDescription?: unknown; cvBase64?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { jobDescription, cvBase64 } = body

  if (!jobDescription || typeof jobDescription !== 'string') {
    return NextResponse.json({ error: 'jobDescription is required' }, { status: 400 })
  }

  if (!cvBase64 || typeof cvBase64 !== 'string') {
    return NextResponse.json({ error: 'cv is required' }, { status: 400 })
  }

  const decodedBytes = Buffer.byteLength(cvBase64, 'base64')
  if (decodedBytes > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'CV file must be under 5 MB' }, { status: 400 })
  }

  let cvText: string
  try {
    const buffer = Buffer.from(cvBase64, 'base64')
    cvText = await extractTextFromPDF(buffer)
  } catch {
    return NextResponse.json({ error: 'Could not extract text from PDF' }, { status: 422 })
  }

  let result: Awaited<ReturnType<typeof analyseCV>>
  try {
    result = await analyseCV(jobDescription, cvText)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error('[analyse] Claude error:', message)
    return NextResponse.json({ error: `Analysis failed: ${message}` }, { status: 502 })
  }

  const { data, error } = await supabase
    .from('analyses')
    .insert({
      user_id: userId,
      job_description: jobDescription,
      cv_text: cvText,
      overall_score: result.overall_score,
      result_json: result,
    })
    .select('id')
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Failed to save analysis' }, { status: 500 })
  }

  return NextResponse.json({ id: data.id })
}
