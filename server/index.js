import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '.env') });

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

app.post('/api/tailor', async (req, res) => {
  try {
    const { jobListing, latexResume } = req.body;

    if (!jobListing || !latexResume) {
      return res.status(400).json({ error: 'Both jobListing and latexResume are required.' });
    }

    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-your-key-here') {
      return res.status(500).json({ error: 'OpenAI API key not configured. Create server/.env with your OPENAI_API_KEY.' });
    }

    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    // Step 1: Extract keywords from the job listing
    const keywordResponse = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.3,
      messages: [
        {
          role: 'system',
          content: `You are an expert recruiter and ATS (Applicant Tracking System) specialist. Extract the most important keywords and phrases from a job listing that should appear in a tailored resume. Focus on:
- Technical skills and technologies
- Soft skills and competencies
- Industry-specific terminology
- Action verbs the company values
- Certifications or qualifications mentioned

Return ONLY a JSON array of strings, no other text. Example: ["Python", "machine learning", "cross-functional collaboration", "AWS"]`,
        },
        {
          role: 'user',
          content: `Extract the key resume-relevant keywords from this job listing:\n\n${jobListing}`,
        },
      ],
    });

    let keywords;
    try {
      const raw = keywordResponse.choices[0].message.content.trim();
      // Strip markdown code fences if present
      const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
      keywords = JSON.parse(cleaned);
    } catch {
      keywords = keywordResponse.choices[0].message.content
        .split(',')
        .map((k) => k.trim().replace(/["\[\]]/g, ''))
        .filter(Boolean);
    }

    // Step 2: Tailor the resume using extracted keywords
    const tailorResponse = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.4,
      messages: [
        {
          role: 'system',
          content: `You are an expert resume writer who specializes in LaTeX resumes and ATS optimization. Your job is to tailor a LaTeX resume to better match a job listing by incorporating relevant keywords.

CRITICAL RULES:
1. PRESERVE the exact LaTeX structure, formatting, commands, and layout — do NOT add or remove sections, change the document class, or alter the template structure.
2. ONLY modify the TEXT CONTENT within existing fields — bullet points, descriptions, skill lists, and summary/objective text.
3. Naturally incorporate the provided keywords where they fit contextually. Do NOT force keywords where they don't make sense.
4. Keep all dates, company names, job titles, education details, and personal info UNCHANGED unless a keyword naturally fits.
5. Rephrase bullet points to use stronger action verbs from the job listing where appropriate.
6. If a skill from the keywords list is genuinely relevant to the candidate's experience, add it to the skills section.
7. Return ONLY the complete modified LaTeX code, no explanations or markdown fences.`,
        },
        {
          role: 'user',
          content: `Here are the keywords extracted from the target job listing:\n${JSON.stringify(keywords)}\n\nHere is the original LaTeX resume to tailor:\n\n${latexResume}`,
        },
      ],
    });

    const tailoredResume = tailorResponse.choices[0].message.content.trim();

    res.json({ tailoredResume, keywords });
  } catch (error) {
    console.error('Error:', error);

    if (error?.status === 401) {
      return res.status(401).json({ error: 'Invalid OpenAI API key. Check your server/.env file.' });
    }
    if (error?.status === 429) {
      return res.status(429).json({ error: 'OpenAI rate limit exceeded. Please wait a moment and try again.' });
    }

    res.status(500).json({ error: error.message || 'An unexpected error occurred.' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Resume Tailor API running at http://localhost:${PORT}`);
});
