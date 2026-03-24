# Resume Tailor

AI-powered resume optimization tool. Paste a job listing and your LaTeX resume — get back a tailored version with ATS-optimized keywords injected while preserving your original formatting.

## Quick Start

### 1. Install dependencies

```bash
npm install
cd server && npm install && cd ..
```

### 2. Add your OpenAI API key

```bash
cp .env.example server/.env
# Edit server/.env and add your real key
```

### 3. Run the app

```bash
npm run dev
```

Open **http://localhost:5173** in your browser.

## How It Works

1. **Paste** a job listing into the left panel
2. **Paste** your LaTeX resume into the right panel
3. **Click** "Tailor My Resume"
4. The AI extracts keywords from the job listing and weaves them into your resume while keeping the structure intact
5. **Copy** or **download** the tailored `.tex` file

## Tech Stack

- **Frontend:** Vite + vanilla HTML/CSS/JS
- **Backend:** Node.js + Express
- **AI:** OpenAI GPT-4o

## Project Structure

```
resume-tailor/
├── server/
│   ├── index.js          # Express API + OpenAI integration
│   ├── package.json
│   └── .env              # Your API key (not committed)
├── src/
│   ├── main.js           # Frontend logic
│   └── style.css         # Styling
├── index.html            # Entry point
├── package.json          # Dev scripts
└── .env.example          # API key template
```
