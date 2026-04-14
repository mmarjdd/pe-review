# DPWH PE Reviewer — Study Website

A self-hosted study website for the DPWH Project Engineer accreditation exam.  
952 questions organized by category, with quiz mode, flashcards, search, and Google Sheets note sync.

---

## Features

- **Browse** — All 952 questions by category with search and filtering
- **Notes (Column E)** — Add explanations per question; auto-saves to localStorage + Google Sheets
- **Quiz Mode** — Multiple choice quiz with score tracking, wrong-answer review
- **Flashcards** — Flip cards with keyboard navigation and spaced-repetition rating
- **Google Sheets sync** — Notes saved to your GSheet so they persist across devices

---

## Deploy to GitHub Pages (5 minutes)

1. **Create a new GitHub repository** (e.g. `pe-reviewer`)

2. **Upload all files** in this folder to the repository root:
   ```
   index.html
   quiz.html
   flashcards.html
   style.css
   app.js
   quiz.js
   flashcards.js
   storage.js
   questions.js
   apps-script.js   ← for GSheet setup only, not served
   ```

3. **Enable GitHub Pages:**
   - Go to your repo → **Settings → Pages**
   - Source: **Deploy from a branch**
   - Branch: `main` / `(root)`
   - Click **Save**

4. **Your site is live at:**  
   `https://YOUR-USERNAME.github.io/pe-reviewer/`

---

## Connect Google Sheets (optional but recommended)

This lets your notes sync across devices.

### Step 1 — Prepare the Sheet

1. Upload `PE_Reviewer_By_Category.xlsx` to Google Drive
2. Open with Google Sheets (File → Save as Google Sheets)

### Step 2 — Add the Apps Script

1. In Google Sheets: **Extensions → Apps Script**
2. Delete existing code; paste the contents of `apps-script.js`
3. Save (Ctrl+S), name the project anything

### Step 3 — Deploy as Web App

1. Click **Deploy → New Deployment**
2. Type: **Web App**
3. Execute as: **Me**
4. Who has access: **Anyone**
5. Click **Deploy** → copy the Web App URL

### Step 4 — Connect the Website

1. Open your site → click **Sync GSheet** in the top right
2. Paste the Web App URL
3. Click **Save & Connect**

Notes you type will now save to your GSheet's `_notes` hidden sheet.  
Click **Sync GSheet** any time to pull notes from the sheet.

---

## Local Development

Just open `index.html` in a browser — no build step needed.  
All data is in `questions.js` (plain JavaScript array).

---

## File Structure

```
pe-reviewer/
├── index.html          Browse page
├── quiz.html           Quiz mode
├── flashcards.html     Flashcard mode
├── style.css           All styles
├── app.js              Browse page logic
├── quiz.js             Quiz logic
├── flashcards.js       Flashcard logic
├── storage.js          localStorage + GSheet sync
├── questions.js        952 questions (auto-generated)
└── apps-script.js      Google Apps Script (paste into GSheet)
```

---

## Question Categories

| Category | Count |
|---|---|
| Materials & Quality Control | 411 |
| Highway Engineering & Structures | 284 |
| Cost Control & Contract Management | 65 |
| Planning & Scheduling | 60 |
| DPWH Rules, Procurement & Site Safety | 56 |
| General / Uncategorized | 35 |
| Surveying | 23 |
| Quantity Surveying & Estimating | 18 |
