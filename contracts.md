# Sonic Platformer Game - Development Contracts

## API Contracts

### Backend Endpoints
- **GET /api/levels** - Retrieve level data and layouts
- **POST /api/levels/{id}/complete** - Mark level as completed and save progress
- **GET /api/leaderboard** - Get high scores
- **POST /api/scores** - Submit player score
- **GET /api/player/progress** - Get player's game progress
- **POST /api/player/progress** - Save player's game progress

### Data Models
```json
{
  "level": {
    "id": 1,
    "platforms": [{"x": 200, "y": 450, "width": 200, "height": 20}],
    "rings": [{"x": 250, "y": 400}],
    "enemies": [],
    "checkpoints": []
  },
  "playerProgress": {
    "currentLevel": 1,
    "totalRings": 0,
    "highScore": 0,
    "completedLevels": []
  },
  "score": {
    "playerName": "Player",
    "score": 1000,
    "level": 1,
    "timestamp": "2025-01-XX"
  }
}
```

## Mock Data Implementation

### Current Frontend Mocks
- **Level Generation**: Hardcoded platforms and ring positions in Level class
- **Game State**: Local state management for rings, score, lives
- **Player Progress**: Memory-based progress (resets on refresh)

### Backend Integration Plan

1. **Level System**: Replace hardcoded level data with API calls
2. **Progress Persistence**: Save/load player progress from database
3. **Leaderboards**: Global high score system
4. **Multiple Levels**: Dynamic level loading from backend

### Frontend & Backend Integration

1. **Replace Mock Level Data**: 
   - Remove hardcoded platforms/rings arrays
   - Fetch level data from `/api/levels/{id}`
   - Add loading states during level transitions

2. **Progress Tracking**:
   - Save progress after collecting rings
   - Save completed levels
   - Persist high scores

3. **Game State Management**:
   - Replace local state with API persistence
   - Add user authentication for saved progress
   - Sync game state with backend

### Database Schema
- **levels** collection: Level layouts and metadata
- **scores** collection: High score entries
- **player_progress** collection: Individual player progress tracking