# CV Scorer — Project Brief

## What This Is
A web app where users paste a job description and upload their CV (PDF), and get an AI-powered match score, gap analysis, and rewrite suggestions.

## Stack
- **Frontend:** Next.js 15 (App Router), TailwindCSS, shadcn/ui
- **Auth:** Clerk (free tier)
- **Database:** Supabase (Postgres)
- **AI:** Claude API (claude-sonnet-4-20250514)
- **Deployment:** Vercel

## Project Structure
```
/app
  /api
    /analyse/route.ts       ← Claude API call lives here
  /(auth)
    /sign-in/page.tsx
    /sign-up/page.tsx
  /(dashboard)
    /dashboard/page.tsx     ← past analyses history
    /results/[id]/page.tsx  ← individual result page
  /page.tsx                 ← landing + input form
/components
  /ui                       ← shadcn components
  /ScoreCard.tsx
  /GapList.tsx
  /RewriteSuggestion.tsx
/lib
  /supabase.ts
  /claude.ts                ← prompt + API call logic
  /pdf-parser.ts
```

## Supabase Schema
```sql
-- analyses table
create table analyses (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,           -- from Clerk
  job_description text not null,
  cv_text text not null,
  overall_score integer,
  result_json jsonb,               -- full Claude response
  created_at timestamp default now()
);
```

## Claude API Prompt (the core of the product)
The prompt lives in `/lib/claude.ts`. Use this exact structure:

```
You are an expert technical recruiter and career coach. 
Analyse the candidate's CV against the job description and return a structured JSON response.

JOB DESCRIPTION:
{jobDescription}

CANDIDATE CV:
{cvText}

Return ONLY valid JSON in this exact structure:
{
  "overall_score": <number 0-100>,
  "verdict": "<one sentence summary>",
  "category_scores": {
    "technical_skills": {"score": <0-100>, "reasoning": "<2 sentences>"},
    "experience": {"score": <0-100>, "reasoning": "<2 sentences>"},
    "education": {"score": <0-100>, "reasoning": "<2 sentences>"},
    "project_relevance": {"score": <0-100>, "reasoning": "<2 sentences>"}
  },
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "gaps": ["<gap 1>", "<gap 2>", "<gap 3>"],
  "cv_rewrites": [
    {"section": "<section name>", "original": "<original text>", "improved": "<improved text>", "reason": "<why>"}
  ],
  "quick_wins": ["<actionable tip 1>", "<actionable tip 2>", "<actionable tip 3>"]
}
```

## Conventions
- Always use TypeScript, never plain JS
- Use Server Actions or API routes for all Claude/Supabase calls — never client-side
- Use shadcn/ui components, don't build UI from scratch
- TDD — write tests before implementation
- Never hardcode API keys — use environment variables only
- Conventional commits: feat:, fix:, chore:, docs:
- Keep components small and single-responsibility
- Handle loading and error states on every async operation

## Environment Variables Needed
```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
ANTHROPIC_API_KEY=
```

## MVP Scope (v1 only — do not build beyond this)
1. Paste job description (textarea)
2. Upload CV (PDF, extract text client-side)
3. Submit → call Claude API → get JSON response
4. Results page: overall score, category breakdown, strengths, gaps, rewrite suggestions
5. Auth via Clerk — save analyses to Supabase, view history

## What NOT to Build (yet)
- GitHub integration
- Bulk analysis
- Team features
- Payment/subscription
- Email notifications