# 📐 AttendanceIQ

> **How many classes can you actually skip?**
> The smart attendance calculator every Indian college student needs — daily.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=for-the-badge&logo=vercel)](https://attendance-calculator-4cbf05xrg-nidhi782s-projects.vercel.app)
[![Built for Digital Heroes](https://img.shields.io/badge/Built%20for-Digital%20Heroes-7c6ff7?style=for-the-badge)](https://digitalheroesco.com)
[![GitHub](https://img.shields.io/badge/GitHub-Nidhi782-181717?style=for-the-badge&logo=github)](https://github.com/Nidhi782/attendance-calculator)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

---

## 🎯 What is AttendanceIQ?

AttendanceIQ is a free, instant, ad-free attendance calculator built specifically for Indian college students. Stop manually calculating whether you can bunk tomorrow's lecture — get the exact number in seconds.

**Why I built this:** Every online attendance calculator I found was either buried in ads, required an account, or gave wrong answers. I needed something that just *works*, looks good, and tells me exactly what I need to know.

---

## ✨ Features

### ⚡ Quick Check
- Enter **Total Classes Held** + **Classes Attended** → instant percentage
- **Bunk Budget** — exactly how many more you can miss and stay above threshold
- **Rescue Plan** — consecutive classes needed to recover if you're already below
- 🎚️ **Custom Threshold Slider** — from 50% to 100% (default 75%, adjust for 80% colleges)

### 🔍 Roll Number Lookup (College Portal Sync)
- Search any student by **Roll Number** or **Name** with live suggestions
- Simulates fetching from a **college ERP/backend** with a realistic loading animation
- Displays a full **Student Profile Card** with subject-wise breakdown
- **12 students** pre-loaded with varied attendance (Safe / Borderline / Danger)
- One click to **auto-fill** the Quick Check or Subject Tracker

### 🔮 Scenario Simulator
- Drag a slider to simulate "What if I miss N more classes?"
- Instantly see your new percentage and status

### 📚 Subject-Wise Tracker
- Track attendance for **every subject** individually
- Shows subject **code, faculty name, type** (Theory / Practical)
- 🟢 Safe / 🟡 Borderline / 🔴 Danger per subject
- Summary row: count of safe, borderline, and danger subjects
- Data **persists across page refreshes** via `localStorage`

### 🎨 Design
- Premium **dark mode** UI with glassmorphism
- Animated gradient background blobs
- Smooth micro-animations and number pop effects
- Fully **responsive** — works on mobile and desktop
- **Zero dependencies** — pure HTML + CSS + JS

---

## 🧮 The Math

**Classes you can miss** (and stay ≥ threshold):

$$\text{canMiss} = \left\lfloor \frac{\text{attended} - \text{threshold} \times \text{total}}{\text{threshold}} \right\rfloor$$

**Consecutive classes needed to recover** (if below threshold):

$$\text{need} = \left\lceil \frac{\text{threshold} \times \text{total} - \text{attended}}{1 - \text{threshold}} \right\rceil$$

*(threshold expressed as a decimal, e.g. 0.75 for 75%)*

---

## 🚀 Tech Stack

| Layer | Technology |
|---|---|
| Structure | HTML5 (semantic) |
| Styling | Vanilla CSS3 — custom properties, Grid, Flexbox, `backdrop-filter`, `@keyframes` |
| Logic | Vanilla JavaScript (ES6+) — `async/await`, `fetch()`, `localStorage` |
| Typography | Inter + JetBrains Mono (Google Fonts) |
| Data | Static JSON mimicking a college ERP API response |
| Deployment | Vercel (static) |
| Version Control | Git + GitHub |

**Zero npm packages. Zero build step. Open `index.html` and it works.**

---

## 📁 Project Structure

```
attendance-calculator/
├── index.html              # App structure & SEO meta tags
├── style.css               # Premium dark theme, all styles
├── app.js                  # Calculator logic, roll lookup, subject tracker
├── vercel.json             # Vercel static deployment config
├── data/
│   └── college_data.json   # Mock college ERP response (12 students, 7 subjects)
└── README.md
```

---

## 👥 Sample Students in the Database

| Roll No | Name | Div | Overall % | Status |
|---|---|---|---|---|
| 21CS041 | Aarav Mehta | A | ~88% | 🟢 Safe |
| 21CS042 | Priya Sharma | A | ~61% | 🔴 Danger |
| 21CS043 | Kabir Singh | A | 100% | 🟢 Perfect |
| 21CS044 | Sneha Patil | A | ~78% | 🟢 Safe |
| 21CS045 | Rohan Sharma | B | ~75% | 🟡 Borderline |
| 21CS046 | Divya Nair | B | ~52% | 🔴 Danger |
| 21CS047 | Arjun Verma | B | ~85% | 🟢 Safe |
| 21CS048 | Ananya Desai | B | ~93% | 🟢 Safe |
| 21CS049 | Rahul Gupta | B | ~58% | 🔴 Danger |
| 21CS050 | Ishika Joshi | B | ~81% | 🟢 Safe |
| 21CS051 | Vikram Reddy | C | ~37% | 🚨 Critical |
| 21CS052 | Meera Iyer | C | ~90% | 🟢 Safe |

> Try `21CS051` to see someone in critical danger, or `21CS043` for perfect attendance!

---

## 🌐 Deploying to Vercel

This is a static site — no build step needed.

1. **Fork / clone** this repo to your GitHub account
2. Go to [vercel.com](https://vercel.com) → **New Project** → Import the repo
3. Framework Preset: **Other** (Static)
4. Root Directory: `./` (default)
5. Click **Deploy** — done in ~30 seconds!

---

## 🔌 Connecting a Real Backend

The `fetchCollegeData()` function in `app.js` currently loads from `./data/college_data.json`.  
To connect a real college ERP, replace that one line:

```js
// Current (mock):
const res = await fetch('./data/college_data.json');

// Real backend:
const res = await fetch('https://erp.yourcollege.ac.in/api/attendance?roll=' + roll + '&token=YOUR_TOKEN');
```

The rest of the app will work automatically as long as the API returns the same JSON shape.

---

## ✏️ Customise Before Deploying

Open `app.js` and update lines 8–9:

```js
const AUTHOR_NAME  = 'Your Full Name';
const AUTHOR_EMAIL = 'your@email.com';
```

---

## 📋 Digital Heroes Submission

> **"Built an Attendance Calculator because I constantly needed to know how many lectures I could skip — and every tool online was either full of ads or required an account."**

| Item | Details |
|---|---|
| **Tool** | AttendanceIQ — Attendance Calculator for Indian college students |
| **Live URL** | [attendance-calculator-4cbf05xrg-nidhi782s-projects.vercel.app](https://attendance-calculator-4cbf05xrg-nidhi782s-projects.vercel.app) |
| **GitHub** | [github.com/Nidhi782/attendance-calculator](https://github.com/Nidhi782/attendance-calculator) |
| **Built with** | Google Antigravity + Claude Sonnet 4.6 |
| **Cost** | ₹0 / $0 |

---

## 📄 License

MIT — free to use, modify, and deploy.

---

<div align="center">
  Made with ❤️ using <strong>Google Antigravity</strong> + <strong>Claude Sonnet 4.6</strong><br/>
  <a href="https://digitalheroesco.com">Built for Digital Heroes</a>
</div>
