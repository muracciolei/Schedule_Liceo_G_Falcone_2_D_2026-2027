/* ------------------------------------------------------------------ *
 * Orario classe 2D — mobile-first
 * La tabella in index.html è l'unica fonte dei dati: la vista giorno è
 * generata da essa. I colori vengono da styles.css (--subject-bg).
 * ------------------------------------------------------------------ */

'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const DAY_NAMES = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];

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

const FIRST_MONDAY = Date.UTC(2026, 8, 14); // 14 settembre 2026
const RRULE_UNTIL = '20270611T235959';

const rows = $$('#schedule tbody tr');
const dayHeaders = $$('#schedule thead th[data-day]');
const dayTabs = $$('.day-tab');
const legendButtons = $$('.legend-item');
const todayToggle = $('#today-toggle');
const themeToggle = $('#theme-toggle');
const viewDayBtn = $('#view-day');
const viewWeekBtn = $('#view-week');
const dayPanel = $('#day-panel');
const dayList = $('#day-list');
const daySummary = $('#day-summary');
const nowStrip = $('#now-strip');
const nowText = $('#now-text');
const toast = $('#toast');

let focusedSubject = null;
let toastTimer = null;

function readStored(key) {
  try { return localStorage.getItem(key); } catch (_) { return null; }
}

function writeStored(key, value) {
  try { localStorage.setItem(key, value); } catch (_) { /* modalità privata */ }
}

let showToday = readStored('orario2d-show-today') !== '0';

let view = readStored('orario2d-view');
if (view !== 'day' && view !== 'week') {
  view = window.matchMedia && window.matchMedia('(max-width: 999px)').matches ? 'day' : 'week';
}

const storedDay = readStored('orario2d-day');
const parsedDay = storedDay === null ? -1 : Number(storedDay);
const todayAtStart = italianDayIndex(new Date());
let selectedDay = Number.isInteger(parsedDay) && parsedDay >= 0 && parsedDay <= 5
  ? parsedDay
  : (todayAtStart >= 0 ? todayAtStart : 0);

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2600);
}

/* -------------------------------- Tema ----------------------------- */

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

/* ------------------------- Viste giorno/settimana ------------------ */

function setView(mode) {
  view = mode === 'week' ? 'week' : 'day';
  document.body.dataset.view = view;
  viewDayBtn.setAttribute('aria-pressed', String(view === 'day'));
  viewWeekBtn.setAttribute('aria-pressed', String(view === 'week'));
  writeStored('orario2d-view', view);
}

viewDayBtn.addEventListener('click', () => setView('day'));
viewWeekBtn.addEventListener('click', () => setView('week'));

/* --------------------------- Ore settimanali ----------------------- */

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

/* --------------------------- Vista giorno -------------------------- */

function dayData(index) {
  return rows.map((row) => ({
    time: row.dataset.time,
    lesson: $$('td', row)[index].querySelector('.lesson')
  }));
}

function renderDay() {
  const data = dayData(selectedDay);
  const lessons = data.filter((item) => item.lesson).length;
  const free = data.length - lessons;
  daySummary.textContent = `${DAY_NAMES[selectedDay]} · ${lessons} ${lessons === 1 ? 'lezione' : 'lezioni'} · ${free} ${free === 1 ? 'ora libera' : 'ore libere'}`;

  dayList.replaceChildren();

  data.forEach(({ time, lesson }) => {
    const hour = parseInt(time, 10);
    const item = document.createElement('li');
    item.className = 'day-lesson';

    const timeBox = document.createElement('span');
    timeBox.className = 'dl-time';
    const timeStart = document.createElement('strong');
    timeStart.textContent = `${hour}:00`;
    const timeEnd = document.createElement('small');
    timeEnd.textContent = `– ${hour + 1}:00`;
    timeBox.append(timeStart, timeEnd);

    const bar = document.createElement('span');
    bar.className = 'dl-bar';
    bar.setAttribute('aria-hidden', 'true');

    const info = document.createElement('span');
    info.className = 'dl-info';
    const name = document.createElement('strong');
    const detail = document.createElement('small');

    if (lesson) {
      const subject = lesson.dataset.subject;
      item.dataset.subject = subject;
      name.textContent = subject;
      detail.textContent = SUBJECT_NAMES[subject];
      info.append(name, detail);
    } else {
      item.classList.add('is-free');
      name.textContent = 'Libero';
      info.append(name);
    }

    const nowBadge = document.createElement('span');
    nowBadge.className = 'dl-now';
    nowBadge.textContent = 'ORA';

    item.append(timeBox, bar, info, nowBadge);
    dayList.appendChild(item);
  });
}

function setDay(index) {
  selectedDay = index;
  dayTabs.forEach((tab, position) => {
    const active = position === index;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  dayPanel.setAttribute('aria-labelledby', `day-tab-${index}`);
  writeStored('orario2d-day', String(index));
  renderDay();
  updateToday();
}

dayTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => setDay(index));
  tab.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + DAY_NAMES.length) % DAY_NAMES.length;
    setDay(next);
    dayTabs[next].focus();
  });
});

/* ------------------- Evidenziazione materia ------------------------ */

function setFocus(subject) {
  focusedSubject = focusedSubject === subject ? null : subject;

  $$('.lesson, .day-lesson[data-subject]').forEach((element) => {
    const isActive = !focusedSubject || element.dataset.subject === focusedSubject;
    element.classList.toggle('is-dimmed', !isActive);
    element.classList.toggle('is-focused', Boolean(focusedSubject) && isActive);
  });

  legendButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.subject === focusedSubject));
  });

  $('#focus-status').textContent = focusedSubject
    ? `${focusedSubject} · ${SUBJECT_NAMES[focusedSubject]} — tocca di nuovo per annullare.`
    : '';
}

legendButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const subject = button.dataset.subject;

    // Se la materia non è nel giorno aperto, salta al primo giorno in cui c'è.
    if (focusedSubject !== subject && view === 'day') {
      const isHere = dayData(selectedDay).some((item) => item.lesson && item.lesson.dataset.subject === subject);
      if (!isHere) {
        const target = DAY_NAMES.findIndex((_, index) =>
          dayData(index).some((item) => item.lesson && item.lesson.dataset.subject === subject));
        if (target >= 0) setDay(target);
      }
    }

    setFocus(subject);
  });
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && focusedSubject) setFocus(focusedSubject);
});

/* --------------------------- Giorno corrente ----------------------- */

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

  dayTabs.forEach((tab, index) => tab.classList.toggle('has-today', index === dayIndex));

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

  $$('.day-lesson', dayList).forEach((card, position) => {
    card.classList.toggle('is-now', active && selectedDay === dayIndex && position === rowIndex && Boolean(card.dataset.subject));
  });

  nowStrip.classList.toggle('is-live', active && rowIndex >= 0);

  if (!showToday) {
    nowText.textContent = 'Evidenziazione di oggi disattivata.';
  } else if (dayIndex < 0) {
    nowText.textContent = 'Domenica · nessuna lezione in orario.';
  } else {
    const data = dayData(dayIndex);
    if (rowIndex < 0) {
      if (now.getHours() < 8) {
        const first = data.find((item) => item.lesson);
        nowText.textContent = `Oggi è ${DAY_NAMES[dayIndex].toLowerCase()} · prima lezione alle 8:00 · ${first.lesson.dataset.subject}`;
      } else {
        nowText.textContent = `Lezioni finite per oggi · ${DAY_NAMES[dayIndex]}`;
      }
    } else {
      const current = data[rowIndex];
      if (current.lesson) {
        const hour = parseInt(current.time, 10);
        nowText.textContent = `In corso · ${current.lesson.dataset.subject} · ${hour}:00–${hour + 1}:00`;
      } else {
        nowText.textContent = `Ora libera · ${DAY_NAMES[dayIndex]} · ${parseInt(current.time, 10)}:00`;
      }
    }
  }
}

function setToday(enabled) {
  showToday = enabled;
  todayToggle.setAttribute('aria-pressed', String(enabled));
  todayToggle.setAttribute('aria-label', enabled ? 'Disattiva evidenziazione di oggi' : 'Evidenzia oggi');
  writeStored('orario2d-show-today', enabled ? '1' : '0');
  updateToday();
}

todayToggle.addEventListener('click', () => setToday(!showToday));
setInterval(updateToday, 60 * 1000);

/* --------------------------- Esporta .ics -------------------------- */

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

/* -------------------------------- Avvio ---------------------------- */

initTheme();
buildStats();
setView(view);
setDay(selectedDay);
setToday(showToday);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => { /* Pages non HTTPS */ });
  });
}
