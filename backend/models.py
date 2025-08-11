from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
import uuid

class Platform(BaseModel):
    x: float
    y: float
    width: float
    height: float

class Ring(BaseModel):
    x: float
    y: float
    collected: bool = False

class Enemy(BaseModel):
    x: float
    y: float
    type: str
    direction: int = 1

class Level(BaseModel):
    id: int
    name: str
    platforms: List[Platform]
    rings: List[Ring]
    enemies: List[Enemy] = []
    width: float = 3000
    height: float = 600
    background_color: str = "#87CEEB"

class PlayerProgress(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    player_name: str
    current_level: int = 1
    max_level_reached: int = 1
    total_rings_collected: int = 0
    total_score: int = 0
    completed_levels: List[int] = []
    level_best_scores: dict = {}
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class PlayerProgressCreate(BaseModel):
    player_name: str

class PlayerProgressUpdate(BaseModel):
    current_level: Optional[int] = None
    max_level_reached: Optional[int] = None
    total_rings_collected: Optional[int] = None
    total_score: Optional[int] = None
    completed_levels: Optional[List[int]] = None
    level_best_scores: Optional[dict] = None

class ScoreEntry(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    player_name: str
    level: int
    score: int
    rings_collected: int
    time_taken: float
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class ScoreEntryCreate(BaseModel):
    player_name: str
    level: int
    score: int
    rings_collected: int
    time_taken: float

class LevelCompletion(BaseModel):
    level_id: int
    rings_collected: int
    score: int
    time_taken: float