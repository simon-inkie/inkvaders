import Phaser from 'phaser';
import { CONFIG } from '../config';
import { getGameDimensions, getPlayerPosition, getInvaderFormation, getUIPositions } from '../orientation';
import { GAME_MECHANICS, GameMechanics, WEAPON_DROP_SYSTEM } from '../gameMechanics';

export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private invaders!: Phaser.Physics.Arcade.Group;
  private bullets!: Phaser.Physics.Arcade.Group;
  private alienBullets!: Phaser.Physics.Arcade.Group;
  private barriers!: Phaser.Physics.Arcade.Group;
  private explosions!: Phaser.GameObjects.Group;
  private ufos!: Phaser.Physics.Arcade.Group;
  private ufoBombs!: Phaser.Physics.Arcade.Group;
  private shockwaves!: Phaser.GameObjects.Group;
  
  // Weapon drop system
  private weaponDrops!: Phaser.Physics.Arcade.Group;
  private supplyPlanes!: Phaser.Physics.Arcade.Group;
  private parachutes!: Phaser.Physics.Arcade.Group;
  private meteors!: Phaser.Physics.Arcade.Group;
  private meteorTrails!: Phaser.GameObjects.Group;
  
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private fireKey!: Phaser.Input.Keyboard.Key;
  private pauseKey!: Phaser.Input.Keyboard.Key;
  private ufoKey!: Phaser.Input.Keyboard.Key; // Debug UFO spawn
  private cutsceneKey!: Phaser.Input.Keyboard.Key; // Debug cutscene
  private reduceAliensKey!: Phaser.Input.Keyboard.Key; // Debug reduce aliens
  private weaponDropKey!: Phaser.Input.Keyboard.Key; // Debug weapon drop
  private secondaryFireKey!: Phaser.Input.Keyboard.Key; // X for secondary weapons
  private shieldKey!: Phaser.Input.Keyboard.Key; // Z for shield abilities
  
  // Cutscene text elements
  private cutsceneWaveText?: Phaser.GameObjects.Text;
  private cutsceneReadyText?: Phaser.GameObjects.Text;
  
  // Mouse controls
  private mouseX = 0;
  private isMouseDown = false;

  private score = 0;
  private lives = GAME_MECHANICS.player.startingLives;
  private wave = 1;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;
  
  // UFO timing
  private lastUFOSpawn = 0;
  
  // Wave management
  private waveTransitionInProgress = false;
  private cutsceneActive = false;
  
  // Power/Energy system
  private maxPower = GAME_MECHANICS.power.maxPower;
  private currentPower = GAME_MECHANICS.power.startingPower;
  private lastFireTime = 0;
  private powerBarBg!: Phaser.GameObjects.Graphics;
  private powerBarFill!: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: 'Game' });
  }

  create() {
    // Reset persistent state
    this.score = 0;
    this.lives = GAME_MECHANICS.player.startingLives;
    this.wave = 1;

    const dimensions = getGameDimensions();
    const playerPos = getPlayerPosition(dimensions);

    // Create player
    this.player = this.physics.add.sprite(playerPos.x, playerPos.y, 'player');
    this.player.setCollideWorldBounds(true);

    // Create groups
    this.bullets = this.physics.add.group();
    this.alienBullets = this.physics.add.group();
    this.invaders = this.physics.add.group();
    this.barriers = this.physics.add.group();
    this.explosions = this.add.group();
    this.ufos = this.physics.add.group();
    this.ufoBombs = this.physics.add.group();
    this.shockwaves = this.add.group();
    
    // Weapon drop groups
    this.weaponDrops = this.physics.add.group();
    this.supplyPlanes = this.physics.add.group();
    this.parachutes = this.physics.add.group();
    this.meteors = this.physics.add.group();
    this.meteorTrails = this.add.group();

    // Create invader formation and barriers
    this.createInvaders();
    this.createBarriers();

    // Setup input
    this.keys = this.input.keyboard!.createCursorKeys();
    this.fireKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.pauseKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.ufoKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.U); // U for UFO
    this.cutsceneKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.C); // C for Cutscene
    this.reduceAliensKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R); // R for Reduce aliens
    this.weaponDropKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W); // W for Weapon drop
    this.secondaryFireKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.X); // X for secondary weapons
    this.shieldKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Z); // Z for shield abilities

    // Setup mouse controls (only if enabled)
    if (CONFIG.MOUSE_CONTROLS) {
      this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
        this.mouseX = pointer.x;
      });

      this.input.on('pointerdown', () => {
        this.isMouseDown = true;
      });

      this.input.on('pointerup', () => {
        this.isMouseDown = false;
      });
    }    

    // Setup collisions
    this.physics.add.overlap(this.bullets, this.invaders, this.hitInvader as any, undefined, this);
    this.physics.add.overlap(this.player, this.invaders, this.playerHit as any, undefined, this);
    this.physics.add.overlap(this.bullets, this.barriers, this.hitBarrier as any, undefined, this);
    this.physics.add.overlap(this.alienBullets, this.player, this.playerHitByBullet as any, undefined, this);
    this.physics.add.overlap(this.alienBullets, this.barriers, this.hitBarrier as any, undefined, this);
    
    // UFO collisions
    this.physics.add.overlap(this.bullets, this.ufos, this.hitUFO as any, undefined, this);
    this.physics.add.overlap(this.ufoBombs, this.player, this.playerHitByBomb as any, undefined, this);
    this.physics.add.overlap(this.ufoBombs, this.barriers, this.bombHitBarrier as any, undefined, this);
    
    // Weapon drop collisions
    this.physics.add.overlap(this.player, this.weaponDrops, this.collectWeaponDrop as any, undefined, this);

    // Create UI
    this.createUI();

    console.log('Game scene loaded');
  }


  createInvaders() {
    const dimensions = getGameDimensions();
    const formation = getInvaderFormation(dimensions);
    const startX = (dimensions.width - (formation.cols * formation.spacing)) / 2;

    for (let row = 0; row < formation.rows; row++) {
      for (let col = 0; col < formation.cols; col++) {
        const x = startX + (col * formation.spacing);
        let y = formation.startY;
        if (row === 0) {
          y += row * 41; // Green
        } else if (row <= 2) {
          y += row * 46; // Blue
        } else {
          y += row * 45; // Purple
        }
        
        // Classic Space Invaders formation - different sprites per row
        let invaderType = 'invader_green_1';  // Default
        let animKey = 'invader_green_anim';
        let points = 10;
        
        if (row === 0) {
          invaderType = 'invader_green_1';  // Top row - green
          animKey = 'invader_green_anim';
          points = GAME_MECHANICS.wave.pointValues.green;
        } else if (row <= 2) {
          invaderType = 'invader_blue_1';   // Middle rows - blue
          animKey = 'invader_blue_anim';
          points = GAME_MECHANICS.wave.pointValues.blue;
        } else {
          invaderType = 'invader_purple_1'; // Bottom rows - purple
          animKey = 'invader_purple_anim';
          points = GAME_MECHANICS.wave.pointValues.purple;
        }
        
        const invader = this.physics.add.sprite(x, y, invaderType);
        // Start animation
        invader.play(animKey);
        
        // Initialize invader data properly
        invader.setData('direction', 1);
        invader.setData('canShoot', false); // Prevent immediate shooting
        invader.setData('points', points);
        invader.setData('type', invaderType);
        this.invaders.add(invader);
      }
    }
  }

  createBarriers() {
    const dimensions = getGameDimensions();
    const barrierCount = 4;
    const barrierWidth = 80;
    // const barrierHeight = 60; // Unused for now
    const spacing = (dimensions.width - (barrierCount * barrierWidth)) / (barrierCount + 1);
    const barrierY = dimensions.height - 200;

    for (let i = 0; i < barrierCount; i++) {
      const barrierX = spacing + (i * (barrierWidth + spacing));
      
      // Create barrier blocks in a classic arch shape
      for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 10; col++) {
          // Skip blocks to create arch shape
          if (row >= 5 && col >= 3 && col <= 6) continue; // Bottom arch opening
          if (row >= 6 && col >= 2 && col <= 7) continue; // Wider opening
          
          const blockX = barrierX + (col * 8);
          const blockY = barrierY + (row * 8);
          
          const block = this.physics.add.sprite(blockX, blockY, 'barrier_block');
          block.body.setImmovable(true);
          this.barriers.add(block);
        }
      }
    }
  }

  createUI() {
    const dimensions = getGameDimensions();
    const ui = getUIPositions(dimensions);

    this.scoreText = this.add.text(ui.score.x, ui.score.y, `Score: ${this.score}`, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    });

    this.livesText = this.add.text(ui.lives.x, ui.lives.y, `Lives: ${this.lives}`, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    });

    this.waveText = this.add.text(ui.wave.x, ui.wave.y, `Wave: ${this.wave}`, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(1, 0);

    // Create power bar
    this.createPowerBar(dimensions);

    // Debug controls hint (only show in dev)
    if (import.meta.env.DEV) {
      this.add.text(dimensions.width - 16, dimensions.height - 16, 'U=UFO, C=Cutscene, R=Reduce, W=Weapon', {
        fontSize: '12px',
        color: '#666666',
        fontFamily: 'monospace'
      }).setOrigin(1, 1);
    }
  }

  createPowerBar(dimensions: { width: number; height: number }) {
    const barWidth = 200;
    const barHeight = 12;
    const barX = 16;
    const barY = dimensions.height - 40; // Bottom left, above player area
    
    // Background
    this.powerBarBg = this.add.graphics();
    this.powerBarBg.fillStyle(0x333333);
    this.powerBarBg.fillRect(barX, barY, barWidth, barHeight);
    this.powerBarBg.lineStyle(2, 0x666666);
    this.powerBarBg.strokeRect(barX, barY, barWidth, barHeight);
    
    // Fill
    this.powerBarFill = this.add.graphics();
    this.updatePowerBar();
    
    // Label
    this.add.text(barX, barY - 20, 'POWER:', {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'monospace'
    });
  }

  updatePowerBar() {
    this.powerBarFill.clear();
    const barWidth = 200;
    const barHeight = 12;
    const barX = 16;
    const barY = this.cameras.main.height - 40; // Match the position from createPowerBar
    
    const fillWidth = (this.currentPower / this.maxPower) * barWidth;
    
    // Color based on power level
    let fillColor = 0x00ff00; // Green
    if (this.currentPower < 30) {
      fillColor = 0xff0000; // Red
    } else if (this.currentPower < 60) {
      fillColor = 0xffff00; // Yellow
    }
    
    this.powerBarFill.fillStyle(fillColor);
    this.powerBarFill.fillRect(barX, barY, fillWidth, barHeight);
  }

  update() {
    // Player movement (keyboard OR mouse)
    let moving = false;
    
    // Keyboard controls
    if (this.keys.left?.isDown) {
      this.player.setVelocityX(-CONFIG.PLAYER_SPEED);
      moving = true;
    } else if (this.keys.right?.isDown) {
      this.player.setVelocityX(CONFIG.PLAYER_SPEED);
      moving = true;
    }
    
    // Mouse controls (override keyboard if mouse is active and enabled)
    if (CONFIG.MOUSE_CONTROLS && this.mouseX > 0) {
      const targetX = this.mouseX;
      const currentX = this.player.x;
      const diff = targetX - currentX;
      
      if (Math.abs(diff) > 5) { // Dead zone to prevent jittering
        if (diff > 0) {
          this.player.setVelocityX(CONFIG.PLAYER_SPEED);
        } else {
          this.player.setVelocityX(-CONFIG.PLAYER_SPEED);
        }
        moving = true;
      }
    }
    
    // Stop if not moving
    if (!moving) {
      this.player.setVelocityX(0);
    }

    // Firing (keyboard OR mouse if enabled) - but not during cutscenes
    if (!this.cutsceneActive && (Phaser.Input.Keyboard.JustDown(this.fireKey) || (CONFIG.MOUSE_CONTROLS && this.isMouseDown))) {
      this.tryFireBullet();
      if (CONFIG.MOUSE_CONTROLS) {
        this.isMouseDown = false; // Prevent rapid fire from held mouse
      }
    }

    // Move invaders (simple back and forth)
    this.moveInvaders();

    // Alien shooting logic
    this.handleAlienShooting();

    // UFO spawning and management
    this.handleUFOs();
    
    // Weapon drop system
    this.handleWeaponDrops();
    
    // Power regeneration
    this.handlePowerRegeneration();

    // Clean up bullets that go off screen
    this.bullets.children.entries.forEach((bullet) => {
      const b = bullet as Phaser.Physics.Arcade.Sprite;
      if (b.y < 0) {
        b.destroy();
      }
    });

    // Clean up alien bullets that go off screen
    this.alienBullets.children.entries.forEach((bullet) => {
      const b = bullet as Phaser.Physics.Arcade.Sprite;
      if (b.y > this.cameras.main.height) {
        b.destroy();
      }
    });

    // Clean up UFO bombs that go off screen
    this.ufoBombs.children.entries.forEach((bomb) => {
      const b = bomb as Phaser.Physics.Arcade.Sprite;
      if (b.y > this.cameras.main.height) {
        b.destroy();
      }
    });

    // Clean up UFOs that go off screen
    this.ufos.children.entries.forEach((ufo) => {
      const u = ufo as Phaser.Physics.Arcade.Sprite;
      if (u.x < -200 || u.x > this.cameras.main.width + 200) {
        u.destroy();
      }
    });

    // Check win condition
    if (this.invaders.children.size === 0 && !this.waveTransitionInProgress) {
      console.log('All invaders destroyed - triggering next wave');
      this.nextWave();
    }
    
    // Debug: Log remaining invaders every few seconds
    if (Math.floor(this.time.now / 3000) !== Math.floor((this.time.now - 16) / 3000)) {
      if (this.invaders.children.size > 0) {
        console.log(`${this.invaders.children.size} invaders remaining, UFOs: ${this.ufos.children.size}, transition: ${this.waveTransitionInProgress}`);
      }
    }

    // Debug UFO spawn
    if (Phaser.Input.Keyboard.JustDown(this.ufoKey)) {
      console.log('UFO spawn key pressed!');
      // Add visual feedback too
      this.add.text(400, 300, 'UFO SPAWNED!', {
        fontSize: '24px',
        color: '#ff0000',
        fontFamily: 'monospace'
      }).setOrigin(0.5).setDepth(1000);
      
      this.spawnUFO();
    }

    // Debug cutscene trigger
    if (Phaser.Input.Keyboard.JustDown(this.cutsceneKey)) {
      console.log('Cutscene key pressed!');
      this.showWaveCutscene();
    }

    // Debug weapon drop
    if (Phaser.Input.Keyboard.JustDown(this.weaponDropKey)) {
      console.log('Weapon drop key pressed!');
      console.log('Player position:', this.player.x, this.player.y);
      this.triggerWeaponDrop(this.player.x, this.player.y - 100);
    }

    // Debug reduce aliens to one (to test natural cutscene)
    if (Phaser.Input.Keyboard.JustDown(this.reduceAliensKey)) {
      console.log('Reducing aliens to one for cutscene testing...');
      const alienArray = this.invaders.children.entries as Phaser.Physics.Arcade.Sprite[];
      // Keep only the first alien, destroy the rest
      for (let i = 1; i < alienArray.length; i++) {
        alienArray[i].destroy();
      }
    }

    // Pause
    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.scene.pause();
      // Could add pause menu here
    }
  }

  tryFireBullet() {
    const currentTime = this.time.now;
    
    // Check firing cooldown and power
    if (currentTime - this.lastFireTime < GAME_MECHANICS.power.minFireDelay) {
      return; // Too soon since last shot
    }
    
    if (this.currentPower < GAME_MECHANICS.power.firePowerCost) {
      return; // Not enough power
    }
    
    // Fire bullet
    this.fireBullet();
    
    // Consume power and update timing
    this.currentPower -= GAME_MECHANICS.power.firePowerCost;
    this.lastFireTime = currentTime;
    this.updatePowerBar();
  }

  fireBullet() {
    const bullet = this.physics.add.sprite(this.player.x, this.player.y - 20, 'bullet');
    this.bullets.add(bullet);
    bullet.setVelocityY(-CONFIG.BULLET_SPEED);
    bullet.body.setSize(4, 10); // Set collision box
  }

  handlePowerRegeneration() {
    // Regenerate power over time (scales with wave difficulty)
    if (this.currentPower < this.maxPower) {
      const regenRate = GameMechanics.getPowerRegenRate(this.wave);
      this.currentPower += (regenRate * this.game.loop.delta) / 1000;
      this.currentPower = Math.min(this.currentPower, this.maxPower);
      this.updatePowerBar();
    }
  }

  moveInvaders() {
    const dimensions = getGameDimensions();
    const alienSpeed = GameMechanics.getAlienSpeed(this.wave);
    
    this.invaders.children.entries.forEach((invader) => {
      const inv = invader as Phaser.Physics.Arcade.Sprite;
      
      const direction = inv.getData('direction') || 1;
      inv.x += alienSpeed * direction;
      
      if (inv.x > dimensions.width - 50 || inv.x < 50) {
        inv.setData('direction', -direction);
        inv.y += GAME_MECHANICS.aliens.dropDistance;
      }
    });
  }

  hitInvader(bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody, invader: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    (bullet as Phaser.GameObjects.GameObject).destroy();
    
    // Get points from invader data
    const inv = invader as Phaser.Physics.Arcade.Sprite;
    const points = inv.getData('points') || 10;
    
    // Create explosion at invader position
    this.createExplosion(inv.x, inv.y);
    
    (invader as Phaser.GameObjects.GameObject).destroy();
    
    this.score += points;
    this.scoreText.setText(`Score: ${this.score}`);
    
    // Debug: Log remaining invader count
    console.log(`Invader destroyed! Remaining: ${this.invaders.children.size}`);
  }

  hitBarrier(bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody, barrier: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    (bullet as Phaser.GameObjects.GameObject).destroy();
    (barrier as Phaser.GameObjects.GameObject).destroy();
  }

  handleAlienShooting() {
    // Random chance for aliens to shoot (scales with wave difficulty)
    const shootingChance = GameMechanics.getAlienShootingChance(this.wave);
    if (Math.random() < shootingChance && this.invaders.children.size > 0) {
      // Pick a random invader from bottom row of each column
      const invaderArray = this.invaders.children.entries as Phaser.Physics.Arcade.Sprite[];
      const bottomInvaders = this.getBottomRowInvaders(invaderArray);
      
      if (bottomInvaders.length > 0) {
        const shooter = Phaser.Utils.Array.GetRandom(bottomInvaders);
        this.fireAlienBullet(shooter.x, shooter.y);
      }
    }
  }

  getBottomRowInvaders(invaders: Phaser.Physics.Arcade.Sprite[]): Phaser.Physics.Arcade.Sprite[] {
    // Group invaders by column (x position)
    const columns: { [key: number]: Phaser.Physics.Arcade.Sprite[] } = {};
    
    invaders.forEach(invader => {
      const col = Math.round(invader.x / 60); // Approximate column based on spacing
      if (!columns[col]) columns[col] = [];
      columns[col].push(invader);
    });
    
    // Get the bottom invader from each column
    const bottomInvaders: Phaser.Physics.Arcade.Sprite[] = [];
    Object.values(columns).forEach(columnInvaders => {
      const bottomInvader = columnInvaders.reduce((bottom, current) => 
        current.y > bottom.y ? current : bottom
      );
      bottomInvaders.push(bottomInvader);
    });
    
    return bottomInvaders;
  }

  fireAlienBullet(x: number, y: number) {
    const bullet = this.physics.add.sprite(x, y + 10, 'alien_bullet');
    bullet.setScale(1);
    bullet.setDepth(10);
    this.alienBullets.add(bullet);
    bullet.setVelocityY(CONFIG.BULLET_SPEED * 0.6);
    bullet.body.setSize(8, 24);
  }

  playerHitByBullet(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    (bullet as Phaser.GameObjects.GameObject).destroy();
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    // Flash lives indicator
    this.tweens.add({
      targets: this.livesText,
      scale: { from: 1, to: 1.5 },
      yoyo: true,
      duration: 150,
      repeat: 2,
      onStart: () => this.livesText.setTint(0xff0000),
      onComplete: () => this.livesText.clearTint()
    });
    // Screen flash
    this.cameras.main.flash(200, 255, 0, 0);
    // Create explosion at player position
    this.createExplosion(this.player.x, this.player.y);
    // Brief invincibility/flash effect
    this.player.setTint(0xff0000);
    this.time.delayedCall(200, () => {
      this.player.clearTint();
    });
    if (this.lives <= 0) {
      this.gameOver();
    }
  }

  playerHit(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, _invader: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    
    // Create explosion at player position
    this.createExplosion(this.player.x, this.player.y);
    
    if (this.lives <= 0) {
      this.gameOver();
    }
  }

  nextWave() {
    this.waveTransitionInProgress = true;
    this.wave++;
    this.waveText.setText(`Wave: ${this.wave}`);
    
    // Clear all projectiles to prevent carry-over kills
    this.clearAllProjectiles();
    
    // Chance for weapon drop on wave completion
    if (Math.random() < WEAPON_DROP_SYSTEM.drops.spawnChance) {
      const dimensions = getGameDimensions();
      const dropX = Phaser.Math.Between(100, dimensions.width - 100);
      const dropY = Phaser.Math.Between(200, 400);
      this.triggerWeaponDrop(dropX, dropY);
    }
    
    // Show wave transition cutscene
    this.showWaveCutscene();
  }

  clearAllProjectiles() {
    // Clear player bullets
    this.bullets.children.entries.forEach((bullet) => {
      bullet.destroy();
    });
    
    // Clear alien bullets
    this.alienBullets.children.entries.forEach((bullet) => {
      bullet.destroy();
    });
    
    // Clear UFO bombs
    this.ufoBombs.children.entries.forEach((bomb) => {
      bomb.destroy();
    });
  }

  showWaveCutscene() {
    // Clear any existing cutscene text first
    if (this.cutsceneWaveText) {
      this.cutsceneWaveText.destroy();
    }
    if (this.cutsceneReadyText) {
      this.cutsceneReadyText.destroy();
    }
    
    // Stop any current player movement (but keep keyboard controls active)
    this.player.setVelocityX(0);
    
    // Block firing during cutscene
    this.cutsceneActive = true;
    
    const dimensions = getGameDimensions();
    
    // Wave announcement text
    this.cutsceneWaveText = this.add.text(dimensions.width / 2, dimensions.height / 2, `WAVE ${this.wave}`, {
      fontSize: '48px',
      color: '#00ff00',
      fontFamily: 'monospace'
    }).setOrigin(0.5);
    
    this.cutsceneReadyText = this.add.text(dimensions.width / 2, dimensions.height / 2 + 60, 'GET READY!', {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5);
    
    // Flash effect
    this.tweens.add({
      targets: [this.cutsceneWaveText, this.cutsceneReadyText],
      alpha: 0.3,
      duration: 300,
      yoyo: true,
      repeat: 3
    });
    
    // Remove cutscene and start new wave after 2 seconds
    this.time.delayedCall(2000, () => {
      if (this.cutsceneWaveText) {
        this.cutsceneWaveText.destroy();
        this.cutsceneWaveText = undefined;
      }
      if (this.cutsceneReadyText) {
        this.cutsceneReadyText.destroy();
        this.cutsceneReadyText = undefined;
      }
      
      // Clear existing invaders before creating new ones
      this.invaders.children.entries.forEach((invader) => {
        invader.destroy();
      });
      
      this.createInvaders();
      
      // Reset the wave transition flags
      this.waveTransitionInProgress = false;
      this.cutsceneActive = false; // Re-enable firing
    });
  }

  gameOver() {
    console.log('Game Over! Score:', this.score);
    // Fade out gameplay
    this.cameras.main.fade(500, 0, 0, 0);
    this.time.delayedCall(500, () => {
      this.cameras.main.resetFX();
      const centerX = this.cameras.main.centerX;
      const centerY = this.cameras.main.centerY;
      const gameOverText = this.add.text(centerX, centerY, 'GAME OVER', {
        fontSize: '64px',
        color: '#ff0044',
        fontFamily: 'monospace',
        stroke: '#fff',
        strokeThickness: 6
      }).setOrigin(0.5);
      this.tweens.add({
        targets: gameOverText,
        scale: { from: 0.5, to: 1.2 },
        yoyo: true,
        duration: 800
      });
    /*  this.add.text(centerX, centerY + 80, `Score: ${this.score}`, {
        fontSize: '32px',
        color: '#fff',
        fontFamily: 'monospace',
        stroke: '#000',
        strokeThickness: 4
      }).setOrigin(0.5);*/
      // Show for 2s, then go to Results
      this.time.delayedCall(2000, () => this.scene.start('Results', { score: this.score }));
    });
  }

  createExplosion(x: number, y: number) {
    const explosion = this.add.sprite(x, y, 'explosion_1');
    this.explosions.add(explosion);
    
    // Play explosion animation
    explosion.play('explosion_anim');
    
    // Remove explosion when animation completes
    explosion.on('animationcomplete', () => {
      explosion.destroy();
    });
  }

  handleUFOs() {
    const currentTime = this.time.now;
    const ufoSpawnDelay = GameMechanics.getUFOSpawnDelay(this.wave);
    
    // Spawn UFO if enough time has passed (gets more frequent each wave)
    if (currentTime - this.lastUFOSpawn > ufoSpawnDelay) {
      this.spawnUFO();
      this.lastUFOSpawn = currentTime;
    }
  }

  spawnUFO() {
    console.log('Spawning UFO...');
    const dimensions = getGameDimensions();
    const side = Math.random() < 0.5 ? 'left' : 'right';
    const height = 50 + Math.random() * 100; // Random height between 50-150
    
    let startX, velocityX;
    if (side === 'left') {
      startX = -50; // Start just off-screen left
      velocityX = 80; // Move right at reasonable speed
    } else {
      startX = dimensions.width + 50; // Start just off-screen right  
      velocityX = -80; // Move left at reasonable speed
    }
    
    const ufo = this.physics.add.sprite(startX, height, 'ufo');
    this.ufos.add(ufo); // Add to group first
    
    ufo.setData('hasDroppedBomb', false);
    ufo.setScale(2); // Make it bigger and more visible
    ufo.setDepth(100); // Ensure it's on top
    // UFO sprite now has proper magenta body with green lights
    
    // Set velocity after adding to group and configuring sprite
    if (ufo.body) {
      ufo.body.setVelocityX(velocityX);
    } else {
      console.error('UFO has no physics body!');
    }
    
    
    // Schedule bomb drop at random point during flight
    const dropTime = 2000 + Math.random() * 3000; // 2-5 seconds after spawn
    this.time.delayedCall(dropTime, () => {
      if (ufo.active && !ufo.getData('hasDroppedBomb')) {
        this.dropUFOBomb(ufo.x, ufo.y);
        ufo.setData('hasDroppedBomb', true);
      }
    });
  }

  dropUFOBomb(x: number, y: number) {
    const bomb = this.physics.add.sprite(x, y + 20, 'ufo_bomb');
    this.ufoBombs.add(bomb); // Add to group first
    
    // Set velocity after adding to group
    if (bomb.body) {
      bomb.body.setVelocityY(150); // Slower than regular bullets
    }
    
    bomb.setScale(1.5); // Make bomb more visible
    bomb.setTint(0x00ff00); // Green tint
  }

  hitUFO(bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody, ufo: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    (bullet as Phaser.GameObjects.GameObject).destroy();
    
    const u = ufo as Phaser.Physics.Arcade.Sprite;
    
    // Big explosion for UFO
    this.createExplosion(u.x, u.y);
    
    // Bonus points!
    this.score += 500;
    this.scoreText.setText(`Score: ${this.score}`);
    
    // Chance to drop weapon
    if (Math.random() < WEAPON_DROP_SYSTEM.drops.ufoDropChance) {
      this.triggerWeaponDrop(u.x, u.y);
    }
    
    (ufo as Phaser.GameObjects.GameObject).destroy();
  }

  playerHitByBomb(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, bomb: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const b = bomb as Phaser.Physics.Arcade.Sprite;
    
    // Create shockwave explosion
    this.createShockwave(b.x, b.y);
    
    (bomb as Phaser.GameObjects.GameObject).destroy();
    
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    
    // Bigger flash effect for bomb hit
    this.player.setTint(0xff0000);
    this.time.delayedCall(300, () => {
      this.player.clearTint();
    });
    
    if (this.lives <= 0) {
      this.gameOver();
    }
  }

  bombHitBarrier(bomb: Phaser.Types.Physics.Arcade.GameObjectWithBody, _barrier: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const b = bomb as Phaser.Physics.Arcade.Sprite;
    
    // Create shockwave that destroys multiple barrier blocks
    this.createShockwave(b.x, b.y);
    this.destroyBarriersInRadius(b.x, b.y, 50);
    
    (bomb as Phaser.GameObjects.GameObject).destroy();
  }

  createShockwave(x: number, y: number) {
    const shockwave = this.add.sprite(x, y, 'shockwave_1');
    this.shockwaves.add(shockwave);
    
    // Play shockwave animation
    shockwave.play('shockwave_anim');
    
    // Remove shockwave when animation completes
    shockwave.on('animationcomplete', () => {
      shockwave.destroy();
    });
  }

  destroyBarriersInRadius(centerX: number, centerY: number, radius: number) {
    this.barriers.children.entries.forEach((barrier) => {
      const b = barrier as Phaser.Physics.Arcade.Sprite;
      const distance = Phaser.Math.Distance.Between(centerX, centerY, b.x, b.y);
      if (distance < radius) {
        b.destroy();
      }
    });
  }

  // Weapon Drop System Methods
  handleWeaponDrops() {
    // Update supply planes
    this.supplyPlanes.children.entries.forEach((plane) => {
      const p = plane as Phaser.Physics.Arcade.Sprite;
      // Clean up planes that go off screen
      if (p.x > this.cameras.main.width + 100) {
        p.destroy();
      }
    });

    // Update parachutes
    this.parachutes.children.entries.forEach((parachute) => {
      const p = parachute as Phaser.Physics.Arcade.Sprite;
      // Clean up parachutes that hit ground
      if (p.y > this.cameras.main.height) {
        p.destroy();
      }
    });

    // Update meteors
    this.meteors.children.entries.forEach((meteor) => {
      const m = meteor as Phaser.Physics.Arcade.Sprite;
      // Clean up meteors that go off screen
      if (m.y > this.cameras.main.height + 50) {
        m.destroy();
      }
    });

    // Clean up expired weapon drops (only if they've landed)
    this.weaponDrops.children.entries.forEach((drop) => {
      const d = drop as Phaser.Physics.Arcade.Sprite;
      const spawnTime = d.getData('spawnTime') || 0;
      const currentTime = this.time.now;
      const timeSinceSpawn = currentTime - spawnTime;
      
      // Only expire if the crate has landed (low velocity)
      const velocity = Math.abs(d.body?.velocity.y || 0);
      const isLanded = velocity < 10;
      
      // Debug logging for first few seconds
      if (timeSinceSpawn < 5000 && Math.floor(timeSinceSpawn / 1000) !== Math.floor((timeSinceSpawn - 16) / 1000)) {
        console.log(`Crate at ${d.x.toFixed(0)}, ${d.y.toFixed(0)} - velocity: ${velocity.toFixed(1)}, landed: ${isLanded}, age: ${(timeSinceSpawn/1000).toFixed(1)}s`);
      }
      
      if (isLanded) {
        // Flash warning when about to expire
        if (timeSinceSpawn > WEAPON_DROP_SYSTEM.drops.expireTime - WEAPON_DROP_SYSTEM.drops.flashWarningTime) {
          d.setVisible(Math.floor(currentTime / 200) % 2 === 0); // Flash every 200ms
        }
        
        // Destroy if expired
        if (timeSinceSpawn > WEAPON_DROP_SYSTEM.drops.expireTime) {
          console.log(`Weapon crate expired at ${d.x}, ${d.y} after ${(timeSinceSpawn/1000).toFixed(1)} seconds`);
          d.destroy();
        }
      }
    });
  }

  triggerWeaponDrop(x: number, y: number, forceRarity?: string) {
    console.log(`Triggering weapon drop at ${x}, ${y}`);
    
    // Determine rarity
    let rarity = forceRarity;
    if (!rarity) {
      const roll = Math.random();
      if (roll < WEAPON_DROP_SYSTEM.rarityChances.legendary) {
        rarity = 'legendary';
      } else if (roll < WEAPON_DROP_SYSTEM.rarityChances.legendary + WEAPON_DROP_SYSTEM.rarityChances.rare) {
        rarity = 'rare';
      } else if (roll < WEAPON_DROP_SYSTEM.rarityChances.legendary + WEAPON_DROP_SYSTEM.rarityChances.rare + WEAPON_DROP_SYSTEM.rarityChances.uncommon) {
        rarity = 'uncommon';
      } else {
        rarity = 'common';
      }
    }

    console.log(`Selected rarity: ${rarity}`);

    // Choose delivery method based on rarity
    if (rarity === 'rare' || rarity === 'legendary') {
      console.log('Spawning meteor drop');
      this.spawnMeteorDrop(x, y, rarity);
    } else {
      console.log('Spawning supply plane drop');
      this.spawnSupplyPlaneDrop(x, y, rarity);
    }
  }

  spawnSupplyPlaneDrop(targetX: number, _targetY: number, rarity: string) {
    console.log(`Spawning supply plane for ${rarity} weapon, target: ${targetX}`);
    
    // Spawn plane off-screen left
    const plane = this.physics.add.sprite(-60, 50, 'supply_plane');
    this.supplyPlanes.add(plane); // Add to group first
    plane.setVelocityX(WEAPON_DROP_SYSTEM.delivery.planeSpeed); // Then set velocity

    console.log(`Plane spawned at ${plane.x}, ${plane.y} with velocity ${plane.body?.velocity?.x || 'no body'}`);

    // Schedule parachute drop when plane reaches target
    const dropTime = (targetX + 60) / WEAPON_DROP_SYSTEM.delivery.planeSpeed * 1000;
    console.log(`Parachute drop scheduled in ${dropTime}ms`);
    
    this.time.delayedCall(dropTime, () => {
      if (plane.active) {
        console.log(`Dropping parachute at ${plane.x}, ${plane.y}`);
        this.dropParachute(plane.x, plane.y, rarity);
      } else {
        console.log('Plane was destroyed before parachute drop');
      }
    });
  }

  dropParachute(x: number, y: number, rarity: string) {
    console.log(`Creating parachute and crate at ${x}, ${y} for ${rarity} weapon`);
    
    // Create weapon crate with physics - much simpler approach
    const crateTexture = `weapon_crate_${rarity}`;
    const crate = this.physics.add.sprite(x, y, crateTexture);
    this.weaponDrops.add(crate);
    
    // Set up crate physics for gentle falling
    crate.body.setGravityY(100); // Add gravity to make it fall
    crate.setCollideWorldBounds(true);
    crate.setBounce(0.1);
    crate.setDrag(30); // Air resistance
    crate.setMaxVelocity(WEAPON_DROP_SYSTEM.delivery.parachuteSpeed, WEAPON_DROP_SYSTEM.delivery.parachuteSpeed);
    
    // Set crate data
    crate.setData('rarity', rarity);
    crate.setData('spawnTime', this.time.now);
    crate.setData('weaponType', this.getRandomWeaponOfRarity(rarity));
    
    // Create parachute that follows crate (visual only)
    const parachute = this.add.sprite(x, y - 20, 'parachute'); // Closer gap (was -30)
    parachute.setScale(1.2); // Make it slightly bigger and more visible
    parachute.setAlpha(0.9); // Slightly transparent
    this.parachutes.add(parachute);
    
    // Store reference to parachute on the crate for cleanup
    crate.setData('parachute', parachute);
    crate.setData('parachuteTimer', null); // Will store timer reference
    
    console.log(`Created parachute at ${x}, ${y - 20} for crate`);
    
    // Update parachute to follow crate
    const parachuteTimer = this.time.addEvent({
      delay: 50, // Update every 50ms
      callback: () => {
        if (crate.active && parachute.active) {
          parachute.x = crate.x;
          parachute.y = crate.y - 20; // Closer gap (was -35)
          
          // Only remove parachute when crate has REALLY landed (very low velocity)
          if (Math.abs(crate.body.velocity.y) < 2) {
            console.log(`Parachute removed - crate fully landed with velocity: ${crate.body.velocity.y}`);
            // Fade out parachute instead of instant destroy
            this.tweens.add({
              targets: parachute,
              alpha: 0,
              duration: 500,
              onComplete: () => {
                parachute.destroy();
                parachuteTimer.destroy();
              }
            });
          }
        } else {
          parachuteTimer.destroy();
        }
      },
      loop: true
    });
    
    // Store timer reference for cleanup
    crate.setData('parachuteTimer', parachuteTimer);

    console.log(`Created falling ${crateTexture} crate with parachute at ${x}, ${y}`);
  }

  spawnMeteorDrop(targetX: number, targetY: number, rarity: string) {
    console.log(`Spawning meteor for ${rarity} weapon, target: ${targetX}, ${targetY}`);
    
    // Spawn meteor from random top edge
    const startX = targetX + Phaser.Math.Between(-100, 100);
    const meteor = this.physics.add.sprite(startX, -50, 'meteor');
    this.meteors.add(meteor); // Add to group first
    
    // Calculate velocity to hit target area
    const angle = Phaser.Math.Angle.Between(startX, -50, targetX, targetY);
    const velocityX = Math.cos(angle) * WEAPON_DROP_SYSTEM.delivery.meteorSpeed;
    const velocityY = Math.sin(angle) * WEAPON_DROP_SYSTEM.delivery.meteorSpeed;
    meteor.setVelocity(velocityX, velocityY);
    meteor.setRotation(angle + Math.PI / 2); // Point meteor in direction of travel
    
    meteor.setData('targetX', targetX);
    meteor.setData('targetY', targetY);
    meteor.setData('rarity', rarity);

    console.log(`Meteor spawned at ${startX}, -50 with velocity ${velocityX}, ${velocityY}`);

    // Create meteor trail effect
    this.createMeteorTrail(meteor);
    
    // When meteor hits ground, create weapon drop
    const impactTime = Math.abs((targetY + 50) / velocityY) * 1000;
    this.time.delayedCall(impactTime, () => {
      if (meteor.active) {
        console.log(`Meteor impact! Creating weapon crate at ${meteor.x}, ${meteor.y}`);
        this.createMeteorImpact(meteor.x, meteor.y, rarity);
        meteor.destroy();
      }
    });
  }

  createMeteorTrail(meteor: Phaser.Physics.Arcade.Sprite) {
    // Create trailing particles
    const trailTimer = this.time.addEvent({
      delay: 50,
      callback: () => {
        if (meteor.active) {
          const trail = this.add.sprite(meteor.x, meteor.y, 'meteor_trail');
          trail.setAlpha(0.8);
          trail.setScale(Phaser.Math.FloatBetween(0.5, 1.0));
          this.meteorTrails.add(trail);
          
          // Fade out trail particle
          this.tweens.add({
            targets: trail,
            alpha: 0,
            scale: 0.2,
            duration: 500,
            onComplete: () => trail.destroy()
          });
        } else {
          trailTimer.destroy();
        }
      },
      loop: true
    });
  }

  createMeteorImpact(x: number, y: number, rarity: string) {
    // Create explosion effect at meteor impact point
    this.createExplosion(x, y);
    
    // Create weapon crate at PLAYER ground level (not impact site)
    const dimensions = getGameDimensions();
    const playerGroundY = dimensions.height - 60; // Same level as player
    const crateTexture = `weapon_crate_${rarity}`;
    const crate = this.physics.add.sprite(x, playerGroundY, crateTexture);
    this.weaponDrops.add(crate);
    crate.setData('rarity', rarity);
    crate.setData('spawnTime', this.time.now);
    crate.setData('weaponType', this.getRandomWeaponOfRarity(rarity));
    
    // Very small bounce from impact (much gentler)
    crate.setVelocity(Phaser.Math.Between(-30, 30), -20);
    crate.setBounce(0.05); // Minimal bounce
    crate.setCollideWorldBounds(true);
    crate.setDrag(150); // High drag to settle quickly
    
    console.log(`Meteor impact created ${crateTexture} crate at PLAYER LEVEL: ${x}, ${playerGroundY}`);
  }

  getRandomWeaponOfRarity(rarity: string): string {
    const weaponsByRarity = {
      common: ['burst', 'rapidFire', 'energyShield'],
      uncommon: ['spread', 'piercing', 'barrierRegen', 'reflectShield'],
      rare: ['homing', 'lightningChain', 'nuke', 'teleportStrike', 'phaseShield'],
      legendary: ['timeFreeze']
    };

    const weapons = weaponsByRarity[rarity as keyof typeof weaponsByRarity] || weaponsByRarity.common;
    return Phaser.Utils.Array.GetRandom(weapons);
  }

  collectWeaponDrop(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, weaponDrop: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    const drop = weaponDrop as Phaser.Physics.Arcade.Sprite;
    const weaponType = drop.getData('weaponType');
    const rarity = drop.getData('rarity');
    
    console.log(`🎁 WEAPON COLLECTED! ${rarity} weapon: ${weaponType} at position ${drop.x}, ${drop.y}`);
    
    // Clean up parachute if it exists
    const parachute = drop.getData('parachute');
    const parachuteTimer = drop.getData('parachuteTimer');
    
    if (parachute && parachute.active) {
      console.log('Cleaning up parachute after crate collection');
      parachute.destroy();
    }
    
    if (parachuteTimer) {
      parachuteTimer.destroy();
    }
    
    // Create power-up collection effect
    this.createPowerUpEffect(drop.x, drop.y, rarity);
    
    // Apply basic weapon effect (temporary visual feedback)
    this.applyWeaponEffect(weaponType, rarity);
    

    this.player.setAlpha(1);
    this.player.setVisible(true);
    this.player.setDepth(1000);

    drop.destroy();
  }

  applyWeaponEffect(weaponType: string, rarity: string) {
    // Show weapon collected message
    const dimensions = getGameDimensions();
    const message = this.add.text(dimensions.width / 2, dimensions.height / 2 - 100, 
      `${rarity.toUpperCase()} WEAPON!\n${weaponType.toUpperCase()}`, {
      fontSize: '24px',
      color: this.getWeaponColor(rarity),
      fontFamily: 'monospace',
      align: 'center'
    }).setOrigin(0.5);

    // GLOW EFFECT: Add a blurred circle behind the player
    const color = this.getWeaponColorHex(rarity);
    const glow = this.add.graphics();
    glow.fillStyle(color, 0.7);
    glow.fillCircle(0, 0, 32);
    glow.x = this.player.x;
    glow.y = this.player.y;
    glow.setDepth(this.player.depth - 1); // Behind player
    glow.alpha = 0.7;
    // Animate the glow to pulse and fade out
    this.tweens.add({
      targets: glow,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0,
      duration: 3000,
      onUpdate: () => {
        glow.x = this.player.x;
        glow.y = this.player.y;
      },
      onComplete: () => glow.destroy()
    });

    // Fade out message
    this.tweens.add({
      targets: message,
      alpha: 0,
      y: message.y - 50,
      duration: 2000,
      onComplete: () => message.destroy()
    });

    // Basic temporary effect based on weapon type
    switch(weaponType) {
      case 'rapidFire':
        console.log('🔥 Rapid Fire activated for 10 seconds!');
        break;
      case 'spread':
        console.log('🔀 Spread Shot activated for 8 seconds!');
        break;
      case 'energyShield':
        console.log('🛡️ Energy Shield activated!');
        break;
      default:
        console.log(`⚡ ${weaponType} weapon activated!`);
    }
  }

  getWeaponColor(rarity: string): string {
    switch(rarity) {
      case 'common': return '#00ff00';
      case 'uncommon': return '#0088ff';
      case 'rare': return '#8800ff';
      case 'legendary': return '#ffdd00';
      default: return '#ffffff';
    }
  }

  getWeaponColorHex(rarity: string): number {
    switch(rarity) {
      case 'common': return 0x00ff00;
      case 'uncommon': return 0x0088ff;
      case 'rare': return 0x8800ff;
      case 'legendary': return 0xffdd00;
      default: return 0xffffff;
    }
  }

  createPowerUpEffect(x: number, y: number, rarity: string) {
    const color = this.getWeaponColorHex(rarity);
    
    // 1. Bright flash at pickup location
    const flash = this.add.circle(x, y, 30, color, 0.8);
    this.tweens.add({
      targets: flash,
      scaleX: 3,
      scaleY: 3,
      alpha: 0,
      duration: 300,
      onComplete: () => flash.destroy()
    });

    // 2. Sparkle particles radiating outward
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const sparkle = this.add.circle(x, y, 3, color);
      
      const targetX = x + Math.cos(angle) * 60;
      const targetY = y + Math.sin(angle) * 60;
      
      this.tweens.add({
        targets: sparkle,
        x: targetX,
        y: targetY,
        alpha: 0,
        scaleX: 0.2,
        scaleY: 0.2,
        duration: 600,
        ease: 'Power2',
        onComplete: () => sparkle.destroy()
      });
    }

    // 3. Rising energy particles
    for (let i = 0; i < 5; i++) {
      this.time.delayedCall(i * 100, () => {
        const particle = this.add.circle(
          x + Phaser.Math.Between(-15, 15), 
          y, 
          Phaser.Math.Between(2, 4), 
          color
        );
        
        this.tweens.add({
          targets: particle,
          y: y - 80,
          alpha: 0,
          scaleX: 0.1,
          scaleY: 0.1,
          duration: 800,
          ease: 'Power1',
          onComplete: () => particle.destroy()
        });
      });
    }

    // 4. Pulsing ring effect
    const ring = this.add.graphics();
    ring.lineStyle(3, color, 0.8);
    ring.strokeCircle(x, y, 20);
    
    this.tweens.add({
      targets: ring,
      scaleX: 2.5,
      scaleY: 2.5,
      alpha: 0,
      duration: 500,
      ease: 'Power2',
      onComplete: () => ring.destroy()
    });

    // 5. Screen flash for legendary items (much gentler)
    if (rarity === 'legendary') {
      const screenFlash = this.add.rectangle(
        this.cameras.main.centerX, 
        this.cameras.main.centerY, 
        this.cameras.main.width, 
        this.cameras.main.height, 
        color, 
        0.1  // Much lighter flash (was 0.3)
      );
      screenFlash.setScrollFactor(0); // Stay fixed to camera
      screenFlash.setDepth(-1); // Always behind player
      
      this.tweens.add({
        targets: screenFlash,
        alpha: 0,
        duration: 100,  // Much faster (was 200)
        onComplete: () => screenFlash.destroy()
      });
      // Debug: forcibly reset player visibility/alpha after flash
      this.time.delayedCall(120, () => {
        this.player.setAlpha(1);
        this.player.setVisible(true);
        console.log('DEBUG: Player forcibly reset to visible/alpha=1 after legendary flash. Current alpha:', this.player.alpha, 'visible:', this.player.visible);
      });
    }

    console.log(`✨ Created power-up effect for ${rarity} weapon at ${x}, ${y}`);
  }
}
