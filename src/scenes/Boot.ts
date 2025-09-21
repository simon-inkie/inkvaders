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
    
    // Create weapon drop sprites
    this.createWeaponDropSprites();
    this.createDeliveryVehicleSprites();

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
    greenInvader1.fillRect(4, 8, 24, 8);  // Body (was 4, now 8)
    greenInvader1.fillRect(0, 16, 8, 4);  // Legs (was y=12, now y=16)
    greenInvader1.fillRect(12, 16, 8, 4);
    greenInvader1.fillRect(24, 16, 8, 4);
    // Eyes
    greenInvader1.fillStyle(0x000000)
    greenInvader1.fillRect(10, 6, 3, 3); // Left eye
    greenInvader1.fillRect(19, 6, 3, 3); // Right eye
    greenInvader1.generateTexture('invader_green_1', 32, 20); // was 16, now 20
    greenInvader1.destroy();

    // Green invader frame 2 (arms up)
    const greenInvader2 = this.add.graphics();
    greenInvader2.fillStyle(0x00ff00);
    greenInvader2.fillRect(4, 0, 4, 4);   greenInvader2.fillRect(20, 0, 4, 4);  // Antennae
    greenInvader2.fillRect(8, 4, 16, 4);  // Head
    greenInvader2.fillRect(4, 8, 24, 8);  // Body (was 4, now 8)
    greenInvader2.fillRect(0, 8, 4, 4);   greenInvader2.fillRect(28, 8, 4, 4);   // Arms up
    // Move legs down by 4px
    greenInvader2.fillRect(8, 16, 4, 4);  greenInvader2.fillRect(20, 16, 4, 4);  // Legs up (was y=12, now y=16)
    // Eyes
    greenInvader2.fillStyle(0xff00ff);
    greenInvader2.fillRect(10, 6, 3, 3); // Left eye
    greenInvader2.fillRect(19, 6, 3, 3); // Right eye
    greenInvader2.generateTexture('invader_green_2', 32, 20); // was 16, now 20
    greenInvader2.destroy();

    // Blue invader frame 1 (middle rows - "octopus" style)
    const blueInvader1 = this.add.graphics();
    blueInvader1.fillStyle(0x00aaff);
    blueInvader1.fillRect(8, 0, 16, 4);   // Head
    blueInvader1.fillRect(4, 4, 24, 12);   // Body (was 8, now 12)
    blueInvader1.fillRect(0, 16, 4, 4);   blueInvader1.fillRect(8, 16, 4, 4);   // Tentacles frame 1 (was y=12, now y=16)
    blueInvader1.fillRect(20, 16, 4, 4);  blueInvader1.fillRect(28, 16, 4, 4);
    // Eyes
    blueInvader1.fillStyle(0x00ff0000);
    blueInvader1.fillRect(12, 8, 3, 2); // Left eye
    blueInvader1.fillRect(17, 8, 3, 2); // Right eye
  /*  blueInvader1.fillRect(14, 10, 3, 2); // mouth
    blueInvader1.fillRect(12, 12, 2, 2); // mouth
    blueInvader1.fillRect(17, 12, 2, 2); // mouth*/
    blueInvader1.generateTexture('invader_blue_1', 32, 20); // was 16, now 20
    blueInvader1.destroy();


    // Blue invader frame 2 (tentacles wiggle)
    const blueInvader2 = this.add.graphics();
    blueInvader2.fillStyle(0x00aaff);
    blueInvader2.fillRect(8, 0, 16, 4);   // Head
    blueInvader2.fillRect(4, 4, 24, 12);   // Body (was 8, now 12)
    blueInvader2.fillRect(4, 16, 4, 4);   blueInvader2.fillRect(12, 16, 4, 4);  // Tentacles frame 2 (was y=12, now y=16)
    blueInvader2.fillRect(16, 16, 4, 4);  blueInvader2.fillRect(24, 16, 4, 4);
    // Eyes
    blueInvader2.fillStyle(0x000000);
    blueInvader2.fillRect(12, 8, 3, 2); // Left eye
    blueInvader2.fillRect(17, 8, 3, 2); // Right eye
    /*blueInvader2.fillRect(14, 10, 3, 2); // mouth
    blueInvader2.fillRect(12, 12, 2, 2); // mouth
    blueInvader2.fillRect(17, 12, 2, 2); // mouth*/
    blueInvader2.generateTexture('invader_blue_2', 32, 20); // was 16, now 20
    blueInvader2.destroy();

    // Purple invader frame 1 (bottom rows - "squid" style)
    const purpleInvader1 = this.add.graphics();
    purpleInvader1.fillStyle(0xff00ff);
    purpleInvader1.fillRect(12, 0, 8, 4);  // Top
    purpleInvader1.fillRect(8, 4, 16, 8);  // Main body
    purpleInvader1.fillRect(4, 12, 4, 4);  purpleInvader1.fillRect(12, 12, 8, 4);  purpleInvader1.fillRect(24, 12, 4, 4); // Bottom frame 1
    purpleInvader1.fillRect(14, 16, 4, 4);
    // Eyes
    purpleInvader1.fillStyle(0x000000);
    purpleInvader1.fillRect(15, 5, 2, 2); // Left eye
    purpleInvader1.fillRect(19, 5, 2, 2); // Right eye
    purpleInvader1.generateTexture('invader_purple_1', 32, 24)
    purpleInvader1.destroy();

    // Purple invader frame 2 (squid wiggle)
    const purpleInvader2 = this.add.graphics();
    purpleInvader2.fillStyle(0xff00ff);
    purpleInvader2.fillRect(12, 0, 8, 4);  // Top
    purpleInvader2.fillRect(8, 4, 16, 8);  // Main body
    purpleInvader2.fillRect(0, 12, 4, 4);  purpleInvader2.fillRect(8, 12, 16, 4);  purpleInvader2.fillRect(28, 12, 4, 4); // Bottom frame 2 (wider)
    purpleInvader2.fillRect(14, 16, 4, 4); // Extra square at bottom middle
    // Eyes
    purpleInvader2.fillStyle(0xffffff);
    purpleInvader2.fillRect(15, 5, 2, 2); // Left eye
    purpleInvader2.fillRect(19, 5, 2, 2); // Right eye
    purpleInvader2.generateTexture('invader_purple_2', 32, 24);
    purpleInvader2.destroy();

    // Player bullet (simple white vertical rectangle)
    const playerBullet = this.add.graphics();
    playerBullet.fillStyle(0xffffff);
    playerBullet.fillRect(0, 0, 2, 16);
    playerBullet.generateTexture('bullet', 4, 16);
    playerBullet.destroy();

    // Alien bullet (shorter, same width, red with orange tip)
    const alienBullet = this.add.graphics();
    alienBullet.fillStyle(0xff2200); // Red body
    // Draw a 4px wide zig-zag
    alienBullet.beginPath();
    alienBullet.moveTo(2, 0);
    alienBullet.lineTo(4, 4);
    alienBullet.lineTo(0, 8);
    alienBullet.lineTo(4, 12);
    alienBullet.lineTo(0, 16);
    alienBullet.lineTo(2, 18);
    alienBullet.closePath();
    alienBullet.fillPath();
    // Orange tip
    alienBullet.fillStyle(0xffa500);
    alienBullet.fillRect(0, 18, 4, 6);
    alienBullet.generateTexture('alien_bullet', 4, 24);
    alienBullet.destroy();

    // Barrier/Shield blocks (destructible)
    const barrier = this.add.graphics();
    barrier.fillStyle(0x00ff00);
    barrier.fillRect(0, 0, 8, 8);
    barrier.generateTexture('barrier_block', 8, 8);
    barrier.destroy();

    // Explosion frames
    this.createExplosionSprites();

    // UFO and special weapons
    this.createUFOSprites();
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

    // Shockwave animation
    this.anims.create({
      key: 'shockwave_anim',
      frames: [
        { key: 'shockwave_1' },
        { key: 'shockwave_2' },
        { key: 'shockwave_3' },
        { key: 'shockwave_4' }
      ],
      frameRate: 8, // Medium speed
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

  createUFOSprites() {
    // UFO bonus ship - classic flying saucer
    const ufo = this.add.graphics();
    ufo.fillStyle(0xff00ff); // Magenta/purple
    // Main body (elliptical)
    ufo.fillRect(8, 12, 32, 8);  // Main body
    ufo.fillRect(12, 8, 24, 4);  // Upper dome
    ufo.fillRect(16, 4, 16, 4);  // Top dome
    // Details
    ufo.fillStyle(0x00ff00); // Green lights
    ufo.fillRect(6, 14, 4, 4);   ufo.fillRect(14, 14, 4, 4);  // Left lights
    ufo.fillRect(22, 14, 4, 4);  ufo.fillRect(30, 14, 4, 4);  // Center lights
    ufo.fillRect(38, 14, 4, 4);  // Right light
    ufo.generateTexture('ufo', 48, 24);
    ufo.destroy();

    // UFO bomb - larger than regular bullets
    const bomb = this.add.graphics();
    bomb.fillStyle(0xff4400); // Orange-red
    bomb.fillRect(2, 0, 4, 12); // Main body
    bomb.fillRect(0, 4, 8, 4);  // Fins
    bomb.fillStyle(0xffff00); // Yellow tip
    bomb.fillRect(3, 0, 2, 4);  // Tip
    bomb.generateTexture('ufo_bomb', 8, 12);
    bomb.destroy();

    // Shockwave frames for bomb explosion
    this.createShockwaveSprites();
  }

  createShockwaveSprites() {
    // Shockwave frame 1 - small ring
    const shockwave1 = this.add.graphics();
    shockwave1.lineStyle(4, 0xffff00); // Yellow ring
    shockwave1.strokeCircle(32, 32, 16);
    shockwave1.generateTexture('shockwave_1', 64, 64);
    shockwave1.destroy();

    // Shockwave frame 2 - expanding ring
    const shockwave2 = this.add.graphics();
    shockwave2.lineStyle(6, 0xff8800); // Orange ring
    shockwave2.strokeCircle(32, 32, 24);
    shockwave2.generateTexture('shockwave_2', 64, 64);
    shockwave2.destroy();

    // Shockwave frame 3 - large ring
    const shockwave3 = this.add.graphics();
    shockwave3.lineStyle(8, 0xff4400); // Red-orange ring
    shockwave3.strokeCircle(32, 32, 32);
    shockwave3.generateTexture('shockwave_3', 64, 64);
    shockwave3.destroy();

    // Shockwave frame 4 - dissipating
    const shockwave4 = this.add.graphics();
    shockwave4.lineStyle(4, 0xff0000, 0.5); // Fading red ring
    shockwave4.strokeCircle(32, 32, 40);
    shockwave4.generateTexture('shockwave_4', 64, 64);
    shockwave4.destroy();
  }

  createWeaponDropSprites() {
    // Weapon pickup crates (different colors for rarity)
    
    // Common weapon crate (green)
    const commonCrate = this.add.graphics();
    commonCrate.fillStyle(0x00ff00); // Green
    commonCrate.fillRect(0, 0, 24, 24); // Main crate body
    commonCrate.fillStyle(0x008800); // Darker green for details
    commonCrate.fillRect(2, 2, 20, 20); // Inner panel
    commonCrate.fillStyle(0x00ff00); // Bright green cross
    commonCrate.fillRect(10, 4, 4, 16); // Vertical cross
    commonCrate.fillRect(4, 10, 16, 4); // Horizontal cross
    commonCrate.generateTexture('weapon_crate_common', 24, 24);
    commonCrate.destroy();

    // Uncommon weapon crate (blue)
    const uncommonCrate = this.add.graphics();
    uncommonCrate.fillStyle(0x0088ff); // Blue
    uncommonCrate.fillRect(0, 0, 24, 24);
    uncommonCrate.fillStyle(0x004488);
    uncommonCrate.fillRect(2, 2, 20, 20);
    uncommonCrate.fillStyle(0x0088ff);
    uncommonCrate.fillRect(10, 4, 4, 16);
    uncommonCrate.fillRect(4, 10, 16, 4);
    uncommonCrate.generateTexture('weapon_crate_uncommon', 24, 24);
    uncommonCrate.destroy();

    // Rare weapon crate (purple)
    const rareCrate = this.add.graphics();
    rareCrate.fillStyle(0x8800ff); // Purple
    rareCrate.fillRect(0, 0, 24, 24);
    rareCrate.fillStyle(0x440088);
    rareCrate.fillRect(2, 2, 20, 20);
    rareCrate.fillStyle(0x8800ff);
    rareCrate.fillRect(10, 4, 4, 16);
    rareCrate.fillRect(4, 10, 16, 4);
    rareCrate.generateTexture('weapon_crate_rare', 24, 24);
    rareCrate.destroy();

    // Legendary weapon crate (gold)
    const legendaryCrate = this.add.graphics();
    legendaryCrate.fillStyle(0xffdd00); // Gold
    legendaryCrate.fillRect(0, 0, 24, 24);
    legendaryCrate.fillStyle(0xaa8800);
    legendaryCrate.fillRect(2, 2, 20, 20);
    legendaryCrate.fillStyle(0xffdd00);
    legendaryCrate.fillRect(10, 4, 4, 16);
    legendaryCrate.fillRect(4, 10, 16, 4);
    legendaryCrate.generateTexture('weapon_crate_legendary', 24, 24);
    legendaryCrate.destroy();

    // Parachute
    const parachute = this.add.graphics();
    parachute.fillStyle(0xffffff); // White canopy
    parachute.fillEllipse(16, 8, 28, 12); // Main canopy
    parachute.lineStyle(2, 0x666666); // Gray lines
    parachute.lineBetween(8, 14, 12, 20); // Left line
    parachute.lineBetween(16, 14, 16, 20); // Center line
    parachute.lineBetween(24, 14, 20, 20); // Right line
    parachute.generateTexture('parachute', 32, 24);
    parachute.destroy();
  }

  createDeliveryVehicleSprites() {
    // Friendly supply plane (green military style)
    const plane = this.add.graphics();
    plane.fillStyle(0x228833); // Military green
    // Main body
    plane.fillRect(8, 12, 32, 8); // Fuselage
    // Wings
    plane.fillRect(0, 16, 48, 4); // Main wing
    plane.fillRect(20, 8, 8, 4); // Top wing
    // Propeller
    plane.fillStyle(0x666666);
    plane.fillRect(44, 14, 8, 4); // Propeller hub
    plane.generateTexture('supply_plane', 52, 28);
    plane.destroy();

    // Meteor (glowing rock with trail effect)
    const meteor = this.add.graphics();
    meteor.fillStyle(0xff4400); // Orange core
    meteor.fillCircle(16, 16, 8); // Main body
    meteor.fillStyle(0xff8800); // Yellow glow
    meteor.fillCircle(16, 16, 6);
    meteor.fillStyle(0xffcc00); // White hot center
    meteor.fillCircle(16, 16, 4);
    meteor.generateTexture('meteor', 32, 32);
    meteor.destroy();

    // Meteor trail particle
    const meteorTrail = this.add.graphics();
    meteorTrail.fillStyle(0xff6600);
    meteorTrail.fillCircle(4, 4, 3);
    meteorTrail.fillStyle(0xff9900);
    meteorTrail.fillCircle(4, 4, 2);
    meteorTrail.generateTexture('meteor_trail', 8, 8);
    meteorTrail.destroy();
  }
}
