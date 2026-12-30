'use strict';

// Records locales: top 5, mejor combo y máximo de líneas (localStorage).
// Se carga antes que game.js, que llama a startRecordsRun(), recordLock(),
// showGameOverRecords() y showStartScreen().

const RECORDS_KEY = 'tetris-records';
const MAX_RECORDS = 5;
const DEFAULT_NAME = 'Anónimo';

const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const startRecordsEl = document.getElementById('start-records');
const gameOverRecordsEl = document.getElementById('gameover-records');
const gameOverListEl = document.getElementById('gameover-list');
const recordMessage = document.getElementById('record-message');
const recordForm = document.getElementById('record-form');
const recordNameInput = document.getElementById('record-name');

let recordsCache = sanitizeRecords(null);
let storageReadOnly = false; // true si falló una escritura: se usa solo la memoria
let combo = 0;
let pendingScore = 0; // puntuación que entra en el top y aún no se ha guardado

function toCount(value) {
  return Number.isInteger(value) && value > 0 ? value : 0;
}

function sanitizeRecords(data) {
  const top = Array.isArray(data?.top) ? data.top : [];
  return {
    top: top
      .filter(e => e && typeof e.name === 'string' && toCount(e.score))
      .map(e => ({ name: e.name.slice(0, recordNameInput.maxLength), score: e.score }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RECORDS),
    bestCombo: toCount(data?.bestCombo),
    maxLines: toCount(data?.maxLines),
  };
}

function readRecords() {
  if (!storageReadOnly) {
    try {
      recordsCache = sanitizeRecords(JSON.parse(localStorage.getItem(RECORDS_KEY)));
    } catch (e) { /* localStorage no disponible o datos corruptos */ }
  }
  return recordsCache;
}

function writeRecords(records) {
  recordsCache = records;
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
    storageReadOnly = false;
  } catch (e) {
    storageReadOnly = true;
  }
}

// Posición que ocuparía la puntuación en el top, o -1 si no entra
function recordRank(top, value) {
  if (value <= 0) return -1;
  const index = top.findIndex(e => value > e.score);
  if (index !== -1) return index;
  return top.length < MAX_RECORDS ? top.length : -1;
}

function savePendingRecord() {
  if (!pendingScore) return -1;
  const records = readRecords();
  const rank = recordRank(records.top, pendingScore);
  if (rank !== -1) {
    const name = recordNameInput.value.trim() || DEFAULT_NAME;
    records.top.splice(rank, 0, { name, score: pendingScore });
    records.top.length = Math.min(records.top.length, MAX_RECORDS);
    writeRecords(records);
  }
  pendingScore = 0;
  return rank;
}

function createElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function createButton(text, className, onClick) {
  const button = createElement('button', className, text);
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

function createResetControls(onReset) {
  const box = createElement('div', 'records-reset');
  const askBtn = createButton('Borrar records', 'records-btn', () => {
    box.replaceChildren(
      createElement('span', 'records-confirm', '¿Borrar todos los records?'),
      createButton('Sí, borrar', 'records-btn records-danger', () => {
        writeRecords(sanitizeRecords(null));
        onReset();
      }),
      createButton('Cancelar', 'records-btn', () => box.replaceChildren(askBtn)),
    );
  });
  box.append(askBtn);
  return box;
}

// highlight: índice de la fila a resaltar; preview: fila aún sin guardar
function renderRecords(container, { highlight = -1, preview = null } = {}) {
  const records = readRecords();
  const top = [...records.top];
  if (preview && highlight !== -1) top.splice(highlight, 0, preview);

  const list = createElement('ol', 'records-list');
  top.slice(0, MAX_RECORDS).forEach((entry, i) => {
    const row = createElement('li', i === highlight ? 'current' : '');
    row.append(
      createElement('span', 'records-rank', `${i + 1}.`),
      createElement('span', 'records-name', entry.name),
      createElement('span', 'records-score', entry.score.toLocaleString()),
    );
    list.append(row);
  });

  container.replaceChildren(
    createElement('p', 'records-heading', 'TOP 5'),
    top.length ? list : createElement('p', 'records-empty', 'Todavía no hay records'),
    createElement('p', 'records-stats', `Mejor combo: ${records.bestCombo} · Máx. líneas: ${records.maxLines}`),
    createResetControls(() => {
      if (container === gameOverListEl) renderGameOverList();
      else renderRecords(container);
    }),
  );
}

function renderGameOverList(savedRank = -1) {
  if (!pendingScore) {
    renderRecords(gameOverListEl, { highlight: savedRank });
    return;
  }
  renderRecords(gameOverListEl, {
    highlight: recordRank(readRecords().top, pendingScore),
    preview: { name: recordNameInput.value.trim() || 'Tú', score: pendingScore },
  });
}

function showStartScreen() {
  renderRecords(startRecordsEl);
  startScreen.classList.remove('hidden');
  startBtn.focus();
}

// Al empezar cada partida
function startRecordsRun() {
  savePendingRecord(); // si se reinicia sin pulsar Guardar, no se pierde el record
  combo = 0;
  startScreen.classList.add('hidden');
  gameOverRecordsEl.hidden = true;
  document.activeElement?.blur(); // evita que Space/Enter reactiven un botón
}

// Tras fijar cada pieza. El combo son piezas seguidas que limpian al menos una línea.
function recordLock(cleared, totalLines) {
  combo = cleared ? combo + 1 : 0;
  if (!cleared) return;
  const records = readRecords();
  if (combo > records.bestCombo || totalLines > records.maxLines) {
    records.bestCombo = Math.max(records.bestCombo, combo);
    records.maxLines = Math.max(records.maxLines, totalLines);
    writeRecords(records);
  }
}

function showGameOverRecords(finalScore) {
  const qualifies = recordRank(readRecords().top, finalScore) !== -1;
  pendingScore = qualifies ? finalScore : 0;
  recordNameInput.value = '';
  recordMessage.hidden = !qualifies;
  recordForm.hidden = !qualifies;
  gameOverRecordsEl.hidden = false;
  renderGameOverList();
  if (qualifies) recordNameInput.focus();
}

startBtn.addEventListener('click', () => init());

// Cerrar o recargar en Game Over tampoco pierde el record
window.addEventListener('pagehide', () => savePendingRecord());

recordForm.addEventListener('submit', e => {
  e.preventDefault();
  const rank = savePendingRecord();
  recordForm.hidden = true;
  renderGameOverList(rank);
});

// Escribir el nombre no debe activar las teclas del juego (P, Space, flechas)
// e.repeat: una tecla mantenida desde la partida no se escribe en el campo
recordNameInput.addEventListener('keydown', e => {
  e.stopPropagation();
  if (e.repeat && e.key.length === 1) e.preventDefault();
});
recordNameInput.addEventListener('input', () => renderGameOverList());
