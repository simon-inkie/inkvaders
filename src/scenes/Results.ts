import Phaser from 'phaser';

export class ResultsScene extends Phaser.Scene {
  private score: number = 0;

  constructor() {
    super({ key: 'Results' });
  }

  init(data: { score?: number }) {
    this.score = data.score ?? 0;
  }

  create() {
    const { width, height } = this.cameras.main;
    this.add.text(width / 2, height / 2 - 60, 'GAME OVER', {
      fontSize: '64px',
      color: '#ff0044',
      fontFamily: 'monospace',
      stroke: '#fff',
      strokeThickness: 6
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 10, `Score: ${this.score}`, {
      fontSize: '32px',
      color: '#fff',
      fontFamily: 'monospace',
      stroke: '#000',
      strokeThickness: 4
    }).setOrigin(0.5);

    const playAgain = this.add.text(width / 2, height / 2 + 80, 'PLAY AGAIN', {
      fontSize: '28px',
      color: '#00ff00',
      fontFamily: 'monospace',
      backgroundColor: '#222',
      padding: { left: 16, right: 16, top: 8, bottom: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    playAgain.on('pointerdown', () => {
      this.scene.start('Game');
    });

    const menu = this.add.text(width / 2, height / 2 + 130, 'MENU', {
      fontSize: '24px',
      color: '#fff',
      fontFamily: 'monospace',
      backgroundColor: '#222',
      padding: { left: 16, right: 16, top: 8, bottom: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    menu.on('pointerdown', () => {
      this.scene.start('Menu');
    });
  }
}
