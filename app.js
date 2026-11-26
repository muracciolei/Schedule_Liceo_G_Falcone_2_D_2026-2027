/* ------------------------------------------------------------------ *
 * Orario classe 2D — enhancing behaviors
 * I colori delle materie NON sono definiti qui: vengono da styles.css
 * tramite la variabile --subject-bg associata a data-subject.
 * ------------------------------------------------------------------ */

'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const SUBJECT_NAMES = {
  'ITA-STO-GEO': 'Italiano - Storia - Geografia',
  'MATE': 'Matematica',
  'FRA': 'Francese',
  'SPA': 'Spagnolo',
  'IRC': 'Religione',
  'ING': 'Inglese',
  'LAT': 'Latino',
  'S.MOT': 'Scienze motorie',
  'S.NAT': 'Scienze naturali'
};

// Primo lunedì indicativo dell'anno scolastico e ultimo giorno indicativo.
const FIRST_MONDAY = Date.UTC(2026, 8, 14); // 14 settembre 2026
const RRULE_UNTIL = '20270611T235959';

const rows = $$('#schedule tbody tr');
const dayHeaders = $$('#schedule thead th[data-day]');
const legendButtons = $$('.legend-item');
const todayToggle = $('#today-toggle');
const themeToggle = $('#theme-toggle');
const toast = $('#toast');

let focusedSubject = null;
let showToday = readStored('orario2d-show-today') !== '0';
let toastTimer = null;

function readStored(key) {
  try { return localStorage.getItem(key); } catch (_) { return null; }
}

function writeStored(key, value) {
  try { localStorage.setItem(key, value); } catch (_) { /* modalità privata */ }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

/* ------------------------------- Tema ------------------------------- */

function setTheme(theme, persist = true) {
  document.documentElement.dataset.theme = theme;
  const label = theme === 'dark' ? 'Modalità chiara' : 'Modalità scura';
  themeToggle.setAttribute('aria-label', label);
  themeToggle.title = label;
  if (persist) writeStored('orario2d-theme', theme);
}

function initTheme() {
  const stored = readStored('orario2d-theme');
  const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  setTheme(stored === 'dark' || (!stored && prefersDark) ? 'dark' : 'light', false);

  if (window.matchMedia) {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event) => {
      if (!readStored('orario2d-theme')) setTheme(event.matches ? 'dark' : 'light', false);
    };
    if (query.addEventListener) query.addEventListener('change', onChange);
    else if (query.addListener) query.addListener(onChange);
  }
}

themeToggle.addEventListener('click', () => {
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

/* ---------------------- Ore settimanali e legenda ------------------- */

function buildStats() {
  const counts = new Map(legendButtons.map((button) => [button.dataset.subject, 0]));

  $$('.lesson').forEach((lesson) => {
    const subject = lesson.dataset.subject;
    counts.set(subject, (counts.get(subject) || 0) + 1);
  });

  const total = Array.from(counts.values()).reduce((sum, count) => sum + count, 0);
  $('#total-hours').textContent = String(total);

  legendButtons.forEach((button) => {
    $('.legend-count', button).textContent = `${counts.get(button.dataset.subject)}h`;
  });

  const max = Math.max(1, ...counts.values());
  const list = $('#stats-list');
  list.replaceChildren();

  legendButtons
    .map((button) => ({ subject: button.dataset.subject, count: counts.get(button.dataset.subject) }))
    .sort((a, b) => b.count - a.count)
    .forEach(({ subject, count }) => {
      const item = document.createElement('li');

      const name = document.createElement('span');
      name.className = 'stats-name';
      name.textContent = subject;

      const track = document.createElement('span');
      track.className = 'stats-track';
      const bar = document.createElement('span');
      bar.className = 'stats-bar';
      bar.dataset.subject = subject;
      bar.style.width = `${Math.round((count / max) * 100)}%`;
      track.appendChild(bar);

      const hours = document.createElement('span');
      hours.className = 'stats-hours';
      hours.textContent = `${count}h`;

      item.append(name, track, hours);
      list.appendChild(item);
    });
}

/* ----------------------- Evidenziazione materia --------------------- */

function setFocus(subject) {
  focusedSubject = focusedSubject === subject ? null : subject;

  $$('.lesson').forEach((lesson) => {
    const isActive = !focusedSubject || lesson.dataset.subject === focusedSubject;
    lesson.classList.toggle('is-dimmed', !isActive);
    lesson.classList.toggle('is-focused', Boolean(focusedSubject) && isActive);
  });

  legendButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.subject === focusedSubject));
  });

  $('#focus-status').textContent = focusedSubject
    ? `${focusedSubject} · ${SUBJECT_NAMES[focusedSubject]} — clicca di nuovo per annullare.`
    : '';
}

legendButtons.forEach((button) => {
  button.addEventListener('click', () => setFocus(button.dataset.subject));
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && focusedSubject) setFocus(focusedSubject);
});

/* --------------------------- Giorno corrente ------------------------ */

function italianDayIndex(date) {
  const day = date.getDay();
  return day === 0 ? -1 : day - 1; // lunedì = 0, sabato = 5, domenica = -1
}

function currentRowIndex(date) {
  const hour = date.getHours();
  return hour >= 8 && hour <= 12 ? hour - 8 : -1;
}

function updateToday() {
  const now = new Date();
  const dayIndex = italianDayIndex(now);
  const rowIndex = currentRowIndex(now);
  const active = showToday && dayIndex >= 0;

  dayHeaders.forEach((header, index) => {
    header.classList.toggle('is-today', active && index === dayIndex);
  });

  rows.forEach((row, rowPos) => {
    const cells = $$('td', row);
    row.classList.toggle('is-current', active && rowPos === rowIndex);
    cells.forEach((cell, colIndex) => {
      cell.classList.toggle('is-today', active && colIndex === dayIndex);
    });
  });

  const formatted = new Intl.DateTimeFormat('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long'
  }).format(now);
  $('#today-date').textContent = formatted.charAt(0).toUpperCase() + formatted.slice(1);

  const list = $('#today-list');
  list.replaceChildren();

  if (dayIndex < 0) {
    const item = document.createElement('li');
    item.className = 'empty-day';
    item.textContent = 'Oggi è domenica: nessuna lezione in orario.';
    list.appendChild(item);
    return;
  }

  rows.forEach((row, rowPos) => {
    const lesson = $$('td', row)[dayIndex].querySelector('.lesson');
    if (!lesson) return;

    const subject = lesson.dataset.subject;
    const item = document.createElement('li');
    if (active && rowPos === rowIndex) item.classList.add('is-now');

    const time = document.createElement('span');
    time.className = 'time';
    time.textContent = `${parseInt(row.dataset.time, 10)}:00`;

    const dot = document.createElement('span');
    dot.className = 'today-dot';
    dot.dataset.subject = subject;
    dot.setAttribute('aria-hidden', 'true');

    const name = document.createElement('span');
    name.className = 'subject';
    name.textContent = `${subject} · ${SUBJECT_NAMES[subject]}`;
    item.append(time, dot, name);

    if (active && rowPos === rowIndex) {
      const tag = document.createElement('span');
      tag.className = 'now-tag';
      tag.textContent = 'ORA';
      item.appendChild(tag);
    }

    list.appendChild(item);
  });
}

function setToday(enabled) {
  showToday = enabled;
  todayToggle.setAttribute('aria-pressed', String(enabled));
  writeStored('orario2d-show-today', enabled ? '1' : '0');
  updateToday();
}

todayToggle.addEventListener('click', () => setToday(!showToday));
setInterval(updateToday, 60 * 1000);

/* --------------------------- Esporta .ics --------------------------- */

function pad(value) {
  return String(value).padStart(2, '0');
}

function escapeICS(value) {
  return value.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
}

function downloadCalendar() {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Liceo G. Falcone//Orario classe 2D 2026-2027//IT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Orario 2D - Liceo G. Falcone'
  ];

  let uid = 0;
  rows.forEach((row) => {
    const [hour, minute] = row.dataset.time.split(':').map(Number);
    $$('td', row).forEach((cell, dayIndex) => {
      const lesson = cell.querySelector('.lesson');
      if (!lesson) return;

      const subject = lesson.dataset.subject;
      const date = new Date(FIRST_MONDAY + dayIndex * 24 * 60 * 60 * 1000);
      const ymd = date.toISOString().slice(0, 10).replace(/-/g, '');
      uid += 1;

      lines.push(
        'BEGIN:VEVENT',
        `UID:orario-2d-${ymd}-${pad(hour)}${pad(minute)}-${uid}@liceogfalcone.it`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${ymd}T${pad(hour)}${pad(minute)}00`,
        `DTEND:${ymd}T${pad(hour + 1)}${pad(minute)}00`,
        `SUMMARY:${escapeICS(`${subject} - ${SUBJECT_NAMES[subject]}`)}`,
        'DESCRIPTION:Orario classe 2D - Liceo G. Falcone - A.S. 2026-2027. Date indicative: verificare il calendario scolastico ufficiale.',
        'LOCATION:Liceo G. Falcone',
        `RRULE:FREQ=WEEKLY;UNTIL=${RRULE_UNTIL}`,
        'END:VEVENT'
      );
    });
  });

  lines.push('END:VCALENDAR');

  const blob = new Blob([`${lines.join('\r\n')}\r\n`], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'orario-2d-2026-2027.ics';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast('Calendario orario scaricato (.ics)');
}

$('#ics-btn').addEventListener('click', downloadCalendar);
$('#print-btn').addEventListener('click', () => window.print());

/* -------------------------------- Avvio ----------------------------- */

initTheme();
buildStats();
setToday(showToday);
