'use strict';

// Skins: cada uno tiene su paleta (índices 1–7, alineados con PIECES) y su función de dibujo.
// draw() recibe la esquina superior izquierda de la celda en píxeles.
const SKINS = {
  retro: {
    colors: null, // usa COLORS de game.js
    draw(context, px, py, size, color) {
      context.fillStyle = color;
      context.fillRect(px + 1, py + 1, size - 2, size - 2);
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(px + 1, py + 1, size - 2, 4);
    },
  },

  neon: {
    colors: [null, '#00f0ff', '#fff01f', '#d94bff', '#39ff14', '#ff3355', '#4d7cff', '#ff9a1f'],
    draw(context, px, py, size, color) {
      context.shadowColor = color;
      context.shadowBlur = size * 0.5;
      context.strokeStyle = color;
      context.lineWidth = 2;
      context.strokeRect(px + 3, py + 3, size - 6, size - 6);
      context.shadowBlur = 0;
      context.globalAlpha *= 0.35;
      context.fillStyle = color;
      context.fillRect(px + 4, py + 4, size - 8, size - 8);
    },
  },

  pastel: {
    colors: [null, '#9ed9e0', '#f7df8b', '#cdb4e8', '#b2dfb0', '#f4acb7', '#a9c6f0', '#f9c49a'],
    ghostAlpha: 0.45, // con 0.2 no se ve sobre el tablero claro
    draw(context, px, py, size, color) {
      context.fillStyle = color;
      fillRounded(context, px + 1, py + 1, size - 2, size - 2, size * 0.27);
      context.fillStyle = 'rgba(255,255,255,0.4)';
      fillRounded(context, px + 5, py + 4, size - 10, size * 0.2, size * 0.1);
    },
  },

  pixel: {
    colors: [null, '#3cbcfc', '#f8d820', '#b858d8', '#58d854', '#e83828', '#6888fc', '#f89838'],
    draw(context, px, py, size, color) {
      const inner = size - 2;
      const dot = inner / PIXEL_PATTERN.length;
      context.fillStyle = color;
      context.fillRect(px + 1, py + 1, inner, inner);
      PIXEL_PATTERN.forEach((row, r) => {
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '.') continue;
          context.fillStyle = row[c] === '+' ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.3)';
          context.fillRect(px + 1 + c * dot, py + 1 + r * dot, dot, dot);
        }
      });
    },
  },
};

// '+' píxel claro, '-' píxel oscuro, '.' color base
const PIXEL_PATTERN = [
  '++++++-',
  '+.....-',
  '+.++..-',
  '+.+..--',
  '+...-.-',
  '+..-..-',
  '-------',
];

let skin = SKINS.retro;

function fillRounded(context, x, y, w, h, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + w, y, x + w, y + h, radius);
  context.arcTo(x + w, y + h, x, y + h, radius);
  context.arcTo(x, y + h, x, y, radius);
  context.arcTo(x, y, x + w, y, radius);
  context.closePath();
  context.fill();
}

function drawSkinBlock(context, px, py, size, colorIndex, alpha) {
  const color = (skin.colors || COLORS)[colorIndex];
  context.save(); // restore() evita que el glow o la transparencia pasen a la cuadrícula
  context.globalAlpha = alpha < 1 ? skin.ghostAlpha || alpha : alpha; // alpha < 1: pieza fantasma
  skin.draw(context, px, py, size, color);
  context.restore();
}

function isSkin(id) {
  return Object.prototype.hasOwnProperty.call(SKINS, id);
}

function applySkin(id) {
  skin = SKINS[id];
  document.documentElement.dataset.skin = id;
  document.querySelectorAll('[data-skin-option]').forEach(btn => {
    btn.setAttribute('aria-pressed', String(btn.dataset.skinOption === id));
  });
}

function loadSkin() {
  try {
    const saved = localStorage.getItem('skin');
    return isSkin(saved) ? saved : 'retro';
  } catch (e) {
    return 'retro';
  }
}

document.querySelectorAll('[data-skin-option]').forEach(btn => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.skinOption;
    applySkin(id);
    try { localStorage.setItem('skin', id); } catch (e) { /* localStorage no disponible */ }
    // applyTheme (game.js) relee el color de la cuadrícula y redibuja, también en pausa o Game Over
    applyTheme(document.documentElement.dataset.theme, false);
    btn.blur(); // evita que Space reactive el botón durante la partida
  });
});

applySkin(loadSkin());
