/**
 * Leaderboard API Service for Space Ink-vaders
 * Handles communication with the Inkie API
 */

export interface PlayerScore {
  id?: number;
  playerName: string;
  playerEmail: string;
  score: number;
  waveReached: number;
  gameDurationSeconds: number;
  weaponsCollected?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ScoreSubmissionRequest {
  player_name: string;
  player_email: string;
  score: number;
  wave_reached: number;
  game_duration_seconds: number;
  weapons_collected?: string[];
}

export interface ScoreSubmissionResponse {
  success: boolean;
  data: {
    id: number;
    player_name: string;
    score: number;
    rank: number;
    is_new_high_score: boolean;
    is_personal_best: boolean;
  };
}

export interface LeaderboardEntry {
  rank: number;
  player_name: string;
  score: number;
  wave_reached: number;
  created_at: string;
}

export interface LeaderboardResponse {
  success: boolean;
  data: {
    scores: LeaderboardEntry[];
    total_count: number;
    page_info: {
      limit: number;
      offset: number;
      has_next: boolean;
    };
  };
}

export interface PlayerStatsResponse {
  success: boolean;
  data: {
    player_name: string;
    player_email: string;
    best_score: number;
    total_games: number;
    recent_scores: Array<{
      score: number;
      wave_reached: number;
      rank: number;
      created_at: string;
    }>;
  };
}

export class LeaderboardAPI {
  private static getApiBase(): string {
    // Use production API if deployed, otherwise local dev
    const isDev = window.location.hostname === 'localhost';
    return isDev ? 'http://localhost:3000' : 'http://localhost:3000';
  }

  /**
   * Submit a player's score to the leaderboard
   */
  static async submitScore(submission: ScoreSubmissionRequest): Promise<ScoreSubmissionResponse> {
    const apiBase = this.getApiBase();
    const url = `${apiBase}/api/scores`;
    
    try {
      console.log('🌐 Submitting score to API:', url);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submission)
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log('✅ Score submitted successfully:', result);
      return result;
      
    } catch (error) {
      console.error('❌ Score submission failed:', error);
      throw error;
    }
  }

  /**
   * Fetch the global leaderboard
   */
  static async fetchLeaderboard(limit: number = 50, offset: number = 0): Promise<LeaderboardResponse> {
    const apiBase = this.getApiBase();
    const url = `${apiBase}/api/scores/leaderboard?limit=${limit}&offset=${offset}`;
    
    try {
      console.log('🌐 Fetching leaderboard from API:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log('✅ Leaderboard fetched successfully:', result.data.scores.length, 'entries');
      return result;
      
    } catch (error) {
      console.error('❌ Leaderboard fetch failed:', error);
      throw error;
    }
  }

  /**
   * Fetch a specific player's scores
   */
  static async fetchPlayerScores(email: string): Promise<PlayerStatsResponse> {
    const apiBase = this.getApiBase();
    const url = `${apiBase}/api/scores/player/${encodeURIComponent(email)}`;
    
    try {
      console.log('🌐 Fetching player scores from API:', url);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log('✅ Player scores fetched successfully:', result);
      return result;
      
    } catch (error) {
      console.error('❌ Player scores fetch failed:', error);
      throw error;
    }
  }
}
