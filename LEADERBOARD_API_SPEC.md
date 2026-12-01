# 🎮 Space Ink-vaders Leaderboard API Specification

## 📊 Database Table Structure

### `player_scores` Table
```sql
CREATE TABLE player_scores (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    player_name VARCHAR(100) NOT NULL,
    player_email VARCHAR(255) NOT NULL,
    score INT NOT NULL,
    wave_reached INT DEFAULT 1,
    game_duration_seconds INT DEFAULT 0,
    weapons_collected JSON DEFAULT NULL, -- Array of weapon names collected
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Indexes for performance
    INDEX idx_score_desc (score DESC),
    INDEX idx_player_email (player_email),
    INDEX idx_created_at (created_at DESC),
    INDEX idx_leaderboard (score DESC, created_at DESC)
);
```

### Optional: `players` Table (if you want separate player management)
```sql
CREATE TABLE players (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    total_games_played INT DEFAULT 0,
    best_score INT DEFAULT 0,
    best_wave INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

## 🔌 API Endpoints

### Base URL: `https://your-api.com/api/v1`

---

### 1. Submit Score
```http
POST /scores
Content-Type: application/json

{
    "player_name": "PlayerOne",
    "player_email": "player@example.com", 
    "score": 15420,
    "wave_reached": 5,
    "game_duration_seconds": 342,
    "weapons_collected": ["fullAuto", "energyShield", "nuke", "piercingShot"]
}
```

**Response:**
```json
{
    "success": true,
    "data": {
        "id": 1234,
        "player_name": "Simon",
        "score": 15420,
        "rank": 3,
        "is_new_high_score": false,
        "is_personal_best": true
    }
}
```

---

### 2. Get Global Leaderboard
```http
GET /scores/leaderboard?limit=50&offset=0
```

**Response:**
```json
{
    "success": true,
    "data": {
        "scores": [
            {
                "rank": 1,
                "player_name": "Simon",
                "score": 25680,
                "wave_reached": 8,
                "created_at": "2025-01-15T10:30:00Z"
            },
            {
                "rank": 2, 
                "player_name": "Alex",
                "score": 23450,
                "wave_reached": 7,
                "created_at": "2025-01-15T09:15:00Z"
            }
        ],
        "total_count": 1247,
        "page_info": {
            "limit": 50,
            "offset": 0,
            "has_next": true
        }
    }
}
```

---

### 3. Get Player's Personal Scores
```http
GET /scores/player/{email}?limit=20
```

**Response:**
```json
{
    "success": true,
    "data": {
        "player_name": "PlayerOne",
        "player_email": "player@example.com",
        "best_score": 25680,
        "total_games": 23,
        "recent_scores": [
            {
                "score": 25680,
                "wave_reached": 8,
                "rank": 1,
                "created_at": "2025-01-15T10:30:00Z"
            },
            {
                "score": 18420,
                "wave_reached": 6,
                "rank": 12,
                "created_at": "2025-01-14T15:20:00Z"
            }
        ]
    }
}
```

---

### 4. Get Today's Leaderboard
```http
GET /scores/leaderboard/today?limit=20
```

**Response:** Same format as global leaderboard but filtered to today's scores.

---

## 🎯 Current Game Integration Points

### Data Collection (from `PlayerDataManager`)
```typescript
interface PlayerData {
    name: string;           // From input form
    email: string;          // From input form  
    bestScore: number;      // Tracked locally
}

interface GameResult {
    score: number;          // Final game score
    wave: number;           // Wave reached when game ended
    // Add these if you want more analytics:
    duration?: number;      // Game duration in seconds
    weaponsCollected?: string[]; // Array of weapon IDs collected
}
```

### API Call Points
1. **After game over**: Submit score to `/scores` endpoint
2. **On leaderboard screen**: Fetch from `/scores/leaderboard`
3. **Player stats**: Fetch from `/scores/player/{email}`

---

## 🔧 Optional Enhancements

### Additional Endpoints
```http
# Weekly/Monthly leaderboards
GET /scores/leaderboard/week
GET /scores/leaderboard/month

# Player statistics
GET /scores/stats/{email}

# Game analytics
GET /scores/analytics/weapons-popularity
GET /scores/analytics/wave-difficulty
```

### Additional Table Fields
```sql
-- Add to player_scores table if you want more analytics:
ALTER TABLE player_scores ADD COLUMN (
    player_lives_remaining INT DEFAULT 0,
    final_power_level INT DEFAULT 0,
    aliens_killed INT DEFAULT 0,
    accuracy_percentage DECIMAL(5,2) DEFAULT 0.00,
    game_version VARCHAR(20) DEFAULT '1.0.0'
);
```

---

## 🚀 Implementation Priority

### Phase 1 (MVP)
1. `player_scores` table
2. `POST /scores` (submit score)
3. `GET /scores/leaderboard` (global leaderboard)

### Phase 2
4. `GET /scores/player/{email}` (personal scores)
5. Today's leaderboard
6. Player statistics

### Phase 3
7. Advanced analytics
8. Weekly/monthly boards
9. Additional game metrics

---

## 📝 Notes for Implementation

- **Email validation**: Ensure valid email format
- **Rate limiting**: Prevent score spam (max 1 submission per minute per email)
- **Data validation**: Validate score ranges (0-999999), wave ranges (1-50)
- **Security**: Consider API keys or basic auth for production
- **Caching**: Cache leaderboard queries for better performance
- **Pagination**: Implement proper pagination for large datasets

## 🎮 Game Client Integration

The game currently uses `PlayerDataManager` for local storage. You'll need to:

1. **Add API service**: Create `LeaderboardAPI` class for HTTP requests
2. **Update Results scene**: Call API after game over
3. **Update Leaderboard scene**: Fetch and display API data
4. **Handle offline**: Graceful fallback to local scores when API unavailable
5. **Loading states**: Show loading spinners during API calls
