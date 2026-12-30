# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Tetris in vanilla JavaScript + HTML5 Canvas. No dependencies, `package.json`, build, linter or tests. [README.md](README.md) (Spanish) documents gameplay, controls and scoring.

## Commands

```powershell
start index.html              # open the game directly
python -m http.server 8000    # or serve it at http://localhost:8000
```

To verify a change, play it in a browser.

## Architecture

Game logic is in `game.js`, a classic script (not a module) that uses global state and shows the start screen on load; `init()` runs from the "Jugar" and "Reiniciar" buttons. `records.js` (loaded before it) handles the start screen and the local records in `localStorage`.

- `board` is a `ROWS × COLS` matrix: `0` is empty, `1–7` is a piece type. The same number indexes `PIECES` and `COLORS`, and fills the cells of each shape, so changes to the piece set must keep all three aligned.
- `current` and `next` are `{ type, shape, x, y }`. All movement and rotation is validated with `collide()` before it is applied.
- Piece lifecycle: `lockPiece()` → `merge()` → `clearLines()` → `spawn()`. `spawn()` calls `endGame()` if the new piece already collides.
- Two paths change the game: the `requestAnimationFrame` `loop()` (gravity and redraw) and the `keydown` handler. The handler does not redraw; the next frame does.
- The HUD is not reactive: call `updateHUD()` after changing `score`, `lines` or `level`.
- Pause and Game Over share one `#overlay` element.

## Conventions

- UI text and the README are in Spanish (the HUD labels are in English). Code identifiers are in English; some CSS comments are in Spanish.
- Canvas sizes are hardcoded in `index.html`: if you change `COLS`, `ROWS` or `BLOCK`, update `#board` to `COLS × BLOCK` by `ROWS × BLOCK`. `drawNext()` has its own cell size (`NB`) for the 120×120 `#next-canvas`.
