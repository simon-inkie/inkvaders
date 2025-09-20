export const CONFIG = {
  // Game dimensions - back to landscape
  GAME_WIDTH: 1280,
  GAME_HEIGHT: 720,
  
  // Performance
  TARGET_FPS: 60,
  MAX_SPRITES: 300,
  
  // Gameplay
  PLAYER_SPEED: 200,
  BULLET_SPEED: 400,
  INVADER_SPEED: 50,
  LIVES: 3,
  
  // Controls
  CONTROLS: {
    LEFT: ['ArrowLeft', 'KeyA'],
    RIGHT: ['ArrowRight', 'KeyD'],
    FIRE: ['KeyZ', 'Space'],
    START: ['Enter'],
    PAUSE: ['KeyP', 'Escape']
  },
  
  // Environment
  API_BASE: import.meta.env.VITE_API_BASE || 'http://localhost:3001',
  BUILD_VERSION: import.meta.env.VITE_BUILD_VERSION || '0.1',
  ORIENTATION: import.meta.env.VITE_ORIENTATION || 'portrait', // Default to portrait for Pi
  MOUSE_CONTROLS: import.meta.env.VITE_MOUSE_CONTROLS === 'true' // Default to false, must explicitly enable
};
