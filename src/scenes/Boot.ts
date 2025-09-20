import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Boot' });
  }

  preload() {
    // Loading bar
    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(240, 270, 320, 50);

    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    const loadingText = this.make.text({
      x: width / 2,
      y: height / 2 - 50,
      text: 'Loading...',
      style: {
        font: '20px monospace',
        color: '#ffffff'
      }
    });
    loadingText.setOrigin(0.5, 0.5);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0xffffff, 1);
      progressBar.fillRect(250, 280, 300 * value, 30);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });
  }

  create() {
    // Create placeholder graphics programmatically
    this.createPlaceholderGraphics();
    
    // Create animations for invaders
    this.createInvaderAnimations();
    
    console.log('Boot scene loaded');
    this.scene.start('Menu');
  }

  createPlaceholderGraphics() {
    // Create retro Space Invaders style sprites
    
    // Player ship (classic cannon design)
    const playerGraphics = this.add.graphics();
    playerGraphics.fillStyle(0x00ff00); // Green like original
    // Classic cannon shape
    playerGraphics.fillRect(18, 0, 4, 8);   // Cannon barrel
    playerGraphics.fillRect(8, 8, 24, 4);   // Main body
    playerGraphics.fillRect(0, 12, 40, 8);  // Base
    playerGraphics.generateTexture('player', 40, 20);
    playerGraphics.destroy();

    // Green invader frame 1 (top rows - "crab" style)
    const greenInvader1 = this.add.graphics();
    greenInvader1.fillStyle(0x00ff00);
    // Classic crab pattern - frame 1 (arms down)
    greenInvader1.fillRect(4, 0, 4, 4);   greenInvader1.fillRect(20, 0, 4, 4);  // Antennae
    greenInvader1.fillRect(8, 4, 16, 4);  // Head
    greenInvader1.fillRect(4, 8, 24, 4);  // Body
    greenInvader1.fillRect(0, 12, 8, 4);  greenInvader1.fillRect(12, 12, 8, 4);  greenInvader1.fillRect(24, 12, 8, 4); // Legs down
    greenInvader1.generateTexture('invader_green_1', 32, 16);
    greenInvader1.destroy();

    // Green invader frame 2 (arms up)
    const greenInvader2 = this.add.graphics();
    greenInvader2.fillStyle(0x00ff00);
    greenInvader2.fillRect(4, 0, 4, 4);   greenInvader2.fillRect(20, 0, 4, 4);  // Antennae
    greenInvader2.fillRect(8, 4, 16, 4);  // Head
    greenInvader2.fillRect(4, 8, 24, 4);  // Body
    greenInvader2.fillRect(0, 8, 4, 4);   greenInvader2.fillRect(28, 8, 4, 4);   // Arms up
    greenInvader2.fillRect(8, 12, 4, 4);  greenInvader2.fillRect(20, 12, 4, 4);  // Legs up
    greenInvader2.generateTexture('invader_green_2', 32, 16);
    greenInvader2.destroy();

    // Blue invader frame 1 (middle rows - "octopus" style)  
    const blueInvader1 = this.add.graphics();
    blueInvader1.fillStyle(0x00aaff);
    blueInvader1.fillRect(8, 0, 16, 4);   // Head
    blueInvader1.fillRect(4, 4, 24, 8);   // Body
    blueInvader1.fillRect(0, 12, 4, 4);   blueInvader1.fillRect(8, 12, 4, 4);   // Tentacles frame 1
    blueInvader1.fillRect(20, 12, 4, 4);  blueInvader1.fillRect(28, 12, 4, 4);
    blueInvader1.generateTexture('invader_blue_1', 32, 16);
    blueInvader1.destroy();

    // Blue invader frame 2 (tentacles wiggle)
    const blueInvader2 = this.add.graphics();
    blueInvader2.fillStyle(0x00aaff);
    blueInvader2.fillRect(8, 0, 16, 4);   // Head
    blueInvader2.fillRect(4, 4, 24, 8);   // Body
    blueInvader2.fillRect(4, 12, 4, 4);   blueInvader2.fillRect(12, 12, 4, 4);  // Tentacles frame 2 (shifted)
    blueInvader2.fillRect(16, 12, 4, 4);  blueInvader2.fillRect(24, 12, 4, 4);
    blueInvader2.generateTexture('invader_blue_2', 32, 16);
    blueInvader2.destroy();

    // Purple invader frame 1 (bottom rows - "squid" style)
    const purpleInvader1 = this.add.graphics();
    purpleInvader1.fillStyle(0xff00ff);
    purpleInvader1.fillRect(12, 0, 8, 4);  // Top
    purpleInvader1.fillRect(8, 4, 16, 8);  // Main body
    purpleInvader1.fillRect(4, 12, 4, 4);  purpleInvader1.fillRect(12, 12, 8, 4);  purpleInvader1.fillRect(24, 12, 4, 4); // Bottom frame 1
    purpleInvader1.generateTexture('invader_purple_1', 32, 16);
    purpleInvader1.destroy();

    // Purple invader frame 2 (squid wiggle)
    const purpleInvader2 = this.add.graphics();
    purpleInvader2.fillStyle(0xff00ff);
    purpleInvader2.fillRect(12, 0, 8, 4);  // Top
    purpleInvader2.fillRect(8, 4, 16, 8);  // Main body
    purpleInvader2.fillRect(0, 12, 4, 4);  purpleInvader2.fillRect(8, 12, 16, 4);  purpleInvader2.fillRect(28, 12, 4, 4); // Bottom frame 2 (wider)
    purpleInvader2.generateTexture('invader_purple_2', 32, 16);
    purpleInvader2.destroy();

    // Classic white bullet
    const bullet = this.add.graphics();
    bullet.fillStyle(0xffffff);
    bullet.fillRect(0, 0, 2, 8);
    bullet.generateTexture('bullet', 2, 8);
    bullet.destroy();

    // Barrier/Shield blocks (destructible)
    const barrier = this.add.graphics();
    barrier.fillStyle(0x00ff00);
    barrier.fillRect(0, 0, 8, 8);
    barrier.generateTexture('barrier_block', 8, 8);
    barrier.destroy();

    // Explosion frames
    this.createExplosionSprites();
  }

  createInvaderAnimations() {
    // Green invader animation
    this.anims.create({
      key: 'invader_green_anim',
      frames: [
        { key: 'invader_green_1' },
        { key: 'invader_green_2' }
      ],
      frameRate: 2, // Slow animation like original
      repeat: -1
    });

    // Blue invader animation
    this.anims.create({
      key: 'invader_blue_anim',
      frames: [
        { key: 'invader_blue_1' },
        { key: 'invader_blue_2' }
      ],
      frameRate: 2,
      repeat: -1
    });

    // Purple invader animation
    this.anims.create({
      key: 'invader_purple_anim',
      frames: [
        { key: 'invader_purple_1' },
        { key: 'invader_purple_2' }
      ],
      frameRate: 2,
      repeat: -1
    });

    // Explosion animation
    this.anims.create({
      key: 'explosion_anim',
      frames: [
        { key: 'explosion_1' },
        { key: 'explosion_2' },
        { key: 'explosion_3' },
        { key: 'explosion_4' }
      ],
      frameRate: 12, // Fast explosion
      repeat: 0 // Play once
    });
  }

  createExplosionSprites() {
    // Explosion frame 1 - small burst
    const explosion1 = this.add.graphics();
    explosion1.fillStyle(0xffff00); // Yellow
    explosion1.fillRect(12, 12, 8, 8); // Center
    explosion1.fillRect(8, 14, 4, 4);  explosion1.fillRect(20, 14, 4, 4); // Sides
    explosion1.fillRect(14, 8, 4, 4);  explosion1.fillRect(14, 20, 4, 4); // Top/bottom
    explosion1.generateTexture('explosion_1', 32, 32);
    explosion1.destroy();

    // Explosion frame 2 - expanding
    const explosion2 = this.add.graphics();
    explosion2.fillStyle(0xff8800); // Orange
    explosion2.fillRect(10, 10, 12, 12); // Center larger
    explosion2.fillRect(4, 12, 6, 8);   explosion2.fillRect(22, 12, 6, 8); // Sides bigger
    explosion2.fillRect(12, 4, 8, 6);   explosion2.fillRect(12, 22, 8, 6); // Top/bottom bigger
    explosion2.fillRect(6, 6, 4, 4);    explosion2.fillRect(22, 6, 4, 4);  // Corners
    explosion2.fillRect(6, 22, 4, 4);   explosion2.fillRect(22, 22, 4, 4);
    explosion2.generateTexture('explosion_2', 32, 32);
    explosion2.destroy();

    // Explosion frame 3 - maximum
    const explosion3 = this.add.graphics();
    explosion3.fillStyle(0xff4400); // Red-orange
    explosion3.fillRect(6, 8, 20, 16); // Large center
    explosion3.fillRect(0, 10, 8, 12);  explosion3.fillRect(24, 10, 8, 12); // Extended sides
    explosion3.fillRect(8, 0, 16, 10);  explosion3.fillRect(8, 22, 16, 10); // Extended top/bottom
    explosion3.fillRect(2, 2, 6, 6);    explosion3.fillRect(24, 2, 6, 6);   // Corner sparks
    explosion3.fillRect(2, 24, 6, 6);   explosion3.fillRect(24, 24, 6, 6);
    explosion3.generateTexture('explosion_3', 32, 32);
    explosion3.destroy();

    // Explosion frame 4 - dissipating
    const explosion4 = this.add.graphics();
    explosion4.fillStyle(0xff0000); // Red
    explosion4.fillRect(8, 12, 16, 8); // Horizontal bar
    explosion4.fillRect(12, 8, 8, 16); // Vertical bar
    explosion4.fillRect(0, 14, 6, 4);  explosion4.fillRect(26, 14, 6, 4); // Small side sparks
    explosion4.fillRect(14, 0, 4, 6);  explosion4.fillRect(14, 26, 4, 6); // Small top/bottom sparks
    explosion4.generateTexture('explosion_4', 32, 32);
    explosion4.destroy();
  }
}
