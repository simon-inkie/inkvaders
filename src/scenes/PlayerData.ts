import Phaser from 'phaser';
import { CONFIG } from '../config';
import { getGameDimensions, getUIPositions } from '../orientation';

export interface PlayerData {
  email: string;
  name: string;
  scores: number[];
  createdAt: string;
  lastPlayed: string;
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
    this.add.rectangle(centerX, centerY, dimensions.width, dimensions.height, 0x000033, 0.9);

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
    this.errorText = this.add.text(centerX, centerY + 120, '', {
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
    // Create HTML form elements and position them
    const gameCanvas = this.game.canvas;
    const canvasRect = gameCanvas.getBoundingClientRect();
    
    // Calculate the actual game area within the canvas (accounting for scaling/centering)
    const scaleX = canvasRect.width / this.cameras.main.width;
    const scaleY = canvasRect.height / this.cameras.main.height;
    const actualCenterX = canvasRect.left + (centerX * scaleX);
    const actualCenterY = canvasRect.top + (centerY * scaleY);
    
    // Email input
    this.emailInput = document.createElement('input');
    this.emailInput.type = 'email';
    this.emailInput.placeholder = 'Your email address';
    this.emailInput.style.position = 'absolute';
    this.emailInput.style.left = `${actualCenterX - 150}px`;
    this.emailInput.style.top = `${actualCenterY - 30}px`;
    this.emailInput.style.width = '300px';
    this.emailInput.style.height = '40px';
    this.emailInput.style.fontSize = '16px';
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
    this.nameInput.style.left = `${actualCenterX - 150}px`;
    this.nameInput.style.top = `${actualCenterY + 20}px`;
    this.nameInput.style.width = '300px';
    this.nameInput.style.height = '40px';
    this.nameInput.style.fontSize = '16px';
    this.nameInput.style.fontFamily = 'monospace';
    this.nameInput.style.backgroundColor = '#222222';
    this.nameInput.style.color = '#ffffff';
    this.nameInput.style.border = '2px solid #666666';
    this.nameInput.style.borderRadius = '4px';
    this.nameInput.style.padding = '8px';
    this.nameInput.style.zIndex = '1000';
    document.body.appendChild(this.nameInput);

    // Calculate button group positioning (total width: 120 + 10 gap + 140 = 270px)
    const buttonGroupWidth = 270;
    const buttonGap = 10;
    const submitButtonWidth = 120;
    const skipButtonWidth = 140;
    
    // Submit button
    this.submitButton = document.createElement('button');
    this.submitButton.textContent = 'START PLAYING!';
    this.submitButton.style.position = 'absolute';
    this.submitButton.style.left = `${actualCenterX - (buttonGroupWidth / 2)}px`;
    this.submitButton.style.top = `${actualCenterY + 80}px`;
    this.submitButton.style.width = `${submitButtonWidth}px`;
    this.submitButton.style.height = '40px';
    this.submitButton.style.fontSize = '14px';
    this.submitButton.style.fontFamily = 'monospace';
    this.submitButton.style.backgroundColor = '#00aa00';
    this.submitButton.style.color = '#ffffff';
    this.submitButton.style.border = 'none';
    this.submitButton.style.borderRadius = '4px';
    this.submitButton.style.cursor = 'pointer';
    this.submitButton.style.fontWeight = 'bold';
    this.submitButton.style.zIndex = '1000';
    document.body.appendChild(this.submitButton);

    // Skip button
    this.skipButton = document.createElement('button');
    this.skipButton.textContent = 'Skip (Play Anonymous)';
    this.skipButton.style.position = 'absolute';
    this.skipButton.style.left = `${actualCenterX - (buttonGroupWidth / 2) + submitButtonWidth + buttonGap}px`;
    this.skipButton.style.top = `${actualCenterY + 80}px`;
    this.skipButton.style.width = `${skipButtonWidth}px`;
    this.skipButton.style.height = '40px';
    this.skipButton.style.fontSize = '12px';
    this.skipButton.style.fontFamily = 'monospace';
    this.skipButton.style.backgroundColor = '#666666';
    this.skipButton.style.color = '#ffffff';
    this.skipButton.style.border = 'none';
    this.skipButton.style.borderRadius = '4px';
    this.skipButton.style.cursor = 'pointer';
    this.skipButton.style.zIndex = '1000';
    document.body.appendChild(this.skipButton);

    // Add event listeners
    this.submitButton.addEventListener('click', () => this.handleSubmit());
    this.skipButton.addEventListener('click', () => this.handleSkip());
    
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
    this.mockApiSync(playerData);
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

  async mockApiSync(data: PlayerData) {
    // Mock API call - simulate network delay
    console.log('🌐 Syncing to API (mocked):', data);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));
      console.log('✅ Player data synced to server (mocked)');
      
      // In real implementation:
      // const response = await fetch('/api/players', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(data)
      // });
      
    } catch (error) {
      console.error('❌ API sync failed (mocked):', error);
      // Don't block gameplay for API failures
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
import { LeaderboardAPI, ScoreSubmissionRequest } from '../api/LeaderboardAPI';

// Utility functions for player data management
export class PlayerDataManager {
  private static get useMockApi(): boolean {
    return (process.env as any).VITE_USE_MOCK_API === 'true';
  }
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
        
        // API sync (real or mock based on config) - pass the actual score played, not the top score
        if (this.useMockApi) {
          this.mockApiScoreSync(playerData, score);
        } else {
          this.realApiScoreSync(playerData, score);
        }
      } catch (error) {
        console.error('Failed to update player data:', error);
      }
    }
  }

  static async realApiScoreSync(data: PlayerData, actualScore: number) {
    console.log('🌐 Syncing score to REAL API:', actualScore);
    
    try {
      const submission: ScoreSubmissionRequest = {
        player_name: data.name,
        player_email: data.email, 
        score: actualScore, // Use the actual score from the game just played
        wave_reached: 1, // TODO: Pass actual wave from game
        game_duration_seconds: 0, // TODO: Track game duration
        weapons_collected: [] // TODO: Track collected weapons
      };
      
      const result = await LeaderboardAPI.submitScore(submission);
      console.log('✅ Score synced to REAL server:', result);
      return result;
      
    } catch (error) {
      console.error('❌ REAL API score sync failed:', error);
      console.log('🔄 Falling back to mock API...');
      // Fallback to mock if real API fails
      return this.mockApiScoreSync(data, actualScore);
    }
  }

  static async mockApiScoreSync(data: PlayerData, actualScore: number) {
    console.log('🌐 Syncing score to API (mocked):', actualScore);
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Mock successful API response (matches ScoreSubmissionResponse)
      const mockResponse = {
        success: true,
        data: {
          id: Math.floor(Math.random() * 10000),
          player_name: data.name,
          score: actualScore, // Use the actual score from the game just played
          rank: Math.floor(Math.random() * 100) + 1,
          is_new_high_score: actualScore > 20000,
          is_personal_best: actualScore === data.scores[0] // True if this score is now the top score
        }
      };
      
      console.log('✅ Score synced to server (mocked):', mockResponse);
      return mockResponse;
      
    } catch (error: any) {
      console.error('❌ Score sync failed (mocked):', error);
      return { success: false, error: error.message };
    }
  }

  static hasPlayerData(): boolean {
    return this.getPlayerData() !== null;
  }

  static getPlayerName(): string {
    const data = this.getPlayerData();
    return data?.name || 'Anonymous Player';
  }

  static getTopScore(): number {
    const data = this.getPlayerData();
    return data?.scores?.[0] || 0;
  }

  static async fetchLeaderboard(limit: number = 50) {
    if (this.useMockApi) {
      return this.mockFetchLeaderboard(limit);
    } else {
      return this.realFetchLeaderboard(limit);
    }
  }

  static async realFetchLeaderboard(limit: number = 50) {
    console.log('🌐 Fetching leaderboard from REAL API');
    
    try {
      const result = await LeaderboardAPI.fetchLeaderboard(limit);
      console.log('✅ Leaderboard fetched from REAL API:', result.data.scores.length, 'entries');
      return result;
      
    } catch (error: any) {
      console.error('❌ REAL API leaderboard fetch failed:', error);
      console.log('🔄 Falling back to mock API...');
      // Fallback to mock if real API fails
      return this.mockFetchLeaderboard(limit);
    }
  }

  static async mockFetchLeaderboard(limit: number = 50) {
    console.log('🌐 Fetching leaderboard from API (mocked)');
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Generate mock leaderboard data
      const mockScores = [];
      const playerData = this.getPlayerData();
      
      // Add current player if they have scores
      if (playerData && playerData.scores.length > 0) {
        mockScores.push({
          rank: Math.floor(Math.random() * 10) + 1,
          player_name: playerData.name,
          score: playerData.scores[0],
          wave_reached: Math.floor(Math.random() * 8) + 1,
          created_at: new Date().toISOString()
        });
      }
      
      // Generate other mock players
      const mockNames = ['Alex', 'Jordan', 'Casey', 'Riley', 'Morgan', 'Taylor', 'Avery', 'Quinn'];
      for (let i = mockScores.length; i < limit && i < 20; i++) {
        mockScores.push({
          rank: i + 1,
          player_name: mockNames[Math.floor(Math.random() * mockNames.length)],
          score: Math.floor(Math.random() * 50000) + 5000,
          wave_reached: Math.floor(Math.random() * 10) + 1,
          created_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString()
        });
      }
      
      // Sort by score descending and reassign ranks
      mockScores.sort((a, b) => b.score - a.score);
      mockScores.forEach((score, index) => {
        score.rank = index + 1;
      });
      
      // Mock successful API response (matches LeaderboardResponse)
      const mockResponse = {
        success: true,
        data: {
          scores: mockScores,
          total_count: Math.floor(Math.random() * 1000) + 500,
          page_info: {
            limit: limit,
            offset: 0,
            has_next: mockScores.length === limit
          }
        }
      };
      
      console.log('✅ Leaderboard fetched (mocked):', mockResponse.data.scores.length, 'entries');
      return mockResponse;
      
    } catch (error: any) {
      console.error('❌ Leaderboard fetch failed (mocked):', error);
      return { success: false, error: error.message };
    }
  }
}
