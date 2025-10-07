import Phaser from 'phaser';
import { CONFIG } from '../config';
import { getGameDimensions, getUIPositions } from '../orientation';

export interface PlayerData {
  email: string;
  name: string;
  scores: number[];
  createdAt: string;
  lastPlayed: string;
  marketingConsent?: boolean;
}

export class PlayerDataScene extends Phaser.Scene {
  private emailInput!: HTMLInputElement;
  private nameInput!: HTMLInputElement;
  private submitButton!: HTMLButtonElement;
  private skipButton!: HTMLButtonElement;
  private errorText?: Phaser.GameObjects.Text;
  private titleText?: Phaser.GameObjects.Text;
  private instructionText?: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'PlayerData' });
  }

  create() {
    const dimensions = getGameDimensions();
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;

    // Create background
    this.add.rectangle(centerX, centerY, dimensions.width, dimensions.height, 0x000000, 0.9);

    // Add Inkie logo at top center
    const logo = this.add.image(centerX, 40, 'inkie-logo');
    logo.setScale(0.4);
    logo.setDepth(1000);

    // Title
    this.titleText = this.add.text(centerX, centerY - 200, 'SPACE INK-VADERS', {
      fontSize: '48px',
      color: '#00ff00',
      fontFamily: 'monospace',
      stroke: '#003300',
      strokeThickness: 4
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(centerX, centerY - 150, 'LEADERBOARD REGISTRATION', {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace'
    }).setOrigin(0.5);

    // Instructions
    this.instructionText = this.add.text(centerX, centerY - 100, 
      '\nWe\'ll email you if you win a prize!', {
      fontSize: '16px',
      color: '#cccccc',
      fontFamily: 'monospace',
      align: 'center'
    }).setOrigin(0.5);

    // Create HTML form elements
    this.createFormElements(centerX, centerY);

    // Error text (initially hidden)
    this.errorText = this.add.text(centerX, centerY + 140, '', {
      fontSize: '16px',
      color: '#ff4444',
      fontFamily: 'monospace',
      align: 'center'
    }).setOrigin(0.5).setVisible(false);

    // Instructions at bottom
    this.add.text(centerX, dimensions.height - 50, 
      'Enter your details to compete on the leaderboard!\n(and receive occasional Inkie updates)', {
      fontSize: '14px',
      color: '#888888',
      fontFamily: 'monospace',
     align: 'center'
    }).setOrigin(0.5);

    console.log('PlayerData scene created');
  }

  createFormElements(centerX: number, centerY: number) {
    // Use a simpler approach with viewport-relative sizing
    const gameCanvas = this.game.canvas;
    const canvasRect = gameCanvas.getBoundingClientRect();

    // Use percentage-based positioning relative to canvas
    const canvasCenterX = canvasRect.left + (canvasRect.width / 2);
    const canvasCenterY = canvasRect.top + (canvasRect.height / 2);

    // Email input
    this.emailInput = document.createElement('input');
    this.emailInput.type = 'email';
    this.emailInput.placeholder = 'Your email address';
    this.emailInput.style.position = 'absolute';
    this.emailInput.style.left = `${canvasCenterX - 200}px`;
    this.emailInput.style.top = `${canvasCenterY - 30}px`;
    this.emailInput.style.width = '400px';
    this.emailInput.style.height = '50px';
    this.emailInput.style.fontSize = '16px';
    //this.emailInput.style.transform = 'scale(0.35)';
    this.emailInput.style.transformOrigin = 'center';
    this.emailInput.style.fontFamily = 'monospace';
    this.emailInput.style.backgroundColor = '#222222';
    this.emailInput.style.color = '#ffffff';
    this.emailInput.style.border = '2px solid #666666';
    this.emailInput.style.borderRadius = '4px';
    this.emailInput.style.padding = '8px';
    this.emailInput.style.zIndex = '1000';
    document.body.appendChild(this.emailInput);

    // Name input
    this.nameInput = document.createElement('input');
    this.nameInput.type = 'text';
    this.nameInput.placeholder = 'Your name (for the leaderboard)';
    this.nameInput.style.position = 'absolute';
    this.nameInput.style.left = `${canvasCenterX - 200}px`;
    this.nameInput.style.top = `${canvasCenterY + 30}px`;
    this.nameInput.style.width = '400px';
    this.nameInput.style.height = '50px';
    this.nameInput.style.fontSize = '16px';
    //this.nameInput.style.transform = 'scale(0.35)';
    this.nameInput.style.transformOrigin = 'center';
    this.nameInput.style.fontFamily = 'monospace';
    this.nameInput.style.backgroundColor = '#222222';
    this.nameInput.style.color = '#ffffff';
    this.nameInput.style.border = '2px solid #666666';
    this.nameInput.style.borderRadius = '4px';
    this.nameInput.style.padding = '8px';
    this.nameInput.style.zIndex = '1000';
    document.body.appendChild(this.nameInput);

    // Calculate button group positioning
    const buttonGroupWidth = 270;
    const buttonGap = 10;
    const submitButtonWidth = 120;
    const skipButtonWidth = 140;

    // Submit button
    this.submitButton = document.createElement('button');
    this.submitButton.textContent = 'START PLAYING!';
    this.submitButton.style.position = 'absolute';
    this.submitButton.style.left = `${canvasCenterX - (submitButtonWidth / 2)}px`;
    this.submitButton.style.top = `${canvasCenterY + 100}px`;
    this.submitButton.style.width = `${submitButtonWidth}px`;
    this.submitButton.style.height = '40px';
    this.submitButton.style.fontSize = '14px';
    //this.submitButton.style.transform = 'scale(0.35)';
    this.submitButton.style.transformOrigin = 'center';
    this.submitButton.style.fontFamily = 'monospace';
    this.submitButton.style.backgroundColor = '#00aa00';
    this.submitButton.style.color = '#ffffff';
    this.submitButton.style.border = 'none';
    this.submitButton.style.borderRadius = '4px';
    this.submitButton.style.cursor = 'pointer';
    this.submitButton.style.fontWeight = 'bold';
    this.submitButton.style.zIndex = '1000';
    document.body.appendChild(this.submitButton);
/*
    // Skip button
    this.skipButton = document.createElement('button');
    this.skipButton.textContent = 'Skip (Play Anonymous)';
    this.skipButton.style.position = 'absolute';
    this.skipButton.style.left = `${canvasCenterX - (buttonGroupWidth / 2) + submitButtonWidth + buttonGap}px`;
    this.skipButton.style.top = `${canvasCenterY + 80}px`;
    this.skipButton.style.width = `${skipButtonWidth}px`;
    this.skipButton.style.height = '40px';
    this.skipButton.style.fontSize = '12px';
    //this.skipButton.style.transform = 'scale(0.35)';
    this.skipButton.style.transformOrigin = 'center';
    this.skipButton.style.fontFamily = 'monospace';
    this.skipButton.style.backgroundColor = '#666666';
    this.skipButton.style.color = '#ffffff';
    this.skipButton.style.border = 'none';
    this.skipButton.style.borderRadius = '4px';
    this.skipButton.style.cursor = 'pointer';
    this.skipButton.style.zIndex = '1000';
    document.body.appendChild(this.skipButton);
*/
    // Add event listeners
    this.submitButton.addEventListener('click', () => this.handleSubmit());
    //this.skipButton.addEventListener('click', () => this.handleSkip());
    
    // Allow Enter key to submit
    this.emailInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.nameInput.focus();
    });
    this.nameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.handleSubmit();
    });

    // Also handle Phaser keyboard input for Enter
    const enterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    enterKey.on('down', () => {
      if (document.activeElement === this.emailInput) {
        this.nameInput.focus();
      } else {
        this.handleSubmit();
      }
    });

    // Focus email input
    this.time.delayedCall(100, () => {
      this.emailInput.focus();
    });
  }

  handleSubmit() {
    const email = this.emailInput.value.trim();
    const name = this.nameInput.value.trim();

    // Validation
    if (!email || !name) {
      this.showError('Please fill in both email and display name');
      return;
    }

    if (!this.isValidEmail(email)) {
      this.showError('Please enter a valid email address');
      return;
    }

    if (name.length < 2 || name.length > 20) {
      this.showError('Display name must be 2-20 characters');
      return;
    }

    // Save player data
    const playerData: PlayerData = {
      email,
      name,
      scores: [],
      createdAt: new Date().toISOString(),
      lastPlayed: new Date().toISOString()
    };

    this.savePlayerData(playerData);
    this.startGame();
  }

  handleSkip() {
    // Create anonymous player data
    const playerData: PlayerData = {
      email: '',
      name: 'Anonymous Player',
      scores: [],
      createdAt: new Date().toISOString(),
      lastPlayed: new Date().toISOString()
    };

    this.savePlayerData(playerData);
    this.startGame();
  }

  savePlayerData(data: PlayerData) {
    try {
      localStorage.setItem('space_inkvaders_player', JSON.stringify(data));
      console.log('Player data saved locally:', data);
    } catch (error) {
      console.error('Failed to save player data:', error);
      this.showError('Failed to save player data locally');
    }
  }

  startGame() {
    this.cleanupFormElements();
    this.scene.start('Game');
  }

  showError(message: string) {
    if (this.errorText) {
      this.errorText.setText(message).setVisible(true);
      
      // Flash effect
      this.tweens.add({
        targets: this.errorText,
        alpha: 0.3,
        duration: 200,
        yoyo: true,
        repeat: 3
      });
    }
  }

  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  cleanupFormElements() {
    // Remove HTML elements when leaving scene
    if (this.emailInput && this.emailInput.parentNode) {
      this.emailInput.parentNode.removeChild(this.emailInput);
    }
    if (this.nameInput && this.nameInput.parentNode) {
      this.nameInput.parentNode.removeChild(this.nameInput);
    }
    if (this.submitButton && this.submitButton.parentNode) {
      this.submitButton.parentNode.removeChild(this.submitButton);
    }
    if (this.skipButton && this.skipButton.parentNode) {
      this.skipButton.parentNode.removeChild(this.skipButton);
    }
  }

  // Clean up when scene is destroyed
  destroy() {
    this.cleanupFormElements();
    //super.destroy();
  }
}

// Import the real API service
import {
  LeaderboardAPI,
  LeaderboardEntry as ApiLeaderboardEntry,
  LeaderboardResponse,
  ScoreSubmissionRequest
} from '../api/LeaderboardAPI';

export interface LeaderboardFetchResult {
  success: boolean;
  data: LeaderboardResponse['data'];
  source: 'api' | 'local';
  error?: string;
}

// Utility functions for player data management
export class PlayerDataManager {
  static getPlayerData(): PlayerData | null {
    try {
      const data = localStorage.getItem('space_inkvaders_player');
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Failed to load player data:', error);
      return null;
    }
  }

  static updatePlayerScore(score: number) {
    const playerData = this.getPlayerData();
    if (playerData) {
      playerData.scores.push(score);
      playerData.scores.sort((a, b) => b - a); // Sort descending
      playerData.scores = playerData.scores.slice(0, 10); // Keep top 10
      playerData.lastPlayed = new Date().toISOString();

      try {
        localStorage.setItem('space_inkvaders_player', JSON.stringify(playerData));
        console.log('Score added to player data:', score);

        // Try to sync the freshly recorded score with the live API; fall back to local-only storage on failure
        void this.submitScoreToApi(playerData, score);
      } catch (error) {
        console.error('Failed to update player data:', error);
      }
    }
  }

  private static async submitScoreToApi(data: PlayerData, actualScore: number) {
    console.log('[Leaderboard] Syncing score to live API:', actualScore);

    // For anonymous users, provide default values that the API will accept
    const playerName = data.name || 'Anonymous Player';
    const playerEmail = data.email || 'anonymous@space-inkvaders.local';

    const submission: ScoreSubmissionRequest = {
      player_name: playerName,
      player_email: playerEmail,
      score: actualScore,
      wave_reached: 1, // TODO: Pass actual wave from game
      game_duration_seconds: 0, // TODO: Track game duration
      weapons_collected: [] // TODO: Track collected weapons
    };

    try {
      const result = await LeaderboardAPI.submitScore(submission);
      console.log('[Leaderboard] Score synced to live server:', result);
    } catch (error) {
      console.error('[Leaderboard] Live API score sync failed; retaining local score only:', error);
    }
  }

  static hasPlayerData(): boolean {
    return this.getPlayerData() !== null;
  }

  static clearPlayerData() {
    try {
      localStorage.removeItem('space_inkvaders_player');
      console.log('Player data cleared');
    } catch (error) {
      console.error('Failed to clear player data:', error);
    }
  }

  static saveTemporaryScore(score: number) {
    try {
      localStorage.setItem('space_inkvaders_temp_score', score.toString());
      console.log('Temporary score saved:', score);
    } catch (error) {
      console.error('Failed to save temporary score:', error);
    }
  }

  static getTemporaryScore(): number {
    try {
      const score = localStorage.getItem('space_inkvaders_temp_score');
      return score ? parseInt(score, 10) : 0;
    } catch (error) {
      console.error('Failed to get temporary score:', error);
      return 0;
    }
  }

  static clearTemporaryScore() {
    try {
      localStorage.removeItem('space_inkvaders_temp_score');
      console.log('Temporary score cleared');
    } catch (error) {
      console.error('Failed to clear temporary score:', error);
    }
  }

  static getPlayerName(): string {
    const data = this.getPlayerData();
    return data?.name || 'Anonymous Player';
  }

  static getTopScore(): number {
    const data = this.getPlayerData();
    return data?.scores?.[0] || 0;
  }

  static async fetchLeaderboard(limit: number = 50): Promise<LeaderboardFetchResult> {
    console.log('[Leaderboard] Fetching leaderboard from live API');

    try {
      const result = await LeaderboardAPI.fetchLeaderboard(limit);
      console.log(`[Leaderboard] Leaderboard fetched from live API: ${result.data.scores.length} entries`);
      return {
        success: result.success,
        data: result.data,
        source: 'api'
      };
    } catch (error) {
      console.error('[Leaderboard] Live API leaderboard fetch failed:', error);
      return this.buildLocalLeaderboardResult(limit, error);
    }
  }

  private static buildLocalLeaderboardResult(limit: number, error: unknown): LeaderboardFetchResult {
    const playerData = this.getPlayerData();
    const fallbackScores: ApiLeaderboardEntry[] = [];

    if (playerData && playerData.scores.length > 0) {
      playerData.scores
        .slice(0, Math.max(limit, 0))
        .forEach((score, index) => {
          fallbackScores.push({
            rank: index + 1,
            player_name: playerData.name,
            score,
            wave_reached: 1,
            created_at: playerData.lastPlayed || new Date().toISOString()
          });
        });
    }

    if (fallbackScores.length === 0) {
      console.warn('[Leaderboard] No local scores available; unable to build fallback leaderboard.');
    } else {
      console.warn('[Leaderboard] Falling back to local leaderboard data.');
    }

    return {
      success: fallbackScores.length > 0,
      data: {
        scores: fallbackScores,
        total_count: fallbackScores.length,
        page_info: {
          limit,
          offset: 0,
          has_next: false
        }
      },
      source: 'local',
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

