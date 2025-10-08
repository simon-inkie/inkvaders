import Phaser from 'phaser';
import { getGameDimensions } from '../orientation';
import { PlayerDataManager, LeaderboardFetchResult } from './PlayerData';
import { LeaderboardEntry as APILeaderboardEntry } from '../api/LeaderboardAPI';
import { GameScene } from './Game';
import { getAudioManager } from '../audio/AudioManager';

export interface LeaderboardEntry {
  name: string;
  email?: string;
  score: number;
  date: string;
  isLocal?: boolean;
}

export class LeaderboardScene extends Phaser.Scene {
  private leaderboardData: LeaderboardEntry[] = [];
  private showingToday = true; // Changed from showingLocal to showingToday
  private statusText?: Phaser.GameObjects.Text; // Changed from toggleButton
  private playAgainButton?: Phaser.GameObjects.Text;
  private mainMenuButton?: Phaser.GameObjects.Text;
  private entriesContainer?: Phaser.GameObjects.Container;
  private autoSwitchTimer?: Phaser.Time.TimerEvent;
  private leaderboardCache?: { fetchedAt: number; result: LeaderboardFetchResult };
  private usingLocalFallback = false;

  // Player input form elements
  private nameInput?: HTMLInputElement;
  private emailInput?: HTMLInputElement;
  private termsCheckbox?: HTMLInputElement;
  private marketingCheckbox?: HTMLInputElement;
  private submitButton?: HTMLButtonElement;
  private formContainer?: HTMLDivElement;
  private formOverlay?: Phaser.GameObjects.Rectangle;
  private showingForm = false;
  private errorText?: Phaser.GameObjects.Text;

  private static readonly LEADERBOARD_CACHE_TTL_MS = 30_000;
  private static readonly LEADERBOARD_API_LIMIT = 50;

  constructor() {
    super({ key: 'Leaderboard' });
  }

  init(data?: { fromGameOver?: boolean }) {
    console.log('Leaderboard scene initialized with data:', data);
 
    // Auto-show registration modal if coming from game over
    if (data?.fromGameOver) {
      console.log('Coming from game over, will show registration modal');
      this.scene.stop('Game');
      //this.scene.remove('Game');
      // Delay showing the form to let the scene load first
      this.time.delayedCall(1000, () => {
        console.log('Showing player form after delay');
        this.showPlayerForm();
      });
    }
  }

  create() {
    const dimensions = getGameDimensions();
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;

    // Create background with stars
    this.add.rectangle(centerX, centerY, dimensions.width, dimensions.height, 0x000022);
    this.createStarField(dimensions);

    // Add Inkie logo at top center
    const logo = this.add.image(centerX, 40, 'inkie-logo');
    logo.setScale(0.4);
    logo.setDepth(1000);
    logo.setInteractive({ useHandCursor: true });

    // Logo hover effects and click handler
    logo.on('pointerover', () => logo.setScale(0.45));
    logo.on('pointerout', () => logo.setScale(0.4));
    logo.on('pointerdown', () => {
      window.open('https://inkie.ink/sign-up', '_blank');
    });

    // Title
    this.add.text(centerX, 110, 'SPACE INK-VADERS', {
      fontSize: '42px',
      color: '#00ff00',
      fontFamily: 'monospace',
      stroke: '#003300',
      strokeThickness: 3
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(centerX, 160, 'LEADERBOARD', {
      fontSize: '28px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    // Status text (Today vs All Time) - no longer interactive
    this.statusText = this.add.text(centerX, 200, 'TODAY\'S SCORES', {
      fontSize: '16px',
      color: '#ffff00',
      fontFamily: 'monospace',
      backgroundColor: '#333333',
      padding: { x: 12, y: 6 }
    }).setOrigin(0.5);

    // Create entries container
    this.entriesContainer = this.add.container(centerX, 270);

    // Load and display leaderboard
    void this.loadLeaderboard();

    // Start auto-switching between Today and All Time every 4 seconds
    this.startAutoSwitch();

    // Navigation buttons
    this.createNavigationButtons(dimensions);

    // Add player registration section
    this.createPlayerRegistrationSection(dimensions);

    // Start background music
    const audioManager = getAudioManager();
    if (audioManager) {
      audioManager.playWaveMusic(1, 0.5);
    }
    this.input.keyboard!.enabled = false;
    this.input.keyboard!.enableGlobalCapture();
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

  async loadLeaderboard(forceRefresh = false) {
    try {
      //await this.loadTodayScores(forceRefresh);
      //await this.loadAllTimeScores(forceRefresh);
      if (this.showingToday) {
        await this.loadTodayScores(forceRefresh);
      } else {
        await this.loadAllTimeScores(forceRefresh);
      }
    } catch (error) {
      console.error('[LeaderboardScene] Failed to load leaderboard data:', error);
      this.leaderboardData = this.buildEmptyMessage('Unable to load leaderboard');
      this.usingLocalFallback = true;
      this.leaderboardCache = undefined;
    }

    this.displayLeaderboard();
  }

  async loadTodayScores(forceRefresh = false) {
    console.log('[LeaderboardScene] Loading today\'s scores...');

    const result = await this.getLeaderboardData(forceRefresh);
    const todayIso = new Date().toISOString().split('T')[0];

    this.leaderboardData = this.transformApiScores(result.data.scores, result.source === 'local')
      .filter((entry) => entry.date && entry.date.startsWith(todayIso));

    // Always append local scores to include recently submitted scores
    this.appendLocalPlayerScores(true);

    this.leaderboardData.sort((a, b) => b.score - a.score);

    if (this.leaderboardData.length === 0) {
      this.leaderboardData = this.buildEmptyMessage('No scores today yet!');
    }

    this.usingLocalFallback = result.source === 'local';
    console.log(`[LeaderboardScene] Today's scores loaded from ${result.source}; entries: ${this.leaderboardData.length}`);
  }

  async loadAllTimeScores(forceRefresh = false) {
    console.log('[LeaderboardScene] Loading all-time scores...');

    const result = await this.getLeaderboardData(forceRefresh);
    this.leaderboardData = this.transformApiScores(result.data.scores, result.source === 'local');

    // Always append local scores to include recently submitted scores
    this.appendLocalPlayerScores(false);

    this.leaderboardData.sort((a, b) => b.score - a.score);

    if (this.leaderboardData.length === 0) {
      this.leaderboardData = this.buildEmptyMessage('No scores yet!');
    }

    this.usingLocalFallback = result.source === 'local';
    console.log(`[LeaderboardScene] All-time scores loaded from ${result.source}; entries: ${this.leaderboardData.length}`);
  }

  private async getLeaderboardData(forceRefresh = false): Promise<LeaderboardFetchResult> {
    const now = Date.now();

    if (!forceRefresh && this.leaderboardCache && now - this.leaderboardCache.fetchedAt < LeaderboardScene.LEADERBOARD_CACHE_TTL_MS) {
      return this.leaderboardCache.result;
    }

    const result = await PlayerDataManager.fetchLeaderboard(LeaderboardScene.LEADERBOARD_API_LIMIT);
    if (result.source === 'api') {
      this.leaderboardCache = { fetchedAt: now, result };
    } else {
      this.leaderboardCache = undefined;
    }
    return result;
  }

  private transformApiScores(scores: APILeaderboardEntry[], isLocalFallback: boolean): LeaderboardEntry[] {
    return scores.map((score) => ({
      name: score.player_name,
      email: undefined,
      score: score.score,
      date: score.created_at ?? '',
      isLocal: isLocalFallback
    }));
  }

  private appendLocalPlayerScores(todayOnly: boolean) {
    const playerData = PlayerDataManager.getPlayerData();
    console.log('appendLocalPlayerScores called, playerData:', playerData);
    if (!playerData || playerData.scores.length === 0) {
      console.log('No player data or scores found');
      return;
    }

    const todayIso = new Date().toISOString().split('T')[0];
    const lastPlayedIso = playerData.lastPlayed ? playerData.lastPlayed.split('T')[0] : undefined;

    if (todayOnly && (!lastPlayedIso || lastPlayedIso !== todayIso)) {
      return;
    }

    // Create existing keys using a more robust format - normalize dates to just the date part
    const existingKeys = new Set(this.leaderboardData.map((entry) => {
      const entryDate = entry.date ? entry.date.split('T')[0] : '';
      return `${entry.name}|${entry.score}|${entryDate}`;
    }));

    playerData.scores.forEach((score) => {
      // Use the same normalized date format for the key
      const scoreDate = playerData.lastPlayed ? playerData.lastPlayed.split('T')[0] : '';
      const key = `${playerData.name}|${score}|${scoreDate}`;

      if (existingKeys.has(key)) {
        console.log(`Skipping duplicate score: ${key}`);
        return;
      }

      console.log(`Adding local score: ${key}`);
      this.leaderboardData.push({
        name: playerData.name,
        email: playerData.email,
        score,
        date: playerData.lastPlayed || new Date().toISOString(),
        isLocal: true
      });
    });
  }

  private buildEmptyMessage(primaryLine: string, secondaryLines?: string[]): LeaderboardEntry[] {
    const lines = [
      primaryLine,
      ...(secondaryLines
        ?? (this.showingToday
          ? [
              'Play a game to appear',
              "on today's leaderboard"
            ]
          : [
              'Play to set your',
              'first high score'
            ]))
    ];

    return lines.map((line) => ({
      name: line,
      email: '',
      score: 0,
      date: '',
      isLocal: true
    }));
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

    const playerData = PlayerDataManager.getPlayerData();

    // Entries
    for (let i = 0; i < maxEntries; i++) {
      const entry = this.leaderboardData[i];
      const y = startY + (i * lineHeight);
      
      let rankColor = '#ffffff';
      let nameColor = '#ffffff';
      let scoreColor = '#ffffff';
      
      // Highlight current player or locally-sourced entries (but not top 3)
      if (
        i > 2 && (
          entry.isLocal
          || (playerData && entry.email && playerData.email && entry.email === playerData.email)
        )
      ) {
        rankColor = '#00ff00';
        nameColor = '#00ff00';
        scoreColor = '#00ff00';
      }

      // Special colors for top 3 (override player highlighting)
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
      const score = this.add.text(75, y, entry.score.toLocaleString().padStart(8, ' '), {
        fontSize: '18px',
        color: scoreColor,
        fontFamily: 'monospace',
        align: 'right'
      }).setOrigin(0, 0);

      this.entriesContainer?.add([rank, name, score]);
    }

    if (this.usingLocalFallback) {
      const noticeY = startY + (Math.max(maxEntries, 1) + 1) * lineHeight;
      const notice = this.add.text(0, noticeY, 'Offline mode · showing local scores', {
        fontSize: '14px',
        color: '#888888',
        fontFamily: 'monospace'
      }).setOrigin(0.5, 0);
      this.entriesContainer?.add(notice);
    }

    // Empty state fallback if we truly have nothing to show
    if (maxEntries === 0) {
      const emptyText = this.add.text(0, startY + 60, 'No scores to display', {
        fontSize: '20px',
        color: '#666666',
        fontFamily: 'monospace'
      }).setOrigin(0.5);
      this.entriesContainer?.add(emptyText);
    }
  }

  startAutoSwitch() {
    // Auto-switch between Today and All Time every 4 seconds
    this.autoSwitchTimer = this.time.addEvent({
      delay: 4000, // 4 seconds
      callback: () => {
        this.showingToday = !this.showingToday;
        
        if (this.statusText) {
          this.statusText.setText(this.showingToday ? 'TODAY\'S SCORES' : 'ALL-TIME SCORES');
          
          // Flash effect when switching
          this.tweens.add({
            targets: this.statusText,
            scaleX: 1.1,
            scaleY: 1.1,
            duration: 200,
            yoyo: true
          });
        }

        void this.loadLeaderboard();
      },
      loop: true
    });
  }

  toggleLeaderboard() {
    // Manual toggle (still accessible via 'L' key)
    this.showingToday = !this.showingToday;
    
    if (this.statusText) {
      this.statusText.setText(this.showingToday ? 'TODAY\'S SCORES' : 'ALL-TIME SCORES');
      
      // Flash effect
      this.tweens.add({
        targets: this.statusText,
        scaleX: 1.1,
        scaleY: 1.1,
        duration: 100,
        yoyo: true
      });
    }

    // Reset the auto-switch timer
    if (this.autoSwitchTimer) {
      this.autoSwitchTimer.destroy();
    }
    this.startAutoSwitch();

    void this.loadLeaderboard();
  }

  createNavigationButtons(dimensions: { width: number; height: number }) {
    const buttonY = dimensions.height - 120;
    const centerX = dimensions.width / 2;

    // Play Again button
   /* this.playAgainButton = this.add.text(centerX - 100, buttonY, 'PLAY AGAIN', {
      fontSize: '20px',
      color: '#00ff00',
      fontFamily: 'monospace',
      backgroundColor: '#003300',
      padding: { x: 16, y: 8 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.playAgainButton.on('pointerdown', () => this.playAgain());
    this.playAgainButton.on('pointerover', () => this.playAgainButton?.setTint(0xcccccc));
    this.playAgainButton.on('pointerout', () => this.playAgainButton?.clearTint());
*/
    // Inkie website link button
    const websiteLink = this.add.text(centerX, buttonY + 95, 'www.inkie.ink', {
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

    // Main Menu button
    this.mainMenuButton = this.add.text(centerX, buttonY + 35, 'MAIN MENU', {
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
    /*this.add.text(centerX, dimensions.height - 30,
      'ENTER=Play Again | L=Manual Toggle | M=Menu | Auto-switches every 4s', {
      fontSize: '12px',
      color: '#666666',
      fontFamily: 'monospace'
    }).setOrigin(0.5);*/

    // Keyboard controls
 /*   const enterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    const lKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    const mKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);

    enterKey.on('down', () => this.playAgain());
    lKey.on('down', () => this.toggleLeaderboard());
    mKey.on('down', () => this.goToMenu());*/
  }

  playAgain() {
    // Check if player needs to register
    if (!PlayerDataManager.hasPlayerData()) {
      this.showPlayerForm();
    } else {
      // Force complete restart of Game scene to ensure wave 1 start
      this.scene.stop('Game');
      this.scene.remove('Game');
      this.scene.add('Game', GameScene, false);
      this.scene.start('Game');
    }
  }

  goToMenu() {
    this.scene.start('Menu');
  }

  createPlayerRegistrationSection(dimensions: { width: number; height: number }) {
    const centerX = dimensions.width / 2;
    const formY = dimensions.height - 560;

    // Add "Join Leaderboard" text
    this.add.text(centerX, formY - 30, 'Want to join the leaderboard?', {
      fontSize: '16px',
      color: '#cccccc',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    // Add "Register" button
    const registerButton = this.add.text(centerX, formY, 'REGISTER TO COMPETE', {
      fontSize: '16px',
      color: '#ffff00',
      fontFamily: 'monospace',
      backgroundColor: '#444444',
      padding: { x: 12, y: 6 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    registerButton.on('pointerdown', () => this.showPlayerForm());
    registerButton.on('pointerover', () => registerButton.setTint(0xcccccc));
    registerButton.on('pointerout', () => registerButton.clearTint());
  }

  showPlayerForm() {
    if (this.showingForm) return;

    this.showingForm = true;

    // Focus the first input to ensure DOM events go to the form
    this.time.delayedCall(100, () => {
      if (this.nameInput) {
        this.nameInput.focus();
      }
    });
    const dimensions = getGameDimensions();
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;

    // Pause auto-switching while form is shown
    if (this.autoSwitchTimer) {
      this.autoSwitchTimer.paused = true;
    }

    // Create semi-transparent overlay
    this.formOverlay = this.add.rectangle(centerX, centerY, dimensions.width, dimensions.height, 0x000000, 0.8);
    this.formOverlay.setInteractive();

    // Create form container
    this.formContainer = document.createElement('div');
    this.formContainer.style.position = 'absolute';
    this.formContainer.style.left = '50%';
    this.formContainer.style.top = '50%';
    this.formContainer.style.transform = 'translate(-50%, -50%)';
    this.formContainer.style.backgroundColor = '#222222';
    this.formContainer.style.border = '2px solid #666666';
    this.formContainer.style.borderRadius = '8px';
    this.formContainer.style.padding = '20px';
    this.formContainer.style.fontFamily = 'monospace';
    this.formContainer.style.color = '#ffffff';
    this.formContainer.style.zIndex = '9999';
    this.formContainer.style.minWidth = '400px';

    // Get player's temporary score from the just-completed game
    const recentScore = PlayerDataManager.getTemporaryScore();

    // Form title
    const title = document.createElement('h2');
    title.textContent = 'Join the Leaderboard';
    title.style.margin = '0 0 10px 0';
    title.style.color = '#00ff00';
    title.style.textAlign = 'center';
    this.formContainer.appendChild(title);

    // Show score if available
    if (recentScore > 0) {
      const scoreDisplay = document.createElement('div');
      scoreDisplay.textContent = `Your Score: ${recentScore.toLocaleString()}`;
      scoreDisplay.style.fontSize = '24px';
      scoreDisplay.style.color = '#ffff00';
      scoreDisplay.style.textAlign = 'center';
      scoreDisplay.style.marginBottom = '10px';
      scoreDisplay.style.fontWeight = 'bold';
      this.formContainer.appendChild(scoreDisplay);
    }

    // Encouraging subtitle
    const subtitle = document.createElement('div');
    subtitle.textContent = recentScore > 0
      ? 'Great job! Enter your name to compete with other players!'
      : 'Enter your name to track your scores and compete!';
    subtitle.style.fontSize = '16px';
    subtitle.style.color = '#cccccc';
    subtitle.style.textAlign = 'center';
    subtitle.style.marginBottom = '20px';
    subtitle.style.lineHeight = '1.4';
    this.formContainer.appendChild(subtitle);

    // Competition info
    const competitionInfo = document.createElement('div');
    competitionInfo.style.backgroundColor = '#333333';
    competitionInfo.style.border = '1px solid #ff6b35';
    competitionInfo.style.borderRadius = '6px';
    competitionInfo.style.padding = '15px';
    competitionInfo.style.marginBottom = '20px';
    competitionInfo.style.textAlign = 'center';

    const compTitle = document.createElement('div');
    compTitle.textContent = '🎯 OCTOBER COMPETITION 🎯';
    compTitle.style.fontSize = '16px';
    compTitle.style.fontWeight = 'bold';
    compTitle.style.color = '#ff6b35';
    compTitle.style.marginBottom = '8px';
    competitionInfo.appendChild(compTitle);

    const compPrize = document.createElement('div');
    compPrize.textContent = 'Highest score this month wins a custom level designed for them!';
    compPrize.style.fontSize = '14px';
    compPrize.style.color = '#ffff00';
    compPrize.style.marginBottom = '8px';
    competitionInfo.appendChild(compPrize);

    const compDetails = document.createElement('div');
    compDetails.textContent = 'The winner will receive a custom Space Ink-Vaders game level designed with their name, brand, or company theme';
    compDetails.style.fontSize = '12px';
    compDetails.style.color = '#cccccc';
    compDetails.style.lineHeight = '1.3';
    competitionInfo.appendChild(compDetails);

    this.formContainer.appendChild(competitionInfo);

    // Name input
    const nameLabel = document.createElement('label');
    nameLabel.textContent = 'Display Name:';
    nameLabel.style.display = 'block';
    nameLabel.style.marginBottom = '5px';
    this.formContainer.appendChild(nameLabel);

    this.nameInput = document.createElement('input');
    this.nameInput.type = 'text';
    this.nameInput.placeholder = 'Your name for the leaderboard';
    this.nameInput.style.width = '100%';
    this.nameInput.style.padding = '8px';
    this.nameInput.style.marginBottom = '15px';
    this.nameInput.style.backgroundColor = '#333333';
    this.nameInput.style.border = '1px solid #666666';
    this.nameInput.style.borderRadius = '4px';
    this.nameInput.style.color = '#ffffff';
    this.nameInput.style.fontFamily = 'monospace';

    // Prevent event bubbling to Phaser
    this.nameInput.addEventListener('keydown', (e) => e.stopPropagation());
    this.nameInput.addEventListener('keyup', (e) => e.stopPropagation());
    this.nameInput.addEventListener('keypress', (e) => e.stopPropagation());

    this.formContainer.appendChild(this.nameInput);

    // Email input
    const emailLabel = document.createElement('label');
    emailLabel.textContent = 'Email:';
    emailLabel.style.display = 'block';
    emailLabel.style.marginBottom = '5px';
    this.formContainer.appendChild(emailLabel);

    this.emailInput = document.createElement('input');
    this.emailInput.type = 'email';
    this.emailInput.placeholder = 'your.email@example.com';
    this.emailInput.style.width = '100%';
    this.emailInput.style.padding = '8px';
    this.emailInput.style.marginBottom = '15px';
    this.emailInput.style.backgroundColor = '#333333';
    this.emailInput.style.border = '1px solid #666666';
    this.emailInput.style.borderRadius = '4px';
    this.emailInput.style.color = '#ffffff';
    this.emailInput.style.fontFamily = 'monospace';

    // Prevent event bubbling to Phaser
    this.emailInput.addEventListener('keydown', (e) => e.stopPropagation());
    this.emailInput.addEventListener('keyup', (e) => e.stopPropagation());
    this.emailInput.addEventListener('keypress', (e) => e.stopPropagation());

    this.formContainer.appendChild(this.emailInput);

    // Terms checkbox (required)
    const termsContainer = document.createElement('div');
    termsContainer.style.marginBottom = '12px';
    termsContainer.style.display = 'flex';
    termsContainer.style.alignItems = 'flex-start';

    this.termsCheckbox = document.createElement('input');
    this.termsCheckbox.type = 'checkbox';
    this.termsCheckbox.id = 'terms-consent';
    this.termsCheckbox.style.marginRight = '8px';
    this.termsCheckbox.style.marginTop = '2px';
    this.termsCheckbox.style.flexShrink = '0';
    termsContainer.appendChild(this.termsCheckbox);

    const termsLabel = document.createElement('label');
    termsLabel.setAttribute('for', 'terms-consent');
    termsLabel.style.fontSize = '14px';
    termsLabel.style.lineHeight = '1.4';

    const termsText = document.createElement('span');
    termsText.textContent = 'I agree to the ';
    termsLabel.appendChild(termsText);

    const termsLink = document.createElement('a');
    termsLink.href = 'https://www.inkie.ink/space-ink-vaders-oct-competition';
    termsLink.target = '_blank';
    termsLink.textContent = 'terms and conditions';
    termsLink.style.color = '#00aaff';
    termsLink.style.textDecoration = 'underline';
    termsLink.style.cursor = 'pointer';
    termsLabel.appendChild(termsLink);

    termsContainer.appendChild(termsLabel);
    this.formContainer.appendChild(termsContainer);

    // Marketing consent checkbox (optional)
    const marketingContainer = document.createElement('div');
    marketingContainer.style.marginBottom = '20px';
    marketingContainer.style.display = 'flex';
    marketingContainer.style.alignItems = 'flex-start';

    this.marketingCheckbox = document.createElement('input');
    this.marketingCheckbox.type = 'checkbox';
    this.marketingCheckbox.id = 'marketing-consent';
    this.marketingCheckbox.style.marginRight = '8px';
    this.marketingCheckbox.style.marginTop = '2px';
    this.marketingCheckbox.style.flexShrink = '0';
    marketingContainer.appendChild(this.marketingCheckbox);

    const marketingLabel = document.createElement('label');
    marketingLabel.setAttribute('for', 'marketing-consent');
    marketingLabel.textContent = 'Let Inkie invade my inbox (nicely). Marketing tips, startup survival stories\n*unsubscribe any time';
    marketingLabel.style.fontSize = '14px';
    marketingLabel.style.lineHeight = '1.4';
    marketingLabel.style.whiteSpace = 'pre-wrap';
    marketingContainer.appendChild(marketingLabel);

    this.formContainer.appendChild(marketingContainer);

    // Buttons container
    const buttonsContainer = document.createElement('div');
    buttonsContainer.style.display = 'flex';
    buttonsContainer.style.gap = '10px';
    buttonsContainer.style.justifyContent = 'center';

    // Cancel button (now first)
    const cancelButton = document.createElement('button');
    cancelButton.textContent = 'Cancel';
    cancelButton.style.padding = '10px 20px';
    cancelButton.style.backgroundColor = '#666666';
    cancelButton.style.color = '#ffffff';
    cancelButton.style.border = 'none';
    cancelButton.style.borderRadius = '4px';
    cancelButton.style.fontFamily = 'monospace';
    cancelButton.style.cursor = 'pointer';
    buttonsContainer.appendChild(cancelButton);

    // Submit button (now second)
    this.submitButton = document.createElement('button');
    this.submitButton.textContent = 'JOIN LEADERBOARD';
    this.submitButton.style.padding = '10px 20px';
    this.submitButton.style.backgroundColor = '#00aa00';
    this.submitButton.style.color = '#ffffff';
    this.submitButton.style.border = 'none';
    this.submitButton.style.borderRadius = '4px';
    this.submitButton.style.fontFamily = 'monospace';
    this.submitButton.style.fontWeight = 'bold';
    this.submitButton.style.cursor = 'pointer';
    buttonsContainer.appendChild(this.submitButton);

    this.formContainer.appendChild(buttonsContainer);
    document.body.appendChild(this.formContainer);

    // Event listeners
    this.submitButton.addEventListener('click', () => this.handleFormSubmit());
    cancelButton.addEventListener('click', () => this.hidePlayerForm());

    // Focus name input
    this.nameInput.focus();

    // Handle Enter key
    this.nameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        if (this.emailInput) this.emailInput.focus();
      }
    });

    this.emailInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.handleFormSubmit();
    });

    // Handle Escape key
    const escHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        this.hidePlayerForm();
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);
  }

  async handleFormSubmit() {
    if (!this.nameInput || !this.emailInput || !this.termsCheckbox || !this.marketingCheckbox) return;

    const name = this.nameInput.value.trim();
    const email = this.emailInput.value.trim();
    const termsAccepted = this.termsCheckbox.checked;
    const marketingConsent = this.marketingCheckbox.checked;

    // Validation
    if (!name) {
      this.showFormError('Please enter your name');
      return;
    }

    if (name.length < 2 || name.length > 20) {
      this.showFormError('Name must be 2-20 characters');
      return;
    }

    if (!email) {
      this.showFormError('Please enter your email address');
      return;
    }

    if (!this.isValidEmail(email)) {
      this.showFormError('Please enter a valid email address');
      return;
    }

    if (!termsAccepted) {
      this.showFormError('Please accept the terms and conditions');
      return;
    }

    // Get the temporary score and save it with the player data
    const tempScore = PlayerDataManager.getTemporaryScore();
    const scores = tempScore > 0 ? [tempScore] : [];

    // Save player data
    const playerData = {
      email: email || '',
      name,
      scores,
      createdAt: new Date().toISOString(),
      lastPlayed: new Date().toISOString(),
      marketingConsent: marketingConsent
    };

    try {
      // Save the player data with the score directly to avoid duplication
      const playerDataWithScore = {
        email: email || '',
        name,
        scores: tempScore > 0 ? [tempScore] : [],
        createdAt: new Date().toISOString(),
        lastPlayed: new Date().toISOString(),
        marketingConsent: marketingConsent
      };

      localStorage.setItem('space_inkvaders_player', JSON.stringify(playerDataWithScore));
      console.log('Player data saved with score:', playerDataWithScore);

      // Submit to API separately without updating local data again
      if (tempScore > 0) {
        console.log('Submitting score to API only:', tempScore);
        // Call the API submission directly instead of updatePlayerScore to avoid local duplication
        void this.submitScoreToAPI(playerDataWithScore, tempScore);
      }

      // Clear temporary score
      PlayerDataManager.clearTemporaryScore();

      this.hidePlayerForm();

      // Force refresh the leaderboard immediately to show the new local score
      // Even if API submission is still pending, the local score will appear
      console.log('Refreshing leaderboard after registration...');
      await this.loadLeaderboard(true);
      console.log('Leaderboard refresh completed, entries:', this.leaderboardData.length);

      // Clear the cache to force fresh API fetch next time
      this.leaderboardCache = undefined;
    } catch (error) {
      console.error('Failed to save player data:', error);
      this.showFormError('Failed to save data');
    }
  }

  showFormError(message: string) {
    // Remove existing error
    const existingError = this.formContainer?.querySelector('.error-message');
    if (existingError) {
      existingError.remove();
    }

    if (!this.formContainer) return;

    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    errorDiv.style.color = '#ff4444';
    errorDiv.style.fontSize = '14px';
    errorDiv.style.marginTop = '10px';
    errorDiv.style.textAlign = 'center';
    this.formContainer.appendChild(errorDiv);
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  hidePlayerForm() {
    // Remove HTML form elements
    if (this.formContainer && this.formContainer.parentNode) {
      this.formContainer.parentNode.removeChild(this.formContainer);
    }
    this.formContainer = undefined;
    this.nameInput = undefined;
    this.emailInput = undefined;
    this.marketingCheckbox = undefined;
    this.submitButton = undefined;

    // Remove Phaser overlay
    if (this.formOverlay) {
      this.formOverlay.destroy();
      this.formOverlay = undefined;
    }

    this.showingForm = false;


    // Resume auto-switching
    if (this.autoSwitchTimer) {
      this.autoSwitchTimer.paused = false;
    }
  }

  startGame() {
    // Force complete restart of Game scene to ensure wave 1 start
    this.scene.stop('Game');
    //this.scene.remove('Game');
    this.scene.add('Game', GameScene, false);
    this.scene.start('Game');
  }

  private async submitScoreToAPI(playerData: any, score: number) {
    console.log('[Leaderboard] Submitting score to API:', score);

    const submission = {
      player_name: playerData.name,
      player_email: playerData.email || 'anonymous@space-inkvaders.local',
      score: score,
      wave_reached: 1, // TODO: Pass actual wave from game
      game_duration_seconds: 0, // TODO: Track game duration
      weapons_collected: [], // TODO: Track collected weapons
      marketing_consent: playerData.marketingConsent || false
    };

    try {
      // Import LeaderboardAPI from the API module
      const { LeaderboardAPI } = await import('../api/LeaderboardAPI');
      const result = await LeaderboardAPI.submitScore(submission);
      console.log('[Leaderboard] Score submitted to API successfully:', result);
    } catch (error) {
      console.error('[Leaderboard] API score submission failed:', error);
    }
  }

  shutdown() {
    // Clean up form if it's showing
    this.hidePlayerForm();

    // Clean up auto-switch timer when scene is shutdown
    if (this.autoSwitchTimer) {
      this.autoSwitchTimer.destroy();
      this.autoSwitchTimer = undefined;
    }
  }
}
