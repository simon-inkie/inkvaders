import { CONFIG } from './config';

export interface GameDimensions {
  width: number;
  height: number;
  isPortrait: boolean;
}

export function getGameDimensions(): GameDimensions {
  const isPortrait = CONFIG.ORIENTATION === 'portrait';
  
  return {
    width: isPortrait ? 720 : 1280,
    height: isPortrait ? 1280 : 720,
    isPortrait
  };
}

export function getPlayerPosition(dimensions: GameDimensions) {
  return {
    x: dimensions.width / 2,
    y: dimensions.height - 50
  };
}

export function getInvaderFormation(dimensions: GameDimensions) {
  const isPortrait = dimensions.isPortrait;
  
  return {
    rows: isPortrait ? 10 : 8,
    cols: isPortrait ? 7 : 11,
    spacing: isPortrait ? 80 : 60,
    startY: isPortrait ? 150 : 100
  };
}

export function getUIPositions(dimensions: GameDimensions) {
  return {
    score: { x: 16, y: 16 },
    lives: { x: 16, y: 50 },
    wave: { x: dimensions.width - 16, y: 16 }
  };
}
