/* ══════════════════════════════════════════
   FASALSETU AI — APPLICATION LOGIC (MVP)
   Consistent rule-based scoring, strict Grade D
   food-channel safety lockout, Slide 9 economics,
   and 100% reactive state across all screens.
══════════════════════════════════════════ */

const STORAGE_KEY = 'fasalsetu_web_state_v2';

const CROP_META = {
  tomato:  { label: '🍅 Tomatoes',     prefix: 'TOM', name: 'Tomatoes' },
  onion:   { label: '🧅 Onions',       prefix: 'ONI', name: 'Onions' },
  potato:  { label: '🥔 Potatoes',     prefix: 'POT', name: 'Potatoes' },
  spinach: { label: '🥬 Leafy Greens', prefix: 'LFG', name: 'Leafy Greens' },
};

const GRADE_LABELS = {
  A: 'Grade A — Excellent',
  B: 'Grade B — Good',
  C: 'Grade C — Fair',
  D: 'Grade D — Poor (Safety Lockout)',
};

const STORAGE_LABELS = {
  ambient: 'Ambient',
  cool:    'Cool',
  cold:    'Cold Chain',
};

// ── DEFAULT ILLUSTRATIVE SEED DATA ──
// Note: TOM-104 is 40 kg (matches Slide 6 of pitch deck) and is ACTIVE (not in outcome log).
// Note: Onion batches use ONI- prefix (ONI-113, ONI-085).
// Note: Grade D TOM-095 is routed to Composting/Biogas (never food bank!).
const DEFAULT_BATCHES = [
  { id: 'TOM-104', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 40,  age: 5, storage: 'ambient', grade: 'C', status: 'urgent',    reviewed: true,  reviewer: 'Ramesh Kumar', notes: 'Softening observed; prioritize processing.', defects: ['Over-ripening (soft)'] },
  { id: 'TOM-108', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 20,  age: 4, storage: 'ambient', grade: 'C', status: 'urgent',    reviewed: true,  reviewer: 'Ramesh Kumar', notes: 'Small lot — consider pooled pickup.', defects: ['Minor surface bruising'] },
  { id: 'TOM-110', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 80,  age: 4, storage: 'ambient', grade: 'B', status: 'urgent',    reviewed: true,  reviewer: 'Suresh Verma', notes: 'Surface blemishes, suitable for processing or secondary retail.', defects: ['Color non-uniformity'] },
  { id: 'TOM-115', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 40,  age: 3, storage: 'ambient', grade: 'B', status: 'review',    reviewed: false, reviewer: 'Ramesh Kumar', notes: 'Batch appears fresh, minor color variation observed in ~20% of produce.', defects: ['Minor surface bruising', 'Color non-uniformity'] },
  { id: 'TOM-111', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 35,  age: 2, storage: 'ambient', grade: 'B', status: 'pending',   reviewed: false, reviewer: 'Ramesh Kumar', notes: '', defects: [] },
  { id: 'TOM-114', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 25,  age: 2, storage: 'cool',    grade: 'B', status: 'review',    reviewed: false, reviewer: 'Ramesh Kumar', notes: '', defects: [] },
  { id: 'ONI-113', cropKey: 'onion',  crop: '🧅 Onions',   qty: 90,  age: 3, storage: 'cool',    grade: 'A', status: 'pending',   reviewed: false, reviewer: 'Ramesh Kumar', notes: '', defects: [] },
  { id: 'TOM-112', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 60,  age: 1, storage: 'cool',    grade: 'A', status: 'pending',   reviewed: false, reviewer: 'Ramesh Kumar', notes: '', defects: [] },
  // Processed historical lots matching Outcome Log 1:1
  { id: 'TOM-098', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 60,  age: 6, storage: 'ambient', grade: 'C', status: 'processed', reviewed: true,  reviewer: 'Ramesh Kumar', notes: 'Routed to processing.', defects: [] },
  { id: 'TOM-095', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 35,  age: 7, storage: 'ambient', grade: 'D', status: 'processed', reviewed: true,  reviewer: 'Ramesh Kumar', notes: 'Severe decay — safety lockout to composting.', defects: ['Mold or fungal growth'] },
  { id: 'TOM-091', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 80,  age: 2, storage: 'cool',    grade: 'A', status: 'processed', reviewed: true,  reviewer: 'Ramesh Kumar', notes: '', defects: [] },
  { id: 'TOM-088', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 25,  age: 7, storage: 'ambient', grade: 'D', status: 'processed', reviewed: true,  reviewer: 'Ramesh Kumar', notes: 'Safety lockout to composting.', defects: ['Mold or fungal growth'] },
  { id: 'ONI-085', cropKey: 'onion',  crop: '🧅 Onions',   qty: 120, age: 2, storage: 'cool',    grade: 'A', status: 'processed', reviewed: true,  reviewer: 'Ramesh Kumar', notes: '', defects: [] },
  { id: 'TOM-082', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 42,  age: 3, storage: 'ambient', grade: 'B', status: 'processed', reviewed: true,  reviewer: 'Ramesh Kumar', notes: '', defects: [] },
  { id: 'TOM-079', cropKey: 'tomato', crop: '🍅 Tomatoes', qty: 38,  age: 2, storage: 'ambient', grade: 'B', status: 'processed', reviewed: true,  reviewer: 'Ramesh Kumar', notes: 'Human-reviewed safe for donation.', defects: [] },
];

// 7 Outcome records — totals 400 kg:
//   Produce Recovered (Food/Market, excl. Compost): 60 + 80 + 120 + 42 + 38 = 340 kg (85.0%)
//   Composted / Biogas (Non-Food, Grade D):         35 + 25 = 60 kg (15.0%)
const DEFAULT_OUTCOMES = [
  { id: 'TOM-098', crop: '🍅 Tomatoes', qty: 60,  grade: 'C', dest: 'Juice Processing Unit, Rohini',       category: 'processing', valueNum: 480,  value: '₹480',          date: '04 Nov', outcome: 'Recovered', reviewer: 'Ramesh Kumar' },
  { id: 'TOM-095', crop: '🍅 Tomatoes', qty: 35,  grade: 'D', dest: 'Composting / Biogas Unit, Bawana',    category: 'compost',    valueNum: 0,    value: '₹0 (Diverted)', date: '03 Nov', outcome: 'Composted', reviewer: 'Ramesh Kumar' },
  { id: 'TOM-091', crop: '🍅 Tomatoes', qty: 80,  grade: 'A', dest: 'Retail Market, Lajpat Nagar',         category: 'retail',     valueNum: 960,  value: '₹960',          date: '03 Nov', outcome: 'Sold',      reviewer: 'Ramesh Kumar' },
  { id: 'TOM-088', crop: '🍅 Tomatoes', qty: 25,  grade: 'D', dest: 'Composting / Biogas Unit, Bawana',    category: 'compost',    valueNum: 0,    value: '₹0 (Diverted)', date: '02 Nov', outcome: 'Composted', reviewer: 'Ramesh Kumar' },
  { id: 'ONI-085', crop: '🧅 Onions',   qty: 120, grade: 'A', dest: 'Retail Market, Sadar Bazar',          category: 'retail',     valueNum: 1800, value: '₹1,800',        date: '02 Nov', outcome: 'Sold',      reviewer: 'Ramesh Kumar' },
  { id: 'TOM-082', crop: '🍅 Tomatoes', qty: 42,  grade: 'B', dest: 'Secondary Market, Mayur Vihar',       category: 'retail',     valueNum: 378,  value: '₹378',          date: '01 Nov', outcome: 'Sold',      reviewer: 'Ramesh Kumar' },
  { id: 'TOM-079', crop: '🍅 Tomatoes', qty: 38,  grade: 'B', dest: 'NGO Food Bank, Karol Bagh',           category: 'ngo',        valueNum: 0,    value: '₹0 (Donated)',  date: '01 Nov', outcome: 'Donated',   reviewer: 'Ramesh Kumar' },
];

let batches = DEFAULT_BATCHES.map(b => ({ ...b, defects: [...b.defects] }));
let outcomes = DEFAULT_OUTCOMES.map(o => ({ ...o }));
let activeBatchId = 'TOM-115';
let pendingReviewGrade = 'B';
let activeFilter = 'all';
let selectedRecovery = null;
let batchCounter = 116;

// ── PERSISTENCE ──
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ batches, outcomes, batchCounter }));
  } catch (e) {}
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (Array.isArray(data.batches) && data.batches.length > 0 && Array.isArray(data.outcomes)) {
      batches = data.batches;
      outcomes = data.outcomes;
      batchCounter = data.batchCounter || 116;
    }
  } catch (e) {}
}

function getBatch(id) {
  return batches.find(b => b.id === id) || batches.find(b => b.status !== 'processed') || batches[0];
}

// ── SINGLE SOURCE OF TRUTH: URGENCY RULE ENGINE ──
// Matches Priority Engine card rules EXACTLY:
//   - Harvest Age >= 4 days: +30
//   - Grade C or D: +40 | Grade B: +20 | Grade A: +0
//   - Ambient storage: +15 | Cool / Cold: +0
//   - Small batch (< 20 kg): flag for coordinated pickup
//   - Grade D: safety lockout (never food channels)
function computeUrgency(batch) {
  let score = 0;
  if (Number(batch.age) >= 4) score += 30;
  if (batch.grade === 'C' || batch.grade === 'D') score += 40;
  else if (batch.grade === 'B') score += 20;
  if (batch.storage === 'ambient') score += 15;
  score = Math.min(100, score);

  const safetyLockout = batch.grade === 'D';
  const smallLotFlag = Number(batch.qty) < 20;

  let action = 'Normal';
  let scoreClass = 's-low';
  if (safetyLockout) {
    action = 'Safety Lockout';
    scoreClass = 's-critical';
  } else if (score >= 70) {
    action = 'Immediate';
    scoreClass = 's-critical';
  } else if (score >= 50) {
    action = 'Early Action';
    scoreClass = 's-high';
  } else if (score >= 30) {
    action = 'Monitor';
    scoreClass = 's-medium';
  }

  return { score, action, scoreClass, safetyLockout, smallLotFlag };
}

function getEligibleOptionsForBatch(batch) {
  const qty = Math.max(1, Number(batch.qty) || 1);
  const isTomato = batch.cropKey === 'tomato' || (batch.crop || '').includes('Tomato');
  const grade = batch.grade || 'B';

  const processingTransport = qty <= 50 ? 60 : 90;
  const processingHandling = Math.round(qty * 0.5);
  const processingRate = grade === 'C' ? 12 : 14;
  const processingNet = qty * processingRate - processingTransport - processingHandling;

  const retailTransport = qty <= 50 ? 45 : 75;
  const retailHandling = Math.round(qty * 0.375);
  const retailRate = grade === 'A' ? 16 : 10;
  const retailNet = qty * retailRate - retailTransport - retailHandling;

  const opts = [];

  if (isTomato) {
    const eligible = grade !== 'D';
    opts.push({
      id: 'juice',
      icon: '🏭',
      name: 'Juice Processing Unit',
      dest: 'Rohini Industrial Area, Delhi · 12 km',
      category: 'processing',
      outcomeLabel: 'Recovered',
      eligible,
      ineligibleReason: !eligible ? 'Blocked by Safety Rule: Grade D produce cannot enter food or juice processing channels.' : '',
      metrics: {
        'Destination Type': 'Commercial Processing',
        'Available Capacity': '200 kg (confirmed)',
        'Pickup Window': 'Today 4–6 PM',
        'Transport Cost': `₹${processingTransport} (shared truck)`,
        'Handling Cost': `₹${processingHandling}`,
        'Expected Price': `₹${processingRate}/kg`,
      },
      netNum: Math.max(0, processingNet),
      net: `₹${Math.max(0, processingNet).toLocaleString('en-IN')}`,
      netClass: eligible ? 'positive' : 'blocked',
      netSub: eligible ? 'Modeled net recovery' : 'Ineligible — Safety Lockout',
      reason: 'Commercial processing recovers usable value with confirmed capacity and today pickup.',
    });
  }

  const retailEligible = grade === 'A' || grade === 'B';
  opts.push({
    id: 'market',
    icon: '🛒',
    name: grade === 'A' ? 'Fresh Retail Market' : 'Secondary Retail Market',
    dest: grade === 'A' ? 'Azadpur Wholesale / Retail · 6 km' : 'Lajpat Nagar Market, Delhi · 8 km',
    category: 'retail',
    outcomeLabel: 'Sold',
    eligible: retailEligible,
    ineligibleReason: grade === 'D'
      ? 'Blocked by Safety Rule: Grade D produce cannot enter retail food channels.'
      : (grade === 'C' ? 'Ineligible: Grade C softening/bruising is unsuitable for direct retail display.' : ''),
    metrics: {
      'Destination Type': 'Retail / Direct Sale',
      'Available Capacity': qty <= 120 ? '150 kg (available)' : 'Limited (check lot split)',
      'Pickup Window': grade === 'A' ? 'Today' : 'Tomorrow morning',
      'Transport Cost': `₹${retailTransport}`,
      'Handling Cost': `₹${retailHandling}`,
      'Expected Price': `₹${retailRate}/kg`,
    },
    netNum: Math.max(0, retailNet),
    net: `₹${Math.max(0, retailNet).toLocaleString('en-IN')}`,
    netClass: retailEligible ? 'positive' : 'blocked',
    netSub: retailEligible ? 'Modeled net recovery' : 'Ineligible for this grade',
    reason: grade === 'A'
      ? 'Highest realization for Grade A produce with intact firmness and low urgency.'
      : 'Secondary retail recovers value if pickup happens before further softening.',
  });

  const ngoEligible = grade === 'A' || grade === 'B' || grade === 'C';
  opts.push({
    id: 'ngo',
    icon: '❤️',
    name: 'NGO Food Bank Donation',
    dest: 'Karol Bagh Food Bank · 5 km',
    category: 'ngo',
    outcomeLabel: 'Donated',
    eligible: ngoEligible,
    ineligibleReason: !ngoEligible ? 'Blocked by Safety Rule: Grade D produce (decay/mold) must NEVER be donated to food banks.' : '',
    metrics: {
      'Destination Type': 'Charitable Donation',
      'Available Capacity': 'Unlimited',
      'Pickup Window': 'Today or Tomorrow',
      'Transport Cost': '₹30 (NGO vehicle)',
      'Handling Cost': '₹0',
      'Expected Price': '₹0 (donated)',
    },
    netNum: 0,
    net: '₹0',
    netClass: ngoEligible ? 'neutral' : 'blocked',
    netSub: ngoEligible ? 'No monetary return · social value' : 'Blocked — Safety Lockout',
    reason: 'Zero monetary return, prevents edible food waste when human-reviewed safe for consumption.',
  });

  // Always include non-food Composting / Biogas option; REQUIRED & BEST MATCH for Grade D!
  opts.push({
    id: 'compost',
    icon: '🌱',
    name: 'Composting / Biogas Unit',
    dest: 'Bawana Organic Waste Recovery · 15 km',
    category: 'compost',
    outcomeLabel: 'Composted',
    eligible: true,
    ineligibleReason: '',
    metrics: {
      'Destination Type': 'Non-Food Bio-Recovery',
      'Available Capacity': '500 kg (confirmed)',
      'Pickup Window': 'Today / Scheduled',
      'Transport Cost': '₹40 (municipal pickup)',
      'Handling Cost': '₹0',
      'Expected Price': '₹0 (diversion)',
    },
    netNum: 0,
    net: '₹0',
    netClass: grade === 'D' ? 'neutral' : 'zero',
    netSub: grade === 'D' ? 'Required safe diversion (non-food)' : 'Responsible waste fallback',
    reason: grade === 'D'
      ? 'Only safe & policy-compliant pathway for Grade D produce. Prevents unsafe food-channel routing and landfill waste.'
      : 'Non-food organic waste diversion fallback if produce degrades beyond edible standards.',
  });

  // Determine Best Match among eligible options
  let bestOpt = null;
  if (grade === 'D') {
    bestOpt = opts.find(o => o.id === 'compost');
  } else {
    const eligibleNonCompost = opts.filter(o => o.eligible && o.id !== 'compost');
    eligibleNonCompost.sort((a, b) => b.netNum - a.netNum);
    bestOpt = eligibleNonCompost[0] || opts.find(o => o.eligible);
  }
  if (bestOpt) bestOpt.best = true;

  return opts;
}

// ── PAGE NAVIGATION ──
function showPage(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  const target = document.getElementById(pageId);
  if (target) {
    target.classList.add('active');
    window.scrollTo(0, 0);
  }
  if (pageId === 'page-landing') renderHeroSummary();
  if (pageId === 'page-dashboard') renderDashboard();
  if (pageId === 'page-register') renderIntakeStats();
  if (pageId === 'page-review') renderReviewPage();
  if (pageId === 'page-priority') renderPriorityQueue();
  if (pageId === 'page-recovery') renderRecoveryPage();
  if (pageId === 'page-analytics') renderAnalytics();
}

// ── LIVE TIME ──
function updateTime() {
  const el = document.getElementById('live-time');
  if (el) {
    const now = new Date();
    el.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  }
}
setInterval(updateTime, 1000);

// ── HERO SUMMARY ──
function renderHeroSummary() {
  const active = batches.filter(b => b.status !== 'processed');
  const urgentCount = active.filter(b => {
    const u = computeUrgency(b);
    return u.safetyLockout || u.score >= 50 || b.status === 'urgent';
  }).length;
  const hUrg = document.getElementById('hero-urgent');
  const hLog = document.getElementById('hero-logged');
  const hAct = document.getElementById('hero-active');
  if (hUrg) hUrg.textContent = urgentCount;
  if (hLog) hLog.textContent = outcomes.length;
  if (hAct) hAct.textContent = active.length;
}

// ── DASHBOARD ──
function filterBatches(filter, btn) {
  activeFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderBatchTable();
}

function renderDashboardKPIs() {
  const active = batches.filter(b => b.status !== 'processed');
  const urgentCount = active.filter(b => {
    const u = computeUrgency(b);
    return u.safetyLockout || u.score >= 50;
  }).length;
  const pendingCount = active.length - urgentCount;
  const totalRecoveredVal = outcomes.reduce((sum, o) => sum + (Number(o.valueNum) || 0), 0);

  const chip = document.getElementById('dash-urgent-chip');
  if (chip) chip.textContent = `⚡ ${urgentCount} Urgent / High-Priority`;
  const uEl = document.getElementById('kpi-urgent-num');
  const pEl = document.getElementById('kpi-processed-num');
  const wEl = document.getElementById('kpi-pending-num');
  const vEl = document.getElementById('kpi-value-num');
  if (uEl) uEl.textContent = urgentCount;
  if (pEl) pEl.textContent = outcomes.length;
  if (wEl) wEl.textContent = Math.max(0, pendingCount);
  if (vEl) vEl.textContent = '₹' + totalRecoveredVal.toLocaleString('en-IN');
}

function renderBatchTable() {
  const tbody = document.getElementById('batch-tbody');
  if (!tbody) return;

  const filtered = batches.filter(b => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'processed') return b.status === 'processed';
    const u = computeUrgency(b);
    if (activeFilter === 'urgent') return b.status !== 'processed' && (u.safetyLockout || u.score >= 50);
    if (activeFilter === 'pending') return b.status !== 'processed' && !(u.safetyLockout || u.score >= 50) && b.status !== 'review';
    if (activeFilter === 'review') return b.status === 'review';
    return b.status === activeFilter;
  });

  tbody.innerHTML = filtered.map(b => {
    const u = computeUrgency(b);
    const eligibleCount = getEligibleOptionsForBatch(b).filter(o => o.eligible && o.id !== 'compost').length;
    const displayOptions = b.status === 'processed'
      ? '—'
      : (u.safetyLockout ? 'Bio-recovery only (1)' : `${eligibleCount} food + 1 bio`);

    let badgeCls = 'sb-done';
    let badgeLabel = '✅ Done';
    if (b.status !== 'processed') {
      if (u.safetyLockout) { badgeCls = 'sb-urgent'; badgeLabel = '🛡️ Safety Lockout'; }
      else if (u.score >= 70) { badgeCls = 'sb-urgent'; badgeLabel = '⚡ Immediate'; }
      else if (u.score >= 50) { badgeCls = 'sb-pending'; badgeLabel = '⚠ Early Action'; }
      else if (b.status === 'review') { badgeCls = 'sb-review'; badgeLabel = '🔍 In Review'; }
      else { badgeCls = 'sb-review'; badgeLabel = u.action; }
    }

    const gradeClass = `grade-${b.grade}`;
    const actionBtn = b.status !== 'processed'
      ? (b.reviewed
          ? `<button class="btn btn-sm btn-primary" onclick="openBatchOptimize('${b.id}')">Optimize →</button> <button class="btn btn-sm btn-outline" onclick="openBatchReview('${b.id}')">Edit</button>`
          : `<button class="btn btn-sm btn-primary" onclick="openBatchReview('${b.id}')">Review →</button>`)
      : `<span style="color:var(--text3);font-size:12px;">Completed</span>`;

    return `
      <tr>
        <td><strong>${b.id}</strong></td>
        <td>${b.crop}</td>
        <td>${b.qty} kg</td>
        <td>${b.age} day${b.age !== 1 ? 's' : ''}</td>
        <td><span class="grade-badge ${gradeClass}">Grade ${b.grade}</span></td>
        <td><span class="status-badge ${badgeCls}">${badgeLabel}</span></td>
        <td>${displayOptions}</td>
        <td style="white-space:nowrap">${actionBtn}</td>
      </tr>`;
  }).join('');
}

function renderRecentOutcomes() {
  const container = document.getElementById('recent-outcomes-list');
  if (!container) return;

  container.innerHTML = outcomes.slice(0, 4).map(o => {
    const isCompost = o.category === 'compost';
    const icon = isCompost ? '🌱' : '✅';
    const iconCls = isCompost ? 'warning' : 'success';
    const valCls = isCompost ? 'text-red' : '';
    return `
      <div class="outcome-item">
        <div class="outcome-icon ${iconCls}">${icon}</div>
        <div class="outcome-info">
          <div class="outcome-id">${o.id} · ${o.qty} kg · Grade ${o.grade}</div>
          <div class="outcome-dest">→ ${o.dest} (${o.outcome})</div>
        </div>
        <div class="outcome-value ${valCls}">${o.value}</div>
      </div>`;
  }).join('');
}

function openBatchReview(id) {
  activeBatchId = id;
  showPage('page-review');
}

function openBatchOptimize(id) {
  activeBatchId = id;
  showPage('page-recovery');
}

function renderDashboard() {
  renderDashboardKPIs();
  renderBatchTable();
  renderRecentOutcomes();
  updateSim();
}

// ── RECOVERY SIMULATOR (MATCHES SLIDE 9 EXACTLY AT 40 KG) ──
// Slide 9 synthetic scenario (40 kg lot, 3-lot pooled transport):
//   Gross recovery value: ₹12.00/kg = ₹480.00
//   Handling cost:        ₹2.50/kg  = ₹100.00
//   Separate pickup trip: ₹297.50   → Separate Net    = ₹82.50
//   Coordinated (pooled): ₹97.50    → Coordinated Net = ₹282.50
//   Modeled improvement:  +₹200.00
function updateSim() {
  const qty = parseInt(document.getElementById('sim-qty')?.value || 40, 10);
  const type = document.getElementById('sim-type')?.value || 'separate';

  const qtyVal = document.getElementById('sim-qty-val');
  if (qtyVal) qtyVal.textContent = qty + ' kg';

  const pricePerKg = 12.0;
  const handlingPerKg = 2.5;
  const separateTransport = 297.50;
  const coordinatedTransport = 97.50;

  const revenue = qty * pricePerKg;
  const handling = qty * handlingPerKg;

  const separateNet = revenue - handling - separateTransport;
  const coordNet = revenue - handling - coordinatedTransport;
  const improvement = coordNet - separateNet;

  const fmt = n => (n >= 0 ? '₹' : '-₹') + Math.abs(n).toFixed(2);

  const sepEl = document.getElementById('sim-separate');
  const cooEl = document.getElementById('sim-coordinated');
  const impEl = document.getElementById('sim-improvement');
  if (sepEl) {
    sepEl.textContent = fmt(separateNet);
    sepEl.className = 'sim-amt ' + (separateNet >= 0 ? 'positive' : 'negative');
  }
  if (cooEl) {
    cooEl.textContent = fmt(coordNet);
    cooEl.className = 'sim-amt ' + (coordNet >= 0 ? 'positive' : 'negative');
  }
  if (impEl) impEl.textContent = '+₹' + improvement.toFixed(2);

  const sepRow = document.getElementById('sim-row-separate');
  const cooRow = document.getElementById('sim-row-coordinated');
  if (sepRow) sepRow.classList.toggle('active-mode', type === 'separate');
  if (cooRow) cooRow.classList.toggle('active-mode', type === 'coordinated');
}

// ── REGISTER PAGE ──
function onCropChange() {
  const cropKey = document.getElementById('f-crop').value;
  const idInput = document.getElementById('f-batch-id');
  const meta = CROP_META[cropKey] || CROP_META.tomato;
  // Auto-update prefix if user hasn't typed a custom non-matching format
  if (/^(TOM|ONI|POT|LFG)-\d+$/.test(idInput.value.trim())) {
    idInput.value = idInput.value.trim().replace(/^(TOM|ONI|POT|LFG)-/, meta.prefix + '-');
  }
}

function genBatchId() {
  const cropKey = document.getElementById('f-crop')?.value || 'tomato';
  const meta = CROP_META[cropKey] || CROP_META.tomato;
  while (batches.some(b => b.id === `${meta.prefix}-${batchCounter}`)) {
    batchCounter++;
  }
  document.getElementById('f-batch-id').value = `${meta.prefix}-${batchCounter++}`;
}

function renderIntakeStats() {
  const active = batches.filter(b => b.status !== 'processed');
  const totalQty = active.reduce((s, b) => s + Number(b.qty), 0);
  const avgAge = active.length ? active.reduce((s, b) => s + Number(b.age), 0) / active.length : 0;
  const avgSize = active.length ? totalQty / active.length : 0;

  const cEl = document.getElementById('intake-count');
  const qEl = document.getElementById('intake-qty');
  const aEl = document.getElementById('intake-age');
  const sEl = document.getElementById('intake-avg');
  if (cEl) cEl.textContent = active.length;
  if (qEl) qEl.textContent = `${totalQty.toLocaleString('en-IN')} kg`;
  if (aEl) aEl.textContent = `${avgAge.toFixed(1)} days`;
  if (sEl) sEl.textContent = `${avgSize.toFixed(1)} kg`;

  const idInput = document.getElementById('f-batch-id');
  if (idInput && batches.some(b => b.id === idInput.value.trim().toUpperCase())) {
    genBatchId();
  }
}

function submitBatch() {
  const errEl = document.getElementById('register-error');
  const showErr = (msg) => {
    if (errEl) { errEl.textContent = '⚠️ ' + msg; errEl.style.display = 'block'; }
    else alert(msg);
  };
  if (errEl) errEl.style.display = 'none';

  const id = (document.getElementById('f-batch-id').value || '').trim().toUpperCase();
  const cropKey = document.getElementById('f-crop').value;
  const qtyRaw = (document.getElementById('f-qty').value || '').trim();
  const ageRaw = (document.getElementById('f-age').value || '').trim();
  const storage = document.getElementById('f-storage').value;
  const notes = (document.getElementById('f-notes').value || '').trim();

  if (!id) return showErr('Batch ID is required.');
  if (qtyRaw === '' || isNaN(Number(qtyRaw)) || Number(qtyRaw) <= 0) {
    return showErr('Quantity must be a positive number greater than 0 kg.');
  }
  if (ageRaw === '' || isNaN(Number(ageRaw)) || Number(ageRaw) < 0) {
    return showErr('Harvest Age (days) is required and cannot be negative.');
  }

  const cropMeta = CROP_META[cropKey] || CROP_META.tomato;
  // Warn if crop prefix mismatches typical convention? Auto-keep user ID unless empty.
  const qty = Math.round(Number(qtyRaw) * 10) / 10;
  const age = Math.floor(Number(ageRaw));

  const existing = batches.find(b => b.id === id);
  if (existing && existing.status === 'processed') {
    return showErr(`Batch ${id} is already in the completed outcome log. Please use a new Batch ID.`);
  }

  if (existing) {
    existing.cropKey = cropKey;
    existing.crop = cropMeta.label;
    existing.qty = qty;
    existing.age = age;
    existing.storage = storage;
    existing.notes = notes;
    existing.status = 'review';
    existing.reviewed = false;
  } else {
    batches.unshift({
      id,
      cropKey,
      crop: cropMeta.label,
      qty,
      age,
      storage,
      grade: 'B',
      status: 'review',
      reviewed: false,
      reviewer: 'Ramesh Kumar',
      notes,
      defects: [],
    });
  }

  activeBatchId = id;
  saveState();
  showPage('page-review');
}

// ── QUALITY REVIEW PAGE ──
function renderReviewPage() {
  const b = getBatch(activeBatchId);
  if (!b) return;
  activeBatchId = b.id;
  pendingReviewGrade = b.grade || 'B';

  const titleEl = document.getElementById('review-title');
  const chipEl = document.getElementById('review-chip');
  if (titleEl) titleEl.textContent = `Quality Review — ${b.id}`;
  if (chipEl) chipEl.textContent = `📦 ${b.qty} kg · ${b.crop} · Day ${b.age} · ${STORAGE_LABELS[b.storage] || 'Ambient'}`;

  selectCondition(pendingReviewGrade);

  // Restore defect checkboxes
  const defectSet = new Set(b.defects || []);
  document.querySelectorAll('.condition-checklist input[type="checkbox"]').forEach(cb => {
    cb.checked = defectSet.has(cb.getAttribute('data-defect'));
  });

  const opEl = document.getElementById('r-operator');
  const noteEl = document.getElementById('r-notes');
  if (opEl) opEl.value = b.reviewer || 'Ramesh Kumar';
  if (noteEl) noteEl.value = b.notes || '';

  const scRev = document.getElementById('sc-review');
  if (scRev) {
    scRev.className = b.reviewed ? 'sc-row done' : 'sc-row pending';
    scRev.textContent = b.reviewed ? '✅ Operator review confirmed' : '⏳ Operator review pending confirmation';
  }
}

function selectCondition(grade) {
  pendingReviewGrade = grade;
  document.querySelectorAll('.condition-card').forEach(c => c.classList.remove('selected'));
  const card = document.getElementById('cond-' + grade);
  if (card) card.classList.add('selected');

  const banner = document.getElementById('review-safety-banner');
  if (banner) banner.style.display = grade === 'D' ? 'flex' : 'none';
}

function confirmQualityReview() {
  const b = getBatch(activeBatchId);
  if (!b) return;

  const operator = (document.getElementById('r-operator')?.value || '').trim();
  if (!operator) {
    alert('Please enter the Operator Name before confirming quality review.');
    return;
  }

  const notes = (document.getElementById('r-notes')?.value || '').trim();
  const defects = Array.from(document.querySelectorAll('.condition-checklist input[type="checkbox"]:checked'))
    .map(cb => cb.getAttribute('data-defect'));

  b.grade = pendingReviewGrade;
  b.reviewer = operator;
  b.notes = notes;
  b.defects = defects;
  b.reviewed = true;

  const u = computeUrgency(b);
  b.status = (u.safetyLockout || u.score >= 50) ? 'urgent' : 'pending';

  saveState();
  showPage('page-priority');
}

// ── PRIORITY QUEUE (DYNAMICALLY COMPUTED) ──
function renderPriorityQueue() {
  const list = document.getElementById('priority-list');
  if (!list) return;

  const active = batches
    .filter(b => b.status !== 'processed')
    .map(b => ({ batch: b, u: computeUrgency(b) }))
    .sort((a, b) => {
      // Grade D safety lockouts at top, then highest urgency score, then oldest harvest age
      if (a.u.safetyLockout !== b.u.safetyLockout) return a.u.safetyLockout ? -1 : 1;
      if (b.u.score !== a.u.score) return b.u.score - a.u.score;
      return b.batch.age - a.batch.age;
    });

  list.innerHTML = active.map(({ batch: b, u }, idx) => {
    const rank = idx + 1;
    const rankClass = rank === 1 ? 'r1' : (rank === 2 ? 'r2' : (rank <= 4 ? 'r3' : (rank <= 6 ? 'r4' : 'r5')));
    const details = `${b.qty} kg · Grade ${b.grade} · Day ${b.age} · ${STORAGE_LABELS[b.storage] || 'Ambient'}`;
    const flags = [
      u.safetyLockout ? '<span class="pq-flag safety">Non-food only</span>' : '',
      u.smallLotFlag ? '<span class="pq-flag">Small lot · Pool pickup</span>' : '',
      !b.reviewed ? '<span class="pq-flag">Needs review</span>' : '',
    ].join('');

    return `
      <div class="pq-item ${b.id === activeBatchId ? 'selected' : ''}" onclick="selectPriority(this, '${b.id}')">
        <div class="pq-rank ${rankClass}">${rank}</div>
        <div class="pq-info">
          <div class="pq-id">${b.id} ${flags}</div>
          <div class="pq-details">${details}</div>
        </div>
        <div class="pq-score-bar">
          <div class="score-label">Urgency Score: <strong>${u.score} / 100</strong></div>
          <div class="score-track">
            <div class="score-fill ${u.scoreClass}" style="width: ${u.score}%"></div>
          </div>
        </div>
        <div class="pq-action">
          <span class="status-badge ${getActionClass(u.action)}">${u.action}</span>
        </div>
      </div>`;
  }).join('');
}

function getActionClass(action) {
  if (action === 'Safety Lockout' || action === 'Immediate') return 'sb-urgent';
  if (action === 'Early Action') return 'sb-pending';
  if (action === 'Monitor') return 'sb-review';
  return 'sb-done';
}

function selectPriority(el, id) {
  activeBatchId = id;
  document.querySelectorAll('.pq-item').forEach(e => e.classList.remove('selected'));
  el.classList.add('selected');
}

// ── RECOVERY OPTIMIZER (DYNAMIC + GRADE D SAFETY LOCKOUT) ──
function renderRecoveryPage() {
  const b = getBatch(activeBatchId);
  if (!b) return;
  activeBatchId = b.id;

  const u = computeUrgency(b);
  const opts = getEligibleOptionsForBatch(b);
  const eligibleCount = opts.filter(o => o.eligible).length;

  const titleEl = document.getElementById('recovery-title');
  const chipEl = document.getElementById('recovery-chip');
  const bannerEl = document.getElementById('recovery-safety-banner');
  if (titleEl) titleEl.textContent = `Recovery Optimizer — ${b.id}`;
  if (chipEl) {
    chipEl.textContent = u.safetyLockout ? '🛡️ Safety Lockout — Grade D' : `${u.action} (${u.score}/100)`;
    chipEl.className = 'batch-chip' + (u.safetyLockout || u.score >= 50 ? ' urgent' : '');
  }
  if (bannerEl) bannerEl.style.display = u.safetyLockout ? 'flex' : 'none';

  document.getElementById('bs-id').textContent = b.id;
  document.getElementById('bs-crop').textContent = b.crop;
  document.getElementById('bs-qty').textContent = `${b.qty} kg`;
  const gradeEl = document.getElementById('bs-grade');
  gradeEl.textContent = GRADE_LABELS[b.grade] || `Grade ${b.grade}`;
  gradeEl.className = `bs-val grade-${b.grade.toLowerCase()}`;
  document.getElementById('bs-priority').textContent = u.action;
  document.getElementById('bs-eligible').textContent = `${eligibleCount} eligible`;
  document.getElementById('um-fill').style.width = `${u.score}%`;
  document.getElementById('um-score').textContent = `${u.score} / 100`;

  const grid = document.getElementById('recovery-options');
  grid.innerHTML = opts.map(opt => `
    <div class="recovery-option-card ${opt.best ? 'best-match' : ''} ${!opt.eligible ? 'ineligible' : ''}"
         id="roc-${opt.id}"
         ${opt.eligible ? `onclick="selectRecovery('${opt.id}')"` : ''}>
      ${!opt.eligible
        ? '<div class="ineligible-badge">🚫 Blocked</div>'
        : (opt.best ? '<div class="best-match-badge">⭐ Best Match</div>' : '')}
      <div class="roc-icon">${opt.icon}</div>
      <div class="roc-name">${opt.name}</div>
      <div class="roc-dest">📍 ${opt.dest}</div>
      <div class="roc-metrics">
        ${Object.entries(opt.metrics).map(([k, v]) => `
          <div class="roc-metric"><span>${k}</span><span>${v}</span></div>
        `).join('')}
      </div>
      <div class="roc-net ${opt.netClass}">
        ${opt.net}
        <sub>${opt.netSub}</sub>
      </div>
      ${!opt.eligible ? `<div class="ineligible-reason">🛡️ ${opt.ineligibleReason}</div>` : ''}
    </div>
  `).join('');

  // Reset & auto-highlight the best eligible option
  selectedRecovery = null;
  document.getElementById('decision-panel').style.display = 'none';
  const best = opts.find(o => o.best && o.eligible);
  if (best) selectRecovery(best.id, opts, false);
}

function selectRecovery(id, precomputedOpts = null, shouldScroll = true) {
  const b = getBatch(activeBatchId);
  const opts = precomputedOpts || getEligibleOptionsForBatch(b);
  const found = opts.find(r => r.id === id);
  if (!found || !found.eligible) return; // Hard block against selecting ineligible food options

  selectedRecovery = found;
  document.querySelectorAll('.recovery-option-card').forEach(c => c.classList.remove('selected'));
  const card = document.getElementById('roc-' + id);
  if (card) card.classList.add('selected');

  const panel = document.getElementById('decision-panel');
  panel.style.display = 'flex';
  document.getElementById('dp-dest-name').textContent = found.name;
  document.getElementById('dp-reason').textContent = found.reason;

  const confirmBtn = document.getElementById('dp-confirm-btn');
  if (confirmBtn) {
    if (b.grade === 'D') {
      confirmBtn.textContent = 'Confirm Bio-Recovery Diversion →';
      confirmBtn.className = 'btn btn-danger btn-lg';
    } else {
      confirmBtn.textContent = 'Confirm & Record Outcome →';
      confirmBtn.className = 'btn btn-primary btn-lg';
    }
  }

  if (shouldScroll) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function confirmRecovery() {
  const b = getBatch(activeBatchId);
  if (!b || !selectedRecovery || !selectedRecovery.eligible) return;

  // Hard final safety guard
  if (b.grade === 'D' && selectedRecovery.category !== 'compost') {
    alert('Safety Lockout: Grade D batches can only be routed to Composting / Biogas.');
    return;
  }

  const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  const valueDisplay = selectedRecovery.category === 'ngo'
    ? '₹0 (Donated)'
    : (selectedRecovery.category === 'compost' ? '₹0 (Diverted)' : selectedRecovery.net);

  // Remove any prior outcome entry with same ID to avoid duplicates, then prepend
  outcomes = outcomes.filter(o => o.id !== b.id);
  outcomes.unshift({
    id: b.id,
    crop: b.crop,
    qty: b.qty,
    grade: b.grade,
    dest: selectedRecovery.name,
    category: selectedRecovery.category,
    valueNum: selectedRecovery.netNum,
    value: valueDisplay,
    date: today,
    outcome: selectedRecovery.outcomeLabel,
    reviewer: b.reviewer || 'Ramesh Kumar',
  });

  b.status = 'processed';
  b.reviewed = true;
  saveState();

  // Populate dynamic success modal
  document.getElementById('modal-icon').textContent = b.grade === 'D' ? '🛡️' : '🎉';
  document.getElementById('modal-title').textContent = b.grade === 'D' ? 'Safe Diversion Recorded!' : 'Outcome Recorded!';
  document.getElementById('modal-batch-id').textContent = b.id;
  document.getElementById('modal-dest').textContent = selectedRecovery.name;
  document.getElementById('modal-qty').textContent = `${b.qty} kg`;
  document.getElementById('modal-value').textContent = valueDisplay;
  document.getElementById('modal-reviewer').textContent = b.reviewer || 'Ramesh Kumar';
  document.getElementById('success-modal').style.display = 'flex';
}

function closeModal() {
  document.getElementById('success-modal').style.display = 'none';
}

// ── ANALYTICS (100% COMPUTED FROM `outcomes`) ──
function renderAnalytics() {
  const totalKg = outcomes.reduce((s, o) => s + Number(o.qty), 0);
  const compostKg = outcomes.filter(o => o.category === 'compost').reduce((s, o) => s + Number(o.qty), 0);
  const recoveredKg = totalKg - compostKg; // Food/Market recovery strictly EXCLUDES compost
  const totalValue = outcomes.reduce((s, o) => s + (Number(o.valueNum) || 0), 0);
  const recoveryRate = totalKg > 0 ? (recoveredKg / totalKg) * 100 : 0;

  document.getElementById('ana-recovered-kg').textContent = `${recoveredKg.toLocaleString('en-IN')} kg`;
  document.getElementById('ana-recovered-value').textContent = `₹${totalValue.toLocaleString('en-IN')}`;
  document.getElementById('ana-compost-kg').textContent = `${compostKg.toLocaleString('en-IN')} kg`;
  document.getElementById('ana-recovery-rate').textContent = `${recoveryRate.toFixed(1)}%`;

  document.getElementById('outcome-count-badge').textContent = `${outcomes.length} record${outcomes.length !== 1 ? 's' : ''} logged`;

  renderDestChart(totalKg);
  renderGradeDonut(totalKg);
  renderOutcomeTable();
}

function renderDestChart(totalKg) {
  const chart = document.getElementById('dest-chart');
  if (!chart) return;

  const groups = [
    { key: 'processing', label: 'Juice Processing Units', color: '#2e7d32' },
    { key: 'retail',     label: 'Retail / Secondary Market', color: '#43a047' },
    { key: 'ngo',        label: 'NGO Food Banks', color: '#66bb6a' },
    { key: 'compost',    label: 'Composting / Biogas (Non-Food)', color: '#ffa726' },
  ];

  chart.innerHTML = groups.map(g => {
    const kg = outcomes.filter(o => o.category === g.key).reduce((s, o) => s + Number(o.qty), 0);
    const pct = totalKg > 0 ? (kg / totalKg) * 100 : 0;
    return `
      <div class="bc-row">
        <div class="bc-label">${g.label}</div>
        <div class="bc-bar">
          <div class="bc-fill" style="width: ${Math.max(pct, kg > 0 ? 4 : 0)}%; background: ${g.color}">
            <span class="bc-val">${kg} kg</span>
          </div>
        </div>
        <span style="font-size:12px;font-weight:700;min-width:44px;text-align:right">${pct.toFixed(1)}%</span>
      </div>`;
  }).join('');
}

function renderGradeDonut(totalKg) {
  const svg = document.getElementById('donut-svg');
  const legend = document.getElementById('donut-legend');
  if (!svg || !legend) return;

  const grades = [
    { g: 'A', color: '#2e7d32' },
    { g: 'B', color: '#66bb6a' },
    { g: 'C', color: '#ffa726' },
    { g: 'D', color: '#ef5350' },
  ];

  const r = 45;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const circles = grades.map(({ g, color }) => {
    const kg = outcomes.filter(o => o.grade === g).reduce((s, o) => s + Number(o.qty), 0);
    const frac = totalKg > 0 ? kg / totalKg : 0;
    const dash = frac * circ;
    const c = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${color}" stroke-width="20"
      stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" class="donut-seg"/>`;
    offset += dash;
    return c;
  }).join('');

  svg.innerHTML = `<circle cx="60" cy="60" r="${r}" fill="none" stroke="#e8f5e9" stroke-width="20"/>` +
    circles +
    `<text x="60" y="64" text-anchor="middle" class="donut-center-text">${totalKg} kg</text>`;

  legend.innerHTML = grades.map(({ g, color }) => {
    const kg = outcomes.filter(o => o.grade === g).reduce((s, o) => s + Number(o.qty), 0);
    const pct = totalKg > 0 ? (kg / totalKg) * 100 : 0;
    return `<div class="dl-item"><div class="dl-dot" style="background:${color}"></div><span>Grade ${g} — ${kg} kg (${pct.toFixed(1)}%)</span></div>`;
  }).join('');
}

function renderOutcomeTable() {
  const tbody = document.getElementById('outcome-tbody');
  if (!tbody) return;

  tbody.innerHTML = outcomes.map(o => {
    const outcomeClass = o.outcome === 'Composted' ? 'sb-urgent'
      : (o.outcome === 'Donated' ? 'sb-review' : 'sb-done');
    const gradeClass = `grade-${o.grade}`;
    return `
      <tr>
        <td><strong>${o.id}</strong></td>
        <td>${o.crop}</td>
        <td>${o.qty} kg</td>
        <td><span class="grade-badge ${gradeClass}">Grade ${o.grade}</span></td>
        <td>${o.dest}</td>
        <td style="font-weight:700">${o.value}</td>
        <td style="color:var(--text3)">${o.date}</td>
        <td><span class="status-badge ${outcomeClass}">${o.outcome}</span></td>
      </tr>`;
  }).join('');
}

// ── SET DEFAULT ARRIVAL TIME ──
function setDefaultArrival() {
  const input = document.getElementById('f-arrival');
  if (input) {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    input.value = now.toISOString().slice(0, 16);
  }
}

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  showPage('page-landing');
  setDefaultArrival();
  updateTime();
});
