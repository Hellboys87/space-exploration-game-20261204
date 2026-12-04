// Starlight Charter — entry point: starts the game once the page is ready.
import { startGame } from './game.js';

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => startGame(), { once: true });
} else {
  startGame();
}
