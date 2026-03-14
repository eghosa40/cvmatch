'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth, SignInButton, UserButton } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { UploadCloud, FileText, Loader2, X } from 'lucide-react'

export default function Home() {
  const router = useRouter()
  const { isSignedIn } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [jobDescription, setJobDescription] = useState('')
  const [cvFile, setCvFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') {
      setError('Please upload a PDF file.')
      return
    }
    setError(null)
    setCvFile(file)
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (!file) return
    if (file.type !== 'application/pdf') {
      setError('Please upload a PDF file.')
      return
    }
    setError(null)
    setCvFile(file)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!isSignedIn) {
      router.push('/sign-in')
      return
    }

    if (!jobDescription.trim()) {
      setError('Please paste a job description.')
      return
    }
    if (!cvFile) {
      setError('Please upload your CV as a PDF.')
      return
    }

    setLoading(true)
    try {
      const arrayBuffer = await cvFile.arrayBuffer()
      const cvBase64 = btoa(
        new Uint8Array(arrayBuffer).reduce((s, b) => s + String.fromCharCode(b), ''),
      )

      const res = await fetch('/api/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobDescription, cvBase64 }),
      })

      const contentType = res.headers.get('content-type') ?? ''
      if (!contentType.includes('application/json')) {
        // Server returned HTML — almost always a redirect to sign-in
        router.push('/sign-in')
        return
      }

      const body = await res.json()
      if (!res.ok) {
        throw new Error(body?.error ?? `Request failed (${res.status})`)
      }

      router.push(`/results/${body.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="flex items-center justify-between border-b px-6 py-4">
        <span className="text-lg font-bold tracking-tight">CVMatch</span>
        {isSignedIn ? (
          <UserButton />
        ) : (
          <SignInButton mode="modal">
            <Button variant="outline" size="sm">Sign in</Button>
          </SignInButton>
        )}
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-2xl px-6 py-16 text-center">
        <span className="mb-4 inline-block rounded-full border px-3 py-1 text-xs font-medium text-muted-foreground">
          AI-powered CV analysis
        </span>
        <h1 className="mb-4 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Does your CV match<br />the job?
        </h1>
        <p className="text-lg text-muted-foreground">
          Paste a job description and upload your CV. Get an instant match score, gap analysis, and rewrite suggestions powered by Claude AI.
        </p>
      </section>

      {/* Form */}
      <section className="mx-auto max-w-2xl px-6 pb-24">
        <Card>
          <CardHeader>
            <CardTitle>Analyse your CV</CardTitle>
            <CardDescription>Takes around 10–15 seconds.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Job description */}
              <div className="space-y-2">
                <Label htmlFor="job-description">Job description</Label>
                <Textarea
                  id="job-description"
                  placeholder="Paste the full job description here…"
                  className="min-h-48 resize-y"
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  disabled={loading}
                />
              </div>

              {/* CV upload */}
              <div className="space-y-2">
                <Label>Your CV (PDF)</Label>
                <div
                  className={`relative flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors ${
                    cvFile
                      ? 'border-primary/40 bg-primary/5'
                      : 'border-border hover:border-primary/40 hover:bg-muted/50'
                  }`}
                  onClick={() => !loading && fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={(e) => e.preventDefault()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={handleFileChange}
                    disabled={loading}
                  />
                  {cvFile ? (
                    <div className="flex items-center gap-3">
                      <FileText className="h-6 w-6 text-primary" />
                      <span className="text-sm font-medium">{cvFile.name}</span>
                      <button
                        type="button"
                        className="ml-1 rounded-full p-0.5 hover:bg-muted"
                        onClick={(e) => {
                          e.stopPropagation()
                          setCvFile(null)
                          if (fileInputRef.current) fileInputRef.current.value = ''
                        }}
                        disabled={loading}
                      >
                        <X className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <UploadCloud className="mb-2 h-8 w-8 text-muted-foreground" />
                      <p className="text-sm font-medium">Click to upload or drag and drop</p>
                      <p className="text-xs text-muted-foreground">PDF only</p>
                    </>
                  )}
                </div>
              </div>

              {/* Error */}
              {error && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}

              {/* Submit */}
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analysing…
                  </>
                ) : (
                  'Analyse my CV'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>
    </main>
  )
}
