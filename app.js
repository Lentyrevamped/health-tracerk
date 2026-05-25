/* ============================================================
   Recovery Tracker — app.js
   Vanilla JS. No frameworks. All state in localStorage.
   ============================================================ */
'use strict';

/* ------------------------------------------------------------
   Constants & reference content
   ------------------------------------------------------------ */
const STORAGE_KEY = 'recoveryTrackerData';
const DATA_VERSION = 1;

/* Supabase — PUBLISHABLE key only. This file is served publicly; never put the
   secret/service_role key here. Privacy is enforced by Row Level Security. */
const SUPABASE_URL = 'https://bfgyktpmjwvfdriznrnz.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_vOhqZC4uQ3f6wR-o825jAw_RjsOgQ18';
const SUPABASE_TABLE = 'recovery_state';

const DEFAULT_NOTIFS = [
  { id: 'morning',     time: '07:30', label: 'Morning: log sleep, 500ml water, sunlight in your eyes', on: true },
  { id: 'mood_am',     time: '08:00', label: 'Morning mood check-in', on: true },
  { id: 'water_10',    time: '10:00', label: 'Water check — aim for 1L. First study block?', on: true },
  { id: 'midday',      time: '13:00', label: 'Midday check-in + lunch log', on: true },
  { id: 'walk',        time: '13:30', label: '10-min walk after eating', on: true },
  { id: 'caffeine',    time: '15:30', label: 'Last caffeine cutoff. Second study block?', on: true },
  { id: 'evening',     time: '18:00', label: 'Evening check-in. Movement today?', on: true },
  { id: 'winddown',    time: '21:00', label: 'Wind down: dim screens, no nicotine within 1hr of bed', on: true },
  { id: 'anhedonia',   time: '22:00', label: 'Anhedonia check: did anything feel good today?', on: true },
  { id: 'bedprep',     time: '22:30', label: 'Bed prep: phone away from bed, final water', on: true },
  { id: 'bedtime',     time: '23:00', label: 'Target bedtime', on: true },
];

const DEFAULT_SETTINGS = {
  hydrationGoalMl: 2500,
  studyBlockMin: 25,
  breakMin: 5,
  theme: 'light',
  notifs: DEFAULT_NOTIFS.map(n => ({ ...n })),
};

// Withdrawal timeline. dayStart is inclusive (Day 1 = quit date).
const TIMELINE = [
  { from: 1,   to: 2,    range: 'Day 1–2',   name: 'Onset',           status: 'Irritability starts, sleep gets weird. Cravings are building.' },
  { from: 3,   to: 5,    range: 'Day 3–5',   name: 'Peak',            status: 'This is the peak. Worst sleep, vivid dreams, low mood, strong cravings. This is the hardest part — and it ends.' },
  { from: 6,   to: 10,   range: 'Day 6–10',  name: 'Turning',         status: 'Sleep starts improving, mood evening out. The worst is behind you.' },
  { from: 11,  to: 14,   range: 'Week 2',    name: 'Clearing',        status: 'Noticeable cognitive improvement. Cravings less frequent but still real.' },
  { from: 15,  to: 30,   range: 'Week 3–4',  name: 'Lifting',         status: 'Anhedonia starts lifting. Music gets better. Sleep mostly normal.' },
  { from: 31,  to: 90,   range: 'Month 2–3', name: 'Reset',           status: 'Baseline reset. This is becoming your new normal.' },
  { from: 91,  to: 9999, range: 'Month 6',   name: 'Recovered',       status: 'Full reward-system recovery territory. You did the long thing.' },
];

const TIPS = [
  // Cravings
  { cat: 'Cravings', title: 'The 15-minute rule', body: 'A craving is a wave, not a command. Set a timer for 15 minutes and do literally anything else. Almost every craving peaks and falls within that window.', triggers: ['Boredom','Stress','Studying','Bedtime'] },
  { cat: 'Cravings', title: '4-7-8 breathing', body: 'Inhale 4 seconds, hold 7, exhale 8. Three rounds. It pulls your nervous system out of fight-or-flight and takes the edge off fast.', triggers: ['Stress','Bedtime'] },
  { cat: 'Cravings', title: 'Cold water reset', body: 'Splash cold water on your face or hold an ice cube. The cold shock interrupts the craving loop and resets your attention.', triggers: ['Stress','Boredom'] },
  { cat: 'Cravings', title: 'Change your location', body: 'Cravings are tied to places and cues. Stand up and physically move to a different room. The cue breaks when the scene changes.', triggers: ['Specific place','Boredom','Studying'] },
  { cat: 'Cravings', title: 'Urge surfing', body: "Don't fight the craving — watch it. Notice where you feel it in your body. Rate it 1–10. Watch the number rise, peak, and fall. You are the observer, not the urge.", triggers: ['Stress','Bedtime','Music'] },
  { cat: 'Cravings', title: 'Call or text someone', body: 'Addiction wants you isolated. One message to a friend — even about nothing — breaks the spell. You don\'t have to mention the craving.', triggers: ['Social','Boredom'] },
  { cat: 'Cravings', title: 'Play the tape forward', body: "Don't stop at 'a hit would feel good.' Play the whole tape: the high, then the grogginess, the reset clock, tomorrow's fog. You're not quitting one hit, you're protecting weeks of progress.", triggers: ['Stress','Boredom','Studying'] },
  { cat: 'Cravings', title: 'Do 20 of something', body: '20 push-ups, 20 squats, 20 jumping jacks. A short burst of effort floods you with the same dopamine you\'re craving — earned, not borrowed.', triggers: ['Boredom','Studying','Stress'] },
  { cat: 'Cravings', title: 'Music cravings are real', body: 'If music makes you want to use, that link is wired in. Make new, sober associations: a fresh playlist for studying, walking, or cleaning. The old link fades.', triggers: ['Music'] },
  { cat: 'Cravings', title: 'Bedtime cravings', body: "Your brain learned 'weed = sleep.' That association is the loudest at night and it's a lie your sleep will heal without it. Try the 4-7-8 breath, a warm shower, and a wind-down routine instead.", triggers: ['Bedtime'] },
  { cat: 'Cravings', title: 'Studying cravings', body: "If you used to study high, your brain expects it. Start with a 10-minute block, no pressure. Prove to yourself focus exists sober. It comes back fast.", triggers: ['Studying'] },
  { cat: 'Cravings', title: 'HALT check', body: 'Cravings spike when you\'re Hungry, Angry, Lonely, or Tired. Run the checklist. Often the real fix is a snack, a nap, or a text — not the thing you\'re craving.', triggers: ['Stress','Boredom','Social'] },

  // Sleep
  { cat: 'Sleep', title: 'REM rebound is normal', body: "Weed suppresses REM sleep. When you quit, your brain binges on the REM it missed — that's why dreams get intense or weird. It's a sign of healing and it settles within 1–3 weeks." },
  { cat: 'Sleep', title: 'No screens in bed', body: "Blue light and scrolling tell your brain it's daytime. Phone goes across the room — not on the nightstand. If you use it as an alarm, buy a $10 alarm clock instead." },
  { cat: 'Sleep', title: "Can't sleep? Get up", body: "Lying awake trains your brain that bed = frustration. If you're awake 20+ minutes, get up, dim the lights, read something boring, and return only when sleepy." },
  { cat: 'Sleep', title: 'Same wake time, every day', body: "You can't force sleep, but you can fix your wake time. Get up at the same hour even after a bad night. Your bedtime will follow within a week or two." },
  { cat: 'Sleep', title: 'Morning sunlight', body: "10 minutes of daylight in your eyes within an hour of waking sets your body clock. It's the single strongest lever for fixing a 2 AM bedtime." },
  { cat: 'Sleep', title: 'Cool, dark, boring', body: "Drop the room temperature, kill all light, and keep the bed for sleep only. Your sleep will get worse before it gets better — week one is the hardest. Push through." },

  // Brain fog
  { cat: 'Brain fog', title: 'Cardio beats coffee', body: "20 minutes of brisk movement clears fog better than caffeine and without the crash. Blood flow and BDNF are what your foggy brain is actually asking for." },
  { cat: 'Brain fog', title: 'Hydrate first', body: "Even mild dehydration tanks focus and memory. Before you blame the fog, drink a full glass of water and wait 20 minutes." },
  { cat: 'Brain fog', title: 'Short blocks only', body: "Foggy brains can't do marathons. Work in 25-minute blocks with real breaks. You'll get more done in four short blocks than one long grind." },
  { cat: 'Brain fog', title: 'The fog is temporary', body: "Cognitive fog peaks in the first week and clears noticeably by week 2. What feels like permanent damage is your brain recalibrating. It lifts." },
  { cat: 'Brain fog', title: 'Write it down', body: "Don't trust your working memory right now. Offload everything to a list or notes. Freeing up mental RAM makes the fog feel thinner." },

  // Anhedonia
  { cat: 'Anhedonia', title: 'Do it anyway', body: "Anhedonia whispers 'why bother, nothing's fun.' Do the thing anyway, without expecting joy. The enjoyment circuitry rebuilds through use, not through waiting." },
  { cat: 'Anhedonia', title: "Don't chase the high", body: "Sober fun feels quieter at first because weed cranked your dopamine to an unnatural level. You're not broken — your baseline is recalibrating to normal. Normal will feel good again." },
  { cat: 'Anhedonia', title: 'Music comes back', body: "If music feels flat, that's the clearest anhedonia signal — and the clearest recovery signal. Most people notice music regaining color around week 3–4. Track it. Watching it return is proof." },
  { cat: 'Anhedonia', title: 'Stack small good things', body: "Don't wait for one big joy. Stack tiny pleasant things — sunlight, a good meal, a hot shower, a walk. Small inputs slowly retune the reward system." },
  { cat: 'Anhedonia', title: 'The timeline', body: "Anhedonia is usually worst in week 1, starts lifting weeks 3–4, and substantially recovers by month 2–3. Full reward-system recovery is around the 6-month mark. You're on the clock, and the clock runs forward." },

  // Studying
  { cat: 'Studying', title: 'Pomodoro', body: "25 minutes on, 5 off. The timer removes the decision-making your foggy brain hates. Use the built-in timer on the Today screen." },
  { cat: 'Studying', title: 'Active recall beats rereading', body: "Don't reread notes — close them and try to recall. Testing yourself is how memory actually forms, and it's more forgiving of a foggy brain than passive reading." },
  { cat: 'Studying', title: 'No marathon sessions', body: "Long grinds feel productive and aren't, especially right now. Short, spaced blocks beat one long session for both retention and motivation." },
  { cat: 'Studying', title: 'Start absurdly small', body: "When you can't start, shrink the task until it's stupid-easy: 'open the book,' 'read one paragraph.' Starting is the hard part; momentum does the rest." },
  { cat: 'Studying', title: 'Sober study is a skill', body: "If you used to study high, sober focus feels foreign at first. It's a muscle that re-strengthens within a couple of weeks. Each session rebuilds it." },

  // Withdrawal symptoms
  { cat: 'Withdrawal', title: "What's normal", body: "Irritability, anxiety, insomnia, vivid dreams, low appetite, sweating, headaches, restlessness, and low mood are all standard cannabis withdrawal. They peak days 3–5 and fade over 1–2 weeks." },
  { cat: 'Withdrawal', title: 'The peak ends', body: "Days 3–5 are the worst — physically and mentally. This is not your new normal; it's the bottom of the curve. Knowing the peak is finite is half the battle." },
  { cat: 'Withdrawal', title: 'When to get help', body: "Withdrawal is uncomfortable, not dangerous. But if you have thoughts of self-harm, can't keep food or water down for days, or feel you can't cope — talk to a doctor or call a helpline. Asking for help is strength, not failure." },
  { cat: 'Withdrawal', title: 'Sweats & stomach', body: "Night sweats and GI upset are your body clearing out and readjusting. Stay hydrated, eat what you can even if appetite is gone, and know it passes within a week or two." },

  // Identity / mindset
  { cat: 'Mindset', title: 'This is temporary', body: "Every symptom you're feeling is your brain healing, not breaking. Temporary discomfort, permanent payoff. You are renting these hard days to own the next decade clear." },
  { cat: 'Mindset', title: "Recovery isn't linear", body: "Good days and bad days don't move in a straight line. A bad day after a good one isn't relapse or failure — it's just the shape of healing. Watch the trend, not the single day." },
  { cat: 'Mindset', title: 'A setback is data', body: "If you slip, you haven't erased anything. The weeks of healing still happened. A slip is information about a trigger — log it, learn from it, keep going. Shame is the only thing that turns a slip into a spiral." },
  { cat: 'Mindset', title: "You're doing a hard thing young", body: "Quitting at 17, with this much self-awareness, is genuinely rare. The skills you're building — noticing urges, tracking your mind, sitting with discomfort — outlast this one habit." },
  { cat: 'Mindset', title: 'Future you is watching', body: "The version of you in six months — sharp, rested, music sounding good again — is built entirely out of the boring choices you make today. Make one for him." },
];

const TIP_CATS = ['All','Cravings','Sleep','Brain fog','Anhedonia','Studying','Withdrawal','Mindset'];

const CHECKIN_SLOTS = [
  { id: 'morning', label: 'Morning', hour: 8 },
  { id: 'midday',  label: 'Midday',  hour: 13 },
  { id: 'evening', label: 'Evening', hour: 18 },
  { id: 'night',   label: 'Night',   hour: 22 },
];

const CRAVING_TRIGGERS = ['Boredom','Stress','Social','Music','Bedtime','Studying','Specific place','Other'];
const PHYSICAL_SYMPTOMS = ['Sweats','GI','Restlessness','Itchiness','Other'];

/* ------------------------------------------------------------
   Inline icons (so we have zero external icon dependency / offline)
   ------------------------------------------------------------ */
const ICONS = {
  today:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  log:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M5 3h11l3 3v15H5z"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  trends:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M4 19V5M4 19h16"/><path d="M7 15l4-5 3 3 4-6"/></svg>',
  tips:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.3 1 2.5h6c0-1.2.3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>',
  settings:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.5-2.4 1a7 7 0 0 0-1.7-1L14.5 3h-5l-.3 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.5L3 11a7 7 0 0 0 0 2l-2 1.5 2 3.5 2.4-1a7 7 0 0 0 1.7 1l.3 2.5h5l.3-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.5-2-1.5a7 7 0 0 0 .1-1z"/></svg>',
  sleep:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/></svg>',
  mood:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M8.5 14a4 4 0 0 0 7 0"/><circle cx="9" cy="10" r=".6" fill="currentColor"/><circle cx="15" cy="10" r=".6" fill="currentColor"/></svg>',
  craving: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/></svg>',
  water:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>',
  study:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M3 6l9-3 9 3-9 3-9-3z"/><path d="M7 9v4c0 1.5 2.2 2.5 5 2.5s5-1 5-2.5V9"/></svg>',
  move:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="13" cy="5" r="2"/><path d="M6 21l3-5 3 1 1 4M9 16l-2-4 4-2 3 2 3-1"/></svg>',
  vape:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="9" width="13" height="6" rx="1"/><path d="M16 11h3a2 2 0 0 1 0 2h-3"/><path d="M20 4c-1 1 0 2-1 3"/></svg>',
  search:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/></svg>',
  caret:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M9 6l6 6-6 6"/></svg>',
  clock:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};

/* ------------------------------------------------------------
   Data layer
   ------------------------------------------------------------ */
function todayStr(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function parseDate(str) { const [y,m,d] = str.split('-').map(Number); return new Date(y, m-1, d); }
function daysBetween(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }

function blankDay() {
  return {
    sleep: { bedtime:'', sleepLatency:'', wakeTime:'', quality:null, wakeups:0, dreams:'', restedness:null, source:'manual' },
    checkins: [],
    anhedonia: { anyEnjoyment:null, what:'', level:null, musicEnjoyment:null },
    cravings: [],
    cognitive: { studyMinutes:0, focusQuality:null, memoryNote:'', learnedSomethingNew:null, learnNote:'' },
    physical: { movementMin:0, movementType:'', appetite:null, meals:null, headache:null, headacheSeverity:null, symptoms:[], weight:null },
    nicotine: { puffCount:null, higherThanUsual:null, stressLevel:null },
    hydration: { ml:0 },
    notes: { surprising:'', winOfDay:'', hardMoment:'' },
    relapse: null,
  };
}

function defaultData() {
  const t = todayStr();
  return {
    meta: {
      quitDate: t,
      createdAt: new Date().toISOString(),
      version: DATA_VERSION,
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
    },
    days: {},
  };
}

let DATA = null;

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) { DATA = defaultData(); saveData(); return; }
    DATA = JSON.parse(raw);
    // migrations / safety
    if (!DATA.meta) DATA.meta = defaultData().meta;
    if (!DATA.meta.settings) DATA.meta.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    const s = DATA.meta.settings;
    if (s.hydrationGoalMl == null) s.hydrationGoalMl = DEFAULT_SETTINGS.hydrationGoalMl;
    if (s.studyBlockMin == null) s.studyBlockMin = DEFAULT_SETTINGS.studyBlockMin;
    if (s.breakMin == null) s.breakMin = DEFAULT_SETTINGS.breakMin;
    if (!s.theme) s.theme = 'light';
    if (!Array.isArray(s.notifs) || !s.notifs.length) s.notifs = DEFAULT_NOTIFS.map(n=>({...n}));
    else {
      // ensure all default notifs exist (forward-compat)
      DEFAULT_NOTIFS.forEach(dn => { if (!s.notifs.find(n => n.id === dn.id)) s.notifs.push({...dn}); });
    }
    if (!DATA.days) DATA.days = {};
  } catch (e) {
    console.error('load failed', e);
    DATA = defaultData();
  }
}

function saveData() {
  if (DATA && DATA.meta) DATA.meta.updatedAt = new Date().toISOString();
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(DATA)); }
  catch (e) { console.error('save failed', e); toast('Could not save — storage may be full.'); }
  queueSync();
}

function getDay(date = todayStr(), create = true) {
  if (!DATA.days[date]) {
    if (!create) return blankDay();
    DATA.days[date] = blankDay();
  }
  // backfill any missing keys for older entries
  const base = blankDay();
  const d = DATA.days[date];
  for (const k in base) if (!(k in d)) d[k] = base[k];
  return d;
}

const settings = () => DATA.meta.settings;

/* ------------------------------------------------------------
   Derived metrics
   ------------------------------------------------------------ */
function dayNumber(date = todayStr()) {
  return daysBetween(DATA.meta.quitDate, date) + 1; // Day 1 = quit date
}
function timelinePhase(dayNum) {
  return TIMELINE.find(p => dayNum >= p.from && dayNum <= p.to) || TIMELINE[TIMELINE.length-1];
}

function avg(arr) { const v = arr.filter(x => x != null && !isNaN(x)); return v.length ? v.reduce((a,b)=>a+b,0)/v.length : null; }

function checkinAverages(day) {
  const c = day.checkins || [];
  return {
    mood: avg(c.map(x=>x.mood)),
    energy: avg(c.map(x=>x.energy)),
    anxiety: avg(c.map(x=>x.anxiety)),
    brainFog: avg(c.map(x=>x.brainFog)),
    motivation: avg(c.map(x=>x.motivation)),
  };
}

// Recovery score 0-100 for a day, or null if not enough data
function recoveryScore(day) {
  const ca = checkinAverages(day);
  const parts = [];
  if (day.sleep.quality != null) parts.push(day.sleep.quality);
  if (ca.anxiety != null) parts.push(10 - ca.anxiety);
  if (ca.brainFog != null) parts.push(10 - ca.brainFog);
  if (ca.mood != null) parts.push(ca.mood);
  if (day.anhedonia.musicEnjoyment != null) parts.push(day.anhedonia.musicEnjoyment);
  if (parts.length < 2) return null;
  return Math.round((avg(parts) / 10) * 100);
}

function sortedDates() { return Object.keys(DATA.days).sort(); }

/* ------------------------------------------------------------
   Small DOM helpers
   ------------------------------------------------------------ */
function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function $(sel, root=document) { return root.querySelector(sel); }
function $$(sel, root=document) { return Array.from(root.querySelectorAll(sel)); }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function toast(msg, opts={}) {
  const root = $('#toastRoot');
  const t = el(`<div class="toast ${opts.tip ? 'tip':''}">${opts.cat ? `<span class="toast-cat">${esc(opts.cat)}</span>`:''}${esc(msg)}</div>`);
  root.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .4s'; setTimeout(()=>t.remove(), 400); }, opts.long ? 6500 : 3200);
}

/* slider control helper -> returns element, value read via querying input */
function sliderField(label, hint, value, onInput) {
  const id = 'sl' + Math.random().toString(36).slice(2,7);
  const v = value == null ? 5 : value;
  const f = el(`
    <div class="field">
      <label>${esc(label)} ${hint ? `<span class="hint">${esc(hint)}</span>`:''}</label>
      <div class="slider-wrap">
        <input type="range" min="1" max="10" step="1" value="${v}" id="${id}" />
        <span class="slider-val" id="${id}v">${value==null?'–':v}</span>
      </div>
    </div>`);
  const input = $('#'+id, f), out = $('#'+id+'v', f);
  input.addEventListener('input', () => { out.textContent = input.value; onInput && onInput(Number(input.value)); });
  // if value was null, set on first touch only
  if (value == null) input.addEventListener('change', () => { out.textContent = input.value; });
  return { node: f, get: () => Number(input.value), input };
}

/* ------------------------------------------------------------
   Navigation
   ------------------------------------------------------------ */
const SCREEN_TITLES = { today:'Today', log:'Daily Log', trends:'Trends', tips:'Tips', settings:'Settings' };
let currentTab = 'today';

function go(tab) {
  currentTab = tab;
  $$('.screen').forEach(s => s.classList.toggle('active', s.dataset.screen === tab));
  $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $('#headerTitle').textContent = SCREEN_TITLES[tab];
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  renderScreen(tab);
}

function renderScreen(tab) {
  if (tab === 'today') renderToday();
  else if (tab === 'log') renderLog();
  else if (tab === 'trends') renderTrends();
  else if (tab === 'tips') renderTips();
  else if (tab === 'settings') renderSettings();
}

/* ------------------------------------------------------------
   TODAY screen
   ------------------------------------------------------------ */
function nextScheduledAction() {
  const now = new Date();
  const mins = now.getHours()*60 + now.getMinutes();
  const list = settings().notifs.filter(n => n.on).map(n => {
    const [h,m] = n.time.split(':').map(Number);
    return { ...n, mins: h*60+m };
  }).sort((a,b)=>a.mins-b.mins);
  let next = list.find(n => n.mins >= mins);
  if (!next) next = list[0]; // tomorrow's first
  return next;
}

function fmtTime12(hhmm) {
  const [h,m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'PM':'AM';
  const h12 = h%12 === 0 ? 12 : h%12;
  return `${h12}:${String(m).padStart(2,'0')} ${ap}`;
}

function renderToday() {
  const day = getDay();
  const dn = dayNumber();
  const phase = timelinePhase(dn);
  const na = nextScheduledAction();
  const ca = checkinAverages(day);
  const goal = settings().hydrationGoalMl;
  const s = $('#screen-today');

  const relapseBanner = day.relapse ? `
    <div class="card" style="border-color:var(--accent)">
      <p class="relapse-msg">Logged today. Setbacks are data, not failure. The healing you've already done still counts.</p>
    </div>` : '';

  s.innerHTML = `
    <div class="card hero">
      <div class="day-big mono">Day ${dn}</div>
      <div class="day-sub">since ${fmtDateLong(DATA.meta.quitDate)}</div>
      <div class="status"><span class="phase-name">${esc(phase.range)} · ${esc(phase.name)}</span>${esc(phase.status)}</div>
      <button class="btn ghost sm mt" id="openTimeline">View full timeline</button>
    </div>

    ${relapseBanner}

    <div class="next-action">
      <div class="na-ico" style="width:24px;height:24px;color:var(--accent)">${ICONS.clock}</div>
      <div class="na-text">
        <div class="na-label">Next</div>
        <div class="na-title">${esc(na ? na.label : 'All set for today')}</div>
        <div class="na-time">${na ? fmtTime12(na.time) : ''}</div>
      </div>
      <button class="btn accent sm" id="naLog">Log now</button>
    </div>

    <div class="card-label">Quick log</div>
    <div class="quick-grid" id="quickGrid">
      ${quickBtn('sleep','sleep','Sleep')}
      ${quickBtn('mood','mood','Mood')}
      ${quickBtn('craving','craving','Craving')}
      ${quickBtn('water','water','Water')}
      ${quickBtn('study','study','Study')}
      ${quickBtn('move','move','Movement')}
      ${quickBtn('vape','vape','Vape puffs')}
      ${quickBtn('win','tips','Win of day')}
    </div>

    <div class="card mt">
      <div class="hydro-top">
        <div><span class="card-label" style="margin:0">Hydration</span><div class="hydro-amount mono">${(day.hydration.ml/1000).toFixed(2)}<span style="font-size:14px;color:var(--ink-faint)">L</span></div></div>
        <div class="hydro-goal">/ ${(goal/1000).toFixed(1)}L</div>
      </div>
      <div class="hydro-bar"><div class="hydro-fill" style="width:${Math.min(100, day.hydration.ml/goal*100)}%"></div></div>
      <div class="hydro-actions">
        <button class="btn sm" data-water="250">+250</button>
        <button class="btn sm" data-water="500">+500</button>
        <button class="btn sm" data-water="750">+750</button>
        <button class="btn ghost sm" data-water="-250">−250</button>
      </div>
      <div class="hydro-note">${afterNine() ? 'After 9 PM — go easy on water now so you sleep through.' : `${Math.max(0,(goal-day.hydration.ml)/1000).toFixed(2)}L to go today.`}</div>
    </div>

    <div class="card pomo" id="pomoCard">
      <span class="card-label">Focus timer</span>
      <div class="pomo-time mono" id="pomoTime">${fmtClock(pomo.remaining)}</div>
      <div class="pomo-state" id="pomoState">${pomo.phase === 'focus' ? 'Focus' : 'Break'}${pomo.running?'':' · paused'}</div>
      <div class="pomo-actions">
        <button class="btn accent" id="pomoToggle">${pomo.running ? 'Pause' : 'Start'}</button>
        <button class="btn" id="pomoReset">Reset</button>
        <button class="btn ghost" id="pomoSkip">Skip</button>
      </div>
      <div class="pomo-today">Study logged today: <span class="mono">${day.cognitive.studyMinutes||0}</span> min</div>
    </div>

    <div class="card-label">Today at a glance</div>
    <div class="glance-grid">
      <div class="glance-cell"><div class="gv mono">${(day.hydration.ml/1000).toFixed(1)}<span class="gu">L</span></div><div class="gl">Water</div></div>
      <div class="glance-cell"><div class="gv mono">${day.cognitive.studyMinutes||0}<span class="gu">m</span></div><div class="gl">Study</div></div>
      <div class="glance-cell"><div class="gv mono">${day.physical.movementMin||0}<span class="gu">m</span></div><div class="gl">Movement</div></div>
      <div class="glance-cell"><div class="gv mono">${day.cravings.length}</div><div class="gl">Cravings logged</div></div>
      <div class="glance-cell"><div class="gv mono">${ca.mood!=null?ca.mood.toFixed(1):'–'}</div><div class="gl">Mood avg (${day.checkins.length} check-ins)</div></div>
      <div class="glance-cell"><div class="gv mono">${day.anhedonia.musicEnjoyment!=null?day.anhedonia.musicEnjoyment:'–'}</div><div class="gl">Music enjoyment</div></div>
    </div>

    <button class="btn ghost block mt" id="relapseBtn">Log a setback</button>
  `;

  // wire up
  $('#openTimeline', s).onclick = openTimeline;
  $('#naLog', s).onclick = () => { if (na && na.id.startsWith('mood')) openMoodModal(); else if (na && na.id==='morning') openSleepModal(); else go('log'); };
  $('#quickGrid', s).addEventListener('click', e => {
    const b = e.target.closest('.quick-btn'); if (!b) return;
    const k = b.dataset.q;
    if (k==='sleep') openSleepModal();
    else if (k==='mood') openMoodModal();
    else if (k==='craving') openCravingModal();
    else if (k==='water') openWaterModal();
    else if (k==='study') go('today'), document.getElementById('pomoCard').scrollIntoView({behavior:'smooth'});
    else if (k==='move') openMoveModal();
    else if (k==='vape') openVapeModal();
    else if (k==='win') openWinModal();
  });
  $$('[data-water]', s).forEach(b => b.onclick = () => addWater(Number(b.dataset.water)));
  $('#relapseBtn', s).onclick = openRelapseModal;
  wirePomo();
  updateNextActionPulse();
}

function quickBtn(q, icon, label) {
  return `<button class="quick-btn" data-q="${q}"><span class="qi">${ICONS[icon]}</span><span class="ql">${esc(label)}</span></button>`;
}
function afterNine(){ return new Date().getHours() >= 21; }

function fmtDateLong(str) {
  const d = parseDate(str);
  return d.toLocaleDateString(undefined, { month:'short', day:'numeric', year:'numeric' });
}

function addWater(ml) {
  if (afterNine() && ml > 0) toast('Logged — but try to keep it light before bed.');
  const day = getDay();
  day.hydration.ml = Math.max(0, (day.hydration.ml||0) + ml);
  saveData();
  if (currentTab==='today') renderToday();
}

function updateNextActionPulse() {
  // pulse "Log now" if a scheduled action is within 15 min window or overdue today
  const na = nextScheduledAction();
  if (!na) return;
  const now = new Date(); const mins = now.getHours()*60+now.getMinutes();
  const [h,m] = na.time.split(':').map(Number); const t = h*60+m;
  const btn = $('#naLog');
  if (btn && Math.abs(t - mins) <= 20) btn.classList.add('pulse');
}

/* ------------------------------------------------------------
   Pomodoro
   ------------------------------------------------------------ */
const pomo = { phase:'focus', remaining: DEFAULT_SETTINGS.studyBlockMin*60, running:false, timer:null };
function pomoFocusLen(){ return (settings().studyBlockMin||25)*60; }
function pomoBreakLen(){ return (settings().breakMin||5)*60; }
function fmtClock(sec){ const m=Math.floor(sec/60), s=sec%60; return `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`; }

function wirePomo() {
  const t = $('#pomoToggle'), r = $('#pomoReset'), sk = $('#pomoSkip');
  if (!t) return;
  t.onclick = () => { pomo.running ? pausePomo() : startPomo(); };
  r.onclick = resetPomo;
  sk.onclick = skipPomo;
}
function refreshPomoUI() {
  const time = $('#pomoTime'), st = $('#pomoState'), tg = $('#pomoToggle');
  if (time) time.textContent = fmtClock(pomo.remaining);
  if (st) st.textContent = (pomo.phase==='focus'?'Focus':'Break') + (pomo.running?'':' · paused');
  if (tg) tg.textContent = pomo.running ? 'Pause' : 'Start';
}
function startPomo() {
  if (pomo.running) return;
  pomo.running = true;
  pomo.timer = setInterval(() => {
    pomo.remaining--;
    if (pomo.remaining <= 0) { pomoComplete(); }
    refreshPomoUI();
  }, 1000);
  refreshPomoUI();
}
function pausePomo() { pomo.running=false; clearInterval(pomo.timer); refreshPomoUI(); }
function resetPomo() { pausePomo(); pomo.remaining = pomo.phase==='focus'?pomoFocusLen():pomoBreakLen(); refreshPomoUI(); }
function pomoComplete() {
  pausePomo();
  if (pomo.phase === 'focus') {
    const day = getDay();
    day.cognitive.studyMinutes = (day.cognitive.studyMinutes||0) + (settings().studyBlockMin||25);
    saveData();
    notify('Focus block done', 'Nice. Take a 5-minute break — stand up, water, look out a window.');
    toast(`+${settings().studyBlockMin||25} min study logged. Break time.`);
    pomo.phase='break'; pomo.remaining = pomoBreakLen();
  } else {
    notify('Break over', 'Ready for another block?');
    toast('Break done. Another block?');
    pomo.phase='focus'; pomo.remaining = pomoFocusLen();
  }
  if (currentTab==='today') renderToday();
}
function skipPomo() {
  if (pomo.phase==='focus') { pomo.phase='break'; pomo.remaining=pomoBreakLen(); }
  else { pomo.phase='focus'; pomo.remaining=pomoFocusLen(); }
  pausePomo(); refreshPomoUI();
}

/* ------------------------------------------------------------
   Modals (quick log)
   ------------------------------------------------------------ */
function openModal(title, sub, bodyNodes, onSave, saveLabel='Save') {
  const root = $('#modalRoot');
  root.innerHTML = '';
  const sheet = el(`<div class="modal-sheet" role="dialog" aria-modal="true"></div>`);
  sheet.appendChild(el('<div class="modal-grab"></div>'));
  sheet.appendChild(el(`<h2 class="modal-title">${esc(title)}</h2>`));
  if (sub) sheet.appendChild(el(`<p class="modal-sub">${esc(sub)}</p>`));
  const body = el('<div class="modal-body"></div>');
  (Array.isArray(bodyNodes)?bodyNodes:[bodyNodes]).forEach(n => n && body.appendChild(n));
  sheet.appendChild(body);
  const actions = el(`<div class="modal-actions"></div>`);
  const cancel = el(`<button class="btn ghost">Cancel</button>`);
  const save = el(`<button class="btn accent">${esc(saveLabel)}</button>`);
  cancel.onclick = closeModal;
  save.onclick = () => { if (onSave(body) !== false) closeModal(); };
  actions.append(cancel, save);
  sheet.appendChild(actions);

  const backdrop = el('<div class="modal-backdrop"></div>');
  backdrop.onclick = closeModal;
  root.append(backdrop, sheet);
  root.classList.add('open');
  root.setAttribute('aria-hidden','false');
  return { body, sheet };
}
function closeModal() {
  const root = $('#modalRoot');
  root.classList.remove('open');
  root.setAttribute('aria-hidden','true');
  setTimeout(()=>{ root.innerHTML=''; }, 200);
}

/* helper: chip/seg/yn builders that track selection */
function chipsField(label, options, selected, multi=false) {
  const f = el(`<div class="field"><label>${esc(label)}</label><div class="chips"></div></div>`);
  const wrap = $('.chips', f);
  const sel = new Set(multi ? (selected||[]) : (selected!=null?[selected]:[]));
  options.forEach(o => {
    const c = el(`<button type="button" class="chip ${sel.has(o)?'selected':''}">${esc(o)}</button>`);
    c.onclick = () => {
      if (multi) { c.classList.toggle('selected'); if (sel.has(o)) sel.delete(o); else sel.add(o); }
      else { $$('.chip', wrap).forEach(x=>x.classList.remove('selected')); c.classList.add('selected'); sel.clear(); sel.add(o); }
    };
    wrap.appendChild(c);
  });
  return { node: f, get: () => multi ? Array.from(sel) : (sel.size?Array.from(sel)[0]:null) };
}
function ynField(label, value) {
  const f = el(`<div class="field"><label>${esc(label)}</label><div class="toggle-yn">
    <button type="button" class="btn ${value===true?'selected':''}" data-v="yes">Yes</button>
    <button type="button" class="btn ${value===false?'selected':''}" data-v="no">No</button></div></div>`);
  let v = value;
  $$('.btn', f).forEach(b => b.onclick = () => { $$('.btn',f).forEach(x=>x.classList.remove('selected')); b.classList.add('selected'); v = b.dataset.v==='yes'; });
  return { node: f, get: () => v };
}
function textField(label, value, placeholder='', area=false) {
  const f = el(`<div class="field"><label>${esc(label)}</label>${area?`<textarea placeholder="${esc(placeholder)}">${esc(value||'')}</textarea>`:`<input type="text" value="${esc(value||'')}" placeholder="${esc(placeholder)}"/>`}</div>`);
  const input = $(area?'textarea':'input', f);
  return { node: f, get: () => input.value.trim() };
}
function numField(label, value, placeholder='', hint='') {
  const f = el(`<div class="field"><label>${esc(label)} ${hint?`<span class="hint">${esc(hint)}</span>`:''}</label><input type="number" inputmode="numeric" value="${value??''}" placeholder="${esc(placeholder)}"/></div>`);
  const input = $('input', f);
  return { node: f, get: () => input.value===''?null:Number(input.value) };
}
function timeField(label, value) {
  const f = el(`<div class="field"><label>${esc(label)}</label><input type="time" value="${esc(value||'')}"/></div>`);
  const input = $('input', f);
  return { node: f, get: () => input.value };
}

function openSleepModal() {
  const day = getDay();
  const sl = day.sleep;
  const bedtime = timeField('Bedtime', sl.bedtime);
  const latency = numField('Time to fall asleep', sl.sleepLatency, 'minutes', '(minutes)');
  const wake = timeField('Wake time', sl.wakeTime);
  const quality = sliderField('Sleep quality', '1 = awful, 10 = great', sl.quality);
  const wakeups = numField('Times woken up', sl.wakeups ?? 0);
  const dreams = chipsField('Dreams', ['None','Normal','Vivid','Nightmares'], sl.dreams);
  const rested = sliderField('How rested', '1 = wrecked, 10 = fresh', sl.restedness);
  const health = el(`<button class="btn ghost block" type="button">Import from Apple Health →</button>`);
  health.onclick = () => { closeModal(); openHealthHelp(); };
  openModal('Sleep', 'Log this in the morning.', [bedtime.node, latency.node, wake.node, quality.node, wakeups.node, dreams.node, rested.node, health], () => {
    Object.assign(day.sleep, {
      bedtime: bedtime.get(), sleepLatency: latency.get(), wakeTime: wake.get(),
      quality: quality.get(), wakeups: wakeups.get()??0, dreams: dreams.get(), restedness: rested.get(), source:'manual'
    });
    saveData(); toast('Sleep logged.'); if (currentTab==='today') renderToday();
  });
}

function currentSlot() {
  const h = new Date().getHours();
  let best = CHECKIN_SLOTS[0];
  for (const s of CHECKIN_SLOTS) if (h >= s.hour - 2) best = s;
  return best.id;
}
function openMoodModal(slotId) {
  const day = getDay();
  const slot = slotId || currentSlot();
  const existing = day.checkins.find(c => c.time === slot) || {};
  const mood = sliderField('Mood', '', existing.mood);
  const energy = sliderField('Energy', '', existing.energy);
  const anx = sliderField('Anxiety', '1 = calm, 10 = wired', existing.anxiety);
  const fog = sliderField('Brain fog', '1 = clear, 10 = soup', existing.brainFog);
  const mot = sliderField('Motivation', '', existing.motivation);
  const note = textField('Note (optional)', existing.note, 'anything worth remembering', true);
  const slotPick = chipsField('Check-in', CHECKIN_SLOTS.map(s=>s.label), CHECKIN_SLOTS.find(s=>s.id===slot).label);
  openModal('Mood check-in', null, [slotPick.node, mood.node, energy.node, anx.node, fog.node, mot.node, note.node], () => {
    const chosen = CHECKIN_SLOTS.find(s=>s.label===slotPick.get())?.id || slot;
    const rec = { time: chosen, mood:mood.get(), energy:energy.get(), anxiety:anx.get(), brainFog:fog.get(), motivation:mot.get(), note:note.get(), timestamp:new Date().toISOString() };
    const idx = day.checkins.findIndex(c=>c.time===chosen);
    if (idx>=0) day.checkins[idx]=rec; else day.checkins.push(rec);
    saveData(); toast('Check-in saved.');
    if (fog.get() >= 8) surfaceTips('Brain fog', 2);
    if (anx.get() >= 8) surfaceTips('Cravings', 1);
    if (currentTab==='today') renderToday();
  });
}

function openCravingModal() {
  const day = getDay();
  const intensity = sliderField('Intensity', 'how strong is it right now', null);
  const trigger = chipsField('Trigger', CRAVING_TRIGGERS, null);
  const dur = numField('Duration', null, 'minutes', '(minutes)');
  const helped = textField('What helped (or what you tried)', '', 'breathing, walk, water...');
  const used = ynField('Did you use?', null);
  openModal('Craving', 'Quick — log it while it’s happening.', [intensity.node, trigger.node, dur.node, helped.node, used.node], () => {
    const t = trigger.get();
    const rec = { time: new Date().toTimeString().slice(0,5), intensity:intensity.get(), trigger:t, durationMin:dur.get(), whatHelped:helped.get(), didUse: used.get()===true };
    day.cravings.push(rec);
    if (used.get()===true && !day.relapse) {
      // a craving that ended in use — gentle, not dramatic
    }
    saveData(); toast('Craving logged. The wave passes.');
    if (t) surfaceTips(triggerToCat(t), 2);
    else surfaceTips('Cravings', 2);
    if (currentTab==='today') renderToday();
  }, 'Save');
}
function triggerToCat(t){ if (t==='Bedtime') return 'Sleep'; if (t==='Studying') return 'Studying'; return 'Cravings'; }

function openWaterModal() {
  const day = getDay();
  const f = el(`<div class="field"><label>Add water</label><div class="chips">
    <button class="chip" data-w="250">250 ml</button>
    <button class="chip" data-w="500">500 ml</button>
    <button class="chip" data-w="750">750 ml</button>
  </div><div class="hydro-bar mt"><div class="hydro-fill" style="width:${Math.min(100,day.hydration.ml/settings().hydrationGoalMl*100)}%"></div></div>
  <div class="hydro-note">Now: <span class="mono">${(day.hydration.ml/1000).toFixed(2)}L</span> / ${(settings().hydrationGoalMl/1000).toFixed(1)}L</div></div>`);
  $$('.chip', f).forEach(b => b.onclick = () => { addWater(Number(b.dataset.w)); const d=getDay(); $('.hydro-fill',f).style.width=Math.min(100,d.hydration.ml/settings().hydrationGoalMl*100)+'%'; $('.hydro-note',f).innerHTML=`Now: <span class="mono">${(d.hydration.ml/1000).toFixed(2)}L</span> / ${(settings().hydrationGoalMl/1000).toFixed(1)}L`; });
  openModal('Water', null, [f], ()=>{ if(currentTab==='today') renderToday(); }, 'Done');
}

function openMoveModal() {
  const day = getDay();
  const min = numField('Movement minutes', day.physical.movementMin||null, 'minutes');
  const type = chipsField('Type', ['Walk','Bodyweight','Stairs','Other'], day.physical.movementType||null);
  openModal('Movement', null, [min.node, type.node], () => {
    day.physical.movementMin = min.get()||0;
    day.physical.movementType = type.get()||'';
    saveData(); toast('Movement logged.'); if(currentTab==='today') renderToday();
  });
}
function openVapeModal() {
  const day = getDay();
  const count = numField('XROS 5 puff count', day.nicotine.puffCount, 'from device counter');
  const higher = ynField('Higher than usual today?', day.nicotine.higherThanUsual);
  const stress = sliderField('Stress level when using', '', day.nicotine.stressLevel);
  openModal('Nicotine', 'No judgment — just data.', [count.node, higher.node, stress.node], () => {
    day.nicotine.puffCount = count.get();
    day.nicotine.higherThanUsual = higher.get();
    day.nicotine.stressLevel = stress.get();
    saveData(); toast('Logged.'); if(currentTab==='today') renderToday();
  });
}
function openWinModal() {
  const day = getDay();
  const win = textField('Win of the day', day.notes.winOfDay, 'even tiny — "got out of bed" counts', true);
  const hard = textField('Hard moment (optional)', day.notes.hardMoment, '', true);
  openModal('Win of the day', 'One thing that went right. This is required for a complete day — and it is the point.', [win.node, hard.node], () => {
    day.notes.winOfDay = win.get();
    day.notes.hardMoment = hard.get();
    saveData(); toast(win.get()?'Logged. That counts.':'Saved.'); if(currentTab==='today') renderToday();
  });
}

function openRelapseModal() {
  const trigger = chipsField('What triggered it?', CRAVING_TRIGGERS, null);
  const note = textField('Anything you want to remember', '', 'what happened, what you felt', true);
  const msg = el(`<p class="relapse-msg mb">Logging this is part of recovery. Setbacks are data, not failure. Your counter resets, but every day of healing you already did still happened — it doesn't disappear.</p>`);
  openModal('Log a setback', null, [msg, trigger.node, note.node], () => {
    const day = getDay();
    day.relapse = { trigger: trigger.get(), note: note.get(), timestamp: new Date().toISOString() };
    // Reset quit date to today, but preserve all historical day data.
    DATA.meta.quitDate = todayStr();
    saveData();
    toast('Logged. Day 1 again — and you already know the way.', { long:true });
    if (currentTab==='today') renderToday();
  }, 'Log it');
}

/* contextual tips surfacing */
function surfaceTips(cat, n=2) {
  const pool = TIPS.filter(t => t.cat === cat);
  shuffle(pool).slice(0, n).forEach((t, i) => setTimeout(()=>toast(t.title + ' — ' + t.body, { tip:true, cat:t.cat, long:true }), 400 + i*500));
}
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }

/* ------------------------------------------------------------
   Timeline overlay (reuses modal)
   ------------------------------------------------------------ */
function openTimeline() {
  const dn = dayNumber();
  const items = TIMELINE.map(p => {
    const here = dn >= p.from && dn <= p.to;
    const past = dn > p.to;
    return `<div class="tl-item ${here?'here':''} ${past?'past':''}">
      <div class="tl-dot"></div>
      <div>
        <div class="tl-range">${esc(p.range)} · ${esc(p.name)} ${here?'<span class="tl-here-tag">— you are here</span>':''}</div>
        <div class="tl-body">${esc(p.status)}</div>
      </div>
    </div>`;
  }).join('');
  const node = el(`<div>${items}</div>`);
  openModal('Withdrawal timeline', 'Recovery is a curve, not a cliff. Find yourself on it.', [node], ()=>{}, 'Close');
}

/* ------------------------------------------------------------
   LOG screen (full daily entry, collapsible, autosave)
   ------------------------------------------------------------ */
let logDate = todayStr();

function renderLog() {
  const s = $('#screen-log');
  const day = getDay(logDate);
  const isToday = logDate === todayStr();
  s.innerHTML = `
    <div class="card" style="display:flex;align-items:center;gap:12px;justify-content:space-between">
      <div>
        <div class="card-label" style="margin:0">Logging for</div>
        <div class="mono" style="font-size:18px">${fmtDateLong(logDate)} ${isToday?'· today':''}</div>
      </div>
      <input type="date" id="logDatePick" value="${logDate}" max="${todayStr()}" style="width:auto" />
    </div>
    <div id="logSections"></div>
  `;
  $('#logDatePick', s).onchange = e => { logDate = e.target.value || todayStr(); renderLog(); };

  const c = $('#logSections', s);
  c.appendChild(collapsible('Sleep', 'do in the morning', sleepMeta(day), buildSleepSection(day)));
  c.appendChild(collapsible('Mood check-ins', `${day.checkins.length}/4 done`, '', buildCheckinSection(day)));
  c.appendChild(collapsible('Anhedonia', 'evening', day.anhedonia.musicEnjoyment!=null?`music ${day.anhedonia.musicEnjoyment}`:'', buildAnhedoniaSection(day)));
  c.appendChild(collapsible('Cravings', `${day.cravings.length} logged`, '', buildCravingSection(day)));
  c.appendChild(collapsible('Cognitive', `${day.cognitive.studyMinutes||0} min study`, '', buildCognitiveSection(day)));
  c.appendChild(collapsible('Physical', `${day.physical.movementMin||0} min move`, '', buildPhysicalSection(day)));
  c.appendChild(collapsible('Nicotine', day.nicotine.puffCount!=null?`${day.nicotine.puffCount} puffs`:'no judgment', '', buildNicotineSection(day)));
  c.appendChild(collapsible('Open notes', day.notes.winOfDay?'win logged':'win needed', '', buildNotesSection(day), true));
}

function sleepMeta(day){ return day.sleep.quality!=null?`quality ${day.sleep.quality}`:''; }

function collapsible(title, when, meta, bodyNode, open=false) {
  const wrap = el(`<div class="collapse ${open?'open':''}">
    <button class="collapse-head"><span class="ch-title">${esc(title)}</span><span class="ch-meta">${esc(meta||'')}</span><span class="ch-caret">${ICONS.caret}</span></button>
    <div class="collapse-body"></div>
  </div>`);
  if (when) bodyNode.prepend(el(`<div class="collapse-when">${esc(when)}</div>`));
  $('.collapse-body', wrap).appendChild(bodyNode);
  $('.collapse-head', wrap).onclick = () => wrap.classList.toggle('open');
  return wrap;
}

/* autosave helper: bind input -> setter that saves */
function bindAutosave(node, getter, apply) {
  const handler = () => { apply(getter()); saveData(); };
  node.querySelectorAll('input,textarea,select').forEach(i => { i.addEventListener('change', handler); });
}

function buildSleepSection(day) {
  const wrap = el('<div></div>');
  const bedtime = timeField('Bedtime', day.sleep.bedtime);
  const latency = numField('Time to fall asleep (min)', day.sleep.sleepLatency);
  const wake = timeField('Wake time', day.sleep.wakeTime);
  const quality = sliderField('Sleep quality', '', day.sleep.quality, v => { day.sleep.quality=v; saveData(); });
  const wakeups = numField('Times woken up', day.sleep.wakeups ?? 0);
  const dreams = chipsField('Dreams', ['None','Normal','Vivid','Nightmares'], day.sleep.dreams);
  const rested = sliderField('How rested', '', day.sleep.restedness, v => { day.sleep.restedness=v; saveData(); });
  const health = el(`<button class="btn ghost block" type="button">Import sleep from Apple Health</button>`);
  health.onclick = openHealthHelp;
  [bedtime,latency,wake,quality,wakeups,rested].forEach(f=>{});
  wrap.append(bedtime.node, latency.node, wake.node, quality.node, wakeups.node, dreams.node, rested.node, health);
  bindAutosave(bedtime.node, bedtime.get, v=>day.sleep.bedtime=v);
  bindAutosave(latency.node, latency.get, v=>day.sleep.sleepLatency=v);
  bindAutosave(wake.node, wake.get, v=>day.sleep.wakeTime=v);
  bindAutosave(wakeups.node, wakeups.get, v=>day.sleep.wakeups=v??0);
  // dreams chips save immediately
  $$('.chip', dreams.node).forEach(c => c.addEventListener('click', ()=>{ day.sleep.dreams=dreams.get(); saveData(); }));
  return wrap;
}

function buildCheckinSection(day) {
  const wrap = el('<div></div>');
  const tabs = el('<div class="checkin-tabs"></div>');
  let active = currentSlot();
  const form = el('<div></div>');
  function renderForm() {
    const existing = day.checkins.find(c=>c.time===active) || {};
    form.innerHTML='';
    const mood = sliderField('Mood','',existing.mood, v=>upd('mood',v));
    const energy = sliderField('Energy','',existing.energy, v=>upd('energy',v));
    const anx = sliderField('Anxiety','',existing.anxiety, v=>upd('anxiety',v));
    const fog = sliderField('Brain fog','',existing.brainFog, v=>upd('brainFog',v));
    const mot = sliderField('Motivation','',existing.motivation, v=>upd('motivation',v));
    const note = textField('Note','',existing.note,true);
    form.append(mood.node,energy.node,anx.node,fog.node,mot.node,note.node);
    note.node.querySelector('textarea').addEventListener('change', ()=>upd('note', note.get()));
    function upd(k,v){
      let rec = day.checkins.find(c=>c.time===active);
      if(!rec){ rec={time:active,mood:5,energy:5,anxiety:5,brainFog:5,motivation:5,note:'',timestamp:new Date().toISOString()}; day.checkins.push(rec); }
      rec[k]=v; saveData(); renderTabs();
    }
  }
  function renderTabs() {
    tabs.innerHTML='';
    CHECKIN_SLOTS.forEach(s=>{
      const done = !!day.checkins.find(c=>c.time===s.id);
      const b = el(`<button class="${active===s.id?'active':''} ${done?'done':''}">${esc(s.label)}</button>`);
      b.onclick=()=>{ active=s.id; renderTabs(); renderForm(); };
      tabs.appendChild(b);
    });
  }
  renderTabs(); renderForm();
  wrap.append(tabs, form);
  return wrap;
}

function buildAnhedoniaSection(day) {
  const wrap = el('<div></div>');
  const any = ynField('Did anything feel genuinely enjoyable today?', day.anhedonia.anyEnjoyment);
  const what = textField('If yes — what was it?', day.anhedonia.what, '');
  const level = sliderField('Enjoyment level', '', day.anhedonia.level, v=>{day.anhedonia.level=v;saveData();});
  const music = sliderField('Music enjoyment today', 'your benchmark metric', day.anhedonia.musicEnjoyment, v=>{day.anhedonia.musicEnjoyment=v;saveData();});
  wrap.append(any.node, what.node, level.node, music.node);
  $$('.btn', any.node).forEach(b=>b.addEventListener('click',()=>{day.anhedonia.anyEnjoyment=any.get();saveData();}));
  what.node.querySelector('input').addEventListener('change',()=>{day.anhedonia.what=what.get();saveData();});
  return wrap;
}

function buildCravingSection(day) {
  const wrap = el('<div></div>');
  const list = el('<div></div>');
  function renderList(){
    list.innerHTML='';
    if(!day.cravings.length){ list.appendChild(el('<p class="muted" style="font-size:14px">No cravings logged today.</p>')); return; }
    day.cravings.forEach((c,i)=>{
      const item = el(`<div class="logged-item">
        <div class="li-int mono">${c.intensity??'–'}</div>
        <div class="li-body">${esc(c.trigger||'—')} ${c.didUse?'<span class="used-flag">· used</span>':''}<div class="li-sub">${esc(c.time||'')}${c.durationMin?` · ${c.durationMin}m`:''}${c.whatHelped?` · ${esc(c.whatHelped)}`:''}</div></div>
        <button class="li-del" aria-label="delete">×</button>
      </div>`);
      $('.li-del',item).onclick=()=>{ day.cravings.splice(i,1); saveData(); renderList(); };
      list.appendChild(item);
    });
  }
  renderList();
  const add = el('<button class="btn accent block mt">+ Log a craving</button>');
  add.onclick = () => { openCravingModal(); };
  wrap.append(list, add);
  return wrap;
}

function buildCognitiveSection(day) {
  const wrap = el('<div></div>');
  const study = numField('Focused study minutes', day.cognitive.studyMinutes||0, '', '(auto-filled by timer)');
  const focus = sliderField('Focus quality', '', day.cognitive.focusQuality, v=>{day.cognitive.focusQuality=v;saveData();});
  const mem = textField('Forget anything notable today?', day.cognitive.memoryNote, '', true);
  const learned = ynField('Learned something new today?', day.cognitive.learnedSomethingNew);
  const ln = textField('What did you learn?', day.cognitive.learnNote, '', true);
  wrap.append(study.node, focus.node, mem.node, learned.node, ln.node);
  bindAutosave(study.node, study.get, v=>day.cognitive.studyMinutes=v||0);
  mem.node.querySelector('textarea').addEventListener('change',()=>{day.cognitive.memoryNote=mem.get();saveData();});
  ln.node.querySelector('textarea').addEventListener('change',()=>{day.cognitive.learnNote=ln.get();saveData();});
  $$('.btn', learned.node).forEach(b=>b.addEventListener('click',()=>{day.cognitive.learnedSomethingNew=learned.get();saveData();}));
  return wrap;
}

function buildPhysicalSection(day) {
  const wrap = el('<div></div>');
  const move = numField('Movement minutes', day.physical.movementMin||0);
  const type = chipsField('Movement type', ['Walk','Bodyweight','Stairs','Other'], day.physical.movementType||null);
  const appetite = sliderField('Appetite', '', day.physical.appetite, v=>{day.physical.appetite=v;saveData();});
  const meals = numField('Number of meals', day.physical.meals);
  const headache = ynField('Headache today?', day.physical.headache);
  const hsev = sliderField('Headache severity', '', day.physical.headacheSeverity, v=>{day.physical.headacheSeverity=v;saveData();});
  const symptoms = chipsField('Other symptoms', PHYSICAL_SYMPTOMS, day.physical.symptoms, true);
  const weight = numField('Weight', day.physical.weight, 'optional, weekly is fine');
  wrap.append(move.node, type.node, appetite.node, meals.node, headache.node, hsev.node, symptoms.node, weight.node);
  bindAutosave(move.node, move.get, v=>day.physical.movementMin=v||0);
  bindAutosave(meals.node, meals.get, v=>day.physical.meals=v);
  bindAutosave(weight.node, weight.get, v=>day.physical.weight=v);
  $$('.chip', type.node).forEach(c=>c.addEventListener('click',()=>{day.physical.movementType=type.get();saveData();}));
  $$('.chip', symptoms.node).forEach(c=>c.addEventListener('click',()=>{day.physical.symptoms=symptoms.get();saveData();}));
  $$('.btn', headache.node).forEach(b=>b.addEventListener('click',()=>{day.physical.headache=headache.get();saveData();}));
  return wrap;
}

function buildNicotineSection(day) {
  const wrap = el('<div></div>');
  wrap.appendChild(el('<p class="muted" style="font-size:13px;margin-top:0">You\'re not quitting nicotine right now. This is just data, no judgment.</p>'));
  const count = numField('XROS 5 puff count', day.nicotine.puffCount, 'from device counter');
  const higher = ynField('Higher than usual today?', day.nicotine.higherThanUsual);
  const stress = sliderField('Stress level when using', '', day.nicotine.stressLevel, v=>{day.nicotine.stressLevel=v;saveData();});
  wrap.append(count.node, higher.node, stress.node);
  bindAutosave(count.node, count.get, v=>day.nicotine.puffCount=v);
  $$('.btn', higher.node).forEach(b=>b.addEventListener('click',()=>{day.nicotine.higherThanUsual=higher.get();saveData();}));
  return wrap;
}

function buildNotesSection(day) {
  const wrap = el('<div></div>');
  const surprising = textField('Anything surprising today?', day.notes.surprising, '', true);
  const win = textField('Win of the day (required)', day.notes.winOfDay, 'even tiny — "got out of bed"', true);
  const hard = textField('Hard moment of the day', day.notes.hardMoment, '', true);
  wrap.append(win.node, surprising.node, hard.node);
  win.node.querySelector('textarea').addEventListener('change',()=>{day.notes.winOfDay=win.get();saveData();});
  surprising.node.querySelector('textarea').addEventListener('change',()=>{day.notes.surprising=surprising.get();saveData();});
  hard.node.querySelector('textarea').addEventListener('change',()=>{day.notes.hardMoment=hard.get();saveData();});
  return wrap;
}

/* ------------------------------------------------------------
   TRENDS screen
   ------------------------------------------------------------ */
let charts = [];
function destroyCharts(){ charts.forEach(c=>{try{c.destroy()}catch(e){}}); charts=[]; }

function movingAvg(values, window=7) {
  return values.map((_, i) => {
    const slice = values.slice(Math.max(0,i-window+1), i+1).filter(v=>v!=null);
    return slice.length ? slice.reduce((a,b)=>a+b,0)/slice.length : null;
  });
}

function renderTrends() {
  destroyCharts();
  const s = $('#screen-trends');
  const dates = sortedDates();
  if (dates.length < 3) {
    s.innerHTML = `<div class="empty-state"><span class="es-mark">r</span><h2>Not enough data yet</h2><p>Log at least 3 days to see trends. Right now you have ${dates.length}. Keep going — the curve only makes sense once it has a few points.</p></div>`;
    return;
  }

  // series builders
  const labels = dates.map(d => parseDate(d).toLocaleDateString(undefined,{month:'numeric',day:'numeric'}));
  const series = {
    sleep: dates.map(d => DATA.days[d].sleep.quality),
    mood: dates.map(d => checkinAverages(DATA.days[d]).mood),
    anxiety: dates.map(d => checkinAverages(DATA.days[d]).anxiety),
    fog: dates.map(d => checkinAverages(DATA.days[d]).brainFog),
    music: dates.map(d => DATA.days[d].anhedonia.musicEnjoyment),
    cravingCount: dates.map(d => DATA.days[d].cravings.length),
    cravingInt: dates.map(d => avg(DATA.days[d].cravings.map(c=>c.intensity))),
    study: dates.map(d => DATA.days[d].cognitive.studyMinutes||0),
    move: dates.map(d => DATA.days[d].physical.movementMin||0),
    nicotine: dates.map(d => DATA.days[d].nicotine.puffCount),
    score: dates.map(d => recoveryScore(DATA.days[d])),
  };

  const score = series.score;
  const latest = lastNonNull(score);
  const last7 = avgWindow(score, 7), prev7 = avgWindow(score, 7, 7);
  const delta = (last7!=null && prev7!=null) ? last7-prev7 : null;

  s.innerHTML = `
    <div class="card score-card">
      <div class="score-label">Recovery score</div>
      <div class="score-num mono">${latest!=null?latest:'–'}</div>
      ${renderTrendArrow(delta, 'vs prior 7 days')}
      <p class="muted" style="font-size:12px;margin-top:14px">Composite of sleep, calm, clear-headedness, mood & music. 0–100. Watch the trend, not the day.</p>
    </div>
    <div id="chartHost"></div>
  `;
  const host = $('#chartHost', s);

  const defs = [
    { key:'music', title:'Music enjoyment', color:'--accent', star:true, max:10 },
    { key:'sleep', title:'Sleep quality', color:'--accent-2', ma:true, max:10 },
    { key:'mood', title:'Mood (daily avg)', color:'--accent', max:10 },
    { key:'anxiety', title:'Anxiety (daily avg)', color:'--accent-2', invert:true, max:10 },
    { key:'fog', title:'Brain fog (daily avg)', color:'--accent-2', invert:true, max:10 },
    { key:'cravingCount', title:'Cravings per day', color:'--accent', invert:true },
    { key:'cravingInt', title:'Craving intensity (avg)', color:'--accent-2', invert:true, max:10 },
    { key:'study', title:'Study minutes', color:'--accent' },
    { key:'move', title:'Movement minutes', color:'--accent' },
    { key:'nicotine', title:'Nicotine puffs', color:'--accent-2' },
  ];

  defs.forEach(def => {
    const data = series[def.key];
    if (data.every(v=>v==null)) return;
    const l7 = avgWindow(data,7), p7 = avgWindow(data,7,7);
    let d = (l7!=null&&p7!=null)?l7-p7:null;
    const card = el(`<div class="card chart-card">
      <div class="chart-head">
        <div class="chart-title">${def.star?'★ ':''}${esc(def.title)}</div>
        <div class="chart-delta">${renderDeltaInline(d, def.invert)}</div>
      </div>
      <div class="chart-box"><canvas></canvas></div>
    </div>`);
    host.appendChild(card);
    const ctx = $('canvas', card).getContext('2d');
    const col = cssVar(def.color);
    const datasets = [{
      data, borderColor: col, backgroundColor: col+'22',
      tension:0.3, spanGaps:true, pointRadius:2, pointHoverRadius:4, borderWidth:2, fill:true,
    }];
    if (def.ma) datasets.push({ data: movingAvg(data,7), borderColor: cssVar('--ink-faint'), borderDash:[5,4], pointRadius:0, borderWidth:1.5, tension:0.3, fill:false });
    charts.push(new Chart(ctx, {
      type:'line',
      data:{ labels, datasets },
      options: chartOpts(def.max)
    }));
  });
}

function chartOpts(max) {
  const grid = cssVar('--line'), tick = cssVar('--ink-faint');
  return {
    responsive:true, maintainAspectRatio:false,
    plugins:{ legend:{display:false}, tooltip:{enabled:true} },
    scales:{
      x:{ grid:{display:false}, ticks:{ color:tick, font:{size:9, family:'JetBrains Mono'}, maxRotation:0, autoSkip:true, maxTicksLimit:6 } },
      y:{ beginAtZero:true, suggestedMax:max, grid:{ color:grid }, ticks:{ color:tick, font:{size:9, family:'JetBrains Mono'} } }
    }
  };
}
function cssVar(name){ return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
function lastNonNull(arr){ for(let i=arr.length-1;i>=0;i--) if(arr[i]!=null) return arr[i]; return null; }
function avgWindow(arr, win, offsetFromEnd=0){
  const end = arr.length - offsetFromEnd;
  const slice = arr.slice(Math.max(0,end-win), end).filter(v=>v!=null);
  return slice.length ? slice.reduce((a,b)=>a+b,0)/slice.length : null;
}
function renderTrendArrow(delta, label){
  if (delta==null) return `<div class="score-trend trend-flat">not enough data yet · ${esc(label)}</div>`;
  const up = delta>0.5, down = delta<-0.5;
  const cls = up?'trend-up':down?'trend-down':'trend-flat';
  const arrow = up?'↑':down?'↓':'→';
  return `<div class="score-trend ${cls}">${arrow} ${Math.abs(delta).toFixed(1)} ${esc(label)}</div>`;
}
function renderDeltaInline(delta, invert){
  if (delta==null) return '<span class="trend-flat">—</span>';
  let good = delta>0; if (invert) good = delta<0;
  const cls = Math.abs(delta)<0.2 ? 'trend-flat' : good?'trend-up':'trend-down';
  const arrow = delta>0.05?'↑':delta<-0.05?'↓':'→';
  return `<span class="${cls}">${arrow} ${delta>0?'+':''}${delta.toFixed(1)} 7d</span>`;
}

/* ------------------------------------------------------------
   TIPS screen
   ------------------------------------------------------------ */
let tipCat = 'All', tipQuery = '';
function renderTips() {
  const s = $('#screen-tips');
  s.innerHTML = `
    <div class="search-box">
      <span class="si">${ICONS.search}</span>
      <input type="text" id="tipSearch" placeholder="Search tips…" value="${esc(tipQuery)}" />
    </div>
    <div class="tip-cats" id="tipCats">
      ${TIP_CATS.map(c=>`<button class="tip-cat ${c===tipCat?'active':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
    </div>
    <div id="tipList"></div>
  `;
  $('#tipSearch', s).addEventListener('input', e => { tipQuery = e.target.value; renderTipList(); });
  $('#tipCats', s).addEventListener('click', e => { const b=e.target.closest('.tip-cat'); if(!b) return; tipCat=b.dataset.cat; renderTips(); });
  renderTipList();
}
function renderTipList() {
  const host = $('#tipList'); if(!host) return;
  const q = tipQuery.trim().toLowerCase();
  let list = TIPS.filter(t => (tipCat==='All' || t.cat===tipCat) && (!q || (t.title+t.body+t.cat).toLowerCase().includes(q)));
  if (!list.length) { host.innerHTML = `<p class="muted center mt">No tips match that.</p>`; return; }
  host.innerHTML = list.map(t => `<div class="tip"><div class="tip-cat-tag">${esc(t.cat)}</div><div class="tip-title">${esc(t.title)}</div><div class="tip-body">${esc(t.body)}</div></div>`).join('');
}

/* ------------------------------------------------------------
   SETTINGS screen
   ------------------------------------------------------------ */
function renderSettings() {
  const s = $('#screen-settings');
  const st = settings();
  s.innerHTML = `
    <div class="card">
      <div class="card-label">Quit date</div>
      <div class="set-row">
        <div><div class="sr-label">Started cold turkey on</div><div class="sr-sub">Your day counter is calculated from this.</div></div>
        <input type="date" id="quitDate" value="${DATA.meta.quitDate}" max="${todayStr()}" style="width:auto"/>
      </div>
    </div>

    <div class="card">
      <div class="card-label">Targets</div>
      <div class="set-row">
        <div><div class="sr-label">Hydration goal</div><div class="sr-sub">Daily water target</div></div>
        <div><input type="number" id="hydroGoal" value="${st.hydrationGoalMl}" style="width:90px"/> <span class="muted mono" style="font-size:12px">ml</span></div>
      </div>
      <div class="set-row">
        <div><div class="sr-label">Study block length</div><div class="sr-sub">Pomodoro focus minutes</div></div>
        <div><input type="number" id="studyLen" value="${st.studyBlockMin}" style="width:70px"/> <span class="muted mono" style="font-size:12px">min</span></div>
      </div>
      <div class="set-row">
        <div><div class="sr-label">Break length</div><div class="sr-sub">Pomodoro break minutes</div></div>
        <div><input type="number" id="breakLen" value="${st.breakMin}" style="width:70px"/> <span class="muted mono" style="font-size:12px">min</span></div>
      </div>
    </div>

    <div class="card">
      <div class="card-label">Appearance</div>
      <div class="set-row">
        <div><div class="sr-label">Dark mode</div><div class="sr-sub">Warm near-black, cream text</div></div>
        <label class="switch"><input type="checkbox" id="darkToggle" ${st.theme==='dark'?'checked':''}/><span class="track"></span></label>
      </div>
    </div>

    <div class="card">
      <div class="card-label">Notifications</div>
      <div class="set-row">
        <div><div class="sr-label">Enable reminders</div><div class="sr-sub" id="notifStatus">${notifStatusText()}</div></div>
        <button class="btn sm" id="notifEnable">${Notification && Notification.permission==='granted'?'On':'Enable'}</button>
      </div>
      <p class="muted" style="font-size:12px;margin:10px 0 4px">Reminders fire while the app is open or in the background. On iPhone, add to Home Screen first, then open from the icon and allow notifications.</p>
      <div id="notifList" class="mt"></div>
    </div>

    <div class="card">
      <div class="card-label">Apple Health sync</div>
      <p class="muted" style="font-size:13px;margin-top:0">The web can't read Health directly. Build a free Apple Shortcut once, then one tap imports last night's sleep.</p>
      <button class="btn block" id="healthHelp">Show setup instructions</button>
      <button class="btn ghost block mt" id="pasteSleep">Paste sleep data from clipboard</button>
    </div>

    ${cloudCardHtml()}

    <div class="card">
      <div class="card-label">Your data</div>
      <p class="muted" style="font-size:13px;margin-top:0">Stored on this device${sbUser ? ' and synced to your account' : ''}. Export regularly as a backup you control.</p>
      <button class="btn block" id="exportBtn">Export data as JSON</button>
      <button class="btn ghost block mt" id="importBtn">Import data from JSON</button>
      <input type="file" id="importFile" accept="application/json,.json" style="display:none"/>
      <button class="btn danger block mt" id="resetBtn">Reset all data</button>
    </div>

    <p class="muted center" style="font-size:11px;margin-top:24px">Recovery Tracker · stored locally · v${DATA.meta.version}</p>
  `;

  $('#quitDate', s).onchange = e => { if(e.target.value){ DATA.meta.quitDate=e.target.value; saveData(); toast('Quit date updated.'); } };
  $('#hydroGoal', s).onchange = e => { st.hydrationGoalMl = Math.max(500, Number(e.target.value)||2500); saveData(); };
  $('#studyLen', s).onchange = e => { st.studyBlockMin = Math.max(1, Number(e.target.value)||25); saveData(); if(!pomo.running&&pomo.phase==='focus') pomo.remaining=pomoFocusLen(); };
  $('#breakLen', s).onchange = e => { st.breakMin = Math.max(1, Number(e.target.value)||5); saveData(); };
  $('#darkToggle', s).onchange = e => { st.theme = e.target.checked?'dark':'light'; applyTheme(); saveData(); };

  wireCloudCard(s);

  $('#notifEnable', s).onclick = requestNotifs;
  renderNotifList();

  $('#healthHelp', s).onclick = openHealthHelp;
  $('#pasteSleep', s).onclick = pasteSleepFromClipboard;

  $('#exportBtn', s).onclick = exportData;
  $('#importBtn', s).onclick = () => $('#importFile', s).click();
  $('#importFile', s).onchange = importDataFile;
  $('#resetBtn', s).onclick = confirmReset;
}

function notifStatusText(){
  if (!('Notification' in window)) return 'Not supported on this browser';
  if (Notification.permission==='granted') return 'Allowed';
  if (Notification.permission==='denied') return 'Blocked — enable in device settings';
  return 'Tap to allow';
}
function renderNotifList(){
  const host = $('#notifList'); if(!host) return;
  host.innerHTML = settings().notifs.map((n,i)=>`
    <div class="notif-row">
      <input type="time" value="${n.time}" data-i="${i}" class="ntime"/>
      <span class="nr-label">${esc(n.label)}</span>
      <label class="switch"><input type="checkbox" class="ntoggle" data-i="${i}" ${n.on?'checked':''}/><span class="track"></span></label>
    </div>`).join('');
  $$('.ntime', host).forEach(inp => inp.onchange = e => { settings().notifs[Number(e.target.dataset.i)].time = e.target.value; saveData(); scheduleNotifs(); });
  $$('.ntoggle', host).forEach(inp => inp.onchange = e => { settings().notifs[Number(e.target.dataset.i)].on = e.target.checked; saveData(); scheduleNotifs(); });
}

/* ------------------------------------------------------------
   Notifications (best-effort, in-app scheduling)
   ------------------------------------------------------------ */
let notifTimers = [];
function requestNotifs() {
  if (!('Notification' in window)) { toast('Notifications not supported here.'); return; }
  Notification.requestPermission().then(p => {
    if (p==='granted') { toast('Reminders on.'); scheduleNotifs(); notify('Reminders on', 'I’ll nudge you at your scheduled times while the app is open.'); }
    else toast('Permission not granted.');
    if (currentTab==='settings') renderSettings();
  });
}
function notify(title, body) {
  try {
    if (('Notification' in window) && Notification.permission==='granted') {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(reg => reg.showNotification(title, { body, icon:'icons/icon-192.png', badge:'icons/icon-192.png', tag:title })).catch(()=> new Notification(title,{body}));
      } else { new Notification(title, { body, icon:'icons/icon-192.png' }); }
    }
  } catch(e){ /* ignore */ }
}
function scheduleNotifs() {
  notifTimers.forEach(t=>clearTimeout(t)); notifTimers=[];
  if (!('Notification' in window) || Notification.permission!=='granted') return;
  const now = new Date();
  settings().notifs.filter(n=>n.on).forEach(n => {
    const [h,m] = n.time.split(':').map(Number);
    const when = new Date(); when.setHours(h,m,0,0);
    if (when > now) {
      const ms = when - now;
      if (ms < 24*3600*1000) notifTimers.push(setTimeout(()=>{ notify('Recovery', n.label); }, ms));
    }
  });
  // reschedule after midnight
  const tomorrow = new Date(); tomorrow.setHours(24,0,30,0);
  notifTimers.push(setTimeout(scheduleNotifs, tomorrow-now));
}

/* ------------------------------------------------------------
   Apple Health import
   ------------------------------------------------------------ */
function openHealthHelp() {
  const appUrl = location.origin + location.pathname;
  const node = el(`<div style="font-size:14px;line-height:1.55">
    <p class="muted" style="margin-top:0">Build this once in the Shortcuts app. Then running it imports last night's sleep into the tracker.</p>
    <ol class="steps">
      <li>Open the <strong>Shortcuts</strong> app → tap <strong>+</strong> to create a new shortcut. <span class="muted">(Alt text: the Shortcuts app New Shortcut screen with a plus button top-right.)</span></li>
      <li>Add action <strong>Find Health Samples</strong>. Set <em>Sample Type = Sleep Analysis</em>, and filter <em>Start Date is within the last 1 day</em>. <span class="muted">(Alt text: Find Health Samples action configured for Sleep Analysis.)</span></li>
      <li>Add <strong>Calculate Statistics</strong> or use the sample's <em>Duration</em> to get total asleep minutes. <span class="muted">(Alt text: a statistics action summing sleep duration.)</span></li>
      <li>Add <strong>Text</strong> action and paste this template, replacing the values with the variables you got:
        <span class="codeblock">{"bedtime":"23:10","wakeTime":"07:25","asleepMinutes":423,"inBedMinutes":495}</span>
      </li>
      <li>Add <strong>URL Encode</strong> on that Text. <span class="muted">(Alt text: URL Encode action wrapping the JSON text.)</span></li>
      <li>Add <strong>Open URLs</strong> with:
        <span class="codeblock">${esc(appUrl)}?import=sleep&data=[URL Encoded Text]</span>
      </li>
      <li>Name it <strong>"Log Sleep to Tracker"</strong> and add it to your Home Screen or run it from the share sheet each morning.</li>
    </ol>
    <p class="muted">No Shortcut yet? Use <strong>Paste sleep data from clipboard</strong> — copy JSON in the same format and the app will read it.</p>
  </div>`);
  openModal('Apple Health setup', 'Dead simple — do it once.', [node], ()=>{}, 'Got it');
}

function pasteSleepFromClipboard() {
  if (!navigator.clipboard || !navigator.clipboard.readText) { toast('Clipboard not available — paste into the Log instead.'); return; }
  navigator.clipboard.readText().then(txt => {
    try { const obj = JSON.parse(txt); confirmSleepImport(obj); }
    catch(e){ toast('That clipboard text wasn’t valid sleep JSON.'); }
  }).catch(()=> toast('Couldn’t read clipboard. Allow access or paste manually.'));
}

function confirmSleepImport(obj) {
  const mins = obj.asleepMinutes || obj.inBedMinutes || 0;
  const h = Math.floor(mins/60), m = mins%60;
  const node = el(`<div style="font-size:14px">
    <p>Found sleep data:</p>
    <p class="mono" style="font-size:20px">${h}h ${m}m asleep</p>
    <p class="muted">${obj.bedtime?`Bedtime ${esc(obj.bedtime)} · `:''}${obj.wakeTime?`Wake ${esc(obj.wakeTime)}`:''}</p>
    <p class="muted">Import into today's sleep log?</p>
  </div>`);
  openModal('Sleep from Health', null, [node], () => {
    const day = getDay();
    if (obj.bedtime) day.sleep.bedtime = obj.bedtime;
    if (obj.wakeTime) day.sleep.wakeTime = obj.wakeTime;
    day.sleep.source = 'health';
    day.sleep._asleepMinutes = obj.asleepMinutes;
    day.sleep._inBedMinutes = obj.inBedMinutes;
    saveData();
    toast('Sleep imported from Health.');
    go('log');
  }, 'Save');
}

function handleUrlImport() {
  const params = new URLSearchParams(location.search);
  if (params.get('import') === 'sleep' && params.get('data')) {
    try {
      const obj = JSON.parse(decodeURIComponent(params.get('data')));
      // strip params so refresh doesn't re-import
      history.replaceState({}, '', location.pathname);
      setTimeout(()=>confirmSleepImport(obj), 400);
    } catch(e){ toast('Couldn’t parse imported sleep data.'); }
  }
}

/* ------------------------------------------------------------
   Export / import / reset
   ------------------------------------------------------------ */
function exportData() {
  const blob = new Blob([JSON.stringify(DATA, null, 2)], { type:'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `recovery-tracker-${todayStr()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
  toast('Exported. Keep this file safe.');
}
function importDataFile(e) {
  const file = e.target.files[0]; if(!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const obj = JSON.parse(reader.result);
      if (!obj.meta || !obj.days) throw new Error('bad shape');
      const node = el(`<p style="font-size:14px">This will replace all current data with the file (${Object.keys(obj.days).length} days). Continue?</p>`);
      openModal('Import data', null, [node], () => {
        DATA = obj; saveData(); applyTheme(); toast('Data imported.'); go('today');
      }, 'Replace');
    } catch(err){ toast('That file isn’t a valid export.'); }
  };
  reader.readAsText(file);
  e.target.value='';
}
function confirmReset() {
  const node = el(`<p style="font-size:14px">This permanently deletes <strong>all</strong> your logged data on this device. Export first if you might want it. This can't be undone.</p>`);
  openModal('Reset all data', null, [node], () => {
    localStorage.removeItem(STORAGE_KEY);
    DATA = defaultData(); saveData(); applyTheme(); toast('All data reset.'); go('today');
  }, 'Delete everything');
}

/* ------------------------------------------------------------
   Theme
   ------------------------------------------------------------ */
function applyTheme() {
  document.documentElement.setAttribute('data-theme', settings().theme || 'light');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', settings().theme==='dark' ? '#1C1A17' : '#8B3A2F');
}

/* ------------------------------------------------------------
   Supabase cloud sync (optional, offline-first)
   localStorage is always the source of truth locally; the cloud
   is a backup/sync layer that only activates when signed in.
   ------------------------------------------------------------ */
let sb = null;
let sbUser = null;
let syncStatus = 'idle';     // idle | pending | syncing | synced | error
let syncTimer = null;

function initSupabase() {
  if (typeof supabase === 'undefined' || !supabase.createClient) {
    console.warn('Supabase library not loaded — running local-only.');
    return;
  }
  try {
    sb = supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    });
    sb.auth.onAuthStateChange((_evt, session) => {
      sbUser = session ? session.user : null;
      updateSyncIndicator();
      if (currentTab === 'settings') renderSettings();
    });
  } catch (e) { console.warn('Supabase init failed', e); sb = null; }
}

async function bootSync() {
  if (!sb) return;
  try {
    const { data } = await sb.auth.getSession();
    sbUser = data && data.session ? data.session.user : null;
    if (sbUser) await fullSync();
  } catch (e) { console.warn('bootSync failed', e); }
  updateSyncIndicator();
}

/* ---- auth ---- */
async function authSignUp(email, pass) {
  const { data, error } = await sb.auth.signUp({ email, password: pass });
  if (error) throw error;
  sbUser = data.user || null;
  return !data.session; // true => email confirmation required before a session exists
}
async function authSignIn(email, pass) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password: pass });
  if (error) throw error;
  sbUser = data.user;
}
async function authSignOut() {
  try { await sb.auth.signOut(); } catch (e) {}
  sbUser = null; setSync('idle');
}

/* ---- data transfer ---- */
async function pullRemote() {
  const { data, error } = await sb.from(SUPABASE_TABLE)
    .select('data, updated_at').eq('user_id', sbUser.id).maybeSingle();
  if (error) throw error;
  return data ? data.data : null;
}
async function pushRemote() {
  const { error } = await sb.from(SUPABASE_TABLE).upsert({
    user_id: sbUser.id,
    data: DATA,
    updated_at: (DATA.meta && DATA.meta.updatedAt) || new Date().toISOString(),
  }, { onConflict: 'user_id' });
  if (error) throw error;
}

/* Merge: newer meta.updatedAt wins for settings/meta & conflicting days,
   but every day from either side is preserved (union) so nothing is lost. */
function mergeData(local, remote) {
  if (!remote || !remote.meta) return local;
  if (!local || !local.meta) return remote;
  const lu = Date.parse(local.meta.updatedAt || 0) || 0;
  const ru = Date.parse(remote.meta.updatedAt || 0) || 0;
  const newer = ru >= lu ? remote : local;
  const older = ru >= lu ? local : remote;
  const merged = JSON.parse(JSON.stringify(newer));
  merged.days = Object.assign({}, older.days || {}, newer.days || {});
  return merged;
}

function normalizeAfterSync() {
  if (!DATA.meta) DATA.meta = defaultData().meta;
  if (!DATA.meta.settings) DATA.meta.settings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  if (!DATA.days) DATA.days = {};
}

async function fullSync() {
  if (!sb || !sbUser) return;
  setSync('syncing');
  try {
    const remote = await pullRemote();
    DATA = mergeData(DATA, remote);
    normalizeAfterSync();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DATA)); // direct write, avoid re-queue loop
    await pushRemote();
    setSync('synced');
    applyTheme();
    renderScreen(currentTab);
  } catch (e) {
    console.warn('fullSync failed', e);
    setSync('error', friendlyAuthErr(e));
  }
}

function queueSync() {
  if (!sb || !sbUser) return;
  setSync('pending');
  clearTimeout(syncTimer);
  syncTimer = setTimeout(pushOnly, 1500);
}
async function pushOnly() {
  if (!sb || !sbUser) return;
  if (!navigator.onLine) { setSync('pending'); return; }
  setSync('syncing');
  try { await pushRemote(); setSync('synced'); }
  catch (e) { console.warn('push failed', e); setSync('error', friendlyAuthErr(e)); }
}

/* ---- status UI ---- */
function setSync(s, msg) {
  syncStatus = s;
  updateSyncIndicator();
  updateCloudStatus(msg);
}
function updateSyncIndicator() {
  const dot = document.getElementById('syncDot');
  if (!dot) return;
  if (!sbUser) { dot.style.display = 'none'; return; }
  dot.style.display = 'inline-block';
  const colors = { synced:'var(--ok)', syncing:'var(--accent-2)', pending:'var(--accent-2)', error:'var(--danger)', idle:'var(--ink-faint)' };
  dot.style.background = colors[syncStatus] || 'var(--ink-faint)';
  dot.title = 'Cloud sync: ' + syncStatus;
}
function updateCloudStatus(msg) {
  const e = document.getElementById('cloudStatus');
  if (!e) return;
  if (msg) { e.textContent = msg; e.style.color = syncStatus==='error' ? 'var(--danger)' : 'var(--ink-faint)'; return; }
  if (!sbUser) return;
  const map = { synced:'✓ synced', syncing:'syncing…', pending:'pending…', error:'sync error', idle:'' };
  e.textContent = map[syncStatus] || '';
  e.style.color = syncStatus==='error' ? 'var(--danger)' : 'var(--ink-faint)';
}
function setCloudMsg(msg, type) {
  const e = document.getElementById('cloudStatus');
  if (e) { e.textContent = msg; e.style.color = type==='err' ? 'var(--danger)' : 'var(--ink-faint)'; }
}
function validCreds(email, pass) {
  if (!email || !/.+@.+\..+/.test(email)) { setCloudMsg('Enter a valid email.', 'err'); return false; }
  if (!pass || pass.length < 6) { setCloudMsg('Password needs at least 6 characters.', 'err'); return false; }
  return true;
}
function friendlyAuthErr(e) {
  const m = (e && e.message) || 'Something went wrong.';
  if (/invalid login/i.test(m)) return 'Wrong email or password.';
  if (/already registered/i.test(m)) return 'That email already has an account — sign in instead.';
  if (/relation .*recovery_state.* does not exist/i.test(m) || /42P01/.test(m)) return 'Database table missing — run the setup SQL in Supabase.';
  if (/Email not confirmed/i.test(m)) return 'Confirm your email first (check your inbox).';
  return m;
}

/* ---- Settings: cloud card ---- */
function cloudCardHtml() {
  if (!sb) {
    return `<div class="card"><div class="card-label">Cloud sync</div>
      <p class="muted" style="font-size:13px;margin:0">Couldn't load the sync library (offline?). The app still works locally — reopen when online to enable sync.</p></div>`;
  }
  if (sbUser) {
    return `<div class="card">
      <div class="card-label">Cloud sync</div>
      <div class="set-row">
        <div><div class="sr-label">Signed in</div><div class="sr-sub">${esc(sbUser.email || 'account')}</div></div>
        <span id="cloudStatus" class="mono" style="font-size:12px;color:var(--ink-faint)"></span>
      </div>
      <button class="btn block mt" id="syncNow">Sync now</button>
      <button class="btn ghost block mt" id="signOut">Sign out</button>
      <p class="muted" style="font-size:12px;margin-top:10px">Your data syncs automatically across any device where you sign in, and stays private to your account.</p>
    </div>`;
  }
  return `<div class="card">
    <div class="card-label">Cloud sync</div>
    <p class="muted" style="font-size:13px;margin-top:0">Optional. Sign in to back up your data and sync across devices. The app works fully without an account.</p>
    <div class="field"><label>Email</label><input type="email" id="authEmail" placeholder="you@email.com" autocomplete="email"/></div>
    <div class="field"><label>Password</label><input type="password" id="authPass" placeholder="6+ characters" autocomplete="current-password"/></div>
    <div id="cloudStatus" class="mono" style="font-size:12px;min-height:15px;color:var(--danger)"></div>
    <button class="btn accent block mt" id="signIn">Sign in</button>
    <button class="btn ghost block mt" id="signUp">Create account</button>
    <p class="muted" style="font-size:11px;margin-top:10px">Private health data — use an email only you control.</p>
  </div>`;
}
function wireCloudCard(s) {
  if (!sb) return;
  if (sbUser) {
    const sn = $('#syncNow', s), so = $('#signOut', s);
    if (sn) sn.onclick = async () => { sn.disabled = true; await fullSync(); sn.disabled = false; toast('Synced.'); };
    if (so) so.onclick = async () => { await authSignOut(); toast('Signed out. Your data stays on this device.'); renderSettings(); };
    updateCloudStatus();
  } else {
    const inBtn = $('#signIn', s), upBtn = $('#signUp', s);
    const creds = () => ({ email: ($('#authEmail', s).value || '').trim(), pass: $('#authPass', s).value || '' });
    if (inBtn) inBtn.onclick = async () => {
      const { email, pass } = creds(); if (!validCreds(email, pass)) return;
      inBtn.disabled = true; setCloudMsg('Signing in…');
      try { await authSignIn(email, pass); await fullSync(); toast('Signed in & synced.'); renderSettings(); }
      catch (e) { setCloudMsg(friendlyAuthErr(e), 'err'); inBtn.disabled = false; }
    };
    if (upBtn) upBtn.onclick = async () => {
      const { email, pass } = creds(); if (!validCreds(email, pass)) return;
      upBtn.disabled = true; setCloudMsg('Creating account…');
      try {
        const needsConfirm = await authSignUp(email, pass);
        if (needsConfirm) { setCloudMsg('Account made. Check your email to confirm, then sign in.'); upBtn.disabled = false; }
        else { await fullSync(); toast('Account created & synced.'); renderSettings(); }
      } catch (e) { setCloudMsg(friendlyAuthErr(e), 'err'); upBtn.disabled = false; }
    };
  }
}

/* ------------------------------------------------------------
   Boot
   ------------------------------------------------------------ */
function setupTabs() {
  $$('.tab-ico').forEach(s => { s.innerHTML = ICONS[s.parentElement.dataset.tab] || ''; });
  $('#tabbar').addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) go(b.dataset.tab); });
  const hd = $('#headerDate');
  hd.textContent = new Date().toLocaleDateString(undefined,{weekday:'short', month:'short', day:'numeric'});
  hd.onclick = () => go('log');
  // cloud sync status dot in the header
  if (!document.getElementById('syncDot')) {
    const dot = el('<span id="syncDot" aria-hidden="true" style="width:8px;height:8px;border-radius:50%;background:var(--ink-faint);display:none;flex:0 0 auto"></span>');
    hd.parentElement.insertBefore(dot, hd);
  }
}

function registerSW() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW reg failed', err));
  }
}

function init() {
  loadData();
  applyTheme();
  setupTabs();
  pomo.remaining = pomoFocusLen();
  registerSW();
  initSupabase();
  handleUrlImport();
  go('today');
  bootSync();
  if (('Notification' in window) && Notification.permission==='granted') scheduleNotifs();
  // re-render today when returning to the tab (e.g., after a notification time)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { if (sbUser) fullSync(); if (currentTab==='today') renderToday(); }
  });
  // push any pending changes when connectivity returns
  window.addEventListener('online', () => { if (sbUser) pushOnly(); });
}

document.addEventListener('DOMContentLoaded', init);
