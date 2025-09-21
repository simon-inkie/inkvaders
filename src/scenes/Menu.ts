import Phaser from 'phaser';
import { CONFIG } from '../config';
import { getGameDimensions } from '../orientation';

export class MenuScene extends Phaser.Scene {
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private startKey!: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'Menu' });
  }

  create() {
    const dimensions = getGameDimensions();
    const { width, height } = dimensions;

    // Immediately start Game scene for dev/testing
    //this.scene.start('Game');
    //return;

    // Title - Classic retro style
    const title = this.add.text(width / 2, height / 4, 'SPACE INK-VADERS', {
      fontSize: '48px',
      color: '#00ff00',
      fontFamily: 'monospace'
    });
    title.setOrigin(0.5);

    // Subtitle - retro instructions
    const subtitle = this.add.text(width / 2, height / 2, 'PRESS ENTER TO START', {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    });
    subtitle.setOrigin(0.5);

    // Classic score info with sprites - evenly spaced
    const scoreY = height / 2 + 80;
    
    // Green invader = 30 PTS (left)
    this.add.sprite(width / 2 - 170, scoreY, 'invader_green_1');
    this.add.text(width / 2 - 140, scoreY, '= 30 PTS', {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0, 0.5);
    
    // Blue invader = 20 PTS (center)
    this.add.sprite(width / 2 - 40, scoreY, 'invader_blue_1');
    this.add.text(width / 2 - 10, scoreY, '= 20 PTS', {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0, 0.5);
    
    // Purple invader = 10 PTS (right)
    this.add.sprite(width / 2 + 90, scoreY, 'invader_purple_1');
    this.add.text(width / 2 + 110, scoreY, '= 10 PTS', {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0, 0.5);

    // Blinking effect for subtitle
    this.tweens.add({
      targets: subtitle,
      alpha: 0.3,
      duration: 1000,
      yoyo: true,
      repeat: -1
    });

    // Version info
    this.add.text(width - 10, height - 10, `v${CONFIG.BUILD_VERSION}`, {
      fontSize: '12px',
      color: '#666666',
      fontFamily: 'monospace'
    }).setOrigin(1);

    // Input setup
    this.keys = this.input.keyboard!.createCursorKeys();
    this.startKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);

    // Handle input
    this.startKey.on('down', () => {
      this.scene.start('Game');
    });

    // Mouse/touch controls (only if enabled)
    if (CONFIG.MOUSE_CONTROLS) {
      this.input.on('pointerdown', () => {
        this.scene.start('Game');
      });
    }

    console.log('Menu scene loaded');
  }

  update() {
    // Could add attract mode animations here
  }
}
