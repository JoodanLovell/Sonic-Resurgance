import React, { useRef, useEffect, useState } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Game = () => {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [gameState, setGameState] = useState({
    level: 1,
    rings: 0,
    lives: 3,
    score: 0,
    isPaused: false,
    gameOver: false,
    playerName: 'Player',
    maxLevelReached: 1,
    completedLevels: [],
    totalRingsCollected: 0,
    levelComplete: false,
    showLevelComplete: false,
    playerAnimation: 'idle'
  });

  const [playerProgress, setPlayerProgress] = useState(null);

  // Load player progress on mount
  useEffect(() => {
    loadPlayerProgress();
  }, []);

  const loadPlayerProgress = async () => {
    try {
      const response = await axios.get(`${API}/player/progress/${gameState.playerName}`);
      const progress = response.data;
      
      setPlayerProgress(progress);
      setGameState(prev => ({
        ...prev,
        level: progress.current_level,
        maxLevelReached: progress.max_level_reached,
        completedLevels: progress.completed_levels,
        totalRingsCollected: progress.total_rings_collected,
        score: progress.total_score
      }));
    } catch (error) {
      console.error('Failed to load progress:', error);
    }
  };

  const saveProgress = async (updates) => {
    try {
      await axios.put(`${API}/player/progress/${gameState.playerName}`, updates);
    } catch (error) {
      console.error('Failed to save progress:', error);
    }
  };

  const completeLevel = async (levelId, rings, score, timeTaken) => {
    try {
      const response = await axios.post(
        `${API}/levels/${levelId}/complete?player_name=${gameState.playerName}`,
        {
          level_id: levelId,
          rings_collected: rings,
          score: score,
          time_taken: timeTaken
        }
      );

      // Submit score to leaderboard
      await axios.post(`${API}/scores`, {
        player_name: gameState.playerName,
        level: levelId,
        score: score,
        rings_collected: rings,
        time_taken: timeTaken
      });

      return response.data;
    } catch (error) {
      console.error('Failed to complete level:', error);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    
    // Set canvas size
    canvas.width = 1200;
    canvas.height = 600;

    // Game class
    class PlatformerGame {
      constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.camera = { x: 0, y: 0 };
        this.keys = {};
        this.gravity = 0.8;
        this.friction = 0.85;
        this.startTime = Date.now();
        this.currentLevel = null; // Initialize as null
        
        // Load images
        this.loadAssets();
        
        // Initialize game objects
        this.player = new Player(100, 400, this);
        
        // Load level asynchronously
        this.initializeLevel(gameState.level);
        
        // Game loop
        this.gameLoop = this.gameLoop.bind(this);
        this.setupControls();
        this.gameLoop();
      }

      async initializeLevel(levelId) {
        await this.loadLevel(levelId);
      }

      loadAssets() {
        this.playerSprite = new Image();
        this.playerSprite.src = 'https://customer-assets.emergentagent.com/job_11e5a80f-6635-4ca4-a58a-dc8ce6447e51/artifacts/8gf8py25_image.png';
        this.playerSprite.onload = () => {
          console.log('Player sprite loaded successfully');
          this.playerSpriteLoaded = true;
        };
        this.playerSprite.onerror = () => {
          console.log('Using fallback player animation');
          this.playerSpriteLoaded = false;
        };
        
        this.ringSprite = new Image();
        this.ringSprite.src = 'https://customer-assets.emergentagent.com/job_sprite-runner-1/artifacts/9hp3rutv_image.png';
        this.ringSprite.onload = () => {
          console.log('Ring sprite loaded successfully');
          this.ringSpriteLoaded = true;
        };
        this.ringSprite.onerror = () => {
          console.log('Using fallback ring animation');
          this.ringSpriteLoaded = false;
        };
        
        // Set initial state
        this.playerSpriteLoaded = false;
        this.ringSpriteLoaded = false;
      }

      async loadLevel(levelId) {
        try {
          const response = await axios.get(`${API}/levels/${levelId}`);
          this.currentLevel = new Level(response.data, this);
        } catch (error) {
          console.error('Failed to load level:', error);
          // Fallback to default level
          this.currentLevel = new Level({
            id: levelId,
            name: `Level ${levelId}`,
            platforms: [
              { x: 200, y: 450, width: 200, height: 20 },
              { x: 500, y: 350, width: 150, height: 20 },
              { x: 800, y: 400, width: 180, height: 20 }
            ],
            rings: [
              { x: 250, y: 400 },
              { x: 550, y: 300 },
              { x: 850, y: 350 }
            ],
            width: 3000,
            background_color: "#87CEEB"
          }, this);
        }
      }

      setupControls() {
        window.addEventListener('keydown', (e) => {
          this.keys[e.key.toLowerCase()] = true;
        });
        
        window.addEventListener('keyup', (e) => {
          this.keys[e.key.toLowerCase()] = false;
        });
      }

      gameLoop() {
        this.update();
        this.render();
        requestAnimationFrame(this.gameLoop);
      }

      update() {
        if (gameState.isPaused || gameState.gameOver || !this.currentLevel) return;
        
        this.player.update();
        this.currentLevel.update();
        this.updateCamera();
        this.checkLevelComplete();
        
        // Update game state
        setGameState(prev => ({
          ...prev,
          rings: this.player.rings,
          score: this.player.score,
          lives: this.player.lives,
          playerAnimation: this.player.currentAnimation
        }));
      }

      checkLevelComplete() {
        // Check if player reached the end of the level
        if (this.currentLevel && this.player.x >= this.currentLevel.width - 200 && !gameState.levelComplete) {
          this.completeLevelHandler();
        }
      }

      async completeLevelHandler() {
        const timeTaken = (Date.now() - this.startTime) / 1000;
        
        setGameState(prev => ({ 
          ...prev, 
          levelComplete: true,
          showLevelComplete: true
        }));

        // Save level completion
        const result = await completeLevel(
          gameState.level,
          this.player.rings,
          this.player.score,
          timeTaken
        );

        if (result) {
          setGameState(prev => ({
            ...prev,
            maxLevelReached: result.next_level
          }));
        }
      }

      updateCamera() {
        if (!this.currentLevel) return;
        
        // Follow player with smooth camera
        const targetX = this.player.x - this.canvas.width / 2;
        this.camera.x += (targetX - this.camera.x) * 0.1;
        
        // Keep camera within level bounds
        this.camera.x = Math.max(0, Math.min(this.camera.x, this.currentLevel.width - this.canvas.width));
      }

      render() {
        // Dynamic gradient background based on level
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        
        if (gameState.level === 1) {
          gradient.addColorStop(0, '#87CEEB');
          gradient.addColorStop(1, '#98FB98');
        } else if (gameState.level === 2) {
          gradient.addColorStop(0, '#8B4513');
          gradient.addColorStop(1, '#D2691E');
        } else if (gameState.level === 3) {
          gradient.addColorStop(0, '#87CEFA');
          gradient.addColorStop(1, '#E0E6FF');
        }
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Save context for camera transform
        this.ctx.save();
        this.ctx.translate(-this.camera.x, -this.camera.y);
        
        // Render level
        if (this.currentLevel) {
          this.currentLevel.render(this.ctx);
        }
        
        // Render player
        this.player.render(this.ctx);
        
        // Restore context
        this.ctx.restore();
      }
    }

    // Player class
    class Player {
      constructor(x, y, game) {
        this.x = x;
        this.y = y;
        this.game = game;
        this.width = 40;
        this.height = 40;
        this.vx = 0;
        this.vy = 0;
        this.speed = 8;
        this.jumpPower = 15;
        this.onGround = false;
        this.rings = 0;
        this.score = 0;
        this.lives = 3;
        this.spinDashCharge = 0;
        this.isSpinDashing = false;
        this.direction = 1;
        
        // Animation properties
        this.animationFrame = 0;
        this.animationTimer = 0;
        this.animationSpeed = 0.2;
        this.currentAnimation = 'idle';
        this.animations = {
          idle: { frames: 1, speed: 0.1 },
          running: { frames: 4, speed: 0.15 },
          jumping: { frames: 1, speed: 0.1 },
          spinning: { frames: 8, speed: 0.3 }
        };
      }

      update() {
        this.handleInput();
        this.applyPhysics();
        this.checkCollisions();
        this.collectRings();
        this.updateAnimation();
      }

      updateAnimation() {
        // Determine current animation based on player state
        let newAnimation = 'idle';
        
        if (this.isSpinDashing) {
          newAnimation = 'spinning';
        } else if (!this.onGround) {
          newAnimation = 'jumping';
        } else if (Math.abs(this.vx) > 1) {
          newAnimation = 'running';
        }
        
        // Change animation if different
        if (newAnimation !== this.currentAnimation) {
          this.currentAnimation = newAnimation;
          this.animationFrame = 0;
          this.animationTimer = 0;
        }
        
        // Update animation frame
        this.animationTimer += this.animations[this.currentAnimation].speed;
        if (this.animationTimer >= 1) {
          this.animationTimer = 0;
          this.animationFrame = (this.animationFrame + 1) % this.animations[this.currentAnimation].frames;
        }
      }

      handleInput() {
        const keys = this.game.keys;
        
        // Horizontal movement
        if (keys['a']) {
          this.vx -= 1;
          this.direction = -1;
        }
        if (keys['d']) {
          this.vx += 1;
          this.direction = 1;
        }
        
        // Jump
        if (keys['w'] && this.onGround) {
          this.vy = -this.jumpPower;
          this.onGround = false;
        }
        
        // Spin dash
        if (keys['s'] && this.onGround) {
          this.spinDashCharge += 0.5;
          this.isSpinDashing = true;
          if (this.spinDashCharge > 10) this.spinDashCharge = 10;
        } else if (this.isSpinDashing && this.spinDashCharge > 0) {
          this.vx = this.spinDashCharge * this.direction * 2;
          this.spinDashCharge = 0;
          this.isSpinDashing = false;
        }
        
        this.vx = Math.max(-this.speed, Math.min(this.speed, this.vx));
      }

      applyPhysics() {
        this.vy += this.game.gravity;
        this.vx *= this.game.friction;
        this.x += this.vx;
        this.y += this.vy;
      }

      checkCollisions() {
        if (!this.game.currentLevel) return;
        
        const platforms = this.game.currentLevel.platforms;
        this.onGround = false;
        
        for (let platform of platforms) {
          if (this.x < platform.x + platform.width &&
              this.x + this.width > platform.x &&
              this.y < platform.y + platform.height &&
              this.y + this.height > platform.y) {
            
            if (this.vy > 0 && this.y < platform.y) {
              this.y = platform.y - this.height;
              this.vy = 0;
              this.onGround = true;
            }
          }
        }
        
        if (this.y > 500) {
          this.y = 500;
          this.vy = 0;
          this.onGround = true;
        }
        
        if (this.x < 0) this.x = 0;
        if (this.x > this.game.currentLevel.width - this.width) {
          this.x = this.game.currentLevel.width - this.width;
        }
      }

      collectRings() {
        if (!this.game.currentLevel) return;
        
        const rings = this.game.currentLevel.rings;
        for (let i = rings.length - 1; i >= 0; i--) {
          const ring = rings[i];
          if (!ring.collected &&
              this.x < ring.x + 30 &&
              this.x + this.width > ring.x &&
              this.y < ring.y + 30 &&
              this.y + this.height > ring.y) {
            
            ring.collected = true;
            this.rings++;
            this.score += 10;
            rings.splice(i, 1);
          }
        }
      }

      render(ctx) {
        ctx.save();
        
        // Handle sprite flipping for direction
        if (this.direction === -1) {
          ctx.scale(-1, 1);
          ctx.translate(-(this.x + this.width), 0);
        }
        
        // Spin dash visual effect
        if (this.isSpinDashing) {
          ctx.save();
          ctx.translate(this.x + this.width/2, this.y + this.height/2);
          ctx.rotate(this.spinDashCharge * 0.5);
          ctx.translate(-this.width/2, -this.height/2);
        }
        
        // Render player with animations
        if (this.game.playerSpriteLoaded && this.game.playerSprite.complete && this.game.playerSprite.naturalWidth > 0) {
          this.renderAnimatedSprite(ctx);
        } else {
          // Fallback animated rectangle
          this.renderAnimatedFallback(ctx);
        }
        
        if (this.isSpinDashing) {
          // Add spin dash effect
          ctx.strokeStyle = '#FFD700';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(this.width/2, this.height/2, this.width/2 + 5 + Math.sin(this.animationFrame * 0.5) * 3, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        
        ctx.restore();
      }

      renderAnimatedSprite(ctx) {
        const spriteWidth = this.game.playerSprite.naturalWidth;
        const spriteHeight = this.game.playerSprite.naturalHeight;
        
        // For now, we'll use the single sprite with color variations for animation effect
        ctx.drawImage(
          this.game.playerSprite,
          this.direction === -1 ? 0 : this.x,
          this.y,
          this.width,
          this.height
        );
        
        // Add animation effects with overlays
        this.addAnimationEffects(ctx);
      }

      addAnimationEffects(ctx) {
        const x = this.direction === -1 ? 0 : this.x;
        
        switch (this.currentAnimation) {
          case 'running':
            // Add running dust effect
            if (this.animationFrame % 2 === 0) {
              ctx.fillStyle = 'rgba(139, 69, 19, 0.6)';
              ctx.fillRect(x - 5, this.y + this.height - 5, 15, 8);
            }
            // Add speed lines
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
            ctx.lineWidth = 2;
            for (let i = 0; i < 3; i++) {
              ctx.beginPath();
              ctx.moveTo(x - 10 - (i * 8), this.y + 5 + (i * 8));
              ctx.lineTo(x - 20 - (i * 8), this.y + 8 + (i * 8));
              ctx.stroke();
            }
            break;
            
          case 'jumping':
            // Add jump trail effect
            ctx.fillStyle = 'rgba(0, 102, 255, 0.3)';
            ctx.beginPath();
            ctx.ellipse(x + this.width/2, this.y + this.height + 5, 
                       this.width/2, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            break;
            
          case 'spinning':
            // Add spin blur effect
            ctx.fillStyle = 'rgba(0, 102, 255, 0.4)';
            ctx.beginPath();
            ctx.arc(x + this.width/2, this.y + this.height/2, 
                   this.width/2 + 3, 0, Math.PI * 2);
            ctx.fill();
            break;
        }
      }

      renderAnimatedFallback(ctx) {
        const x = this.direction === -1 ? 0 : this.x;
        let color = '#0066FF';
        
        // Change color based on animation
        switch (this.currentAnimation) {
          case 'running':
            color = this.animationFrame % 2 === 0 ? '#0066FF' : '#0080FF';
            break;
          case 'jumping':
            color = '#00AAFF';
            break;
          case 'spinning':
            color = this.animationFrame % 2 === 0 ? '#FF6600' : '#FF8800';
            break;
          default:
            color = '#0066FF';
        }
        
        ctx.fillStyle = color;
        
        if (this.currentAnimation === 'spinning') {
          // Draw spinning circle
          ctx.beginPath();
          ctx.arc(x + this.width/2, this.y + this.height/2, this.width/2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Draw rectangle with animation variations
          const heightVariation = this.currentAnimation === 'running' ? 
            Math.sin(this.animationFrame * 2) * 2 : 0;
          
          ctx.fillRect(x, this.y + heightVariation, this.width, this.height - heightVariation);
        }
        
        // Add animation-specific effects
        this.addAnimationEffects(ctx);
      }
    }

    // Level class
    class Level {
      constructor(levelData, game) {
        this.game = game;
        this.id = levelData.id;
        this.name = levelData.name || `Level ${levelData.id}`;
        this.width = levelData.width || 3000;
        this.height = levelData.height || 600;
        this.platforms = levelData.platforms || [];
        this.rings = levelData.rings || [];
        this.backgroundColor = levelData.background_color || '#87CEEB';
      }

      update() {
        // Level-specific updates
      }

      render(ctx) {
        // Draw platforms
        ctx.fillStyle = gameState.level === 1 ? '#8B4513' : 
                        gameState.level === 2 ? '#696969' : '#DDA0DD';
        for (let platform of this.platforms) {
          ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        }
        
        // Draw rings
        for (let ring of this.rings) {
          if (!ring.collected) {
            if (this.game.ringSpriteLoaded && this.game.ringSprite.complete) {
              ctx.drawImage(this.game.ringSprite, ring.x, ring.y, 30, 30);
            } else {
              // Animated fallback ring
              ctx.fillStyle = '#FFD700';
              const pulseSize = 15 + Math.sin(Date.now() * 0.005) * 3;
              ctx.beginPath();
              ctx.arc(ring.x + 15, ring.y + 15, pulseSize, 0, Math.PI * 2);
              ctx.fill();
              
              // Add sparkle effect
              ctx.fillStyle = '#FFFF00';
              ctx.beginPath();
              ctx.arc(ring.x + 15, ring.y + 15, pulseSize * 0.6, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        
        // Draw ground
        const groundColor = gameState.level === 1 ? '#228B22' : 
                           gameState.level === 2 ? '#8B4513' : '#E6E6FA';
        ctx.fillStyle = groundColor;
        ctx.fillRect(0, 520, this.width, 80);
      }
    }

    // Initialize game
    try {
      gameRef.current = new PlatformerGame(canvas, ctx);
    } catch (error) {
      console.error('Failed to initialize game:', error);
    }

    return () => {
      window.removeEventListener('keydown', () => {});
      window.removeEventListener('keyup', () => {});
    };
  }, [gameState.level]);

  const togglePause = () => {
    setGameState(prev => ({ ...prev, isPaused: !prev.isPaused }));
  };

  const restartLevel = () => {
    setGameState(prev => ({
      ...prev,
      rings: 0,
      score: prev.totalRingsCollected * 10, // Keep overall progress
      lives: 3,
      levelComplete: false,
      showLevelComplete: false
    }));
    
    // Reinitialize game
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    gameRef.current = new PlatformerGame(canvas, ctx);
  };

  const nextLevel = () => {
    if (gameState.level < gameState.maxLevelReached) {
      setGameState(prev => ({
        ...prev,
        level: prev.level + 1,
        levelComplete: false,
        showLevelComplete: false,
        rings: 0
      }));
      
      saveProgress({ current_level: gameState.level + 1 });
    }
  };

  const selectLevel = (levelId) => {
    if (levelId <= gameState.maxLevelReached) {
      setGameState(prev => ({
        ...prev,
        level: levelId,
        levelComplete: false,
        showLevelComplete: false,
        rings: 0
      }));
      
      saveProgress({ current_level: levelId });
    }
  };

  const getLevelName = (levelId) => {
    const names = {
      1: "Green Hill Zone",
      2: "Marble Zone", 
      3: "Sky Zone"
    };
    return names[levelId] || `Level ${levelId}`;
  };

  return (
    <div className="flex flex-col items-center min-h-screen bg-gradient-to-br from-blue-900 via-purple-800 to-indigo-900 p-4">
      {/* Enhanced UI Stats */}
      <Card className="mb-4 p-4 bg-white/95 backdrop-blur border-2 border-blue-300 shadow-2xl">
        <div className="flex justify-between items-center gap-8 text-lg font-bold">
          <div className="text-blue-600">Level: {gameState.level} - {getLevelName(gameState.level)}</div>
          <div className="text-yellow-600">Rings: {gameState.rings}</div>
          <div className="text-green-600">Score: {gameState.score}</div>
          <div className="text-red-600">Lives: {gameState.lives}</div>
          <div className="text-purple-600">Max Level: {gameState.maxLevelReached}</div>
          <div className="text-orange-600 text-sm">
            Animation: <span className="capitalize">{gameState.playerAnimation || 'idle'}</span>
          </div>
        </div>
      </Card>

      {/* Level Selection */}
      <Card className="mb-4 p-3 bg-white/90 backdrop-blur border border-gray-300">
        <div className="flex gap-2">
          <span className="font-semibold mr-2">Levels:</span>
          {[1, 2, 3].map(levelId => (
            <Button
              key={levelId}
              size="sm"
              variant={gameState.level === levelId ? "default" : "outline"}
              onClick={() => selectLevel(levelId)}
              disabled={levelId > gameState.maxLevelReached}
              className={`min-w-[80px] ${
                levelId <= gameState.maxLevelReached 
                  ? 'hover:scale-105 transition-transform' 
                  : 'opacity-50 cursor-not-allowed'
              }`}
            >
              {levelId}
            </Button>
          ))}
        </div>
      </Card>

      <div className="relative border-4 border-gray-800 rounded-lg overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          className="block bg-sky-300"
          style={{
            imageRendering: 'pixelated',
            imageRendering: '-moz-crisp-edges',
            imageRendering: 'crisp-edges'
          }}
        />
        
        {gameState.isPaused && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Card className="p-6 text-center bg-white/95 backdrop-blur">
              <h2 className="text-2xl font-bold mb-4">Game Paused</h2>
              <Button onClick={togglePause} className="bg-blue-600 hover:bg-blue-700">Resume</Button>
            </Card>
          </div>
        )}
        
        {gameState.showLevelComplete && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Card className="p-6 text-center bg-white/95 backdrop-blur border-2 border-green-400">
              <h2 className="text-3xl font-bold mb-4 text-green-600">Level Complete! 🎉</h2>
              <p className="mb-2">Rings Collected: {gameState.rings}</p>
              <p className="mb-4">Score: {gameState.score}</p>
              <div className="flex gap-4">
                {gameState.level < 3 && (
                  <Button 
                    onClick={nextLevel}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    Next Level
                  </Button>
                )}
                <Button 
                  onClick={restartLevel}
                  variant="outline"
                >
                  Replay Level
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>

      <Card className="mt-4 p-4 bg-white/95 backdrop-blur max-w-md border border-gray-300">
        <h3 className="font-bold mb-2 text-center">Controls:</h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><strong className="text-blue-600">W:</strong> Jump</div>
          <div><strong className="text-blue-600">A:</strong> Move Left</div>
          <div><strong className="text-blue-600">D:</strong> Move Right</div>
          <div><strong className="text-blue-600">S:</strong> Spin Dash (Hold & Release)</div>
        </div>
      </Card>

      <div className="flex gap-4 mt-4">
        <Button 
          onClick={togglePause} 
          variant="outline"
          className="bg-blue-100 hover:bg-blue-200 border-blue-300"
        >
          {gameState.isPaused ? 'Resume' : 'Pause'}
        </Button>
        <Button 
          onClick={restartLevel} 
          variant="outline"
          className="bg-red-100 hover:bg-red-200 border-red-300"
        >
          Restart Level
        </Button>
        <Button
          onClick={loadPlayerProgress}
          variant="outline"
          className="bg-green-100 hover:bg-green-200 border-green-300"
        >
          Sync Progress
        </Button>
      </div>
    </div>
  );
};

export default Game;