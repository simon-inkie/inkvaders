import Phaser from 'phaser';
import { themeManager } from '../themes/ThemeManager';
import { AudioManager, setAudioManager, getAudioManager } from '../audio/AudioManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'Boot' });
  }

  preload() {
    const width = this.cameras.main.width;
    const height = this.cameras.main.height;
    // Loading bar
    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width/2 - 160, height/2 - 25, 320, 50);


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
      progressBar.fillRect(width/2 - 150, height/2 - 15, 300 * value, 30);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    // Load Inkie logo
    this.load.image('inkie-logo', 'assets/inkie-ink-splat-logo-small.png');

    // Initialize audio manager and load audio files
    this.loadAudioAssets();

    // Load theme-specific assets
    this.loadThemeAssets();
  }

  private loadThemeAssets() {
    const currentTheme = themeManager.getCurrentTheme();
    console.log(`Loading assets for theme: ${currentTheme.displayName}`);

    // Always preload Brighton and Competitor assets for runtime theme switching
    this.loadThemeAssetsAtBoot('brighton');
    this.loadThemeAssetsAtBoot('competitors');

    if (currentTheme.name !== 'classic' && currentTheme.name !== 'brighton' && currentTheme.name !== 'competitors') {
      // Load current theme assets if it's not classic, brighton, or competitors (since those are already loaded)
      const assets = themeManager.getAssetMappings();

      // Load alien frame assets individually
      this.loadAlienFrames();

      // Load other assets
      assets.forEach(asset => {
        const fullPath = themeManager.getAssetPath(asset.filename);

        // Skip alien frames as they're handled separately
        if (asset.key.includes('alien')) {
          return;
        }

        if (asset.frames) {
          // Animated sprite - load as spritesheet
          this.load.spritesheet(asset.key, fullPath, {
            frameWidth: asset.size.width,
            frameHeight: asset.size.height,
            endFrame: asset.frames - 1
          });
        } else {
          // Static image
          this.load.image(asset.key, fullPath);
        }
      });

      // Set error handlers for missing assets
      this.load.on('loaderror', (file: any) => {
        console.warn(`Failed to load ${file.key}: ${file.src}`);
        console.log('Will fall back to placeholder graphics for missing assets');
      });
    }

    // For classic theme or fallbacks, we'll use programmatic graphics
  }

  private loadThemeAssetsAtBoot(themeName: string) {
    console.log(`🎨 Preloading ${themeName} assets with unique keys`);

    // Temporarily switch to target theme to get asset paths
    const originalTheme = themeManager.getCurrentTheme();
    themeManager.setTheme(themeName);

    const assets = themeManager.getAssetMappings();

    // Load alien frame assets individually with themed keys
    this.loadAlienFramesWithThemePrefix(themeName);

    // Load other theme assets with prefixed keys
    assets.forEach(asset => {
      const fullPath = themeManager.getAssetPath(asset.filename);
      const themedKey = themeManager.getThemedAssetKey(asset.key, themeName);

      // Skip alien frames as they're handled separately
      if (asset.key.includes('alien')) {
        return;
      }

      console.log(`📦 Loading ${themeName} asset: ${themedKey} from ${fullPath}`);

      if (asset.frames) {
        // Animated sprite - load as spritesheet
        this.load.spritesheet(themedKey, fullPath, {
          frameWidth: asset.size.width,
          frameHeight: asset.size.height,
          endFrame: asset.frames - 1
        });
      } else {
        // Static image
        this.load.image(themedKey, fullPath);
      }
    });

    // Restore original theme
    themeManager.setTheme(originalTheme.name);

    // Set error handlers for missing theme assets
    this.load.on('loaderror', (file: any) => {
      console.warn(`Failed to load ${themeName} asset ${file.key}: ${file.src}`);
      console.log(`Will fall back to placeholder graphics for missing ${themeName} assets`);
    });
  }

  private loadAlienFrames() {
    // Load individual alien frames using generic names (classic theme)
    const entities = [
      { key: 'alien1', frames: 3 },  // Type 1 (bottom rows, most common)
      { key: 'alien2', frames: 3 },  // Type 2 (middle rows, medium)
      { key: 'alien3', frames: 3 },  // Type 3 (top row, rare)
      { key: 'ufo', frames: 3 }      // UFO boss
    ];

    entities.forEach(entity => {
      // Load individual frame files
      for (let i = 1; i <= entity.frames; i++) {
        const frameKey = `${entity.key}_frame${i.toString().padStart(2, '0')}`;
        const framePath = themeManager.getAssetPath(`${frameKey}.png`);
        this.load.image(frameKey, framePath);
      }
    });
  }

  private loadAlienFramesWithThemePrefix(themeName: string) {
    // Load individual alien frames with themed prefixes
    const entities = [
      { key: 'alien1', frames: 3 },  // Type 1 (bottom rows, most common)
      { key: 'alien2', frames: 3 },  // Type 2 (middle rows, medium)
      { key: 'alien3', frames: 3 },  // Type 3 (top row, rare)
      { key: 'ufo', frames: 3 }      // UFO boss
    ];

    entities.forEach(entity => {
      // Load individual frame files with theme prefix
      for (let i = 1; i <= entity.frames; i++) {
        const baseFrameKey = `${entity.key}_frame${i.toString().padStart(2, '0')}`;
        const themedFrameKey = themeManager.getThemedAssetKey(baseFrameKey, themeName);
        const framePath = themeManager.getAssetPath(`${baseFrameKey}.png`);

        console.log(`👽 Loading ${themeName} alien frame: ${themedFrameKey} from ${framePath}`);
        this.load.image(themedFrameKey, framePath);
      }
    });
  }

  private loadAudioAssets() {
    console.log('🎵 Loading audio assets...');

    // Initialize audio manager singleton
    const audioManager = new AudioManager(this);
    setAudioManager(audioManager);

    // Load all audio files
    audioManager.preloadAudio();
  }

  create() {
    // Initialize audio cache after loading
    getAudioManager().initialize();

    // Set up theme manager checkers for runtime asset lookup
    themeManager.setTextureChecker((key: string) => this.textures.exists(key));
    themeManager.setAnimationChecker((key: string) => this.anims.exists(key));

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

    // Orange invader frame 1 (new "spider" style - 8 legs)
    const orangeInvader1 = this.add.graphics();
    orangeInvader1.fillStyle(0xff8800); // Orange color
    // Central body (smaller than others)
    orangeInvader1.fillRect(12, 4, 8, 8);  // Main body
    orangeInvader1.fillRect(10, 6, 12, 4); // Body extension
    // 8 spider legs - frame 1 (legs extended outward)
    orangeInvader1.fillRect(2, 2, 6, 2);   orangeInvader1.fillRect(24, 2, 6, 2);   // Top outer legs
    orangeInvader1.fillRect(4, 8, 4, 2);   orangeInvader1.fillRect(24, 8, 4, 2);   // Middle outer legs
    orangeInvader1.fillRect(2, 14, 6, 2);  orangeInvader1.fillRect(24, 14, 6, 2);  // Bottom outer legs
    orangeInvader1.fillRect(8, 0, 4, 2);   orangeInvader1.fillRect(20, 0, 4, 2);   // Top inner legs
    orangeInvader1.fillRect(8, 16, 4, 2);  orangeInvader1.fillRect(20, 16, 4, 2);  // Bottom inner legs
    // Eyes (glowing red)
    orangeInvader1.fillStyle(0xff0000);
    orangeInvader1.fillRect(13, 7, 2, 2); // Left eye
    orangeInvader1.fillRect(17, 7, 2, 2); // Right eye
    orangeInvader1.generateTexture('invader_orange_1', 32, 20);
    orangeInvader1.destroy();

    // Orange invader frame 2 (legs pulled in for movement)
    const orangeInvader2 = this.add.graphics();
    orangeInvader2.fillStyle(0xff8800); // Orange color
    // Central body (same as frame 1)
    orangeInvader2.fillRect(12, 4, 8, 8);  // Main body
    orangeInvader2.fillRect(10, 6, 12, 4); // Body extension
    // 8 spider legs - frame 2 (legs pulled closer to body)
    orangeInvader2.fillRect(4, 4, 4, 2);   orangeInvader2.fillRect(24, 4, 4, 2);   // Top outer legs (closer)
    orangeInvader2.fillRect(6, 9, 3, 2);   orangeInvader2.fillRect(23, 9, 3, 2);   // Middle outer legs (closer)
    orangeInvader2.fillRect(4, 12, 4, 2);  orangeInvader2.fillRect(24, 12, 4, 2);  // Bottom outer legs (closer)
    orangeInvader2.fillRect(10, 2, 3, 2);  orangeInvader2.fillRect(19, 2, 3, 2);   // Top inner legs (closer)
    orangeInvader2.fillRect(10, 14, 3, 2); orangeInvader2.fillRect(19, 14, 3, 2);  // Bottom inner legs (closer)
    // Eyes (glowing yellow for frame 2)
    orangeInvader2.fillStyle(0xffff00);
    orangeInvader2.fillRect(13, 7, 2, 2); // Left eye
    orangeInvader2.fillRect(17, 7, 2, 2); // Right eye
    orangeInvader2.generateTexture('invader_orange_2', 32, 20);
    orangeInvader2.destroy();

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

    // Orange invader animation (new spider alien)
    this.anims.create({
      key: 'invader_orange_anim',
      frames: [
        { key: 'invader_orange_1' },
        { key: 'invader_orange_2' }
      ],
      frameRate: 3, // Slightly faster than others for spider-like movement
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

    // Theme animations (if assets exist)
    this.createThemeAnimations();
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
    plane.generateTexture('supply_plane_classic', 52, 28); // Classic version with different key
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

    // i360 spike (placeholder for Brighton theme cutscene) - wider with 3D metallic effect
    const i360Spike = this.add.graphics();

    // Main spike with 3D metallic effect using different grays (longer now)
    const spikeHeight = 1200; // Much longer spike
    i360Spike.fillStyle(0xaaaaaa); // Light gray (highlight)
    i360Spike.fillRect(4, 0, 32, spikeHeight); // Main spike body (wider: 32px, longer: 1200px)

    // Left edge (darker for depth)
    i360Spike.fillStyle(0x666666);
    i360Spike.fillRect(4, 0, 4, spikeHeight);

    // Right edge (lighter for highlight)
    i360Spike.fillStyle(0xcccccc);
    i360Spike.fillRect(32, 0, 4, spikeHeight);

    // Center highlight strip
    i360Spike.fillStyle(0xdddddd);
    i360Spike.fillRect(18, 0, 4, spikeHeight);

    // Base platform with 3D effect
    i360Spike.fillStyle(0x888888); // Medium gray base
    i360Spike.fillRect(0, spikeHeight - 40, 40, 16);
    i360Spike.fillStyle(0x555555); // Dark edge
    i360Spike.fillRect(0, spikeHeight - 40, 4, 16);
    i360Spike.fillStyle(0xbbbbbb); // Light edge
    i360Spike.fillRect(36, spikeHeight - 40, 4, 16);

    // Top section where UFO would attach - with metallic finish
    i360Spike.fillStyle(0xbbbbbb); // Lighter for attachment point
    i360Spike.fillRect(8, 0, 24, 30);
    i360Spike.fillStyle(0x999999); // Medium gray detail
    i360Spike.fillRect(12, 5, 16, 20);

    i360Spike.generateTexture('i360_spike', 40, spikeHeight);
    i360Spike.destroy();
  }

  createThemeAnimations() {
    // Create animations for classic and all themed versions
    const themes = ['classic', 'brighton', 'competitors'];

    themes.forEach(themeName => {
      this.createAnimationsForTheme(themeName);
    });
  }

  private createAnimationsForTheme(themeName: string) {
    // Helper to get animation key for theme
    const getAnimKey = (baseKey: string) => {
      return themeName === 'classic' ? baseKey : `${themeName}_${baseKey}`;
    };

    // Helper to get frame key for theme
    const getFrameKey = (baseKey: string) => {
      return themeName === 'classic' ? baseKey : `${themeName}_${baseKey}`;
    };

    // Create alien1 animation (seagulls/bottom rows)
    const alien1Frame1 = getFrameKey('alien1_frame01');
    if (this.textures.exists(alien1Frame1)) {
      const animationKey = getAnimKey('alien1_anim');
      console.log(`🎬 Creating ${themeName} alien1 animation: ${animationKey} using frames: ${getFrameKey('alien1_frame01')}, ${getFrameKey('alien1_frame02')}, ${getFrameKey('alien1_frame03')}`);
      this.anims.create({
        key: animationKey,
        frames: [
          { key: getFrameKey('alien1_frame01') },
          { key: getFrameKey('alien1_frame02') },
          { key: getFrameKey('alien1_frame03') }
        ],
        frameRate: 4,
        repeat: -1
      });
    } else {
      console.log(`❌ ${themeName} alien1 frame not found: ${alien1Frame1}`);
    }

    // Create alien2 animation (taxis/top rows)
    const alien2Frame1 = getFrameKey('alien2_frame01');
    if (this.textures.exists(alien2Frame1)) {
      this.anims.create({
        key: getAnimKey('alien2_anim'),
        frames: [
          { key: getFrameKey('alien2_frame01') },
          { key: getFrameKey('alien2_frame02') },
          { key: getFrameKey('alien2_frame03') }
        ],
        frameRate: 2,
        repeat: -1
      });
    }

    // Create alien3 animation (wardens/middle rows)
    const alien3Frame1 = getFrameKey('alien3_frame01');
    if (this.textures.exists(alien3Frame1)) {
      this.anims.create({
        key: getAnimKey('alien3_anim'),
        frames: [
          { key: getFrameKey('alien3_frame01') },
          { key: getFrameKey('alien3_frame02') },
          { key: getFrameKey('alien3_frame03') }
        ],
        frameRate: 3,
        repeat: -1
      });
    }

    // Create UFO animation
    const ufoFrame1 = getFrameKey('ufo_frame01');
    if (this.textures.exists(ufoFrame1)) {
      this.anims.create({
        key: getAnimKey('ufo_anim'),
        frames: [
          { key: getFrameKey('ufo_frame01') },
          { key: getFrameKey('ufo_frame02') },
          { key: getFrameKey('ufo_frame03') }
        ],
        frameRate: 1, // Slow rotation for UFO
        repeat: -1
      });
    }

    // Create explosion animation
    const explosion1 = getFrameKey('explosion_1');
    if (this.textures.exists(explosion1)) {
      this.anims.create({
        key: getAnimKey('explosion_anim'),
        frames: [
          { key: getFrameKey('explosion_1') },
          { key: getFrameKey('explosion_2') },
          { key: getFrameKey('explosion_3') },
          { key: getFrameKey('explosion_4') }
        ],
        frameRate: 8,
        repeat: 0 // Play once
      });
    }
  }
}
