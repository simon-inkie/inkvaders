import Phaser from 'phaser';
import { getGameDimensions } from '../orientation';
import { PlayerDataManager, PlayerData } from './PlayerData';

export interface LeaderboardEntry {
  name: string;
  email: string;
  score: number;
  date: string;
  isLocal?: boolean;
}

export class LeaderboardScene extends Phaser.Scene {
  private leaderboardData: LeaderboardEntry[] = [];
  private showingLocal = true;
  private toggleButton?: Phaser.GameObjects.Text;
  private playAgainButton?: Phaser.GameObjects.Text;
  private mainMenuButton?: Phaser.GameObjects.Text;
  private titleText?: Phaser.GameObjects.Text;
  private entriesContainer?: Phaser.GameObjects.Container;

  constructor() {
    super({ key: 'Leaderboard' });
  }

  init(data?: { fromGameOver?: boolean }) {
    console.log('Leaderboard scene initialized with data:', data);
  }

  create() {
    const dimensions = getGameDimensions();
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;

    // Create background with stars
    this.add.rectangle(centerX, centerY, dimensions.width, dimensions.height, 0x000022);
    this.createStarField(dimensions);

    // Title
    this.titleText = this.add.text(centerX, 80, 'SPACE INK-VADERS', {
      fontSize: '42px',
      color: '#00ff00',
      fontFamily: 'monospace',
      stroke: '#003300',
      strokeThickness: 3
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(centerX, 130, 'LEADERBOARD', {
      fontSize: '28px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    // Toggle button (Local vs Global)
    this.toggleButton = this.add.text(centerX, 170, 'LOCAL SCORES', {
      fontSize: '16px',
      color: '#ffff00',
      fontFamily: 'monospace',
      backgroundColor: '#333333',
      padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.toggleButton.on('pointerdown', () => this.toggleLeaderboard());
    this.toggleButton.on('pointerover', () => this.toggleButton?.setTint(0xcccccc));
    this.toggleButton.on('pointerout', () => this.toggleButton?.clearTint());

    // Create entries container
    this.entriesContainer = this.add.container(centerX, 250);

    // Load and display leaderboard
    this.loadLeaderboard();

    // Navigation buttons
    this.createNavigationButtons(dimensions);

    console.log('Leaderboard scene created');
  }

  createStarField(dimensions: { width: number; height: number }) {
    // Create some background stars for atmosphere
    for (let i = 0; i < 50; i++) {
      const x = Math.random() * dimensions.width;
      const y = Math.random() * dimensions.height;
      const star = this.add.circle(x, y, Math.random() * 2 + 1, 0xffffff, Math.random() * 0.8 + 0.2);
      
      // Twinkling effect
      this.tweens.add({
        targets: star,
        alpha: Math.random() * 0.5 + 0.3,
        duration: Math.random() * 2000 + 1000,
        yoyo: true,
        repeat: -1
      });
    }
  }

  async loadLeaderboard() {
    if (this.showingLocal) {
      this.loadLocalLeaderboard();
    } else {
      await this.loadGlobalLeaderboard();
    }
    this.displayLeaderboard();
  }

  loadLocalLeaderboard() {
    const playerData = PlayerDataManager.getPlayerData();
    this.leaderboardData = [];

    if (playerData && playerData.scores.length > 0) {
      // Convert player scores to leaderboard entries
      playerData.scores.forEach((score, index) => {
        this.leaderboardData.push({
          name: playerData.name,
          email: playerData.email,
          score: score,
          date: playerData.lastPlayed,
          isLocal: true
        });
      });
    }

    // Add some mock local entries if empty
    if (this.leaderboardData.length === 0) {
      this.leaderboardData = [
        { name: 'No scores yet!', email: '', score: 0, date: '', isLocal: true },
        { name: 'Play to set your', email: '', score: 0, date: '', isLocal: true },
        { name: 'first high score', email: '', score: 0, date: '', isLocal: true }
      ];
    }

    console.log('Local leaderboard loaded:', this.leaderboardData);
  }

  async loadGlobalLeaderboard() {
    console.log('Loading global leaderboard (mocked)...');
    
    try {
      // Mock API call with simulated delay
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Mock global leaderboard data
      this.leaderboardData = [
        { name: 'InkieHero', email: 'hero@inkie.com', score: 15420, date: '2024-01-15' },
        { name: 'SpaceAce', email: 'ace@space.com', score: 12350, date: '2024-01-14' },
        { name: 'AlienSlayer', email: 'slayer@aliens.com', score: 11200, date: '2024-01-13' },
        { name: 'CosmicWarrior', email: 'warrior@cosmic.com', score: 9800, date: '2024-01-12' },
        { name: 'StarFighter', email: 'fighter@stars.com', score: 8900, date: '2024-01-11' },
        { name: 'GalacticGuard', email: 'guard@galaxy.com', score: 7650, date: '2024-01-10' },
        { name: 'NebulaKnight', email: 'knight@nebula.com', score: 6420, date: '2024-01-09' },
        { name: 'VoidVoyager', email: 'voyager@void.com', score: 5100, date: '2024-01-08' },
        { name: 'PlasmaPilot', email: 'pilot@plasma.com', score: 4200, date: '2024-01-07' },
        { name: 'QuasarQueen', email: 'queen@quasar.com', score: 3350, date: '2024-01-06' }
      ];

      // Insert current player if they have a score
      const playerData = PlayerDataManager.getPlayerData();
      if (playerData && playerData.scores.length > 0 && playerData.email) {
        const playerEntry: LeaderboardEntry = {
          name: playerData.name,
          email: playerData.email,
          score: playerData.scores[0], // Best score
          date: playerData.lastPlayed,
          isLocal: false
        };

        // Insert in correct position
        this.leaderboardData.push(playerEntry);
        this.leaderboardData.sort((a, b) => b.score - a.score);
        this.leaderboardData = this.leaderboardData.slice(0, 10); // Top 10 only
      }

      console.log('Global leaderboard loaded (mocked):', this.leaderboardData);
      
      // In real implementation:
      // const response = await fetch('/api/leaderboard');
      // this.leaderboardData = await response.json();
      
    } catch (error) {
      console.error('Failed to load global leaderboard:', error);
      this.leaderboardData = [
        { name: 'Failed to load', email: '', score: 0, date: '', isLocal: false },
        { name: 'global leaderboard', email: '', score: 0, date: '', isLocal: false },
        { name: 'Check connection', email: '', score: 0, date: '', isLocal: false }
      ];
    }
  }

  displayLeaderboard() {
    // Clear existing entries
    if (this.entriesContainer) {
      this.entriesContainer.removeAll(true);
    }

    const maxEntries = Math.min(10, this.leaderboardData.length);
    const startY = -20;
    const lineHeight = 40;

    // Header
    const header = this.add.text(0, startY - 20, 'RANK  NAME                    SCORE', {
      fontSize: '16px',
      color: '#888888',
      fontFamily: 'monospace'
    }).setOrigin(0.5, 0);
    this.entriesContainer?.add(header);

    // Entries
    for (let i = 0; i < maxEntries; i++) {
      const entry = this.leaderboardData[i];
      const y = startY + (i * lineHeight);
      
      let rankColor = '#ffffff';
      let nameColor = '#ffffff';
      let scoreColor = '#ffffff';
      
      // Special colors for top 3
      if (i === 0) {
        rankColor = '#ffdd00'; // Gold
        nameColor = '#ffdd00';
        scoreColor = '#ffdd00';
      } else if (i === 1) {
        rankColor = '#cccccc'; // Silver
        nameColor = '#cccccc';
        scoreColor = '#cccccc';
      } else if (i === 2) {
        rankColor = '#cd7f32'; // Bronze
        nameColor = '#cd7f32';
        scoreColor = '#cd7f32';
      }

      // Highlight current player
      if (entry.isLocal === false) {
        const playerData = PlayerDataManager.getPlayerData();
        if (playerData && entry.email === playerData.email) {
          rankColor = '#00ff00';
          nameColor = '#00ff00';
          scoreColor = '#00ff00';
        }
      }

      // Rank
      const rank = this.add.text(-160, y, `${(i + 1).toString().padStart(2, ' ')}.`, {
        fontSize: '18px',
        color: rankColor,
        fontFamily: 'monospace'
      }).setOrigin(0, 0);

      // Name (truncated if too long)
      const displayName = entry.name.length > 15 ? entry.name.substring(0, 15) + '...' : entry.name;
      const name = this.add.text(-100, y, displayName.padEnd(18, ' '), {
        fontSize: '18px',
        color: nameColor,
        fontFamily: 'monospace'
      }).setOrigin(0, 0);

      // Score
      const score = this.add.text(90, y, entry.score.toLocaleString().padStart(8, ' '), {
        fontSize: '18px',
        color: scoreColor,
        fontFamily: 'monospace'
      }).setOrigin(0, 0);

      this.entriesContainer?.add([rank, name, score]);
    }

    // Empty state
    if (this.leaderboardData.length === 0) {
      const emptyText = this.add.text(0, startY + 100, 'No scores to display', {
        fontSize: '20px',
        color: '#666666',
        fontFamily: 'monospace'
      }).setOrigin(0.5);
      this.entriesContainer?.add(emptyText);
    }
  }

  toggleLeaderboard() {
    this.showingLocal = !this.showingLocal;
    
    if (this.toggleButton) {
      this.toggleButton.setText(this.showingLocal ? 'LOCAL SCORES' : 'GLOBAL SCORES');
      
      // Flash effect
      this.tweens.add({
        targets: this.toggleButton,
        scaleX: 1.1,
        scaleY: 1.1,
        duration: 100,
        yoyo: true
      });
    }

    this.loadLeaderboard();
  }

  createNavigationButtons(dimensions: { width: number; height: number }) {
    const buttonY = dimensions.height - 80;
    const centerX = dimensions.width / 2;

    // Play Again button
    this.playAgainButton = this.add.text(centerX - 100, buttonY, 'PLAY AGAIN', {
      fontSize: '20px',
      color: '#00ff00',
      fontFamily: 'monospace',
      backgroundColor: '#003300',
      padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.playAgainButton.on('pointerdown', () => this.playAgain());
    this.playAgainButton.on('pointerover', () => this.playAgainButton?.setTint(0xcccccc));
    this.playAgainButton.on('pointerout', () => this.playAgainButton?.clearTint());

    // Main Menu button
    this.mainMenuButton = this.add.text(centerX + 100, buttonY, 'MAIN MENU', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace',
      backgroundColor: '#333333',
      padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.mainMenuButton.on('pointerdown', () => this.goToMenu());
    this.mainMenuButton.on('pointerover', () => this.mainMenuButton?.setTint(0xcccccc));
    this.mainMenuButton.on('pointerout', () => this.mainMenuButton?.clearTint());

    // Instructions
    this.add.text(centerX, dimensions.height - 30, 
      'ENTER=Play Again | L=Toggle Scores | M=Menu', {
      fontSize: '12px',
      color: '#666666',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    // Keyboard controls
    const enterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    const lKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.L);
    const mKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.M);

    enterKey.on('down', () => this.playAgain());
    lKey.on('down', () => this.toggleLeaderboard());
    mKey.on('down', () => this.goToMenu());
  }

  playAgain() {
    // Check if player needs to register
    if (!PlayerDataManager.hasPlayerData()) {
      this.scene.start('PlayerData');
    } else {
      this.scene.start('Game');
    }
  }

  goToMenu() {
    this.scene.start('Menu');
  }
}
