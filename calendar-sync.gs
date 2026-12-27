/**
 * Life OS -> Google Calendar (one way).
 * Copies today's and tomorrow's plan into a separate "Life OS" calendar every 15 minutes.
 *
 * Setup: Project Settings > Script properties > add GITHUB_TOKEN (read-only token for the data repo).
 * Then run setup() once and approve.
 *
 * It only ever touches events it created itself, in the "Life OS" calendar.
 * Today's events are never deleted, even when ticked off. Tomorrow follows the plan exactly.
 */
const REPO = 'angie-xiao/life-os-data';
const TZ = 'America/Los_Angeles';
const CAL_NAME = 'Life OS';
const MINUTES = 30; // length of each event

function setup() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'sync')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sync').timeBased().everyMinutes(15).create();
  sync();
}

function sync() {
  const now = new Date();
  const today = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
  const tomorrow = nextDay_(today);
  // Read everything first: if any read fails this throws, and the calendar is left as it is.
  const settings = read_('settings.json'), todos = read_('todos.json'), habits = read_('habits.json');
  const years = {};
  [today, tomorrow].forEach(d => { const y = d.slice(0, 4); if (!years[y]) years[y] = read_('days/' + y + '.json', true); });
  const cal = calendar_();
  [today, tomorrow].forEach(d => {
    const day = years[d.slice(0, 4)][d] || {};
    apply_(cal, d, items_(d, day, settings, todos, habits), d === tomorrow);
  });
}

function easyWorkout(day, settings, h, id) {
  if (!/gym|climb|weights|workout|\brun(ning)?\b|hiit|spin class|swim/i.test(h.name)) return '';
  if ((day.checks || {})[id]) return (day.ez || {})[id] || '';
  const chosen = (day.easy || {})[id];
  if (chosen != null) return chosen || '';
  return day.mood != null && day.mood <= 2 && day.sleep != null && day.sleep <= (settings.sleepGoal || 7.5) - 1 ? 'Incline walk' : '';
}

// a habit can happen in more than one place, and come round every few weeks: this is what it looks like on one date
function onDate_(h, id, date, dow, day, settings) {
  if (!h || !(h.ways || []).length) return h;
  const want = (day.way || {})[id] || (h.at || {})[dow], w = h.ways.filter(x => x.id === want)[0] || h.ways[0], pl = (settings.places || []).filter(x => x.id === w.p)[0];
  return Object.assign({}, h, { name: h.name + ', ' + w.n.toLowerCase(), min: w.min || h.min, travel: pl ? (pl.trip || 0) / 2 : 0, time: w.time, place: pl ? 'the ' + pl.n.toLowerCase() : '' });
}
function offWeek_(h, date) { // true when this isn't one of its weeks
  if (!h || !h.ev || !h.evs) return false;
  const mon = d => { const t = new Date(d + 'T12:00:00Z'); return t.getTime() - ((t.getUTCDay() + 6) % 7) * 864e5; }, n = Math.round((mon(date) - mon(h.evs)) / 6048e5);
  return ((n % h.ev) + h.ev) % h.ev !== 0;
}

function items_(date, day, settings, todos, habits) {
  const dow = (new Date(date + 'T12:00:00Z').getUTCDay() + 6) % 7; // Monday = 0
  const out = [];
  (settings.routines || []).forEach(r => {
    if (Array.isArray(r.days) && r.days.length && r.days.indexOf(dow) < 0) return;
    (r.steps || []).forEach(s => {
      if (s.habit && (day.plan || []).some(p => p.t === 'habit' && p.ref === s.habit)) return;
      if ((Array.isArray(s.days) && s.days.indexOf(dow) < 0) || (s.on && s.on !== date)) return; // held time counts, on its own days
        if ((day.off || {})[s.id] || (day.skip || {})[s.id] === true) return;
      const h = s.habit && onDate_(habits[s.habit], s.habit, date, dow, day, settings);
      if (s.habit && !h) return; // that habit was deleted
      if (h && h.pause && date < h.pause) return; // paused until that date
      if (h && Array.isArray(h.days) && h.days.length && h.days.indexOf(dow) < 0) return; // not one of this habit's days
      if (offWeek_(h, date)) return;
      const ez = h && easyWorkout(day, settings, h, s.habit); // low mood and a short night: something gentle, no trip
      out.push({ key: 's:' + s.id, name: ez || (h ? h.name : s.name), time: (day.mv || {})[s.id] || (h && h.time) || s.time || r.start || '09:00', min: (day.len || {})[s.id] || (ez ? 30 : h && h.min) || s.min || (s.rest ? 60 : undefined), from: s.rest ? 'Held time' : r.name + ' routine' });
      if (h && h.travel && !ez) { // travel is held on both sides
        const o = out[out.length - 1], at = m => ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2), a = +o.time.slice(0, 2) * 60 + +o.time.slice(3);
        out.push({ key: o.key + ':go', name: 'To ' + (h.place || h.name), time: at(a - h.travel), min: h.travel, from: 'Travel' }, { key: o.key + ':back', name: 'Travel back', time: at(a + (o.min || 60)), min: h.travel, from: 'Travel' });
      }
    });
  });
  (day.plan || []).forEach(p => {
    if (p.t === 'note') { if (p.name) out.push({ key: 'p:' + p.id, name: p.name, time: p.time, min: p.min, from: 'Planned' }); return; }
    const o = p.t === 'todo' ? todos[p.ref] : onDate_(habits[p.ref], p.ref, date, dow, day, settings);
    if (o) out.push({ key: 'p:' + p.id, name: o.title || o.name, time: p.time, min: p.min || o.min, from: p.t === 'todo' ? 'Task' : 'Habit' });
  });
  return out.filter(x => /^\d\d:\d\d$/.test(x.time || ''));
}

function apply_(cal, date, items, removeMissing) {
  const start = at_(date, '00:00'), end = at_(nextDay_(date), '00:00');
  const mine = {};
  cal.getEvents(start, end).forEach(e => {
    const tag = e.getTag('lifeos');
    if (tag && tag.indexOf(date + '|') === 0) mine[tag] = e;
  });
  items.forEach(x => {
    const tag = date + '|' + x.key, from = at_(date, x.time), to = new Date(from.getTime() + (x.min || MINUTES) * 60000), e = mine[tag];
    delete mine[tag];
    if (!e) {
      const n = cal.createEvent(x.name, from, to, { description: x.from + ' · from Life OS' });
      n.setTag('lifeos', tag);
      n.removeAllReminders();
      return;
    }
    if (e.getTitle() !== x.name) e.setTitle(x.name);
    if (e.getStartTime().getTime() !== from.getTime() || e.getEndTime().getTime() !== to.getTime()) e.setTime(from, to);
  });
  if (removeMissing) Object.keys(mine).forEach(t => mine[t].deleteEvent());
}

function calendar_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('CAL_ID');
  let cal = id && CalendarApp.getCalendarById(id);
  if (!cal) {
    cal = CalendarApp.createCalendar(CAL_NAME, { timeZone: TZ });
    props.setProperty('CAL_ID', cal.getId());
  }
  return cal;
}

function read_(path, optional) {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('Add GITHUB_TOKEN in Project Settings > Script properties first.');
  const r = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO + '/contents/data/' + path, {
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github.raw+json' },
    muteHttpExceptions: true
  });
  const code = r.getResponseCode();
  if (code === 404 && optional) return {};
  if (code !== 200) throw new Error('GitHub answered ' + code + ' for ' + path + '. Check the token can read ' + REPO + '.');
  return JSON.parse(r.getContentText());
}

function at_(date, time) { return Utilities.parseDate(date + ' ' + time, TZ, 'yyyy-MM-dd HH:mm'); }
function nextDay_(date) { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }
