/**
 * Leaderboard API Service for Space Inkvaders
 * Handles communication with the optional leaderboard backend API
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
  private static readonly DEFAULT_BASE_URL = 'http://localhost:3000';

  private static getEnvVar(key: string): string | undefined {
    const metaEnv = (typeof import.meta !== 'undefined' && (import.meta as any)?.env)
      ? (import.meta as any).env
      : undefined;
    const metaValue = metaEnv?.[key];
    if (typeof metaValue === 'string' && metaValue.trim().length > 0) {
      return metaValue;
    }

    const processEnv = (globalThis as Record<string, any>)?.process?.env;
    const processValue = processEnv?.[key];
    if (typeof processValue === 'string' && processValue.trim().length > 0) {
      return processValue;
    }

    return undefined;
  }

  private static getApiBase(): string {
    const base = this.getEnvVar('VITE_API_BASE')
      ?? this.getEnvVar('VITE_API_BASE_PROD')
      ?? this.getEnvVar('API_BASE')
      ?? LeaderboardAPI.DEFAULT_BASE_URL;

    const trimmed = base.trim();
    const sanitized = trimmed.replace(/\/+$/, '');
    return sanitized.length > 0 ? sanitized : LeaderboardAPI.DEFAULT_BASE_URL;
  }

  private static buildUrl(path: string): string {
    const sanitizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${this.getApiBase()}${sanitizedPath}`;
  }

  private static getJsonHeaders(includeContentType = false): HeadersInit {
    return includeContentType
      ? { Accept: 'application/json', 'Content-Type': 'application/json' }
      : { Accept: 'application/json' };
  }

  private static async parseJson<T>(response: Response): Promise<T> {
    const text = await response.text();

    if (!response.ok) {
      const suffix = text ? ` - ${text}` : '';
      throw new Error(`API Error: ${response.status} ${response.statusText}${suffix}`);
    }

    if (!text) {
      throw new Error('API Error: Response body was empty.');
    }

    try {
      return JSON.parse(text) as T;
    } catch (error) {
      throw new Error('API Error: Failed to parse JSON response.');
    }
  }

  /**
   * Submit a player's score to the leaderboard
   */
  static async submitScore(submission: ScoreSubmissionRequest): Promise<ScoreSubmissionResponse> {
    const url = this.buildUrl('/api/scores');

    try {
      console.log('[LeaderboardAPI] Submitting score to API:', url);

      const response = await fetch(url, {
        method: 'POST',
        headers: this.getJsonHeaders(true),
        body: JSON.stringify(submission)
      });

      const result = await this.parseJson<ScoreSubmissionResponse>(response);
      console.log('[LeaderboardAPI] Score submitted successfully:', result);
      return result;

    } catch (error) {
      console.error('[LeaderboardAPI] Score submission failed:', error);
      throw error;
    }
  }

  /**
   * Fetch the global leaderboard
   */
  static async fetchLeaderboard(limit: number = 50, offset: number = 0): Promise<LeaderboardResponse> {
    const params = new URLSearchParams({
      limit: String(limit),
      offset: String(offset)
    });
    const url = this.buildUrl(`/api/scores/leaderboard?${params.toString()}`);

    try {
      console.log('[LeaderboardAPI] Fetching leaderboard from API:', url);

      const response = await fetch(url, {
        method: 'GET',
        headers: this.getJsonHeaders()
      });

      const result = await this.parseJson<LeaderboardResponse>(response);
      console.log('[LeaderboardAPI] Leaderboard fetched successfully:', result.data.scores.length, 'entries');
      return result;

    } catch (error) {
      console.error('[LeaderboardAPI] Leaderboard fetch failed:', error);
      throw error;
    }
  }

  /**
   * Fetch a specific player's scores
   */
  static async fetchPlayerScores(email: string): Promise<PlayerStatsResponse> {
    const url = this.buildUrl(`/api/scores/player/${encodeURIComponent(email)}`);

    try {
      console.log('[LeaderboardAPI] Fetching player scores from API:', url);

      const response = await fetch(url, {
        method: 'GET',
        headers: this.getJsonHeaders()
      });

      const result = await this.parseJson<PlayerStatsResponse>(response);
      console.log('[LeaderboardAPI] Player scores fetched successfully:', result);
      return result;

    } catch (error) {
      console.error('[LeaderboardAPI] Player scores fetch failed:', error);
      throw error;
    }
  }
}
