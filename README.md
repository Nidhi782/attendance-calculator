# AttendanceIQ 📐

**How many classes can you actually skip?**

A clean, fast, and free attendance calculator built for Indian college students — no ads, no account, no nonsense.

🔗 **Live Demo**: [your-vercel-url.vercel.app](#)

---

## ✨ Features

| Feature | Details |
|---|---|
| **Quick Check** | Enter total & attended classes → instant percentage + status |
| **Bunk Budget** | Exactly how many more you can miss to stay above threshold |
| **Rescue Plan** | Consecutive classes needed to recover if you're already below |
| **Scenario Simulator** | Drag-to-explore "what if I miss N more?" |
| **Custom Threshold** | Slider from 50%–100% (75% default, 80% for some colleges) |
| **Subject Tracker** | Add all subjects, track each independently |
| **Color Indicators** | 🟢 Safe / 🟡 Borderline / 🔴 Danger per subject |
| **Persistent Storage** | Subjects saved in localStorage — no data loss on refresh |

---

## 🚀 Stack

- **Plain HTML + CSS + Vanilla JS** — zero dependencies, instant load
- **No build step** — open `index.html` in browser and it just works
- **Vercel static deploy** — ships in under 30 seconds

---

## 🧮 The Math

**Can I miss more?**
```
canMiss = floor( (attended - threshold × total) / threshold )
```

**How many must I attend?**
```
need = ceil( (threshold × total - attended) / (1 - threshold) )
```
*(where threshold is expressed as a decimal, e.g. 0.75)*

---

## 📦 Deploy to Vercel

1. Push this repo to GitHub (make it public)
2. Go to [vercel.com](https://vercel.com) → New Project → Import repo
3. Framework: **Other** (Static)
4. Hit Deploy — done!

---

## ✏️ Personalise Before Deploying

Open `app.js` and update lines 12–13:

```js
const AUTHOR_NAME  = 'Your Full Name';
const AUTHOR_EMAIL = 'your@email.com';
```

---

## 📋 Submission (Digital Heroes Trial)

Built an Attendance Calculator because I constantly needed to know how many lectures I could skip — and every tool online was either full of ads or required an account.

- **Tool**: Attendance Calculator for Indian college students
- **Live URL**: [your-vercel-url]
- **GitHub**: [this repo]
- **Built for**: [Digital Heroes](https://digitalheroesco.com)

---

*Made with ❤️ using Google Antigravity + Claude*
