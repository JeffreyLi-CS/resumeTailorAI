// Resume Tailor — Main Application Logic

const API_URL = 'http://localhost:3001/api/tailor';

// DOM Elements
const jobInput = document.getElementById('job-listing');
const resumeInput = document.getElementById('latex-resume');
const tailorBtn = document.getElementById('tailor-btn');
const errorToast = document.getElementById('error-toast');
const errorMessage = document.getElementById('error-message');
const resultsSection = document.getElementById('results-section');
const keywordsGrid = document.getElementById('keywords-grid');
const keywordCount = document.getElementById('keyword-count');
const outputCode = document.getElementById('output-code');
const copyBtn = document.getElementById('copy-btn');
const downloadBtn = document.getElementById('download-btn');
const jobCharCount = document.getElementById('job-char-count');
const resumeCharCount = document.getElementById('resume-char-count');

// --- Character counters ---
jobInput.addEventListener('input', () => {
    jobCharCount.textContent = `${jobInput.value.length.toLocaleString()} characters`;
});

resumeInput.addEventListener('input', () => {
    resumeCharCount.textContent = `${resumeInput.value.length.toLocaleString()} characters`;
});

// --- Error handling ---
function showError(msg) {
    errorMessage.textContent = msg;
    errorToast.classList.add('visible');
    setTimeout(() => errorToast.classList.remove('visible'), 8000);
}

function hideError() {
    errorToast.classList.remove('visible');
}

// --- Loading state ---
function setLoading(loading) {
    if (loading) {
        tailorBtn.classList.add('btn--loading');
        tailorBtn.disabled = true;
    } else {
        tailorBtn.classList.remove('btn--loading');
        tailorBtn.disabled = false;
    }
}

// --- Render keywords ---
function renderKeywords(keywords) {
    keywordsGrid.innerHTML = '';
    keywordCount.textContent = keywords.length;

    keywords.forEach((keyword, i) => {
        const pill = document.createElement('span');
        pill.className = 'keyword-pill';
        pill.textContent = keyword;
        pill.style.animationDelay = `${i * 40}ms`;
        keywordsGrid.appendChild(pill);
    });
}

// --- Main tailor action ---
tailorBtn.addEventListener('click', async () => {
    hideError();

    const jobListing = jobInput.value.trim();
    const latexResume = resumeInput.value.trim();

    if (!jobListing) {
        showError('Please paste a job listing before tailoring.');
        jobInput.focus();
        return;
    }

    if (!latexResume) {
        showError('Please paste your LaTeX resume before tailoring.');
        resumeInput.focus();
        return;
    }

    setLoading(true);
    resultsSection.classList.add('hidden');

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jobListing, latexResume }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || `Server error (${response.status})`);
        }

        // Render results
        renderKeywords(data.keywords || []);
        outputCode.textContent = data.tailoredResume || '';

        // Show results section with animation
        resultsSection.classList.remove('hidden');
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
        if (err.name === 'TypeError' && err.message.includes('fetch')) {
            showError('Cannot connect to the server. Make sure the backend is running on port 3001.');
        } else {
            showError(err.message || 'An unexpected error occurred.');
        }
    } finally {
        setLoading(false);
    }
});

// --- Copy to clipboard ---
copyBtn.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(outputCode.textContent);
        copyBtn.classList.add('copied');
        const label = copyBtn.querySelector('span');
        const original = label.textContent;
        label.textContent = 'Copied!';
        setTimeout(() => {
            copyBtn.classList.remove('copied');
            label.textContent = original;
        }, 2000);
    } catch {
        showError('Failed to copy to clipboard.');
    }
});

// --- Download .tex file ---
downloadBtn.addEventListener('click', () => {
    const content = outputCode.textContent;
    if (!content) return;

    const blob = new Blob([content], { type: 'application/x-tex' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tailored_resume.tex';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
});
