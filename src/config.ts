export const CONFIG = {
  // Game dimensions - force portrait for dev realism
  GAME_WIDTH: 720,
  GAME_HEIGHT: 1280,
  
  // Performance
  TARGET_FPS: 60,
  MAX_SPRITES: 300,
  
  // Gameplay
  PLAYER_SPEED: 200,
  BULLET_SPEED: 400,
  INVADER_SPEED: 50,
  LIVES: 3,
  MAX_WAVES: 3, // Loop back to Wave 1 after this wave for continuous play
  
  // Controls
  CONTROLS: {
    LEFT: ['ArrowLeft', 'KeyA'],
    RIGHT: ['ArrowRight', 'KeyD'],
    FIRE: ['KeyZ', 'Space'],
    START: ['Enter'],
    PAUSE: ['KeyP', 'Escape']
  },

  // Environment
  API_BASE: import.meta.env.VITE_API_BASE || 'https://localhost:3000',
  BUILD_VERSION: import.meta.env.VITE_BUILD_VERSION || '0.1',
  ORIENTATION: import.meta.env.VITE_ORIENTATION || 'portrait', // Force portrait for dev realism
  MOUSE_CONTROLS: import.meta.env.VITE_MOUSE_CONTROLS === 'true', // Default to false, must explicitly enable

  // Theme system
  THEME: import.meta.env.VITE_THEME || 'classic' // classic, brighton, spacex, competitors, crypto, startup
};