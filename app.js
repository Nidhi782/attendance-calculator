/* ═══════════════════════════════════════════
   AttendanceIQ — Application Logic
   ═══════════════════════════════════════════ */

'use strict';

/* ── State ── */
let threshold = 75;
let subjects = [];
let subjectIdCounter = 0;


const AUTHOR_NAME  = 'Nidhi Kumari';
const AUTHOR_EMAIL = 'nidhikri445@gmail.com';

/* ── Init ── */
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('author-name').textContent  = AUTHOR_NAME;
  document.getElementById('author-email').textContent  = AUTHOR_EMAIL;
  document.getElementById('author-email').href         = `mailto:${AUTHOR_EMAIL}`;

  updateThresholdUI();

  // Load subjects from localStorage if available
  const saved = localStorage.getItem('attendanceiq_subjects');
  if (saved) {
    try {
      subjects = JSON.parse(saved);
      subjectIdCounter = subjects.reduce((max, s) => Math.max(max, s.id), 0) + 1;
      renderSubjects();
    } catch (e) { subjects = []; }
  }

  if (subjects.length === 0) {
    document.getElementById('subjects-empty').style.display = 'block';
  }

  // Slider gradient fill
  updateSliderFill();
});

/* ═══════════════════════════════════════════
   THRESHOLD
═══════════════════════════════════════════ */
function onThresholdChange() {
  threshold = parseInt(document.getElementById('threshold-slider').value, 10);
  document.getElementById('threshold-display').textContent = threshold + '%';
  updateSliderFill();
  calculate();
  renderSubjects();

  // Update threshold marker label
  document.getElementById('progress-label-threshold').textContent = threshold + '%';
}

function updateThresholdUI() {
  const slider = document.getElementById('threshold-slider');
  threshold = parseInt(slider.value, 10);
  document.getElementById('threshold-display').textContent = threshold + '%';
  document.getElementById('progress-label-threshold').textContent = threshold + '%';
  updateSliderFill();
}

function updateSliderFill() {
  const slider = document.getElementById('threshold-slider');
  const val = parseInt(slider.value, 10);
  const min = parseInt(slider.min, 10);
  const max = parseInt(slider.max, 10);
  const pct = ((val - min) / (max - min)) * 100;
  // Apply gradient fill via background
  slider.style.background = `linear-gradient(to right, #7c6ff7 0%, #c084fc ${pct}%, rgba(255,255,255,0.08) ${pct}%)`;
}

/* ═══════════════════════════════════════════
   QUICK CHECK CALCULATOR
═══════════════════════════════════════════ */
function calculate() {
  const totalEl    = document.getElementById('total-classes');
  const attendedEl = document.getElementById('attended-classes');
  const total      = parseInt(totalEl.value, 10);
  const attended   = parseInt(attendedEl.value, 10);

  const resultSection = document.getElementById('result-section');
  const emptyState    = document.getElementById('empty-state');

  // Validation
  if (isNaN(total) || isNaN(attended) || total < 0 || attended < 0) {
    resultSection.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }
  if (attended > total) {
    showInputError('card-attended', 'Attended cannot exceed total classes!');
    resultSection.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }
  clearInputErrors();

  if (total === 0) {
    resultSection.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  resultSection.style.display = 'block';
  emptyState.style.display    = 'none';

  const currentPct = (attended / total) * 100;

  /* ── Attendance Meter ── */
  const meterPercent = document.getElementById('meter-percent');
  meterPercent.textContent = currentPct.toFixed(1) + '%';

  const progressBar = document.getElementById('progress-bar');
  progressBar.style.width = Math.min(currentPct, 100) + '%';

  // Color the bar based on status
  if (currentPct >= threshold + 5) {
    progressBar.style.background = 'linear-gradient(90deg, #22d3a0, #06b6d4)';
    progressBar.style.boxShadow  = '0 0 10px rgba(34,211,160,0.4)';
  } else if (currentPct >= threshold) {
    progressBar.style.background = 'linear-gradient(90deg, #fbbf24, #f59e0b)';
    progressBar.style.boxShadow  = '0 0 10px rgba(251,191,36,0.4)';
  } else {
    progressBar.style.background = 'linear-gradient(90deg, #f87171, #ef4444)';
    progressBar.style.boxShadow  = '0 0 10px rgba(248,113,113,0.4)';
  }

  // Threshold marker position
  const marker = document.getElementById('threshold-marker');
  marker.style.left = Math.min(threshold, 100) + '%';

  /* ── Status Badge ── */
  const badge = document.getElementById('status-badge');
  badge.className = 'status-badge';
  let statusClass, statusText;
  if (currentPct >= threshold + 5) {
    statusClass = 'status-safe';
    statusText  = '🟢 Safe';
  } else if (currentPct >= threshold) {
    statusClass = 'status-border';
    statusText  = '🟡 Borderline';
  } else {
    statusClass = 'status-danger';
    statusText  = '🔴 Danger';
  }
  badge.classList.add(statusClass);
  badge.textContent = statusText;

  /* ── Classes You Can Miss ── */
  const canMissNum  = document.getElementById('can-miss-number');
  const canMissDesc = document.getElementById('can-miss-desc');

  // Formula: canMiss = floor((attended - threshold/100 * (total + canMiss)) / 1)
  // Solved: canMiss = floor((attended - threshold*total/100) / (threshold/100))
  const canMiss = Math.floor((attended - (threshold / 100) * total) / (threshold / 100));

  if (canMiss > 0) {
    animateNumber(canMissNum, canMiss, 'num-green');
    canMissDesc.textContent = `You can safely skip ${canMiss} more class${canMiss === 1 ? '' : 'es'} and still stay above ${threshold}%.`;
    canMissNum.closest('.result-card').style.borderColor = 'rgba(34,211,160,0.3)';
  } else if (canMiss === 0) {
    animateNumber(canMissNum, 0, 'num-yellow');
    canMissDesc.textContent = `You're right at the edge — don't miss even one more class!`;
    canMissNum.closest('.result-card').style.borderColor = 'rgba(251,191,36,0.3)';
  } else {
    canMissNum.classList.remove('num-green','num-yellow','num-red','num-accent');
    canMissNum.classList.add('num-red');
    canMissNum.textContent = '0';
    canMissNum.closest('.result-card').style.borderColor = 'rgba(248,113,113,0.3)';
    canMissDesc.textContent = `You can't miss any more classes — you're already below ${threshold}%.`;
  }

  /* ── Classes Must Attend to Recover ── */
  const mustNum  = document.getElementById('must-attend-number');
  const mustDesc = document.getElementById('must-attend-desc');

  if (currentPct >= threshold) {
    animateNumber(mustNum, 0, 'num-green');
    mustDesc.textContent = `You're above the required threshold — keep it up! 🎉`;
    mustNum.closest('.result-card').style.borderColor = 'rgba(34,211,160,0.3)';
  } else {
    // Formula: need to attend N classes straight from here
    // (attended + N) / (total + N) >= threshold/100
    // N >= (threshold * total - 100 * attended) / (100 - threshold)
    const tFrac = threshold / 100;
    const need  = Math.ceil((tFrac * total - attended) / (1 - tFrac));
    if (need > 0) {
      animateNumber(mustNum, need, 'num-red');
      mustDesc.textContent = `Attend ${need} consecutive class${need === 1 ? '' : 'es'} without missing any to reach ${threshold}%.`;
      mustNum.closest('.result-card').style.borderColor = 'rgba(248,113,113,0.3)';
    } else {
      animateNumber(mustNum, 0, 'num-yellow');
      mustDesc.textContent = `Almost there — attend all upcoming classes to stay safe.`;
    }
  }

  /* ── Simulator slider max ── */
  const simSlider = document.getElementById('sim-slider');
  simSlider.max   = Math.max(50, canMiss + 20);
  simSlider.value = 0;
  document.getElementById('sim-miss-count').textContent = '0';
  simulateMiss();

  /* ── Tip Banner ── */
  showTip(currentPct, canMiss, attended, total);

  /* ── Update simulator with current data ── */
  window._calcState = { attended, total };
}

/* ── Simulate Missing N More Classes ── */
function simulateMiss() {
  if (!window._calcState) return;
  const { attended, total } = window._calcState;
  const n = parseInt(document.getElementById('sim-slider').value, 10);
  document.getElementById('sim-miss-count').textContent = n;

  const newTotal    = total + n;
  const newPct      = newTotal > 0 ? (attended / newTotal) * 100 : 0;
  const simResult   = document.getElementById('sim-result');

  let color, emoji, msg;
  if (newPct >= threshold + 5) {
    color = 'var(--green)'; emoji = '🟢';
    msg   = `Still safe at <strong>${newPct.toFixed(1)}%</strong> — above ${threshold}%.`;
  } else if (newPct >= threshold) {
    color = 'var(--yellow)'; emoji = '🟡';
    msg   = `Borderline! At <strong>${newPct.toFixed(1)}%</strong> — cutting it close to ${threshold}%.`;
  } else {
    color = 'var(--red)'; emoji = '🔴';
    msg   = `Below threshold at <strong>${newPct.toFixed(1)}%</strong> — you'd be in trouble.`;
  }
  simResult.style.color       = color;
  simResult.style.borderColor = color + '44';
  simResult.innerHTML         = emoji + '  ' + msg;
}

/* ── Tips ── */
function showTip(pct, canMiss, attended, total) {
  const banner = document.getElementById('tip-banner');
  let msg = '';

  if (pct >= 90) {
    msg = `💪 <strong>Excellent!</strong> You have a massive buffer. You could theoretically coast through — but don't let it go to waste. Consistent attendance shapes habits.`;
  } else if (pct >= threshold + 5) {
    msg = `👍 <strong>Looking good!</strong> You have a healthy buffer of ${canMiss} classes. Stay mindful and keep tracking.`;
  } else if (pct >= threshold) {
    msg = `⚠️ <strong>Borderline!</strong> You're right at the safe zone. Any missed class will push you into danger. Attend consistently for the next few weeks.`;
  } else if (pct < threshold) {
    const tFrac = threshold / 100;
    const need  = Math.ceil((tFrac * total - attended) / (1 - tFrac));
    msg = `🚨 <strong>Danger zone!</strong> You need to attend <strong>${need}</strong> consecutive classes without missing any. Consider talking to your professor about attendance waivers or medical certificates.`;
  }

  banner.innerHTML = msg;
  banner.classList.toggle('show', msg.length > 0);
}

/* ── Input Error Helpers ── */
function showInputError(cardId, msg) {
  const card = document.getElementById(cardId);
  if (!card) return;
  card.classList.add('pulse');
  let errEl = card.querySelector('.input-error');
  if (!errEl) {
    errEl = document.createElement('p');
    errEl.className = 'input-error';
    errEl.style.cssText = 'font-size:0.75rem;color:var(--red);margin-top:4px;';
    card.appendChild(errEl);
  }
  errEl.textContent = msg;
}
function clearInputErrors() {
  document.querySelectorAll('.input-card').forEach(c => {
    c.classList.remove('pulse');
    const errEl = c.querySelector('.input-error');
    if (errEl) errEl.remove();
  });
}

/* ── Number Animation ── */
function animateNumber(el, target, colorClass) {
  el.classList.remove('num-green','num-yellow','num-red','num-accent','num-pop');
  el.classList.add(colorClass);
  el.textContent = target;
  void el.offsetWidth; // reflow
  el.classList.add('num-pop');
}

/* ═══════════════════════════════════════════
   TAB SWITCHING
═══════════════════════════════════════════ */
function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.toggle('active', b.id === 'tab-' + tab);
    b.setAttribute('aria-selected', b.id === 'tab-' + tab);
  });
  document.querySelectorAll('.panel').forEach(p => {
    p.classList.toggle('hidden', p.id !== 'panel-' + tab);
  });
}

/* ═══════════════════════════════════════════
   SUBJECT TRACKER
═══════════════════════════════════════════ */
function addSubject(name = '', total = '', attended = '') {
  const id = subjectIdCounter++;
  subjects.push({ id, name, total, attended });
  saveSubjects();
  renderSubjects();
}

function removeSubject(id) {
  subjects = subjects.filter(s => s.id !== id);
  saveSubjects();
  renderSubjects();
}

function onSubjectChange(id, field, value) {
  const subj = subjects.find(s => s.id === id);
  if (!subj) return;
  subj[field] = value;
  saveSubjects();
  renderSubjectCard(id);
  updateSubjectSummary();
}

function saveSubjects() {
  localStorage.setItem('attendanceiq_subjects', JSON.stringify(subjects));
}

function getStatus(attended, total) {
  if (!total || total <= 0) return { pct: null, status: 'unknown', emoji: '⚪' };
  const pct = (attended / total) * 100;
  if (pct >= threshold + 5) return { pct, status: 'safe',   emoji: '🟢' };
  if (pct >= threshold)     return { pct, status: 'border', emoji: '🟡' };
  return                           { pct, status: 'danger', emoji: '🔴' };
}

function renderSubjectCard(id) {
  const subj = subjects.find(s => s.id === id);
  if (!subj) return;
  const el = document.getElementById('subj-card-' + id);
  if (!el) return;

  const total    = parseFloat(subj.total)    || 0;
  const attended = parseFloat(subj.attended) || 0;
  const { pct, status, emoji } = getStatus(attended, total);

  el.className = `subject-card ${status}-card`;

  const percentEl = el.querySelector('.subj-percent');
  const statusEl  = el.querySelector('.subj-status');
  if (pct !== null) {
    percentEl.textContent = pct.toFixed(1) + '%';
    percentEl.style.color =
      status === 'safe'   ? 'var(--green)'  :
      status === 'border' ? 'var(--yellow)' : 'var(--red)';
  } else {
    percentEl.textContent = '—';
    percentEl.style.color = 'var(--text-muted)';
  }
  statusEl.textContent = emoji;
}

function renderSubjects() {
  const list     = document.getElementById('subjects-list');
  const empty    = document.getElementById('subjects-empty');
  const summary  = document.getElementById('subjects-summary');

  list.innerHTML = '';

  if (subjects.length === 0) {
    empty.style.display   = 'block';
    summary.style.display = 'none';
    return;
  }
  empty.style.display   = 'none';
  summary.style.display = 'grid';

  subjects.forEach(subj => {
    const total    = parseFloat(subj.total)    || 0;
    const attended = parseFloat(subj.attended) || 0;
    const { pct, status, emoji } = getStatus(attended, total);

    const pctText = pct !== null ? pct.toFixed(1) + '%' : '—';
    const pctColor =
      status === 'safe'   ? 'var(--green)'  :
      status === 'border' ? 'var(--yellow)' :
      status === 'danger' ? 'var(--red)'    : 'var(--text-muted)';

    const card = document.createElement('div');
    card.className = `subject-card ${status}-card`;
    card.id = 'subj-card-' + subj.id;
    card.innerHTML = `
      <input
        class="subj-name-input"
        type="text"
        placeholder="Subject name…"
        value="${escHtml(subj.name)}"
        oninput="onSubjectChange(${subj.id}, 'name', this.value)"
      />
      <div class="subj-input-group">
        <label>Total</label>
        <input
          class="subj-num-input"
          type="number"
          min="0"
          placeholder="0"
          value="${subj.total}"
          oninput="onSubjectChange(${subj.id}, 'total', this.value)"
        />
      </div>
      <div class="subj-input-group">
        <label>Attended</label>
        <input
          class="subj-num-input"
          type="number"
          min="0"
          placeholder="0"
          value="${subj.attended}"
          oninput="onSubjectChange(${subj.id}, 'attended', this.value)"
        />
      </div>
      <span class="subj-percent" style="color:${pctColor}">${pctText}</span>
      <span class="subj-status">${emoji}</span>
      <button class="subj-delete-btn" onclick="removeSubject(${subj.id})" title="Remove subject">✕</button>
    `;
    list.appendChild(card);
  });

  updateSubjectSummary();
}

function updateSubjectSummary() {
  let safe = 0, border = 0, danger = 0;
  subjects.forEach(s => {
    const total    = parseFloat(s.total)    || 0;
    const attended = parseFloat(s.attended) || 0;
    if (total <= 0) return;
    const { status } = getStatus(attended, total);
    if (status === 'safe')   safe++;
    else if (status === 'border') border++;
    else if (status === 'danger') danger++;
  });
  document.getElementById('summary-safe-num').textContent   = safe;
  document.getElementById('summary-border-num').textContent = border;
  document.getElementById('summary-danger-num').textContent = danger;
}

/* ── HTML Escape ── */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* ═══════════════════════════════════════════
   COLLEGE PORTAL — DATA FETCH & DISPLAY
   In a real app, replace the fetch URL with
   your college ERP API endpoint, e.g.:
   fetch('https://erp.college.ac.in/api/attendance?roll=21CS045&token=...')
═══════════════════════════════════════════ */

let portalData = null;

async function fetchCollegeData() {
  const btn       = document.getElementById('portal-fetch-btn');
  const statusEl  = document.getElementById('fetch-status');
  const profileEl = document.getElementById('student-profile-card');

  btn.disabled = true;
  profileEl.style.display = 'none';
  showFetchStatus('loading', '<div class="spinner"></div> Connecting to college ERP server...');

  await sleep(450);
  showFetchStatus('loading', '<div class="spinner"></div> Authenticating with portal...');
  await sleep(550);
  showFetchStatus('loading', '<div class="spinner"></div> Fetching attendance records...');
  await sleep(600);

  try {
    const res = await fetch('./data/college_data.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    portalData = data;

    showFetchStatus('success', '✅ Data synced — ' + data.subjects.length + ' subjects loaded from <strong>' + escHtml(data.student.college) + '</strong>');
    renderStudentProfile(data);
    profileEl.style.display = 'block';

    const pol = data.policy && data.policy.requiredThreshold ? data.policy.requiredThreshold : 75;
    document.getElementById('threshold-slider').value = pol;
    onThresholdChange();

    showToast('📡 Synced ' + data.subjects.length + ' subjects · Threshold set to ' + pol + '%');
  } catch (err) {
    showFetchStatus('error', '❌ Connection failed: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '↻ Refresh Data';
  }
  return portalData;
}

function renderStudentProfile(data) {
  const s = data.student;
  const initials = s.name.split(' ').map(function(w){ return w[0]; }).join('').substring(0, 2).toUpperCase();
  document.getElementById('profile-avatar').textContent = initials;
  document.getElementById('profile-name').innerHTML = escHtml(s.name) + ' <span class="data-source-badge">🔗 ERP Live</span>';
  document.getElementById('profile-meta').innerHTML = escHtml(s.rollNo) + ' &nbsp;·&nbsp; ' + escHtml(s.branch) + '<br>' + escHtml(s.college) + ' &nbsp;·&nbsp; ' + escHtml(s.semester);

  const overallPct = data.summary.overallPercentage.toFixed(1);
  document.getElementById('profile-pct').textContent = overallPct + '%';

  const tags = [
    { text: s.academicYear, accent: false },
    { text: 'Div ' + s.division, accent: false },
    { text: data.subjects.length + ' Subjects', accent: true },
    { text: 'Updated ' + formatDate(s.lastUpdated), accent: false }
  ];
  document.getElementById('profile-tags').innerHTML = tags.map(function(t) {
    return '<span class="profile-tag ' + (t.accent ? 'accent' : '') + '">' + escHtml(t.text) + '</span>';
  }).join('');

  const p = data.policy;
  document.getElementById('profile-policy').innerHTML =
    '⚖️ <strong>College Policy:</strong> Minimum <strong>' + p.requiredThreshold + '%</strong> required &nbsp;·&nbsp; Condonation up to <strong>' + p.condonationLimit + '%</strong> &nbsp;·&nbsp; ' + escHtml(p.note);
}

function applyToQuickCheck() {
  if (!portalData) { showToast('⚠️ Load portal data first'); return; }
  document.getElementById('total-classes').value    = portalData.summary.totalClassesHeld;
  document.getElementById('attended-classes').value = portalData.summary.totalClassesAttended;
  calculate();
  switchTab('quick');
  showToast('📊 Overall data loaded into Quick Check');
}

function applyToSubjects() {
  if (!portalData) { showToast('⚠️ Load portal data first'); return; }
  subjects = [];
  subjectIdCounter = 0;
  portalData.subjects.forEach(function(s) {
    subjects.push({ id: subjectIdCounter++, name: s.name, total: s.totalClasses, attended: s.attended, code: s.code || '', faculty: s.faculty || '', type: s.type || '' });
  });
  saveSubjects();
  renderSubjectsFromPortal();
  switchTab('subjects');
  showToast('📚 ' + subjects.length + ' subjects loaded into tracker');
}

function renderSubjectsFromPortal() {
  const list    = document.getElementById('subjects-list');
  const empty   = document.getElementById('subjects-empty');
  const summary = document.getElementById('subjects-summary');
  list.innerHTML = '';
  if (subjects.length === 0) { empty.style.display = 'block'; summary.style.display = 'none'; return; }
  empty.style.display   = 'none';
  summary.style.display = 'grid';

  subjects.forEach(function(subj) {
    const total    = parseFloat(subj.total)    || 0;
    const attended = parseFloat(subj.attended) || 0;
    const stat = getStatus(attended, total);
    const pctText  = stat.pct !== null ? stat.pct.toFixed(1) + '%' : '—';
    const pctColor = stat.status === 'safe' ? 'var(--green)' : stat.status === 'border' ? 'var(--yellow)' : stat.status === 'danger' ? 'var(--red)' : 'var(--text-muted)';
    const typeBadge = subj.type ? '<span class="profile-tag" style="padding:2px 8px;font-size:0.62rem;">' + escHtml(subj.type) + '</span>' : '';
    const card = document.createElement('div');
    card.className = 'subject-card ' + stat.status + '-card';
    card.id = 'subj-card-' + subj.id;
    card.innerHTML = '<div>'
      + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:3px;">'
      + (subj.code ? '<span class="subj-code">' + escHtml(subj.code) + '</span>' : '') + typeBadge + '</div>'
      + '<input class="subj-name-input" type="text" placeholder="Subject name..." value="' + escHtml(subj.name) + '" oninput="onSubjectChange(' + subj.id + ', \'name\', this.value)" />'
      + (subj.faculty ? '<div class="subj-faculty">👤 ' + escHtml(subj.faculty) + '</div>' : '')
      + '</div>'
      + '<div class="subj-input-group"><label>Total</label><input class="subj-num-input" type="number" min="0" value="' + subj.total + '" oninput="onSubjectChange(' + subj.id + ', \'total\', this.value)" /></div>'
      + '<div class="subj-input-group"><label>Attended</label><input class="subj-num-input" type="number" min="0" value="' + subj.attended + '" oninput="onSubjectChange(' + subj.id + ', \'attended\', this.value)" /></div>'
      + '<span class="subj-percent" style="color:' + pctColor + '">' + pctText + '</span>'
      + '<span class="subj-status">' + stat.emoji + '</span>'
      + '<button class="subj-delete-btn" onclick="removeSubject(' + subj.id + ')" title="Remove">✕</button>';
    list.appendChild(card);
  });
  updateSubjectSummary();
}

function clearPortalData() {
  portalData = null;
  document.getElementById('student-profile-card').style.display = 'none';
  document.getElementById('fetch-status').style.display = 'none';
  document.getElementById('portal-fetch-btn').textContent = '⬇ Load Sample Data';
  showToast('🗑️ Portal data cleared');
}

function showFetchStatus(type, html) {
  const el = document.getElementById('fetch-status');
  el.style.display = 'flex';
  el.className = 'fetch-status ' + type;
  el.innerHTML = html;
}

let _toastTimeout;
function showToast(msg) {
  let toast = document.getElementById('global-toast');
  if (!toast) { toast = document.createElement('div'); toast.id = 'global-toast'; toast.className = 'toast'; document.body.appendChild(toast); }
  toast.textContent = msg;
  clearTimeout(_toastTimeout);
  void toast.offsetWidth;
  toast.classList.add('show');
  _toastTimeout = setTimeout(function() { toast.classList.remove('show'); }, 3000);
}

function formatDate(dateStr) {
  try { return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch(e) { return dateStr; }
}

function sleep(ms) { return new Promise(function(r) { setTimeout(r, ms); }); }
