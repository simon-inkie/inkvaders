import Phaser from 'phaser';
import { CONFIG } from './config';
import { getGameDimensions } from './orientation';
import { BootScene } from './scenes/Boot';
import { MenuScene } from './scenes/Menu';
import { GameScene } from './scenes/Game';
import { ResultsScene } from './scenes/Results';
import { PlayerDataScene } from './scenes/PlayerData';
import { LeaderboardScene } from './scenes/Leaderboard';
import { SpaceXCutsceneScene } from './scenes/SpaceXCutscene';


const dimensions = getGameDimensions();

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: dimensions.width,
  height: dimensions.height,
  parent: 'game',
  backgroundColor: '#000000',
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0, x: 0 },
      debug: false
    }
  },
  scene: [BootScene, MenuScene, PlayerDataScene, GameScene, ResultsScene, LeaderboardScene, SpaceXCutsceneScene],
  fps: {
    target: CONFIG.TARGET_FPS,
    forceSetTimeOut: true
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    fullscreenTarget: 'game'
  }
};

new Phaser.Game(config);
