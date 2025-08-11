from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List
from models import (
    PlayerProgress, 
    PlayerProgressCreate, 
    PlayerProgressUpdate,
    ScoreEntry,
    ScoreEntryCreate,
    LevelCompletion,
    Level
)
from game_service import GameService

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Game Service
game_service = GameService()

# Routes
@api_router.get("/")
async def root():
    return {"message": "Sonic Platformer API"}

@api_router.get("/levels/{level_id}", response_model=Level)
async def get_level(level_id: int):
    """Get level data by ID"""
    try:
        level = game_service.generate_level(level_id)
        return level
    except Exception as e:
        raise HTTPException(status_code=404, detail=f"Level {level_id} not found")

@api_router.get("/levels", response_model=List[Level])
async def get_all_levels():
    """Get all available levels"""
    levels = []
    for level_id in range(1, 4):  # Levels 1-3
        level = game_service.generate_level(level_id)
        levels.append(level)
    return levels

@api_router.post("/player/progress", response_model=PlayerProgress)
async def create_player_progress(progress_data: PlayerProgressCreate):
    """Create new player progress"""
    progress_dict = progress_data.dict()
    progress_obj = PlayerProgress(**progress_dict)
    
    result = await db.player_progress.insert_one(progress_obj.dict())
    progress_obj.id = str(result.inserted_id)
    
    return progress_obj

@api_router.get("/player/progress/{player_name}", response_model=PlayerProgress)
async def get_player_progress(player_name: str):
    """Get player progress by name"""
    progress = await db.player_progress.find_one({"player_name": player_name})
    
    if not progress:
        # Create new progress if doesn't exist
        new_progress = PlayerProgress(player_name=player_name)
        await db.player_progress.insert_one(new_progress.dict())
        return new_progress
    
    return PlayerProgress(**progress)

@api_router.put("/player/progress/{player_name}", response_model=PlayerProgress)
async def update_player_progress(player_name: str, update_data: PlayerProgressUpdate):
    """Update player progress"""
    update_dict = {k: v for k, v in update_data.dict().items() if v is not None}
    
    if update_dict:
        update_dict["updated_at"] = datetime.utcnow()
        await db.player_progress.update_one(
            {"player_name": player_name},
            {"$set": update_dict}
        )
    
    updated_progress = await db.player_progress.find_one({"player_name": player_name})
    return PlayerProgress(**updated_progress)

@api_router.post("/levels/{level_id}/complete")
async def complete_level(level_id: int, player_name: str, completion_data: LevelCompletion):
    """Mark level as completed and update progress"""
    
    # Get current progress
    progress = await db.player_progress.find_one({"player_name": player_name})
    if not progress:
        progress = PlayerProgress(player_name=player_name).dict()
        await db.player_progress.insert_one(progress)
    
    # Update progress
    updates = {}
    
    # Add to completed levels if not already there
    completed_levels = progress.get("completed_levels", [])
    if level_id not in completed_levels:
        completed_levels.append(level_id)
        updates["completed_levels"] = completed_levels
    
    # Update max level reached
    max_level = max(progress.get("max_level_reached", 1), level_id + 1)
    updates["max_level_reached"] = max_level
    
    # Update totals
    updates["total_rings_collected"] = progress.get("total_rings_collected", 0) + completion_data.rings_collected
    updates["total_score"] = progress.get("total_score", 0) + completion_data.score
    
    # Update best score for this level
    level_best_scores = progress.get("level_best_scores", {})
    if str(level_id) not in level_best_scores or completion_data.score > level_best_scores[str(level_id)]:
        level_best_scores[str(level_id)] = completion_data.score
    updates["level_best_scores"] = level_best_scores
    
    updates["updated_at"] = datetime.utcnow()
    
    await db.player_progress.update_one(
        {"player_name": player_name},
        {"$set": updates}
    )
    
    return {"message": f"Level {level_id} completed!", "next_level": max_level}

@api_router.post("/scores", response_model=ScoreEntry)
async def submit_score(score_data: ScoreEntryCreate):
    """Submit a new score"""
    score_dict = score_data.dict()
    score_obj = ScoreEntry(**score_dict)
    
    await db.scores.insert_one(score_obj.dict())
    return score_obj

@api_router.get("/leaderboard", response_model=List[ScoreEntry])
async def get_leaderboard(level: int = None, limit: int = 10):
    """Get leaderboard scores"""
    query = {}
    if level:
        query["level"] = level
    
    scores = await db.scores.find(query).sort("score", -1).limit(limit).to_list(limit)
    return [ScoreEntry(**score) for score in scores]

@api_router.get("/leaderboard/level/{level_id}", response_model=List[ScoreEntry])
async def get_level_leaderboard(level_id: int, limit: int = 10):
    """Get leaderboard for specific level"""
    scores = await db.scores.find({"level": level_id}).sort("score", -1).limit(limit).to_list(limit)
    return [ScoreEntry(**score) for score in scores]

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Import datetime at the top
from datetime import datetime