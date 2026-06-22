/* ═══════════════════════════════════════════
   AttendanceIQ — Application Logic v2
   Roll Number Lookup + Multi-Student Support
   ═══════════════════════════════════════════ */

'use strict';

/* ── Author Info ── */
const AUTHOR_NAME  = 'Nidhi Kumari';
const AUTHOR_EMAIL = 'nidhikri445@gmail.com';

/* ── State ── */
let threshold      = 75;
let subjects       = [];
let subjectIdCounter = 0;
let portalData     = null;   // full DB loaded from JSON
let currentStudent = null;   // currently looked-up student object

/* ═══════════════════════════════════════════
   INIT
═══════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', function () {
  document.getElementById('author-name').textContent = AUTHOR_NAME;
  document.getElementById('author-email').textContent = AUTHOR_EMAIL;
  document.getElementById('author-email').href = 'mailto:' + AUTHOR_EMAIL;

  updateThresholdUI();
  updateSliderFill();

  /* Restore subjects from localStorage */
  try {
    var saved = localStorage.getItem('attendanceiq_subjects');
    if (saved) {
      subjects = JSON.parse(saved);
      subjectIdCounter = subjects.reduce(function (m, s) { return Math.max(m, s.id); }, 0) + 1;
      renderSubjects();
    }
  } catch (e) { subjects = []; }

  if (subjects.length === 0) {
    document.getElementById('subjects-empty').style.display = 'block';
  }

  /* Pre-load the database silently so suggestions appear instantly */
  loadDatabase();
});

/* ═══════════════════════════════════════════
   DATABASE — silent pre-fetch
═══════════════════════════════════════════ */
function loadDatabase() {
  fetch('./data/college_data.json')
    .then(function (r) { return r.json(); })
    .then(function (data) { portalData = data; })
    .catch(function () { /* silent fail */ });
}

/* ═══════════════════════════════════════════
   THRESHOLD
═══════════════════════════════════════════ */
function onThresholdChange() {
  threshold = parseInt(document.getElementById('threshold-slider').value, 10);
  document.getElementById('threshold-display').textContent = threshold + '%';
  updateSliderFill();
  calculate();
  renderSubjects();
  document.getElementById('progress-label-threshold').textContent = threshold + '%';
}

function updateThresholdUI() {
  var slider = document.getElementById('threshold-slider');
  threshold = parseInt(slider.value, 10);
  document.getElementById('threshold-display').textContent = threshold + '%';
  document.getElementById('progress-label-threshold').textContent = threshold + '%';
  updateSliderFill();
}

function updateSliderFill() {
  var slider = document.getElementById('threshold-slider');
  var val = parseInt(slider.value, 10);
  var pct = ((val - 50) / 50) * 100;
  slider.style.background =
    'linear-gradient(to right, #7c6ff7 0%, #c084fc ' + pct + '%, rgba(255,255,255,0.08) ' + pct + '%)';
}

/* ═══════════════════════════════════════════
   PORTAL — COLLAPSE TOGGLE
═══════════════════════════════════════════ */
function togglePortal() {
  var body = document.getElementById('portal-body');
  var btn  = document.getElementById('portal-collapse-btn');
  var collapsed = body.classList.toggle('collapsed');
  btn.classList.toggle('collapsed', collapsed);
  btn.title = collapsed ? 'Expand' : 'Collapse';
}

/* ═══════════════════════════════════════════
   ROLL NUMBER INPUT — LIVE SUGGESTIONS
═══════════════════════════════════════════ */
function onRollInput() {
  var val = document.getElementById('roll-number-input').value.trim().toUpperCase();
  document.getElementById('roll-clear-btn').style.display = val ? 'block' : 'none';

  if (!portalData || val.length < 2) {
    closeSuggestions();
    return;
  }

  var matches = portalData.students.filter(function (s) {
    return s.rollNo.toUpperCase().includes(val) ||
           s.name.toUpperCase().includes(val);
  }).slice(0, 6);

  if (matches.length === 0) { closeSuggestions(); return; }

  var sugBox = document.getElementById('roll-suggestions');
  sugBox.innerHTML = '';
  matches.forEach(function (s) {
    var stat = calcOverallStatus(s);
    var item = document.createElement('div');
    item.className = 'suggestion-item';
    item.innerHTML =
      '<span class="suggestion-roll">' + escHtml(s.rollNo) + '</span>' +
      '<span class="suggestion-name">' + escHtml(s.name) + '</span>' +
      '<span class="suggestion-div">Div ' + escHtml(s.division) + '</span>' +
      '<span class="suggestion-status">' + stat.emoji + '</span>';
    item.addEventListener('click', function () {
      document.getElementById('roll-number-input').value = s.rollNo;
      document.getElementById('roll-clear-btn').style.display = 'block';
      closeSuggestions();
      performLookup(s.rollNo);
    });
    sugBox.appendChild(item);
  });
  sugBox.classList.add('open');
}

function closeSuggestions() {
  document.getElementById('roll-suggestions').classList.remove('open');
}

function clearRollInput() {
  document.getElementById('roll-number-input').value = '';
  document.getElementById('roll-clear-btn').style.display = 'none';
  closeSuggestions();
  document.getElementById('roll-number-input').focus();
}

function fillRoll(roll) {
  document.getElementById('roll-number-input').value = roll;
  document.getElementById('roll-clear-btn').style.display = 'block';
  closeSuggestions();
  lookupStudent();
}

/* ═══════════════════════════════════════════
   MAIN LOOKUP — triggered by Search button
═══════════════════════════════════════════ */
function lookupStudent() {
  var roll = document.getElementById('roll-number-input').value.trim().toUpperCase();
  if (!roll) { showToast('⚠️ Please enter a roll number'); return; }
  performLookup(roll);
}

async function performLookup(roll) {
  var btn   = document.getElementById('roll-search-btn');
  var label = document.getElementById('roll-search-label');
  closeSuggestions();

  /* Show loading state */
  btn.disabled = true;
  btn.classList.add('loading-btn');
  label.innerHTML = '<div class="spinner" style="border-top-color:#fff;margin:auto;"></div>';
  showFetchStatus('loading', '<div class="spinner"></div> Querying college database for <strong>' + escHtml(roll) + '</strong>...');
  document.getElementById('student-profile-card').style.display = 'none';

  await sleep(350);
  showFetchStatus('loading', '<div class="spinner"></div> Verifying student records...');
  await sleep(400);

  try {
    /* Load database if not already loaded */
    if (!portalData) {
      var res = await fetch('./data/college_data.json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      portalData = await res.json();
    }

    /* Find student */
    var student = portalData.students.find(function (s) {
      return s.rollNo.toUpperCase() === roll;
    });

    if (!student) {
      /* Not found */
      showFetchStatus('error', '❌ Roll number <strong>' + escHtml(roll) + '</strong> not found in the database.');
      document.getElementById('student-profile-card').style.display = 'none';
      showToast('🔍 No student found with roll ' + roll);
    } else {
      currentStudent = student;
      showFetchStatus('success', '✅ Found: <strong>' + escHtml(student.name) + '</strong> (' + escHtml(student.rollNo) + ') — ' + portalData.subjects.length + ' subjects loaded');
      renderStudentProfile(student);
      document.getElementById('student-profile-card').style.display = 'block';

      /* Auto-set threshold from policy */
      var pol = (portalData.policy && portalData.policy.requiredThreshold) || 75;
      document.getElementById('threshold-slider').value = pol;
      onThresholdChange();
      showToast('✅ ' + student.name + ' · ' + student.rollNo);
    }
  } catch (err) {
    showFetchStatus('error', '❌ Database error: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.classList.remove('loading-btn');
    label.textContent = 'Search';
  }
}

/* ═══════════════════════════════════════════
   RENDER STUDENT PROFILE CARD
═══════════════════════════════════════════ */
function renderStudentProfile(student) {
  var db = portalData;

  /* Initials */
  var initials = student.name.split(' ').map(function (w) { return w[0]; }).join('').substring(0, 2).toUpperCase();
  document.getElementById('profile-avatar').textContent = initials;

  /* Name + badge */
  document.getElementById('profile-name').innerHTML =
    escHtml(student.name) + ' <span class="data-source-badge">🔗 ERP Live</span>';

  /* Meta */
  document.getElementById('profile-meta').innerHTML =
    '<strong>' + escHtml(student.rollNo) + '</strong> &nbsp;·&nbsp; ' + escHtml(student.branch) +
    '<br>' + escHtml(db.college) + ' &nbsp;·&nbsp; ' + escHtml(db.semester) + ' &nbsp;·&nbsp; Div ' + escHtml(student.division);

  /* Overall % */
  var totalAll = student.attendance.reduce(function (a, b) { return a + b; }, 0);
  var attendedAll = student.attended.reduce(function (a, b) { return a + b; }, 0);
  var overall = totalAll > 0 ? (attendedAll / totalAll * 100) : 0;
  var pctEl = document.getElementById('profile-pct');
  pctEl.textContent = overall.toFixed(1) + '%';
  pctEl.className = 'profile-pct';
  if (overall >= threshold + 5) pctEl.classList.add('pct-safe');
  else if (overall < threshold) pctEl.classList.add('pct-danger');

  /* Tags */
  var tags = [
    { text: db.academicYear, accent: false },
    { text: 'Div ' + student.division, accent: false },
    { text: db.subjects.length + ' Subjects', accent: true },
    { text: 'Updated ' + formatDate(student.lastUpdated), accent: false }
  ];
  document.getElementById('profile-tags').innerHTML = tags.map(function (t) {
    return '<span class="profile-tag ' + (t.accent ? 'accent' : '') + '">' + escHtml(t.text) + '</span>';
  }).join('');

  /* Policy */
  var p = db.policy;
  document.getElementById('profile-policy').innerHTML =
    '⚖️ <strong>College Policy:</strong> Minimum <strong>' + p.requiredThreshold + '%</strong> required &nbsp;·&nbsp; ' +
    'Condonation up to <strong>' + p.condonationLimit + '%</strong> &nbsp;·&nbsp; ' + escHtml(p.note);

  /* Subject mini-table */
  renderMiniTable(student, db.subjects);
}

/* ── Subject mini-table inside profile card ── */
function renderMiniTable(student, subjectDefs) {
  var html = '<div class="mini-table-header">' +
    '<div>Subject</div>' +
    '<div class="mini-cell">Total</div>' +
    '<div class="mini-cell">Attended</div>' +
    '<div class="mini-pct">%</div>' +
    '<div class="mini-status"></div>' +
    '</div>';

  subjectDefs.forEach(function (subj, i) {
    var total    = student.attendance[i] || 0;
    var attended = student.attended[i]   || 0;
    var pct      = total > 0 ? (attended / total * 100) : 0;
    var pctClass, emoji;
    if (pct >= threshold + 5)  { pctClass = 'pct-green';  emoji = '🟢'; }
    else if (pct >= threshold) { pctClass = 'pct-yellow'; emoji = '🟡'; }
    else                       { pctClass = 'pct-red';    emoji = '🔴'; }

    html += '<div class="mini-table-row">' +
      '<div><div class="mini-subject-name">' + escHtml(subj.name) + '</div>' +
      '<div class="mini-subject-code">' + escHtml(subj.code) + ' · ' + escHtml(subj.type) + '</div></div>' +
      '<div class="mini-cell">' + total + '</div>' +
      '<div class="mini-cell">' + attended + '</div>' +
      '<div class="mini-pct ' + pctClass + '">' + pct.toFixed(1) + '%</div>' +
      '<div class="mini-status">' + emoji + '</div>' +
      '</div>';
  });

  document.getElementById('subject-mini-table').innerHTML = html;
}

/* ── Calculate overall status for suggestion pills ── */
function calcOverallStatus(student) {
  var totalAll    = student.attendance.reduce(function (a, b) { return a + b; }, 0);
  var attendedAll = student.attended.reduce(function (a, b) { return a + b; }, 0);
  var pct = totalAll > 0 ? (attendedAll / totalAll * 100) : 0;
  if (pct >= threshold + 5) return { pct: pct, emoji: '🟢' };
  if (pct >= threshold)     return { pct: pct, emoji: '🟡' };
  return                           { pct: pct, emoji: '🔴' };
}

/* ── Apply Overall → Quick Check ── */
function applyToQuickCheck() {
  if (!currentStudent) { showToast('⚠️ Search for a student first'); return; }
  var totalAll    = currentStudent.attendance.reduce(function (a, b) { return a + b; }, 0);
  var attendedAll = currentStudent.attended.reduce(function (a, b) { return a + b; }, 0);
  document.getElementById('total-classes').value    = totalAll;
  document.getElementById('attended-classes').value = attendedAll;
  calculate();
  switchTab('quick');
  showToast('📊 ' + currentStudent.name + '\'s overall data loaded');
}

/* ── Apply Subjects → Tracker ── */
function applyToSubjects() {
  if (!currentStudent || !portalData) { showToast('⚠️ Search for a student first'); return; }
  subjects = [];
  subjectIdCounter = 0;
  portalData.subjects.forEach(function (subj, i) {
    subjects.push({
      id: subjectIdCounter++,
      name: subj.name,
      code: subj.code,
      faculty: subj.faculty,
      type: subj.type,
      total:    currentStudent.attendance[i] || 0,
      attended: currentStudent.attended[i]   || 0
    });
  });
  saveSubjects();
  renderSubjectsFromPortal();
  switchTab('subjects');
  showToast('📚 ' + subjects.length + ' subjects loaded for ' + currentStudent.name);
}

/* ── Clear Portal ── */
function clearPortalData() {
  currentStudent = null;
  document.getElementById('student-profile-card').style.display = 'none';
  document.getElementById('fetch-status').style.display = 'none';
  document.getElementById('roll-number-input').value = '';
  document.getElementById('roll-clear-btn').style.display = 'none';
  showToast('🗑️ Cleared');
}

/* ═══════════════════════════════════════════
   QUICK CHECK CALCULATOR
═══════════════════════════════════════════ */
function calculate() {
  var totalEl    = document.getElementById('total-classes');
  var attendedEl = document.getElementById('attended-classes');
  var total      = parseInt(totalEl.value, 10);
  var attended   = parseInt(attendedEl.value, 10);

  var resultSection = document.getElementById('result-section');
  var emptyState    = document.getElementById('empty-state');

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
  if (total === 0) { resultSection.style.display = 'none'; emptyState.style.display = 'block'; return; }

  resultSection.style.display = 'block';
  emptyState.style.display    = 'none';

  var currentPct = (attended / total) * 100;

  /* Meter */
  document.getElementById('meter-percent').textContent = currentPct.toFixed(1) + '%';
  var bar = document.getElementById('progress-bar');
  bar.style.width = Math.min(currentPct, 100) + '%';
  if (currentPct >= threshold + 5)  { bar.style.background = 'linear-gradient(90deg,#22d3a0,#06b6d4)'; bar.style.boxShadow = '0 0 10px rgba(34,211,160,0.4)'; }
  else if (currentPct >= threshold) { bar.style.background = 'linear-gradient(90deg,#fbbf24,#f59e0b)'; bar.style.boxShadow = '0 0 10px rgba(251,191,36,0.4)'; }
  else                              { bar.style.background = 'linear-gradient(90deg,#f87171,#ef4444)'; bar.style.boxShadow = '0 0 10px rgba(248,113,113,0.4)'; }

  document.getElementById('threshold-marker').style.left = Math.min(threshold, 100) + '%';

  /* Status badge */
  var badge = document.getElementById('status-badge');
  badge.className = 'status-badge';
  if (currentPct >= threshold + 5)  { badge.classList.add('status-safe');   badge.textContent = '🟢 Safe'; }
  else if (currentPct >= threshold) { badge.classList.add('status-border'); badge.textContent = '🟡 Borderline'; }
  else                              { badge.classList.add('status-danger'); badge.textContent = '🔴 Danger'; }

  /* Can Miss */
  var canMissNum  = document.getElementById('can-miss-number');
  var canMissDesc = document.getElementById('can-miss-desc');
  var canMiss = Math.floor((attended - (threshold / 100) * total) / (threshold / 100));
  if (canMiss > 0) {
    animateNumber(canMissNum, canMiss, 'num-green');
    canMissDesc.textContent = 'You can safely skip ' + canMiss + ' more class' + (canMiss === 1 ? '' : 'es') + ' and still stay above ' + threshold + '%.';
    document.getElementById('card-can-miss').style.borderColor = 'rgba(34,211,160,0.3)';
  } else if (canMiss === 0) {
    animateNumber(canMissNum, 0, 'num-yellow');
    canMissDesc.textContent = "You're right at the edge — don't miss even one more class!";
    document.getElementById('card-can-miss').style.borderColor = 'rgba(251,191,36,0.3)';
  } else {
    canMissNum.className = 'result-number num-red';
    canMissNum.textContent = '0';
    document.getElementById('card-can-miss').style.borderColor = 'rgba(248,113,113,0.3)';
    canMissDesc.textContent = "You can't miss any more classes — you're already below " + threshold + '%.';
  }

  /* Must Attend */
  var mustNum  = document.getElementById('must-attend-number');
  var mustDesc = document.getElementById('must-attend-desc');
  if (currentPct >= threshold) {
    animateNumber(mustNum, 0, 'num-green');
    mustDesc.textContent = "You're above the required threshold — keep it up! 🎉";
    document.getElementById('card-must-attend').style.borderColor = 'rgba(34,211,160,0.3)';
  } else {
    var tFrac = threshold / 100;
    var need  = Math.ceil((tFrac * total - attended) / (1 - tFrac));
    if (need > 0) {
      animateNumber(mustNum, need, 'num-red');
      mustDesc.textContent = 'Attend ' + need + ' consecutive class' + (need === 1 ? '' : 'es') + ' without missing any to reach ' + threshold + '%.';
      document.getElementById('card-must-attend').style.borderColor = 'rgba(248,113,113,0.3)';
    } else {
      animateNumber(mustNum, 0, 'num-yellow');
      mustDesc.textContent = 'Almost there — attend all upcoming classes to stay safe.';
    }
  }

  /* Simulator */
  var simSlider = document.getElementById('sim-slider');
  simSlider.max = Math.max(50, canMiss + 20);
  simSlider.value = 0;
  document.getElementById('sim-miss-count').textContent = '0';
  window._calcState = { attended: attended, total: total };
  simulateMiss();

  /* Tip */
  showTip(currentPct, canMiss, attended, total);
}

function simulateMiss() {
  if (!window._calcState) return;
  var n      = parseInt(document.getElementById('sim-slider').value, 10);
  var atd    = window._calcState.attended;
  var tot    = window._calcState.total;
  document.getElementById('sim-miss-count').textContent = n;
  var newTotal = tot + n;
  var newPct   = newTotal > 0 ? (atd / newTotal * 100) : 0;
  var simResult = document.getElementById('sim-result');
  var color, emoji, msg;
  if (newPct >= threshold + 5)  { color = 'var(--green)';  emoji = '🟢'; msg = 'Still safe at <strong>' + newPct.toFixed(1) + '%</strong> — above ' + threshold + '%.'; }
  else if (newPct >= threshold) { color = 'var(--yellow)'; emoji = '🟡'; msg = 'Borderline! At <strong>' + newPct.toFixed(1) + '%</strong> — cutting it close.'; }
  else                          { color = 'var(--red)';    emoji = '🔴'; msg = 'Below threshold at <strong>' + newPct.toFixed(1) + '%</strong> — you\'d be in trouble.'; }
  simResult.style.color       = color;
  simResult.style.borderColor = color + '44';
  simResult.innerHTML         = emoji + '  ' + msg;
}

function showTip(pct, canMiss, attended, total) {
  var banner = document.getElementById('tip-banner');
  var msg = '';
  if (pct >= 90) {
    msg = '💪 <strong>Excellent!</strong> You have a massive buffer. Consistent attendance shapes habits.';
  } else if (pct >= threshold + 5) {
    msg = '👍 <strong>Looking good!</strong> You have a healthy buffer of ' + canMiss + ' classes. Stay mindful.';
  } else if (pct >= threshold) {
    msg = '⚠️ <strong>Borderline!</strong> You\'re right at the safe zone. Any missed class will push you into danger.';
  } else {
    var tFrac = threshold / 100;
    var need  = Math.ceil((tFrac * total - attended) / (1 - tFrac));
    msg = '🚨 <strong>Danger zone!</strong> You need to attend <strong>' + need + '</strong> consecutive classes. Consider talking to your professor.';
  }
  banner.innerHTML = msg;
  banner.classList.toggle('show', msg.length > 0);
}

function showInputError(cardId, msg) {
  var card = document.getElementById(cardId);
  if (!card) return;
  card.classList.add('pulse');
  var errEl = card.querySelector('.input-error');
  if (!errEl) {
    errEl = document.createElement('p');
    errEl.className = 'input-error';
    errEl.style.cssText = 'font-size:0.75rem;color:var(--red);margin-top:4px;';
    card.appendChild(errEl);
  }
  errEl.textContent = msg;
}
function clearInputErrors() {
  document.querySelectorAll('.input-card').forEach(function (c) {
    c.classList.remove('pulse');
    var e = c.querySelector('.input-error');
    if (e) e.remove();
  });
}

function animateNumber(el, target, colorClass) {
  el.className = 'result-number ' + colorClass;
  el.textContent = target;
  void el.offsetWidth;
  el.classList.add('num-pop');
}

/* ═══════════════════════════════════════════
   TAB SWITCHING
═══════════════════════════════════════════ */
function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(function (b) {
    b.classList.toggle('active', b.id === 'tab-' + tab);
    b.setAttribute('aria-selected', b.id === 'tab-' + tab);
  });
  document.querySelectorAll('.panel').forEach(function (p) {
    p.classList.toggle('hidden', p.id !== 'panel-' + tab);
  });
}

/* ═══════════════════════════════════════════
   SUBJECT TRACKER (manual add)
═══════════════════════════════════════════ */
function addSubject(name, total, attended, code, faculty, type) {
  var id = subjectIdCounter++;
  subjects.push({ id: id, name: name || '', total: total || '', attended: attended || '', code: code || '', faculty: faculty || '', type: type || '' });
  saveSubjects();
  renderSubjects();
}

function removeSubject(id) {
  subjects = subjects.filter(function (s) { return s.id !== id; });
  saveSubjects();
  renderSubjects();
}

function onSubjectChange(id, field, value) {
  var subj = subjects.find(function (s) { return s.id === id; });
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
  var pct = (attended / total) * 100;
  if (pct >= threshold + 5) return { pct: pct, status: 'safe',   emoji: '🟢' };
  if (pct >= threshold)     return { pct: pct, status: 'border', emoji: '🟡' };
  return                           { pct: pct, status: 'danger', emoji: '🔴' };
}

function renderSubjectCard(id) {
  var subj = subjects.find(function (s) { return s.id === id; });
  if (!subj) return;
  var el = document.getElementById('subj-card-' + id);
  if (!el) return;
  var total    = parseFloat(subj.total)    || 0;
  var attended = parseFloat(subj.attended) || 0;
  var stat = getStatus(attended, total);
  el.className = 'subject-card ' + stat.status + '-card';
  var pctEl    = el.querySelector('.subj-percent');
  var statusEl = el.querySelector('.subj-status');
  if (stat.pct !== null) {
    pctEl.textContent = stat.pct.toFixed(1) + '%';
    pctEl.style.color = stat.status === 'safe' ? 'var(--green)' : stat.status === 'border' ? 'var(--yellow)' : 'var(--red)';
  } else {
    pctEl.textContent = '—'; pctEl.style.color = 'var(--text-muted)';
  }
  statusEl.textContent = stat.emoji;
}

function renderSubjects() {
  var list    = document.getElementById('subjects-list');
  var empty   = document.getElementById('subjects-empty');
  var summary = document.getElementById('subjects-summary');
  list.innerHTML = '';
  if (subjects.length === 0) { empty.style.display = 'block'; summary.style.display = 'none'; return; }
  empty.style.display   = 'none';
  summary.style.display = 'grid';
  subjects.forEach(function (subj) { _appendSubjectCard(list, subj); });
  updateSubjectSummary();
}

/* Portal-imported subjects (richer card with code + faculty) */
function renderSubjectsFromPortal() {
  var list    = document.getElementById('subjects-list');
  var empty   = document.getElementById('subjects-empty');
  var summary = document.getElementById('subjects-summary');
  list.innerHTML = '';
  if (subjects.length === 0) { empty.style.display = 'block'; summary.style.display = 'none'; return; }
  empty.style.display   = 'none';
  summary.style.display = 'grid';
  subjects.forEach(function (subj) { _appendSubjectCard(list, subj, true); });
  updateSubjectSummary();
}

function _appendSubjectCard(list, subj, rich) {
  var total    = parseFloat(subj.total)    || 0;
  var attended = parseFloat(subj.attended) || 0;
  var stat = getStatus(attended, total);
  var pctText  = stat.pct !== null ? stat.pct.toFixed(1) + '%' : '—';
  var pctColor = stat.status === 'safe' ? 'var(--green)' : stat.status === 'border' ? 'var(--yellow)' : stat.status === 'danger' ? 'var(--red)' : 'var(--text-muted)';

  var card = document.createElement('div');
  card.className = 'subject-card ' + stat.status + '-card';
  card.id = 'subj-card-' + subj.id;

  var nameArea = '';
  if (rich && (subj.code || subj.type)) {
    nameArea = '<div style="display:flex;align-items:center;gap:7px;margin-bottom:3px;">' +
      (subj.code ? '<span class="subj-code">' + escHtml(subj.code) + '</span>' : '') +
      (subj.type ? '<span class="profile-tag" style="padding:2px 7px;font-size:0.6rem;">' + escHtml(subj.type) + '</span>' : '') +
      '</div>';
  }
  var facultyArea = (rich && subj.faculty) ? '<div class="subj-faculty">👤 ' + escHtml(subj.faculty) + '</div>' : '';

  card.innerHTML =
    '<div>' + nameArea +
    '<input class="subj-name-input" type="text" placeholder="Subject name…" value="' + escHtml(subj.name) + '" oninput="onSubjectChange(' + subj.id + ',\'name\',this.value)" />' +
    facultyArea + '</div>' +
    '<div class="subj-input-group"><label>Total</label><input class="subj-num-input" type="number" min="0" placeholder="0" value="' + escHtml(String(subj.total)) + '" oninput="onSubjectChange(' + subj.id + ',\'total\',this.value)" /></div>' +
    '<div class="subj-input-group"><label>Attended</label><input class="subj-num-input" type="number" min="0" placeholder="0" value="' + escHtml(String(subj.attended)) + '" oninput="onSubjectChange(' + subj.id + ',\'attended\',this.value)" /></div>' +
    '<span class="subj-percent" style="color:' + pctColor + '">' + pctText + '</span>' +
    '<span class="subj-status">' + stat.emoji + '</span>' +
    '<button class="subj-delete-btn" onclick="removeSubject(' + subj.id + ')" title="Remove">✕</button>';
  list.appendChild(card);
}

function updateSubjectSummary() {
  var safe = 0, border = 0, danger = 0;
  subjects.forEach(function (s) {
    var total = parseFloat(s.total) || 0;
    var att   = parseFloat(s.attended) || 0;
    if (total <= 0) return;
    var st = getStatus(att, total);
    if (st.status === 'safe')   safe++;
    else if (st.status === 'border') border++;
    else if (st.status === 'danger') danger++;
  });
  document.getElementById('summary-safe-num').textContent   = safe;
  document.getElementById('summary-border-num').textContent = border;
  document.getElementById('summary-danger-num').textContent = danger;
}

/* ═══════════════════════════════════════════
   UTILITIES
═══════════════════════════════════════════ */
function showFetchStatus(type, html) {
  var el = document.getElementById('fetch-status');
  el.style.display = 'flex';
  el.className = 'fetch-status ' + type;
  el.innerHTML = html;
}

var _toastTimeout;
function showToast(msg) {
  var toast = document.getElementById('global-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'global-toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  clearTimeout(_toastTimeout);
  void toast.offsetWidth;
  toast.classList.add('show');
  _toastTimeout = setTimeout(function () { toast.classList.remove('show'); }, 3000);
}

function formatDate(dateStr) {
  try { return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch (e) { return dateStr; }
}

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* Close suggestions when clicking outside */
document.addEventListener('click', function (e) {
  if (!e.target.closest('#roll-input-wrapper') && !e.target.closest('#roll-suggestions')) {
    closeSuggestions();
  }
});
