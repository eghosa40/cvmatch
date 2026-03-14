import { GoogleGenAI } from '@google/genai'

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY! })

export async function analyseCV(jobDescription: string, cvText: string) {
  const prompt = `You are an expert technical recruiter and career coach.
Analyse the candidate's CV against the job description and return a structured JSON response.

JOB DESCRIPTION:
${jobDescription}

CANDIDATE CV:
${cvText}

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
}`

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
    },
  })

  const text = response.text ?? ''
  return JSON.parse(text)
}
