'use strict';

// Menú de pausa. Se carga antes de game.js porque init() lo usa al arrancar.

const MAX_START_LEVEL = 10;

const pauseOverlay = document.getElementById('overlay');
const pauseBox = pauseOverlay.querySelector('.overlay-box');
const resumeBtn = document.getElementById('resume-btn');
const controlsBtn = document.getElementById('controls-btn');
const pauseControls = document.getElementById('pause-controls');
const startLevelSelect = document.getElementById('start-level');

for (let n = 1; n <= MAX_START_LEVEL; n++) startLevelSelect.add(new Option(n, n));

function selectedStartLevel() {
  return Number(startLevelSelect.value);
}

function setControlsVisible(visible) {
  pauseControls.hidden = !visible;
  controlsBtn.textContent = visible ? 'Ocultar controles' : 'Ver controles';
  controlsBtn.setAttribute('aria-expanded', String(visible));
}

function openPauseMenu() {
  pauseOverlay.classList.add('paused');
  pauseOverlay.classList.remove('hidden');
  // Foco en la caja, no en un botón: así Space o Enter no activan nada por accidente
  pauseBox.focus();
}

function closePauseMenu() {
  // Sin foco en el menú: Space, Enter y flechas no deben llegar a sus controles
  if (pauseOverlay.contains(document.activeElement)) document.activeElement.blur();
  setControlsVisible(false);
  pauseOverlay.classList.remove('paused');
  pauseOverlay.classList.add('hidden');
}

resumeBtn.addEventListener('click', () => togglePause());
controlsBtn.addEventListener('click', () => setControlsVisible(pauseControls.hidden));
