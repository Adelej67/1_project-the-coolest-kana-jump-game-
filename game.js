// Kana Jump Game - Escape the Chicken!
// A Stranger Things Inspired Game

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Set canvas size
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Game States
const GAME_STATE = {
    MENU: 'menu',
    PLAYING: 'playing',
    GAME_OVER: 'gameOver',
    LEVEL_UP: 'levelUp'
};

// Game Variables
let gameState = GAME_STATE.MENU;
let selectedCharacter = 'Kana';
let level = 1;
let distance = 1000;1001
let vehiclesLifted = 2000;
let unlockedCharacters = ['Kana'];
let isRaining = false;
let gameStartTime = 0;

// Physics
const GRAVITY = 0.6;
const JUMP_POWER = 15;
const GROUND_LEVEL = canvas.height - 100;

// Player Object
const player = {
    x: canvas.width / 4,
    y: GROUND_LEVEL,
    width: 40,
    height: 50,
    velocityY: 0,
    velocityX: 3,
    isJumping: false,
    isLifting: false,
    liftCounter: 0,
    name: 'Kana',
};

// Ingeborg Object - Friendly Helper
const ingeborg = {
    x: canvas.width + 30,
    y: GROUND_LEVEL + 10,
    width: 45,
    height: 40,
    speed: 1,
    followRange: canvas.width * 2,
    distToPlayer: 0,
    name: 'Ingeborg',
    color: '#c8ff00'
};

// Helpers array
let helpers = [ingeborg];

// Arrays for obstacles and collectibles
let cars = [];
let vehicles = [];
let eggos = [];
let particles = [];

// Input handling
const keys = {};
window.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;

    if (e.key === ' ' && gameState === GAME_STATE.PLAYING && !player.isJumping) {
        player.velocityY = -JUMP_POWER;
        player.isJumping = true;
    }

    if ((e.key === 'Shift' || e.key === 'shift') && gameState === GAME_STATE.PLAYING) {
        player.isLifting = true;
        player.liftCounter = 30;
    }
});

window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
});

// Character Selection
document.querySelectorAll('.charBtn').forEach(btn => {
    btn.addEventListener('click', () => {
        const char = btn.dataset.char;
        const isUnlocked = btn.dataset.unlocked === 'true' || unlockedCharacters.includes(char);

        if (!isUnlocked) return;

        selectedCharacter = char;
        document.querySelectorAll('.charBtn').forEach(b => b.style.background = 'transparent');
        btn.style.background = '#7eb4be';
        btn.style.color = '#1a1a2e';
        document.getElementById('startBtn').disabled = false;
    });

    if (unlockedCharacters.includes(btn.dataset.char)) {
        btn.classList.remove('locked');
        btn.dataset.unlocked = 'true';
    }
});

// Start Button
document.getElementById('startBtn').addEventListener('click', startGame);

function startGame() {
    document.getElementById('startScreen').style.display = 'none';
    gameState = GAME_STATE.PLAYING;
    player.name = selectedCharacter;
    level = Math.max(level, 1);
    distance = 0;
    vehiclesLifted = 0;
    gameStartTime = Date.now();
    resetLevel();
}

// Restart Button
document.getElementById('restartBtn').addEventListener('click', () => {
    document.getElementById('gameOverScreen').classList.remove('show');
    document.getElementById('startScreen').style.display = 'flex';
    gameState = GAME_STATE.MENU;
});

// Continue Button (Level Up)
document.getElementById('continueBtn').addEventListener('click', () => {
    document.getElementById('levelUpScreen').classList.remove('show');
    cars = [];
    vehicles = [];
    eggos = [];
    gameState = GAME_STATE.PLAYING;
});

function resetLevel() {
    cars = [];
    vehicles = [];
    eggos = [];
    particles = [];
    player.y = GROUND_LEVEL;
    player.velocityY = 0;
    player.isJumping = false;
    helpers.forEach((helper, i) => {
        helper.x = player.x - 50 - i * 30;
    });
    ingeborg.speed = 1 + level * 0.2;
    isRaining = Math.random() > 0.7;
}

// Game Loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

function update() {
    if (gameState !== GAME_STATE.PLAYING) return;

    // Check for 30 second restart
    if (Date.now() - gameStartTime > 30000) {
        endGame();
        return;
    }

    // Update player physics
    player.velocityY += GRAVITY;
    player.y += player.velocityY;

    // Ground collision
    if (player.y >= GROUND_LEVEL) {
        player.y = GROUND_LEVEL;
        player.velocityY = 0;
        player.isJumping = false;
    }

    // Update distance
    distance += player.velocityX;
    document.getElementById('distance').textContent = Math.floor(distance / 10);
    document.getElementById('level').textContent = level;
    document.getElementById('vehicles').textContent = vehiclesLifted;
    document.getElementById('playerName').textContent = player.name;

    // Spawn cars (obstacles on ground)
    if (Math.random() < 0.02 + level * 0.005) {
        const randomVehicleType = Math.random();
        const color = randomVehicleType < 0.6 ? '#4e0707' : '#4848ab';
        const width = randomVehicleType < 0.6 ? 60 : 80;

        cars.push({
            x: canvas.width,
            y: GROUND_LEVEL + 15,
            width: width,
            height: 30,
            speed: 4 + level,
            color: color,
            isLiftable: randomVehicleType > 0.5
        });
    }

    // Spawn vehicles for lifting
    if (Math.random() < 0.005 + level * 0.001) {
        vehicles.push({
            x: canvas.width,
            y: GROUND_LEVEL - 100,
            width: 70,
            height: 50,
            velocityY: 0,
            isBeingLifted: false,
            liftedBy: null,
            color: '#bcca3d'
        });
    }

    // Update cars
    cars = cars.filter(car => {
        car.x -= car.speed;
        
        // Collision with player
        if (checkCollision(player, car)) {
            if (player.isJumping && player.velocityY > 0 && player.y < car.y) {
                car.x = -100; // Remove car
                return false;
            } else if (!player.isJumping) {
                // No death - just a small jump penalty
                player.velocityY = -JUMP_POWER * 0.5;
            }
        }
        return car.x > -100;
    });

    // Update vehicles
    vehicles = vehicles.filter(vehicle => {
        vehicle.velocityY += GRAVITY * 0.5;
        vehicle.y += vehicle.velocityY;

        if (vehicle.y > canvas.height) {
            return false;
        }

        // Collision with player (lifting)
        if (checkCollision(player, vehicle) && player.isLifting && !vehicle.isBeingLifted) {
            vehicle.isBeingLifted = true;
            vehicle.liftedBy = player;
            vehiclesLifted++;
        }

        if (vehicle.isBeingLifted) {
            vehicle.x = player.x + 30;
            vehicle.y = player.y - 60;
        }

        return true;
    });

    // Update Helpers AI - Friendly Followers
    helpers.forEach(helper => {
        helper.distToPlayer = Math.abs(helper.x - player.x);

        if (helper.distToPlayer > 20) { // Keep close distance
            if (helper.x > player.x + 20) {
                helper.x -= helper.speed;
            } else if (helper.x < player.x - 20) {
                helper.x += helper.speed;
            }
        }

        // Helper help - Boost when close
        if (helper.distToPlayer < 50) {
            player.velocityX = 3 + 1; // Speed up the game
        } else {
            player.velocityX = 3;
        }

        if (checkCollision(player, helper)) {
            player.velocityY -= 5; // Extra jump boost
            vehiclesLifted += 10; // Bonus points
            // Don't reset position
        }
    });

    // Spawn Eggo Waffles if raining
    if (isRaining && Math.random() < 0.1) {
        eggos.push({
            x: Math.random() * canvas.width,
            y: -20,
            width: 20,
            height: 15,
            speed: 2
        });
    }

    // Update Eggo Waffles
    eggos = eggos.filter(eggo => {
        eggo.y += eggo.speed;

        // Collision with player (collect)
        if (checkCollision(player, eggo)) {
            vehiclesLifted += 0.5; // Small bonus
            return false;
        }

        return eggo.y < canvas.height;
    });

    // No level up checks - level increases on death
}

function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

function levelUp() {
    gameState = GAME_STATE.LEVEL_UP;
    level++;

    // Unlock next character
    const characterOrder = ['Will', 'Lucas', 'Max', 'Mike', 'Dustin'];
    if (!unlockedCharacters.includes(characterOrder[level - 1])) {
        unlockedCharacters.push(characterOrder[level - 1]);
        document.getElementById('unlockedCharMsg').textContent = `Unlocked: ${characterOrder[level - 1]}!`;

        // Update UI
        document.querySelectorAll('.charBtn').forEach(btn => {
            if (btn.dataset.char === characterOrder[level - 1]) {
                btn.classList.remove('locked');
                btn.dataset.unlocked = 'true';
            }
        });
    }

    document.getElementById('levelUpScreen').classList.add('show');
}

function endGame() {
    level += 1;

    // Unlock next character
    const characterOrder = ['Will', 'Lucas', 'Max', 'Mike', 'Dustin'];
    if (level <= characterOrder.length && !unlockedCharacters.includes(characterOrder[level - 1])) {
        unlockedCharacters.push(characterOrder[level - 1]);

        // Update UI
        document.querySelectorAll('.charBtn').forEach(btn => {
            if (btn.dataset.char === characterOrder[level - 1]) {
                btn.classList.remove('locked');
                btn.dataset.unlocked = 'true';
            }
        });
    }

    gameState = GAME_STATE.GAME_OVER;
    document.getElementById('finalLevel').textContent = level;
    document.getElementById('finalDistance').textContent = Math.floor(distance / 10);
    document.getElementById('finalVehicles').textContent = Math.floor(vehiclesLifted);
    document.getElementById('gameOverScreen').classList.add('show');

    // Show friend selection
    const availableFriends = unlockedCharacters.filter(char => char !== player.name && !helpers.some(h => h.name === char));
    if (availableFriends.length > 0) {
        document.getElementById('friendSelect').style.display = 'block';
        const friendButtons = document.getElementById('friendButtons');
        friendButtons.innerHTML = '';
        availableFriends.forEach(friend => {
            const btn = document.createElement('button');
            btn.className = 'friendBtn';
            btn.textContent = friend;
            btn.dataset.friend = friend;
            btn.addEventListener('click', () => chooseFriend(friend));
            friendButtons.appendChild(btn);
        });
    } else {
        document.getElementById('friendSelect').style.display = 'none';
    }
}

function chooseFriend(friend) {
    // Add new helper
    const newHelper = {
        x: player.x - 50 - helpers.length * 30,
        y: GROUND_LEVEL + 10,
        width: 45,
        height: 40,
        speed: 1,
        followRange: canvas.width * 2,
        distToPlayer: 0,
        name: friend,
        color: '#c8ff00'
    };
    helpers.push(newHelper);

    // Hide friend select
    document.getElementById('friendSelect').style.display = 'none';
}

function draw() {
    // Clear canvas
    ctx.fillStyle = 'rgba(15, 52, 96, 0.1)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (gameState === GAME_STATE.PLAYING) {
        // Draw ground
        ctx.fillStyle = '#333';
        ctx.fillRect(0, GROUND_LEVEL + 50, canvas.width, canvas.height);

        ctx.fillStyle = '#555';
        ctx.fillRect(0, GROUND_LEVEL + 48, canvas.width, 2);

        // Draw road markings
        ctx.fillStyle = '#ffcc00';
        for (let i = 0; i < canvas.width; i += 50) {
            ctx.fillRect((i - (distance % 50)) % canvas.width, GROUND_LEVEL + 60, 30, 3);
        }

        // Draw cars
        cars.forEach(car => {
            ctx.fillStyle = car.color;
            ctx.fillRect(car.x, car.y, car.width, car.height);
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.strokeRect(car.x, car.y, car.width, car.height);

            // Windows
            ctx.fillStyle = '#00d4ff';
            ctx.fillRect(car.x + 5, car.y + 5, 10, 8);
            ctx.fillRect(car.x + car.width - 15, car.y + 5, 10, 8);
        });

        // Draw vehicles
        vehicles.forEach(vehicle => {
            ctx.fillStyle = vehicle.color;
            ctx.fillRect(vehicle.x, vehicle.y, vehicle.width, vehicle.height);
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.strokeRect(vehicle.x, vehicle.y, vehicle.width, vehicle.height);

            // Stripes to show it's a vehicle
            ctx.fillStyle = '#ff6600';
            for (let i = 0; i < vehicle.width; i += 15) {
                ctx.fillRect(vehicle.x + i, vehicle.y, 5, vehicle.height);
            }
        });

        // Draw Eggo Waffles
        eggos.forEach(eggo => {
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(eggo.x, eggo.y, eggo.width, eggo.height);
            ctx.strokeStyle = '#ff6600';
            ctx.lineWidth = 1;
            ctx.strokeRect(eggo.x, eggo.y, eggo.width, eggo.height);
        });

        // Draw player
        if (Math.floor(Date.now() / 100) % 2 === 0 || player.isJumping) {
            ctx.fillStyle = player.color;
            ctx.fillRect(player.x, player.y, player.width, player.height);

            // Eyes
            ctx.fillStyle = '#fff';
            ctx.fillRect(player.x + 10, player.y + 10, 8, 8);
            ctx.fillRect(player.x + 22, player.y + 10, 8, 8);
            ctx.fillStyle = '#000';
            ctx.fillRect(player.x + 12, player.y + 12, 4, 4);
            ctx.fillRect(player.x + 24, player.y + 12, 4, 4);

            // Mouth
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(player.x + 20, player.y + 28, 4, 0, Math.PI);
            ctx.stroke();

            // Lifting indicator
            if (player.isLifting && player.liftCounter > 0) {
                ctx.fillStyle = '#ffff00';
                ctx.font = 'bold 20px Arial';
                ctx.fillText('⚡', player.x + 5, player.y - 10);
                player.liftCounter--;
            }
        }

        // Draw Helpers
        helpers.forEach(drawHelper);

        // Draw weather indicator
        if (isRaining) {
            ctx.fillStyle = 'rgba(0, 212, 255, 0.3)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
    }
}

function drawHelper(helper) {
    // Draw Helper - Human-like character
    ctx.fillStyle = '#ffdbac'; // Skin color for head
    ctx.beginPath();
    ctx.arc(helper.x, helper.y - 20, 10, 0, Math.PI * 2);
    ctx.fill();

    // Hair (brown for Ingeborg, maybe different for others)
    ctx.fillStyle = '#8B4513';
    ctx.beginPath();
    ctx.arc(helper.x, helper.y - 25, 12, 0, Math.PI);
    ctx.fill();

    // Body
    ctx.fillStyle = '#00ff00'; // Green dress
    ctx.fillRect(helper.x - 10, helper.y - 10, 20, 20);

    // Arms
    ctx.strokeStyle = '#ffdbac';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(helper.x - 10, helper.y - 5);
    ctx.lineTo(helper.x - 15, helper.y + 5);
    ctx.moveTo(helper.x + 10, helper.y - 5);
    ctx.lineTo(helper.x + 15, helper.y + 5);
    ctx.stroke();

    // Legs
    ctx.beginPath();
    ctx.moveTo(helper.x - 5, helper.y + 10);
    ctx.lineTo(helper.x - 5, helper.y + 25);
    ctx.moveTo(helper.x + 5, helper.y + 10);
    ctx.lineTo(helper.x + 5, helper.y + 25);
    ctx.stroke();
}

// Start the game loop
        if (isRaining) {
            ctx.fillStyle = 'rgba(0, 212, 255, 0.3)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
    }
}

// Start the game loop
gameLoop();
