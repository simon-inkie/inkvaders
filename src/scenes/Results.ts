import Phaser from 'phaser';
import { PlayerDataManager } from './PlayerData';
import { GameScene } from './Game';

export class ResultsScene extends Phaser.Scene {
  private score: number = 0;

  constructor() {
    super({ key: 'Results' });
  }

  init(data: { score?: number }) {
    this.score = data.score ?? 0;

    // Save score temporarily for the leaderboard modal
    if (this.score > 0) {
      PlayerDataManager.saveTemporaryScore(this.score);
    }
  }

  create() {
    const { width, height } = this.cameras.main;

    // Add Inkie logo at top center
    const logo = this.add.image(width / 2, 40, 'inkie-logo');
    logo.setScale(0.4);;
    logo.setDepth(1000);

    // Since we cleared player data, we can't check previous high score easily
    // For lead gen, we'll just celebrate any decent score
    const isNewHighScore = this.score > 1000; // Celebrate scores above 1000

    this.add.text(width / 2, height / 2 - 100, 'GAME OVER', {
      fontSize: '64px',
      color: '#ff0044',
      fontFamily: 'monospace',
      stroke: '#fff',
      strokeThickness: 6
    }).setOrigin(0.5);

    // Score display
    this.add.text(width / 2, height / 2 - 30, `Score: ${this.score.toLocaleString()}`, {
      fontSize: '32px',
      color: '#fff',
      fontFamily: 'monospace',
      stroke: '#000',
      strokeThickness: 4
    }).setOrigin(0.5);

    // High score notification
    if (isNewHighScore) {
      const newHighScoreText = this.add.text(width / 2, height / 2 + 10, 'NEW HIGH SCORE!', {
        fontSize: '24px',
        color: '#ffdd00',
        fontFamily: 'monospace',
        stroke: '#aa8800',
        strokeThickness: 2
      }).setOrigin(0.5);

      // Flash effect for high score
      this.tweens.add({
        targets: newHighScoreText,
        scaleX: 1.1,
        scaleY: 1.1,
        duration: 500,
        yoyo: true,
        repeat: -1
      });
    }

    // Auto-transition to leaderboard after 3 seconds
    this.add.text(width / 2, height / 2 + 50, 'Showing leaderboard in 3 seconds...', {
      fontSize: '16px',
      color: '#888888',
      fontFamily: 'monospace'
    }).setOrigin(0.5);
/*
    // Keyboard instructions
    this.add.text(width / 2, height / 2 + 150, 'ENTER=Play Again | L=Leaderboard | Any Key=Skip', {
      fontSize: '12px',
      color: '#666666',
      fontFamily: 'monospace'
    }).setOrigin(0.5);
*/
    let countdown = 3;
    const countdownText = this.add.text(width / 2, height / 2 + 70, countdown.toString(), {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    const countdownTimer = this.time.addEvent({
      delay: 1000,
      callback: () => {
        countdown--;
        if (countdown > 0) {
          countdownText.setText(countdown.toString());
        } else {
          // Stop the Game scene to trigger cleanup before going to Leaderboard
          this.scene.stop('Game');
          this.scene.start('Leaderboard', { fromGameOver: true });
        }
      },
      repeat: 2
    });


    // Keyboard controls
    const enterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    const lKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.L);

    enterKey.on('down', () => {
      countdownTimer.destroy();
      if (!PlayerDataManager.hasPlayerData()) {
        this.scene.start('PlayerData');
      } else {
        // Force complete restart of Game scene to ensure wave 1 start
        this.scene.stop('Game');
        this.scene.remove('Game');
        this.scene.add('Game', GameScene, false);
        this.scene.start('Game');
      }
    });

    lKey.on('down', () => {
      countdownTimer.destroy();
      // Stop the Game scene to trigger cleanup before going to Leaderboard
      this.scene.stop('Game');
      this.scene.start('Leaderboard', { fromGameOver: true });
    });

    // Skip countdown with any other key
    this.input.keyboard!.on('keydown', (event: KeyboardEvent) => {
      if (event.code !== 'Enter' && event.code !== 'KeyL') {
        countdownTimer.destroy();
        // Stop the Game scene to trigger cleanup before going to Leaderboard
        this.scene.stop('Game');
        this.scene.start('Leaderboard', { fromGameOver: true });
      }
    });
  }
}
