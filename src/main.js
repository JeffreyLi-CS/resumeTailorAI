// Resume Tailor — Main Application Logic (with 10 Major Improvements)

const API_BASE = 'http://localhost:3001';

// ============================================
// DOM Elements
// ============================================
const jobInput = document.getElementById('job-listing');
const resumeInput = document.getElementById('latex-resume');
const skillsText = document.getElementById('skills-text');
const skillsPdfName = document.getElementById('skills-pdf-name');
const panelSkills = document.getElementById('content-input-skills');
const dropOverlaySkills = document.getElementById('drop-overlay-skills');
const tabInputResume = document.getElementById('tab-input-resume');
const tabInputSkills = document.getElementById('tab-input-skills');
const contentInputResume = document.getElementById('content-input-resume');
const contentInputSkills = document.getElementById('content-input-skills');
const tailorBtn = document.getElementById('tailor-btn');
const errorToast = document.getElementById('error-toast');
const errorMessage = document.getElementById('error-message');
const resultsSection = document.getElementById('results-section');
const keywordsGrid = document.getElementById('keywords-grid');
const keywordCount = document.getElementById('keyword-count');
const outputCode = document.getElementById('output-code');
const copyBtn = document.getElementById('copy-btn');
const downloadBtn = document.getElementById('download-btn');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const jobCharCount = document.getElementById('job-char-count');
const resumeCharCount = document.getElementById('resume-char-count');
const aggressivenessSlider = document.getElementById('aggressiveness');
const sliderValueEl = document.getElementById('slider-value');
const sliderDescription = document.getElementById('slider-description');
const tabPreview = document.getElementById('tab-preview');
const tabDiff = document.getElementById('tab-diff');
const tabSource = document.getElementById('tab-source');
const contentPreview = document.getElementById('content-preview');
const contentDiff = document.getElementById('content-diff');
const contentSource = document.getElementById('content-source');
const previewLoading = document.getElementById('preview-loading');
const previewError = document.getElementById('preview-error');
const previewErrorMsg = document.getElementById('preview-error-msg');
const pdfPreview = document.getElementById('pdf-preview');
const compareLoading = document.getElementById('compare-loading');
const compareError = document.getElementById('compare-error');
const compareErrorMsg = document.getElementById('compare-error-msg');
const comparePdf = document.getElementById('compare-pdf');

// New improvement elements
const themeToggle = document.getElementById('theme-toggle');
const progressSteps = document.getElementById('progress-steps');
const stepKeywords = document.getElementById('step-keywords');
const stepTailor = document.getElementById('step-tailor');
const stepCompile = document.getElementById('step-compile');
const dropOverlay = document.getElementById('drop-overlay');
const retailorBtn = document.getElementById('retailor-btn');
const successToast = document.getElementById('success-toast');
const successMessage = document.getElementById('success-message');
const lengthWarning = document.getElementById('length-warning');
const lengthWarningMsg = document.getElementById('length-warning-msg');
const gaugeFillBefore = document.getElementById('gauge-fill-before');
const gaugeFillAfter = document.getElementById('gauge-fill-after');
const atsValueBefore = document.getElementById('ats-value-before');
const atsValueAfter = document.getElementById('ats-value-after');

// State
let currentPdfUrl = null;
let comparePdfUrl = null;
let originalResume = '';
let tailoredResumeText = '';
let lastKeywords = [];
let tailorStartTime = 0;
let backgroundPdfBase64 = null;

// ============================================
// Improvement 8: Dark/Light Theme Toggle
// ============================================
function initTheme() {
    const saved = localStorage.getItem('rt-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', saved);
}

themeToggle.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('rt-theme', next);
});

initTheme();

// ============================================
// Improvement 3: LocalStorage Auto-Save
// ============================================
function saveInputs() {
    localStorage.setItem('rt-job', jobInput.value);
    localStorage.setItem('rt-resume', resumeInput.value);
    localStorage.setItem('rt-aggr', aggressivenessSlider.value);
    localStorage.setItem('rt-skills', skillsText.value);
}

function restoreInputs() {
    const savedJob = localStorage.getItem('rt-job');
    const savedResume = localStorage.getItem('rt-resume');
    const savedAggr = localStorage.getItem('rt-aggr');
    const savedSkills = localStorage.getItem('rt-skills');

    if (savedJob) {
        jobInput.value = savedJob;
        jobCharCount.textContent = `${savedJob.length.toLocaleString()} characters`;
    }
    if (savedResume) {
        resumeInput.value = savedResume;
        resumeCharCount.textContent = `${savedResume.length.toLocaleString()} characters`;
    }
    if (savedAggr) {
        aggressivenessSlider.value = savedAggr;
        sliderValueEl.textContent = savedAggr;
        sliderDescription.textContent = sliderDescriptions[savedAggr] || '';
    }
    if (savedSkills) {
        skillsText.value = savedSkills;
        document.getElementById('skills-char-count').textContent = `${savedSkills.length.toLocaleString()} characters`;
    }
}

// Debounce save
let saveTimer;
function debouncedSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveInputs, 500);
}

jobInput.addEventListener('input', () => {
    jobCharCount.textContent = `${jobInput.value.length.toLocaleString()} characters`;
    debouncedSave();
});
resumeInput.addEventListener('input', () => {
    resumeCharCount.textContent = `${resumeInput.value.length.toLocaleString()} characters`;
    debouncedSave();
});
skillsText.addEventListener('input', () => {
    document.getElementById('skills-char-count').textContent = `${skillsText.value.length.toLocaleString()} characters`;
    debouncedSave();
});
aggressivenessSlider.addEventListener('change', debouncedSave);

// ============================================
// Slider descriptions
// ============================================
const sliderDescriptions = {
    1: 'Minimal changes — only adds a few missing keywords to skills',
    2: 'Very light touch — subtle keyword additions, almost no rephrasing',
    3: 'Light adjustments — sprinkles in keywords with minor wording tweaks',
    4: 'Moderate-light — integrates keywords with some bullet point refinement',
    5: 'Balanced — keyword integration with natural rephrasing of bullet points',
    6: 'Moderate-strong — actively rephrases bullets to match job language',
    7: 'Strong — significantly rewrites descriptions to mirror job listing terms',
    8: 'Very strong — aggressively rewrites bullets and adds relevant skills',
    9: 'Intense — heavy rewriting of all descriptions to maximize keyword matches',
    10: 'Maximum — rewrites every bullet point for maximum ATS alignment',
};

aggressivenessSlider.addEventListener('input', () => {
    const val = aggressivenessSlider.value;
    sliderValueEl.textContent = val;
    sliderDescription.textContent = sliderDescriptions[val] || '';
});

// ============================================
// Error / Success handling
// ============================================
function showError(msg) {
    errorMessage.textContent = msg;
    errorToast.classList.add('visible');
    setTimeout(() => errorToast.classList.remove('visible'), 8000);
}
function hideError() { errorToast.classList.remove('visible'); }

// Improvement 9: Success Toast
function showSuccess(msg) {
    successMessage.textContent = msg;
    successToast.classList.add('visible');
    setTimeout(() => successToast.classList.remove('visible'), 5000);
}

function setLoading(loading) {
    tailorBtn.classList.toggle('btn--loading', loading);
    tailorBtn.disabled = loading;
}

// ============================================
// Improvement 2: Multi-Step Progress
// ============================================
function setProgress(step) {
    progressSteps.classList.remove('hidden');
    [stepKeywords, stepTailor, stepCompile].forEach(el => {
        el.classList.remove('progress-step--active', 'progress-step--done');
    });

    if (step >= 1) stepKeywords.classList.add('progress-step--active');
    if (step >= 2) { stepKeywords.classList.remove('progress-step--active'); stepKeywords.classList.add('progress-step--done'); stepTailor.classList.add('progress-step--active'); }
    if (step >= 3) { stepTailor.classList.remove('progress-step--active'); stepTailor.classList.add('progress-step--done'); stepCompile.classList.add('progress-step--active'); }
    if (step >= 4) { stepCompile.classList.remove('progress-step--active'); stepCompile.classList.add('progress-step--done'); }
}
function hideProgress() { progressSteps.classList.add('hidden'); }

// ============================================
// Improvement 4: Drag & Drop .tex File
// ============================================
const resumePanel = document.getElementById('content-input-resume');

resumePanel.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropOverlay.classList.remove('hidden');
});
resumePanel.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dropOverlay.classList.add('hidden');
});
resumePanel.addEventListener('drop', (e) => {
    e.preventDefault();
    dropOverlay.classList.add('hidden');

    const file = e.dataTransfer.files[0];
    if (file && (file.name.endsWith('.tex') || file.type === 'application/x-tex' || file.type === 'text/plain')) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            resumeInput.value = ev.target.result;
            resumeCharCount.textContent = `${ev.target.result.length.toLocaleString()} characters`;
            debouncedSave();
            showSuccess(`Loaded ${file.name}`);
        };
        reader.readAsText(file);
    } else if (file && (file.type === 'application/pdf' || file.name.endsWith('.pdf'))) {
        const reader = new FileReader();
        reader.onload = async (ev) => {
            const base64Str = ev.target.result.split(',')[1];
            resumeInput.value = `[Uploaded PDF: ${file.name}]\nParsing...`;
            showSuccess(`Parsing PDF: ${file.name}`);
            try {
                const response = await fetch(`${API_BASE}/api/parse-pdf`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ pdfBase64: base64Str })
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error);
                resumeInput.value = data.text;
                resumeCharCount.textContent = `${data.text.length.toLocaleString()} characters`;
                debouncedSave();
                showSuccess(`Parsed ${file.name}`);
            } catch (err) {
                showError('Failed to parse PDF.');
                resumeInput.value = '';
            }
        };
        reader.readAsDataURL(file);
    } else {
        showError('Please drop a .tex or .pdf file.');
    }
});

// PDF Drag and Drop for Skills
panelSkills.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropOverlaySkills.classList.remove('hidden');
});
panelSkills.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dropOverlaySkills.classList.add('hidden');
});
panelSkills.addEventListener('drop', (e) => {
    e.preventDefault();
    dropOverlaySkills.classList.add('hidden');

    const file = e.dataTransfer.files[0];
    if (file && (file.type === 'application/pdf' || file.name.endsWith('.pdf'))) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            backgroundPdfBase64 = ev.target.result.split(',')[1];
            skillsPdfName.textContent = `Attached: ${file.name}`;
            showSuccess(`Attached ${file.name} for verification`);
        };
        reader.readAsDataURL(file);
    } else if (file && (file.type === 'text/plain' || file.name.endsWith('.txt') || file.type === 'text/csv')) {
        const reader = new FileReader();
        reader.onload = (ev) => {
            skillsText.value = ev.target.result;
            document.getElementById('skills-char-count').textContent = `${ev.target.result.length.toLocaleString()} characters`;
            debouncedSave();
            showSuccess(`Loaded ${file.name}`);
        };
        reader.readAsText(file);
    } else {
        showError('Please drop a PDF or text file.');
    }
});

// ============================================
// Fuzzy keyword matching
// ============================================
function normalizeText(text) {
    return text
        .replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1')
        .replace(/\\[a-zA-Z]+/g, '')
        .replace(/[{}\\&$%#_^~]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();
}

function getSignificantWords(text) {
    const stopWords = new Set(['a', 'an', 'the', 'in', 'of', 'and', 'or', 'to', 'for', 'with', 'on', 'at', 'by', 'is', 'are', 'was', 'be']);
    return text.toLowerCase().split(/\s+/)
        .map(w => w.replace(/[^a-z0-9]/g, ''))
        .filter(w => w.length > 2 && !stopWords.has(w));
}

function fuzzyKeywordMatch(keyword, resumeText) {
    const normalizedResume = normalizeText(resumeText);
    const normalizedKeyword = keyword.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
    if (normalizedResume.includes(normalizedKeyword)) return true;

    const kwWords = getSignificantWords(keyword);
    if (kwWords.length === 0) return false;
    const matchCount = kwWords.filter(w => normalizedResume.includes(w)).length;
    const matchRatio = matchCount / kwWords.length;
    if (kwWords.length <= 2) return matchRatio >= 1.0;
    return matchRatio >= 0.6;
}

// ============================================
// Improvement 1: ATS Match Score
// ============================================
function calcAtsScore(keywords, resumeText) {
    if (!keywords.length) return 0;
    const matched = keywords.filter(kw => fuzzyKeywordMatch(kw, resumeText)).length;
    return Math.round((matched / keywords.length) * 100);
}

function updateAtsGauges(beforeScore, afterScore) {
    const circumference = 326.73; // 2 * π * 52
    gaugeFillBefore.style.strokeDashoffset = circumference - (circumference * beforeScore / 100);
    gaugeFillAfter.style.strokeDashoffset = circumference - (circumference * afterScore / 100);
    atsValueBefore.textContent = beforeScore + '%';
    atsValueAfter.textContent = afterScore + '%';
}

// ============================================
// Render keywords with found/missing status
// ============================================
function renderKeywords(keywords, tailoredText) {
    keywordsGrid.innerHTML = '';
    keywordCount.textContent = keywords.length;

    keywords.forEach((keyword, i) => {
        const pill = document.createElement('span');
        pill.className = 'keyword-pill';
        pill.style.animationDelay = `${i * 40}ms`;
        const isFound = fuzzyKeywordMatch(keyword, tailoredText);

        pill.classList.add(isFound ? 'keyword-pill--found' : 'keyword-pill--missing');
        pill.textContent = isFound ? `✓ ${keyword}` : `⚠ ${keyword}`;
        pill.title = isFound ? 'Click to jump to this keyword in the source' : 'Not found — click to copy';

        pill.addEventListener('click', () => {
            if (isFound) { switchTab('source'); highlightKeywordInSource(keyword); }
            else {
                if (confirm(`"${keyword}" was not found in your tailored resume.\nWould you like to copy it?`)) {
                    navigator.clipboard.writeText(keyword).then(() => {
                        pill.textContent = `📋 ${keyword}`;
                        setTimeout(() => { pill.textContent = `⚠ ${keyword}`; }, 2000);
                    }).catch(() => showError('Failed to copy'));
                }
            }
        });
        keywordsGrid.appendChild(pill);
    });
}

function highlightKeywordInSource(keyword) {
    const text = outputCode.textContent;
    const regex = new RegExp(`(${keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    outputCode.innerHTML = '';
    let firstHighlight = null;
    parts.forEach(part => {
        if (regex.test(part)) {
            regex.lastIndex = 0;
            const mark = document.createElement('mark');
            mark.className = 'keyword-highlight';
            mark.textContent = part;
            if (!firstHighlight) firstHighlight = mark;
            outputCode.appendChild(mark);
        } else {
            outputCode.appendChild(document.createTextNode(part));
        }
    });
    if (firstHighlight) setTimeout(() => firstHighlight.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
}

// ============================================
// Annotated LaTeX diff builder
// ============================================
function buildAnnotatedLatex(oldText, newText) {
    const oldLines = oldText.split('\n');
    const newLines = newText.split('\n');
    const m = oldLines.length, n = newLines.length;
    const dp = [];
    for (let i = 0; i <= m; i++) dp[i] = new Uint16Array(n + 1);
    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            dp[i][j] = oldLines[i - 1].trim() === newLines[j - 1].trim() ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
    }
    const diff = [];
    let i = m, j = n;
    while (i > 0 || j > 0) {
        if (i > 0 && j > 0 && oldLines[i - 1].trim() === newLines[j - 1].trim()) { diff.unshift({ type: 'same', line: newLines[j - 1] }); i--; j--; }
        else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) { diff.unshift({ type: 'added', line: newLines[j - 1] }); j--; }
        else { diff.unshift({ type: 'removed', line: oldLines[i - 1] }); i--; }
    }

    function isStructuralLine(line) {
        const t = line.trim();
        return /^\\(begin|end|documentclass|usepackage|newcommand|renewcommand|def|input|include)\b/.test(t) || t === '' || t === '\\\\';
    }

    let preambleEnd = -1;
    for (let k = 0; k < diff.length; k++) { if (diff[k].line.trim() === '\\begin{document}') { preambleEnd = k; break; } }

    const result = [];
    let injected = false;
    for (let k = 0; k < diff.length; k++) {
        const { type, line } = diff[k];
        if (k === preambleEnd && !injected) {
            result.push('\\usepackage{xcolor}', '\\usepackage[normalem]{ulem}', '\\definecolor{diffgreen}{rgb}{0.0, 0.55, 0.35}', '\\definecolor{diffred}{rgb}{0.75, 0.15, 0.15}');
            injected = true;
        }
        if (type === 'same') result.push(line);
        else if (type === 'added') result.push(isStructuralLine(line) ? line : `{\\color{diffgreen}${line}}`);
        else if (type === 'removed' && !isStructuralLine(line)) result.push(`{\\color{diffred}\\sout{${line}}}`);
    }
    return result.join('\n');
}

// ============================================
// Tab switching
// ============================================
const tabs = {
    preview: { btn: tabPreview, content: contentPreview },
    diff: { btn: tabDiff, content: contentDiff },
    source: { btn: tabSource, content: contentSource },
};
function switchTab(tab) {
    Object.entries(tabs).forEach(([key, { btn, content }]) => {
        btn.classList.toggle('tab-btn--active', key === tab);
        content.classList.toggle('tab-content--active', key === tab);
    });
}
tabPreview.addEventListener('click', () => switchTab('preview'));
tabDiff.addEventListener('click', () => switchTab('diff'));
tabSource.addEventListener('click', () => switchTab('source'));

const inputTabsObj = {
    resume: { btn: tabInputResume, content: contentInputResume },
    skills: { btn: tabInputSkills, content: contentInputSkills },
};
function switchInputTab(tab) {
    Object.entries(inputTabsObj).forEach(([key, { btn, content }]) => {
        btn.classList.toggle('tab-btn--active', key === tab);
        content.classList.toggle('tab-content--active', key === tab);
        content.style.display = (key === tab) ? 'flex' : 'none';
    });
}
tabInputResume.addEventListener('click', () => switchInputTab('resume'));
tabInputSkills.addEventListener('click', () => switchInputTab('skills'));

// ============================================
// PDF compilation
// ============================================
async function compileToPdfBlob(latex) {
    const response = await fetch(`${API_BASE}/api/compile`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latex }),
    });
    if (!response.ok) {
        let errMsg = 'Compilation failed';
        try { const d = await response.json(); errMsg = d.error || errMsg; } catch { }
        throw new Error(errMsg);
    }
    return await response.blob();
}

async function compilePreview(latex) {
    previewLoading.classList.remove('hidden');
    previewError.classList.add('hidden');
    pdfPreview.style.display = 'none';
    if (currentPdfUrl) { URL.revokeObjectURL(currentPdfUrl); currentPdfUrl = null; }
    try {
        const blob = await compileToPdfBlob(latex);
        currentPdfUrl = URL.createObjectURL(blob);
        pdfPreview.src = currentPdfUrl;
        pdfPreview.style.display = 'block';
        previewLoading.classList.add('hidden');
    } catch (err) {
        previewLoading.classList.add('hidden');
        previewError.classList.remove('hidden');
        previewErrorMsg.textContent = err.message;
    }
}

async function compileAnnotatedDiff(originalLatex, tailoredLatex) {
    compareLoading.classList.remove('hidden');
    compareError.classList.add('hidden');
    comparePdf.style.display = 'none';
    if (comparePdfUrl) { URL.revokeObjectURL(comparePdfUrl); comparePdfUrl = null; }
    try {
        const annotated = buildAnnotatedLatex(originalLatex, tailoredLatex);
        const blob = await compileToPdfBlob(annotated);
        comparePdfUrl = URL.createObjectURL(blob);
        comparePdf.src = comparePdfUrl;
        comparePdf.style.display = 'block';
        compareLoading.classList.add('hidden');
    } catch (err) {
        compareLoading.classList.add('hidden');
        compareError.classList.remove('hidden');
        compareErrorMsg.textContent = 'Could not compile annotated diff. Check the Preview tab.';
    }
}

// ============================================
// Improvement 6: Resume Length Guard
// ============================================
function checkResumeLength(original, tailored) {
    const origLen = original.split('\n').length;
    const newLen = tailored.split('\n').length;
    const diff = newLen - origLen;
    const pct = Math.round((diff / origLen) * 100);

    if (pct > 10 && diff > 5) {
        lengthWarning.classList.remove('hidden');
        lengthWarningMsg.textContent = `⚠ Tailored resume is ${diff} lines longer (+${pct}%). This may push your resume past 1 page.`;
    } else {
        lengthWarning.classList.add('hidden');
    }
}

// ============================================
// Main tailor action
// ============================================
async function runTailor() {
    hideError();
    const jobListing = jobInput.value.trim();
    const latexResume = resumeInput.value.trim();
    const aggressiveness = parseInt(aggressivenessSlider.value, 10);

    if (!jobListing) { showError('Please paste a job listing.'); jobInput.focus(); return; }
    if (!latexResume) { showError('Please paste your LaTeX resume.'); resumeInput.focus(); return; }

    originalResume = latexResume;
    tailorStartTime = performance.now();
    setLoading(true);
    setProgress(1);
    resultsSection.classList.add('hidden');

    try {
        const response = await fetch(`${API_BASE}/api/tailor`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                jobListing,
                latexResume,
                aggressiveness,
                backgroundText: skillsText.value.trim(),
                backgroundPdfBase64
            }),
        });

        setProgress(2);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || `Server error (${response.status})`);

        tailoredResumeText = data.tailoredResume || '';
        lastKeywords = data.keywords || [];
        outputCode.textContent = tailoredResumeText;

        // ATS scores
        const beforeScore = calcAtsScore(lastKeywords, originalResume);
        const afterScore = calcAtsScore(lastKeywords, tailoredResumeText);
        updateAtsGauges(beforeScore, afterScore);

        // Keywords with fuzzy matching
        renderKeywords(lastKeywords, tailoredResumeText);

        // Length guard
        checkResumeLength(originalResume, tailoredResumeText);

        setProgress(3);
        resultsSection.classList.remove('hidden');
        switchTab('diff');
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });

        // Compile PDFs in background
        await Promise.all([
            compilePreview(tailoredResumeText),
            compileAnnotatedDiff(originalResume, tailoredResumeText),
        ]);

        setProgress(4);
        const elapsed = ((performance.now() - tailorStartTime) / 1000).toFixed(1);
        const matched = lastKeywords.filter(kw => fuzzyKeywordMatch(kw, tailoredResumeText)).length;
        showSuccess(`Done in ${elapsed}s — ${matched}/${lastKeywords.length} keywords matched (${afterScore}% ATS score)`);
    } catch (err) {
        if (err.name === 'TypeError' && err.message.includes('fetch')) {
            showError('Cannot connect to the server. Make sure the backend is running on port 3001.');
        } else {
            showError(err.message || 'An unexpected error occurred.');
        }
    } finally {
        setLoading(false);
        setTimeout(hideProgress, 2000);
    }
}

tailorBtn.addEventListener('click', runTailor);

// Improvement 5: Re-Tailor Button
retailorBtn.addEventListener('click', () => {
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    runTailor();
});

// ============================================
// Improvement 7: Keyboard Shortcuts
// ============================================
document.addEventListener('keydown', (e) => {
    // Ctrl+Enter to tailor
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runTailor();
    }
    // Ctrl+S to download .tex
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 's') {
        e.preventDefault();
        downloadBtn.click();
    }
    // Ctrl+Shift+S to download PDF
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        downloadPdfBtn.click();
    }
});

// ============================================
// Copy / Download
// ============================================
copyBtn.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(tailoredResumeText || outputCode.textContent);
        const label = copyBtn.querySelector('span');
        const orig = label.textContent;
        label.textContent = 'Copied!';
        setTimeout(() => { label.textContent = orig; }, 2000);
    } catch { showError('Failed to copy.'); }
});

downloadBtn.addEventListener('click', () => {
    const content = tailoredResumeText || outputCode.textContent;
    if (!content) return;
    const blob = new Blob([content], { type: 'application/x-tex' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'tailored_resume.tex';
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
});

downloadPdfBtn.addEventListener('click', () => {
    if (!currentPdfUrl) { showError('No PDF yet. Wait for compilation.'); return; }
    const a = document.createElement('a');
    a.href = currentPdfUrl; a.download = 'tailored_resume.pdf';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
});

// ============================================
// Feature 13: Plain Text Export
// ============================================
const downloadTxtBtn = document.getElementById('download-txt-btn');
downloadTxtBtn.addEventListener('click', () => {
    const latex = tailoredResumeText || outputCode.textContent;
    if (!latex) return;

    // Strip LaTeX to plain text
    const plain = latex
        .replace(/\\documentclass[^}]*\}/g, '')
        .replace(/\\usepackage[^}]*\}/g, '')
        .replace(/\\(begin|end)\{[^}]*\}/g, '')
        .replace(/\\(textbf|textit|emph|underline|textsc)\{([^}]*)\}/g, '$2')
        .replace(/\\(section|subsection)\*?\{([^}]*)\}/g, '\n$2\n')
        .replace(/\\(resumeSubheading|resumeItem|resumeSubItem|resumeProjectHeading)\{/g, '')
        .replace(/\\[a-zA-Z]+\{([^}]*)\}/g, '$1')
        .replace(/\\[a-zA-Z]+/g, '')
        .replace(/[{}\\$%&#^~]/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

    const blob = new Blob([plain], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'tailored_resume.txt';
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
});

// ============================================
// Feature 11: Cover Letter Generator
// ============================================
const tabCoverletter = document.getElementById('tab-coverletter');
const contentCoverletter = document.getElementById('content-coverletter');
const generateClBtn = document.getElementById('generate-cl-btn');
const copyClBtn = document.getElementById('copy-cl-btn');
const clLoading = document.getElementById('cl-loading');
const coverletterOutput = document.getElementById('coverletter-output');

// Add coverletter to tab system
tabs.coverletter = { btn: tabCoverletter, content: contentCoverletter };
tabCoverletter.addEventListener('click', () => switchTab('coverletter'));

generateClBtn.addEventListener('click', async () => {
    const jobListing = jobInput.value.trim();
    const latexResume = resumeInput.value.trim();

    if (!jobListing) { showError('Please paste a job listing first.'); return; }
    if (!latexResume) { showError('Please paste your resume first.'); return; }

    generateClBtn.disabled = true;
    clLoading.classList.remove('hidden');
    coverletterOutput.textContent = '';

    try {
        const response = await fetch(`${API_BASE}/api/cover-letter`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jobListing, latexResume }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to generate cover letter');
        coverletterOutput.textContent = data.coverLetter;
        showSuccess('Cover letter generated!');
    } catch (err) {
        showError(err.message);
        coverletterOutput.textContent = 'Failed to generate. Please try again.';
    } finally {
        generateClBtn.disabled = false;
        clLoading.classList.add('hidden');
    }
});

copyClBtn.addEventListener('click', async () => {
    const text = coverletterOutput.textContent;
    if (!text || text.startsWith('Click')) return;
    try {
        await navigator.clipboard.writeText(text);
        const label = copyClBtn.querySelector('span') || copyClBtn;
        const orig = label.textContent;
        label.textContent = 'Copied!';
        setTimeout(() => { label.textContent = orig; }, 2000);
    } catch { showError('Failed to copy.'); }
});

// ============================================
// Feature 15: Interview Prep Generator
// ============================================
const tabInterview = document.getElementById('tab-interview');
const contentInterview = document.getElementById('content-interview');
const generateInterviewBtn = document.getElementById('generate-interview-btn');
const interviewLoading = document.getElementById('interview-loading');
const interviewOutput = document.getElementById('interview-output');

// Add interview to tab system
tabs.interview = { btn: tabInterview, content: contentInterview };
tabInterview.addEventListener('click', () => switchTab('interview'));

generateInterviewBtn.addEventListener('click', async () => {
    const jobListing = jobInput.value.trim();
    if (!jobListing) { showError('Please paste a job listing first.'); return; }
    if (!tailoredResumeText) { showError('Please tailor your resume first before generating interview prep.'); return; }

    generateInterviewBtn.disabled = true;
    interviewLoading.classList.remove('hidden');
    interviewOutput.innerHTML = '';

    try {
        const response = await fetch(`${API_BASE}/api/interview-prep`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jobListing, tailoredResume: tailoredResumeText }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to generate interview questions');
        interviewOutput.innerHTML = data.html;
        showSuccess('Interview questions generated!');
    } catch (err) {
        showError(err.message);
        interviewOutput.innerHTML = 'Failed to generate. Please try again.';
    } finally {
        generateInterviewBtn.disabled = false;
        interviewLoading.classList.add('hidden');
    }
});

// ============================================
// Feature 12: Job URL Fetcher
// ============================================
const jobUrlInput = document.getElementById('job-url-input');
const fetchUrlBtn = document.getElementById('fetch-url-btn');

fetchUrlBtn.addEventListener('click', async () => {
    const url = jobUrlInput.value.trim();
    if (!url) { showError('Please enter a URL.'); return; }

    fetchUrlBtn.disabled = true;
    fetchUrlBtn.textContent = 'Fetching...';

    try {
        const response = await fetch(`${API_BASE}/api/fetch-job`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ url }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Failed to fetch URL');

        jobInput.value = data.text;
        jobCharCount.textContent = `${data.text.length.toLocaleString()} characters`;
        debouncedSave();
        showSuccess(`Fetched job listing from URL (${data.text.length.toLocaleString()} chars)`);
    } catch (err) {
        showError(err.message || 'Failed to fetch job listing from URL.');
    } finally {
        fetchUrlBtn.disabled = false;
        fetchUrlBtn.textContent = 'Fetch';
    }
});

// ============================================
// Feature 14: Resume Vault (Save/Load/Delete)
// ============================================
const resumeSelect = document.getElementById('resume-select');
const saveResumeBtn = document.getElementById('save-resume-btn');
const deleteResumeBtn = document.getElementById('delete-resume-btn');

const VAULT_KEY = 'resumeVault';

function getVault() {
    try {
        return JSON.parse(localStorage.getItem(VAULT_KEY)) || {};
    } catch { return {}; }
}

function saveVault(vault) {
    localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
}

function populateResumeSelect() {
    const vault = getVault();
    const names = Object.keys(vault).sort();
    // Clear existing options except the placeholder
    resumeSelect.innerHTML = '<option value="">— Load saved resume —</option>';
    names.forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        resumeSelect.appendChild(opt);
    });
}

// Load a saved resume when selected
resumeSelect.addEventListener('change', () => {
    const name = resumeSelect.value;
    if (!name) return;
    const vault = getVault();
    if (vault[name]) {
        resumeInput.value = vault[name];
        resumeCharCount.textContent = `${vault[name].length.toLocaleString()} characters`;
        debouncedSave();
        showSuccess(`Loaded "${name}"`);
    }
});

// Save current resume
saveResumeBtn.addEventListener('click', () => {
    const content = resumeInput.value.trim();
    if (!content) {
        showError('Nothing to save — paste a resume first.');
        return;
    }

    const name = prompt('Name this resume (e.g. "Software Engineer v2", "Finance Resume"):');
    if (!name || !name.trim()) return;

    const vault = getVault();
    vault[name.trim()] = content;
    saveVault(vault);
    populateResumeSelect();
    resumeSelect.value = name.trim();
    showSuccess(`Saved "${name.trim()}"`);
});

// Delete selected resume
deleteResumeBtn.addEventListener('click', () => {
    const name = resumeSelect.value;
    if (!name) {
        showError('Select a resume to delete first.');
        return;
    }
    if (!confirm(`Delete "${name}"?`)) return;

    const vault = getVault();
    delete vault[name];
    saveVault(vault);
    populateResumeSelect();
    showSuccess(`Deleted "${name}"`);
});

// Init vault on load
populateResumeSelect();

// ============================================
// Init: Restore saved inputs
// ============================================
restoreInputs();
