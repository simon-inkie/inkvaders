import Phaser from 'phaser';
import { CONFIG } from '../config';
import { getGameDimensions } from '../orientation';
import { PlayerDataManager } from './PlayerData';
import { getAudioManager } from '../audio/AudioManager';

export class MenuScene extends Phaser.Scene {
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private startKey!: Phaser.Input.Keyboard.Key;
  private leaderboardKey!: Phaser.Input.Keyboard.Key;
  private playButton?: Phaser.GameObjects.Text;
  private leaderboardButton?: Phaser.GameObjects.Text;
  private playerInfoText?: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'Menu' });
  }

  create() {
    const dimensions = getGameDimensions();
    const { width, height } = dimensions;

    // Immediately start Game scene for dev/testing
   // this.scene.start('Leaderboard');
    //return;

    // Add Inkie logo at top center
    const logo = this.add.image(width / 2, 40, 'inkie-logo');
    logo.setScale(0.4);
    logo.setDepth(1000);
    logo.setInteractive({ useHandCursor: true });

    // Logo hover effects and click handler
    logo.on('pointerover', () => logo.setScale(0.45));
    logo.on('pointerout', () => logo.setScale(0.4));
    logo.on('pointerdown', () => {
      window.open('https://inkie.ink/sign-up', '_blank');
    });

    // Title - Classic retro style
    const title = this.add.text(width / 2, height / 4, 'SPACE INK-VADERS', {
      fontSize: '48px',
      color: '#00ff00',
      fontFamily: 'monospace'
    });
    title.setOrigin(0.5);

    // Player info
    const playerData = PlayerDataManager.getPlayerData();
    if (playerData) {
      this.playerInfoText = this.add.text(width / 2, height / 2 - 120,
        `Best Score: ${PlayerDataManager.getTopScore().toLocaleString()}`, {
        fontSize: '16px',
        color: '#00ff88',
        fontFamily: 'monospace',
        align: 'center'
      }).setOrigin(0.5);
    }

    // Competition info
    this.add.text(width / 2, height / 2 - 260, '🎯 OCTOBER COMPETITION 🎯', {
      fontSize: '18px',
      color: '#ff6b35',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 - 240, 'Highest score this month wins a custom level designed for them!', {
      fontSize: '14px',
      color: '#ffff00',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    // Play button
    this.playButton = this.add.text(width / 2, height / 2 - 30, 'PLAY GAME', {
      fontSize: '28px',
      color: '#00ff00',
      fontFamily: 'monospace',
      backgroundColor: '#003300',
      padding: { x: 20, y: 10 },
      align: 'center'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    // Leaderboard button
    this.leaderboardButton = this.add.text(width / 2, height / 2 + 40, 'LEADERBOARD', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace',
      backgroundColor: '#333333',
      padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    // Button hover effects
    this.playButton.on('pointerover', () => this.playButton?.setTint(0xcccccc));
    this.playButton.on('pointerout', () => this.playButton?.clearTint());
    this.leaderboardButton.on('pointerover', () => this.leaderboardButton?.setTint(0xcccccc));
    this.leaderboardButton.on('pointerout', () => this.leaderboardButton?.clearTint());

    // Button actions
    this.playButton.on('pointerdown', () => this.startGame());
    this.leaderboardButton.on('pointerdown', () => this.showLeaderboard());

    // Blinking effect for play button
    this.tweens.add({
      targets: this.playButton,
      alpha: 0.7,
      duration: 1000,
      yoyo: true,
      repeat: -1
    });

    // Classic score info with sprites - moved down to make room
    const scoreY = height / 2 + 120;
    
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


    // Inkie website link button
    const websiteLink = this.add.text(width / 2, height - 90, 'www.inkie.ink', {
      fontSize: '16px',
      color: '#00aaff',
      fontFamily: 'monospace',
      backgroundColor: '#003344',
      padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    websiteLink.on('pointerover', () => websiteLink.setTint(0xcccccc));
    websiteLink.on('pointerout', () => websiteLink.clearTint());
    websiteLink.on('pointerdown', () => {
      window.open('https://www.inkie.ink/sign-up', '_blank');
    });

    // Keyboard instructions
  /* this.add.text(width / 2, height - 50, 'ENTER=Play | L=Leaderboard', {
      fontSize: '14px',
      color: '#888888',
      fontFamily: 'monospace'
    }).setOrigin(0.5);
    */
    this.add.text(width / 2, height - 50, 'Right Arrow = Right, Left Arrow = Left, Space = Primary Weapon, X = Secondary Weapon', {
      fontSize: '14px',
      color: '#666666',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    // Version info
    this.add.text(width - 10, height - 10, `v${CONFIG.BUILD_VERSION}`, {
      fontSize: '12px',
      color: '#666666',
      fontFamily: 'monospace'
    }).setOrigin(1);

    // Input setup
    this.keys = this.input.keyboard!.createCursorKeys();
    //this.startKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    //this.leaderboardKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.L);

    // Handle keyboard input
    //this.startKey.on('down', () => this.startGame());
    //this.leaderboardKey.on('down', () => this.showLeaderboard());

    // Start background music
    const audioManager = getAudioManager();
    if (audioManager) {
      audioManager.playWaveMusic(1, 0.4);
    }

    console.log('Menu scene loaded');
  }

  update() {
    // Could add attract mode animations here
  }

  startGame() {
    // Check if player needs to register first
    //if (!PlayerDataManager.hasPlayerData()) {
      //this.scene.start('PlayerData');
    //} else {
      this.scene.start('Game');
    //}
  }

  showLeaderboard() {
    this.scene.start('Leaderboard');
  }
}
