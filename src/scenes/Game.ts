import Phaser from 'phaser';
import { CONFIG } from '../config';
import { getGameDimensions, getPlayerPosition, getInvaderFormation, getUIPositions } from '../orientation';

export class GameScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private invaders!: Phaser.Physics.Arcade.Group;
  private bullets!: Phaser.Physics.Arcade.Group;
  private alienBullets!: Phaser.Physics.Arcade.Group;
  private barriers!: Phaser.Physics.Arcade.Group;
  private explosions!: Phaser.GameObjects.Group;
  private keys!: Phaser.Types.Input.Keyboard.CursorKeys;
  private fireKey!: Phaser.Input.Keyboard.Key;
  private pauseKey!: Phaser.Input.Keyboard.Key;
  
  // Mouse controls
  private mouseX = 0;
  private isMouseDown = false;

  private score = 0;
  private lives = CONFIG.LIVES;
  private wave = 1;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private waveText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'Game' });
  }

  create() {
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

    // Create invader formation and barriers
    this.createInvaders();
    this.createBarriers();

    // Setup input
    this.keys = this.input.keyboard!.createCursorKeys();
    this.fireKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.pauseKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.P);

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
        const y = formation.startY + (row * 40);
        
        // Classic Space Invaders formation - different sprites per row
        let invaderType = 'invader_green_1';  // Default
        let animKey = 'invader_green_anim';
        let points = 10;
        
        if (row === 0) {
          invaderType = 'invader_green_1';  // Top row - green (30 points)
          animKey = 'invader_green_anim';
          points = 30;
        } else if (row <= 2) {
          invaderType = 'invader_blue_1';   // Middle rows - blue (20 points)  
          animKey = 'invader_blue_anim';
          points = 20;
        } else {
          invaderType = 'invader_purple_1'; // Bottom rows - purple (10 points)
          animKey = 'invader_purple_anim';
          points = 10;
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

    // Firing (keyboard OR mouse if enabled)
    if (Phaser.Input.Keyboard.JustDown(this.fireKey) || (CONFIG.MOUSE_CONTROLS && this.isMouseDown)) {
      this.fireBullet();
      if (CONFIG.MOUSE_CONTROLS) {
        this.isMouseDown = false; // Prevent rapid fire from held mouse
      }
    }

    // Move invaders (simple back and forth)
    this.moveInvaders();

    // Alien shooting logic
    this.handleAlienShooting();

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

    // Check win condition
    if (this.invaders.children.size === 0) {
      this.nextWave();
    }

    // Pause
    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.scene.pause();
      // Could add pause menu here
    }
  }

  fireBullet() {
    const bullet = this.physics.add.sprite(this.player.x, this.player.y - 20, 'bullet');
    this.bullets.add(bullet);
    bullet.setVelocityY(-CONFIG.BULLET_SPEED);
    bullet.body.setSize(4, 10); // Set collision box
  }

  moveInvaders() {
    const dimensions = getGameDimensions();
    // Simple horizontal movement - will improve this later
    this.invaders.children.entries.forEach((invader) => {
      const inv = invader as Phaser.Physics.Arcade.Sprite;
      
      const direction = inv.getData('direction') || 1;
      inv.x += CONFIG.INVADER_SPEED * 0.01 * direction;
      
      if (inv.x > dimensions.width - 50 || inv.x < 50) {
        inv.setData('direction', -direction);
        inv.y += 20;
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
  }

  hitBarrier(bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody, barrier: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    (bullet as Phaser.GameObjects.GameObject).destroy();
    (barrier as Phaser.GameObjects.GameObject).destroy();
  }

  handleAlienShooting() {
    // Random chance for aliens to shoot (roughly every 2-3 seconds)
    if (Math.random() < 0.005 && this.invaders.children.size > 0) {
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
    const bullet = this.physics.add.sprite(x, y + 10, 'bullet');
    bullet.setTint(0xff0000); // Red alien bullets
    this.alienBullets.add(bullet);
    bullet.setVelocityY(CONFIG.BULLET_SPEED * 0.6); // Slower than player bullets
    bullet.body.setSize(2, 8);
  }

  playerHitByBullet(_player: Phaser.Types.Physics.Arcade.GameObjectWithBody, bullet: Phaser.Types.Physics.Arcade.GameObjectWithBody) {
    (bullet as Phaser.GameObjects.GameObject).destroy();
    this.lives--;
    this.livesText.setText(`Lives: ${this.lives}`);
    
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
    this.wave++;
    this.waveText.setText(`Wave: ${this.wave}`);
    this.createInvaders();
  }

  gameOver() {
    console.log('Game Over! Score:', this.score);
    this.scene.start('Menu');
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
}
