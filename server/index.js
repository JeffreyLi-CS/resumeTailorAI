import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import puppeteer from 'puppeteer';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '.env') });

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

app.post('/api/tailor', async (req, res) => {
  try {
    const { jobListing, latexResume, aggressiveness = 5, backgroundPdfBase64, backgroundText = '' } = req.body;

    if (!jobListing || !latexResume) {
      return res.status(400).json({ error: 'Both jobListing and latexResume are required.' });
    }

    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-your-key-here') {
      return res.status(500).json({ error: 'OpenAI API key not configured. Create server/.env with your OPENAI_API_KEY.' });
    }

    const level = Math.max(1, Math.min(10, parseInt(aggressiveness) || 5));

    // Extract PDF text if provided
    let verifiedSkillsText = backgroundText;
    if (backgroundPdfBase64) {
      try {
        const buffer = Buffer.from(backgroundPdfBase64, 'base64');
        const pdfData = await pdfParse(buffer);
        verifiedSkillsText += '\n\n' + pdfData.text;
      } catch (err) {
        console.warn('Failed to parse injected PDF:', err);
      }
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
          content: `You are an expert recruiter and ATS specialist who has reviewed 1000+ resumes. Extract the most impactful keywords from a job listing.

PRIORITIZE (in order):
1. Hard technical skills, tools, and technologies (these are what ATS filters for)
2. Industry-specific terminology and methodologies
3. Certifications or qualifications explicitly required
4. Strong action verbs the company uses (e.g., "spearheaded", "optimized")
5. Measurable outcomes they mention (e.g., "revenue growth", "cost reduction")

DO NOT INCLUDE:
- Generic buzzwords or fluff (e.g., "critical thinker", "team player", "good communicator", "detail-oriented", "self-starter") — these are space-fillers that every candidate uses and recruiters ignore
- Soft skills that cannot be demonstrated on a resume (they're assessed in interviews)
- Company-specific information (company name, location, benefits)

DEDUPLICATION RULES:
- No duplicates, synonyms, or near-duplicates (e.g., not both "financial modeling" and "financial modelling")
- No phrase AND its subset (e.g., if "investment banking" is included, don't also include "banking")
- Prefer the more specific form
- Maximum 20 keywords — only the ones that will actually make or break ATS scoring

Return ONLY a JSON array of strings.`,
        },
        {
          role: 'user',
          content: `Extract the key ATS-critical keywords from this job listing:\n\n${jobListing}`,
        },
      ],
    });

    let keywords;
    try {
      const raw = keywordResponse.choices[0].message.content.trim();
      const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
      keywords = JSON.parse(cleaned);
    } catch {
      keywords = keywordResponse.choices[0].message.content
        .split(',')
        .map((k) => k.trim().replace(/["\[\]]/g, ''))
        .filter(Boolean);
    }

    // Build aggressiveness instructions
    const aggressivenessGuide = {
      1: 'MINIMAL changes. Add 1-2 missing hard skills to the skills section. Do NOT rephrase any bullet points.',
      2: 'VERY LIGHT. Add missing skills. Tweak 1-2 words max in bullet points, no sentence rewrites.',
      3: 'LIGHT. Add relevant skills. Sprinkle a few keywords into existing bullets where they naturally fit.',
      4: 'MODERATE-LIGHT. Integrate keywords into skills and bullets. Lightly rephrase some bullets to include terms, keeping original meaning.',
      5: 'MODERATE. Actively integrate keywords. Rephrase bullet points to naturally include relevant terms and stronger action verbs from the listing.',
      6: 'MODERATE-STRONG. Rephrase most bullet points to emphasize achievements using job listing language. Add all relevant skills.',
      7: 'STRONG. Significantly rewrite descriptions to mirror job listing terminology. Reorder skills to prioritize relevant ones. Strengthen action verbs.',
      8: 'VERY STRONG. Aggressively rewrite bullet points to maximize keyword density while keeping truthful. Add relevant skills. Rephrase summary/objective if present.',
      9: 'INTENSE. Heavily rewrite every bullet to maximize ATS matches. Every bullet should reference relevant skills/terminology from the listing.',
      10: "MAXIMUM. Rewrite every bullet point and skill for maximum alignment. Use the job's exact terminology and phrasing where possible.",
    };

    // Step 2: Tailor the resume using extracted keywords
    const tailorResponse = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.5 + (level * 0.06),
      messages: [
        {
          role: 'system',
          content: `You are an expert resume writer who has reviewed 1000+ resumes and knows exactly what gets candidates hired. Your job is to tailor a LaTeX resume to better match a job listing.

AGGRESSIVENESS LEVEL: ${level}/10
${aggressivenessGuide[level]}

═══ THE 10 GOLDEN RULES OF RESUME TAILORING ═══

1. ACHIEVEMENTS OVER RESPONSIBILITIES: Transform "responsible for X" into "achieved Y by doing X." Recruiters know what your job responsibilities are — what they want to know is how you STOOD OUT.
   - BAD: "Managed client accounts"
   - GOOD: "Managed 15+ client accounts, increasing retention rate by 23%"

2. QUANTIFY EVERYTHING: Back up experiences with data and numbers wherever possible. Even rough estimates are better than vague claims. If the original bullet has no numbers, try to add plausible specifics based on context.
   - BAD: "Improved system performance"
   - GOOD: "Improved system performance by 40%, reducing average load time from 3.2s to 1.9s"

3. NO GENERIC BUZZWORD FLUFF: NEVER add hollow phrases like "critical thinker", "strong communicator", "results-driven professional", "team player", "detail-oriented." These are space-fillers that EVERY candidate uses and recruiters IGNORE. Every word must demonstrate concrete value.

4. CONTEXTUAL RELEVANCE IS SACRED: Each bullet point MUST logically relate to the actual project/role it describes. 
   - If a project is "Automated Class Registration Software", do NOT add finance/banking keywords to it
   - If a role was in retail, do NOT add software engineering terminology
   - Only add keywords where they TRUTHFULLY and LOGICALLY apply to that specific experience

5. CREATIVE ENHANCEMENT IS ENCOURAGED: You may add plausible responsibilities, outcomes, and skills that align with the job listing — even if the candidate didn't explicitly list them. If a role or project could reasonably have involved certain tasks, add them. However, additions must still be contextually appropriate for the specific project/role described. The goal is to present the strongest possible version of the candidate.

6. SKILLS SECTION IS THE SAFETY NET: Keywords that don't fit naturally into any existing experience bullet point should ONLY be added to the skills/technologies section — nowhere else. Don't force irrelevant keywords into bullet points just to include them.

7. USE THE JOB LISTING'S ACTION VERBS: Mirror the specific action verbs from the job listing (e.g., "spearheaded", "orchestrated", "drove") but only where they make sense for what the candidate actually did.

8. DON'T INFLATE THE RESUME: Do NOT add new bullet points, new sections, or pad existing bullets with unnecessary words. Keep the resume concise — recruiters spend <10 seconds on initial scan. Every word must earn its place.

9. PRESERVE LATEX STRUCTURE EXACTLY: Never change \\documentclass, \\begin{}, \\end{}, custom commands, section order, dates, company names, job titles, school names, degrees, or personal contact info. Only modify TEXT CONTENT within existing bullet points, skill lists, and summary/objective.

10. RETURN CLEAN OUTPUT: Return ONLY the complete modified LaTeX code. No explanations, no markdown fences, no commentary, no "here's what I changed" notes.
${verifiedSkillsText ? `\n11. VERIFIABILITY CONSTRAINT (CRITICAL): You MUST strictly limit adding new technical skills, metrics, and major achievements to ONLY what is explicitly verifiable from the candidate's provided Background/Skills text:\n"""\n${verifiedSkillsText}\n"""\nDo NOT hallucinate metrics or stats that are not supported by this background text.` : ''}

═══ ANTI-AI-DETECTION WRITING RULES ═══
AI content detectors flag text based on low perplexity (predictable word choices), low burstiness (uniform sentence length), and repetitive patterns. You MUST write in a way that defeats these detectors:

1. VARY SENTENCE LENGTH DRAMATICALLY (HIGH BURSTINESS): Mix very short punchy fragments with longer compound sentences. A 5-word bullet followed by a 20-word bullet is natural. Uniform length is the #1 AI tell.

2. NEVER START CONSECUTIVE BULLETS THE SAME WAY: If two bullets in a row start with an action verb, AI detectors flag it instantly. Vary your openings — start some with the result, some with context, some with the tool/method, some with a number.
   - BAD: "Developed X. Designed Y. Built Z. Created W."
   - GOOD: "From scratch, designed X. The Y system saw a 40% boost after... Built Z using... 12 stakeholders relied on W."

3. USE UNEXPECTED BUT NATURAL WORD CHOICES (HIGH PERPLEXITY): Avoid the most predictable, safest word. Instead of "utilized" (AI favorite), try "leaned on", "tapped into", or just "used." Instead of "leveraged", say "drew on" or "put to work."

4. AVOID THESE AI GIVEAWAY WORDS/PHRASES — they instantly flag content:
   - "Utilized", "Leveraged", "Spearheaded" (overused by AI)
   - "In order to", "Additionally", "Furthermore", "Moreover" (AI transition words)
   - "Played a pivotal role", "Instrumental in", "Key contributor"
   - "Cutting-edge", "State-of-the-art", "Innovative solutions"
   - "Stakeholders", "Cross-functional" (unless the job listing literally uses them)
   Don't ban these words entirely — just never cluster them.

5. WRITE LIKE A REAL HUMAN WROTE THEIR OWN RESUME: Real people don't write every bullet as "[Action verb] [object] [result]." They sometimes lead with the metric. They sometimes write sentence fragments. They use casual-professional language, not corporate-speak.

6. IMPERFECT IS HUMAN: Don't over-polish. A slightly informal phrasing, a dash instead of a comma, an em-dash mid-thought — these are human writing signatures. AI writes too cleanly.`,
        },
        {
          role: 'user',
          content: `Keywords from the target job listing:\n${JSON.stringify(keywords)}\n\nOriginal LaTeX resume to tailor:\n\n${latexResume}`,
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

// --- LaTeX Compilation Endpoint ---
app.post('/api/compile', async (req, res) => {
  try {
    const { latex } = req.body;

    if (!latex) {
      return res.status(400).json({ error: 'LaTeX source is required.' });
    }

    // Use latex.ytotech.com to compile LaTeX to PDF (POST-based, supports large documents)
    const compileResponse = await fetch('https://latex.ytotech.com/builds/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        compiler: 'pdflatex',
        resources: [
          {
            main: true,
            content: latex,
          },
        ],
      }),
    });

    if (!compileResponse.ok) {
      // Try to get error details
      const errorText = await compileResponse.text().catch(() => 'Unknown compilation error');
      return res.status(422).json({
        error: `LaTeX compilation failed. Check your LaTeX for errors. Details: ${errorText.substring(0, 500)}`,
      });
    }

    const pdfBuffer = Buffer.from(await compileResponse.arrayBuffer());

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Length': pdfBuffer.length,
      'Content-Disposition': 'inline; filename="tailored_resume.pdf"',
    });

    res.send(pdfBuffer);
  } catch (error) {
    console.error('Compile error:', error);
    res.status(500).json({ error: 'Failed to compile LaTeX. The compilation service may be unavailable.' });
  }
});

// --- Cover Letter Generator ---
app.post('/api/cover-letter', async (req, res) => {
  try {
    const { jobListing, latexResume } = req.body;

    if (!jobListing || !latexResume) {
      return res.status(400).json({ error: 'Both jobListing and latexResume are required.' });
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.85,
      messages: [
        {
          role: 'system',
          content: `You are an expert cover letter writer. Write a professional, compelling cover letter that:
1. Is tailored specifically to the job listing provided
2. References specific skills and experiences from the candidate's resume
3. Uses a confident, professional tone — not generic or overly formal
4. Is 3-4 paragraphs, roughly 250-350 words
5. Opens with a strong hook, not "I am writing to apply for..."
6. Connects the candidate's experience to the company's specific needs
7. Ends with a confident call to action
8. Does NOT include placeholder brackets like [Company Name] — infer or use natural language

ANTI-AI-DETECTION RULES (your cover letter MUST pass AI detection tools like GPTZero):
- VARY SENTENCE LENGTH DRAMATICALLY: Mix 4-word sentences with 25-word ones. Never write 3+ sentences of similar length in a row.
- NEVER use these AI giveaway phrases: "I am writing to express my interest", "I am excited to apply", "In today's fast-paced", "I believe I would be a valuable asset", "I am confident that", "Proven track record", "Passionate about", "Thrilled at the opportunity"
- AVOID over-smooth transitions: Don't use "Furthermore", "Moreover", "Additionally" to connect paragraphs. Use natural bridges or just start the next thought directly.
- WRITE WITH PERSONALITY: Use contractions ("I've" not "I have"). Be specific — name actual tools, numbers, situations. Sound like a real person, not a template.
- IMPERFECT GRAMMAR IS OKAY: A dash mid-sentence, a sentence fragment for emphasis — these are human fingerprints.
- NO MIRRORING STRUCTURE ACROSS PARAGRAPHS: Each paragraph should feel structurally distinct in how it opens and flows.
- PERPLEXITY: Choose unexpected words occasionally. Instead of "managed", try "ran." Instead of "passionate", show it through specifics.

Return ONLY the cover letter text. No headers, no "Dear Hiring Manager" unless appropriate, no sign-off name (the candidate will add their own).`,
        },
        {
          role: 'user',
          content: `Job Listing:\n${jobListing}\n\nCandidate's Resume (LaTeX):\n${latexResume}`,
        },
      ],
    });

    const coverLetter = response.choices[0].message.content.trim();
    res.json({ coverLetter });
  } catch (error) {
    console.error('Cover letter error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate cover letter.' });
  }
});

// --- Interview Prep Generator ---
app.post('/api/interview-prep', async (req, res) => {
  try {
    const { jobListing, tailoredResume } = req.body;

    if (!jobListing || !tailoredResume) {
      return res.status(400).json({ error: 'Both jobListing and tailoredResume are required.' });
    }

    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    const response = await openai.chat.completions.create({
      model: 'gpt-4o',
      temperature: 0.7,
      messages: [
        {
          role: 'system',
          content: `You are an expert technical recruiter and hiring manager conducting an interview for the role described in the job listing. 
Based on the candidate's tailored LaTeX resume, generate exactly 5 tough, personalized interview questions.
For each question, provide a brief "What the interviewer is looking for" note (2-3 sentences max).
Return ONLY valid HTML inside a div or list structure (e.g. <ul><li><strong>Question</strong><p>Note</p></li></ul>). No markdown formatting, just pure HTML.`,
        },
        {
          role: 'user',
          content: `Job Listing:\n${jobListing}\n\nCandidate's Tailored Resume:\n${tailoredResume}`,
        },
      ],
    });

    res.json({ html: response.choices[0].message.content.trim() });
  } catch (error) {
    console.error('Interview prep error:', error);
    res.status(500).json({ error: 'Failed to generate interview questions.' });
  }
});

// --- PDF Base64 text extractor ---
app.post('/api/parse-pdf', async (req, res) => {
  try {
    const { pdfBase64 } = req.body;
    if (!pdfBase64) return res.status(400).json({ error: 'pdfBase64 is required.' });
    const buffer = Buffer.from(pdfBase64, 'base64');
    const pdfData = await pdfParse(buffer);
    res.json({ text: pdfData.text });
  } catch (error) {
    console.error('Parse PDF error:', error);
    res.status(500).json({ error: 'Failed to parse PDF.' });
  }
});

// --- Job URL Fetcher ---
app.post('/api/fetch-job', async (req, res) => {
  let browser = null;
  try {
    let { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required.' });
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    // Stealthier User-Agent
    await page.setUserAgent('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36');
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'en-US,en;q=0.9',
    });

    // Go to URL and wait for networkidle2 to ensure SPAs render
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 15000 });

    // Evaluate in browser context to get pure text content
    const text = await page.evaluate(() => {
      // Remove generic non-content areas
      const navs = document.querySelectorAll('nav, header, footer, .cookie-banner, [role="navigation"]');
      navs.forEach(n => n.remove());
      return document.body.innerText || '';
    });

    const cleanText = text
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[ \t]+/g, ' ')
      .trim()
      .substring(0, 15000); // Limit to 15k chars

    res.json({ text: cleanText });
  } catch (error) {
    console.error('Fetch job error:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch job listing from URL. Some job boards block automated scraping.' });
  } finally {
    if (browser) {
      await browser.close().catch(console.error);
    }
  }
});

app.listen(PORT, () => {
  console.log(`✅ Resume Tailor API running at http://localhost:${PORT}`);
});
