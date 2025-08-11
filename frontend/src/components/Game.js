import React, { useRef, useEffect, useState } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';

const Game = () => {
  const canvasRef = useRef(null);
  const gameRef = useRef(null);
  const [gameState, setGameState] = useState({
    level: 1,
    rings: 0,
    lives: 3,
    score: 0,
    isPaused: false,
    gameOver: false
  });

  useEffect(() => {
    const canvas = canvasRef.current;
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
        
        // Load images
        this.loadAssets();
        
        // Initialize game objects
        this.player = new Player(100, 400, this);
        this.currentLevel = new Level(1, this);
        
        // Game loop
        this.gameLoop = this.gameLoop.bind(this);
        this.setupControls();
        this.gameLoop();
      }

      loadAssets() {
        this.playerSprite = new Image();
        this.playerSprite.src = 'https://customer-assets.emergentagent.com/job_11e5a80f-6635-4ca4-a58a-dc8ce6447e51/artifacts/8gf8py25_image.png';
        
        this.ringSprite = new Image();
        this.ringSprite.src = 'https://customer-assets.emergentagent.com/job_sprite-runner-1/artifacts/9hp3rutv_image.png';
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
        if (gameState.isPaused || gameState.gameOver) return;
        
        this.player.update();
        this.currentLevel.update();
        this.updateCamera();
        
        // Update game state
        setGameState(prev => ({
          ...prev,
          rings: this.player.rings,
          score: this.player.score,
          lives: this.player.lives
        }));
      }

      updateCamera() {
        // Follow player with smooth camera
        const targetX = this.player.x - this.canvas.width / 2;
        this.camera.x += (targetX - this.camera.x) * 0.1;
        
        // Keep camera within level bounds
        this.camera.x = Math.max(0, Math.min(this.camera.x, this.currentLevel.width - this.canvas.width));
      }

      render() {
        // Clear canvas
        this.ctx.fillStyle = '#87CEEB';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Save context for camera transform
        this.ctx.save();
        this.ctx.translate(-this.camera.x, -this.camera.y);
        
        // Render level
        this.currentLevel.render(this.ctx);
        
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
        this.direction = 1; // 1 for right, -1 for left
      }

      update() {
        this.handleInput();
        this.applyPhysics();
        this.checkCollisions();
        this.collectRings();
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
          // Release spin dash
          this.vx = this.spinDashCharge * this.direction * 2;
          this.spinDashCharge = 0;
          this.isSpinDashing = false;
        }
        
        // Limit horizontal speed
        this.vx = Math.max(-this.speed, Math.min(this.speed, this.vx));
      }

      applyPhysics() {
        // Apply gravity
        this.vy += this.game.gravity;
        
        // Apply friction
        this.vx *= this.game.friction;
        
        // Update position
        this.x += this.vx;
        this.y += this.vy;
      }

      checkCollisions() {
        const platforms = this.game.currentLevel.platforms;
        this.onGround = false;
        
        for (let platform of platforms) {
          if (this.x < platform.x + platform.width &&
              this.x + this.width > platform.x &&
              this.y < platform.y + platform.height &&
              this.y + this.height > platform.y) {
            
            // Landing on top of platform
            if (this.vy > 0 && this.y < platform.y) {
              this.y = platform.y - this.height;
              this.vy = 0;
              this.onGround = true;
            }
          }
        }
        
        // Ground collision
        if (this.y > 500) {
          this.y = 500;
          this.vy = 0;
          this.onGround = true;
        }
        
        // Side boundaries
        if (this.x < 0) this.x = 0;
        if (this.x > this.game.currentLevel.width - this.width) {
          this.x = this.game.currentLevel.width - this.width;
        }
      }

      collectRings() {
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
        
        // Flip sprite if moving left
        if (this.direction === -1) {
          ctx.scale(-1, 1);
          ctx.translate(-this.x - this.width, 0);
        }
        
        // Spin effect when spin dashing
        if (this.isSpinDashing) {
          ctx.save();
          ctx.translate(this.x + this.width/2, this.y + this.height/2);
          ctx.rotate(this.spinDashCharge * 0.5);
          ctx.translate(-this.width/2, -this.height/2);
        }
        
        // Draw player sprite or fallback rectangle
        if (this.game.playerSprite.complete) {
          ctx.drawImage(this.game.playerSprite, 
            this.direction === -1 ? 0 : this.x, 
            this.y, 
            this.width, 
            this.height);
        } else {
          ctx.fillStyle = '#0066FF';
          ctx.fillRect(this.x, this.y, this.width, this.height);
        }
        
        if (this.isSpinDashing) {
          ctx.restore();
        }
        
        ctx.restore();
      }
    }

    // Level class
    class Level {
      constructor(levelNumber, game) {
        this.levelNumber = levelNumber;
        this.game = game;
        this.width = 3000;
        this.height = 600;
        this.platforms = [];
        this.rings = [];
        this.generateLevel();
      }

      generateLevel() {
        // Generate platforms
        this.platforms = [
          { x: 200, y: 450, width: 200, height: 20 },
          { x: 500, y: 350, width: 150, height: 20 },
          { x: 800, y: 400, width: 180, height: 20 },
          { x: 1100, y: 300, width: 120, height: 20 },
          { x: 1350, y: 380, width: 200, height: 20 },
          { x: 1700, y: 280, width: 150, height: 20 },
          { x: 2000, y: 320, width: 180, height: 20 },
          { x: 2300, y: 400, width: 200, height: 20 },
          { x: 2600, y: 250, width: 150, height: 20 }
        ];
        
        // Generate rings
        this.rings = [
          { x: 250, y: 400, collected: false },
          { x: 300, y: 380, collected: false },
          { x: 550, y: 300, collected: false },
          { x: 600, y: 280, collected: false },
          { x: 850, y: 350, collected: false },
          { x: 900, y: 330, collected: false },
          { x: 1150, y: 250, collected: false },
          { x: 1400, y: 330, collected: false },
          { x: 1450, y: 310, collected: false },
          { x: 1750, y: 230, collected: false },
          { x: 2050, y: 270, collected: false },
          { x: 2100, y: 250, collected: false },
          { x: 2350, y: 350, collected: false },
          { x: 2400, y: 330, collected: false },
          { x: 2650, y: 200, collected: false }
        ];
      }

      update() {
        // Level-specific updates can go here
      }

      render(ctx) {
        // Draw platforms
        ctx.fillStyle = '#8B4513';
        for (let platform of this.platforms) {
          ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
        }
        
        // Draw rings
        for (let ring of this.rings) {
          if (!ring.collected) {
            if (this.game.ringSprite.complete) {
              ctx.drawImage(this.game.ringSprite, ring.x, ring.y, 30, 30);
            } else {
              ctx.fillStyle = '#FFD700';
              ctx.beginPath();
              ctx.arc(ring.x + 15, ring.y + 15, 15, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        
        // Draw ground
        ctx.fillStyle = '#228B22';
        ctx.fillRect(0, 520, this.width, 80);
      }
    }

    // Initialize game
    gameRef.current = new PlatformerGame(canvas, ctx);

    return () => {
      // Cleanup
      window.removeEventListener('keydown', () => {});
      window.removeEventListener('keyup', () => {});
    };
  }, []);

  const togglePause = () => {
    setGameState(prev => ({ ...prev, isPaused: !prev.isPaused }));
  };

  const restartGame = () => {
    setGameState({
      level: 1,
      rings: 0,
      lives: 3,
      score: 0,
      isPaused: false,
      gameOver: false
    });
    // Reinitialize game
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    gameRef.current = new PlatformerGame(canvas, ctx);
  };

  return (
    <div className="flex flex-col items-center min-h-screen bg-gradient-to-b from-blue-400 to-blue-600 p-4">
      <Card className="mb-4 p-4 bg-white/90 backdrop-blur">
        <div className="flex justify-between items-center gap-8 text-lg font-bold">
          <div>Level: {gameState.level}</div>
          <div>Rings: {gameState.rings}</div>
          <div>Score: {gameState.score}</div>
          <div>Lives: {gameState.lives}</div>
        </div>
      </Card>

      <div className="relative border-4 border-gray-800 rounded-lg overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          className="block bg-sky-300"
        />
        
        {gameState.isPaused && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Card className="p-6 text-center">
              <h2 className="text-2xl font-bold mb-4">Game Paused</h2>
              <Button onClick={togglePause}>Resume</Button>
            </Card>
          </div>
        )}
        
        {gameState.gameOver && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <Card className="p-6 text-center">
              <h2 className="text-2xl font-bold mb-4">Game Over</h2>
              <p className="mb-4">Final Score: {gameState.score}</p>
              <Button onClick={restartGame}>Play Again</Button>
            </Card>
          </div>
        )}
      </div>

      <Card className="mt-4 p-4 bg-white/90 backdrop-blur max-w-md">
        <h3 className="font-bold mb-2">Controls:</h3>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div><strong>W:</strong> Jump</div>
          <div><strong>A:</strong> Move Left</div>
          <div><strong>D:</strong> Move Right</div>
          <div><strong>S:</strong> Spin Dash</div>
        </div>
      </Card>

      <div className="flex gap-4 mt-4">
        <Button onClick={togglePause} variant="outline">
          {gameState.isPaused ? 'Resume' : 'Pause'}
        </Button>
        <Button onClick={restartGame} variant="outline">
          Restart
        </Button>
      </div>
    </div>
  );
};

export default Game;