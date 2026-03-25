const road = document.getElementById("road");
const player = document.getElementById("player");

const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const levelEl = document.getElementById("level");
const coinsEl = document.getElementById("coins");
const bestScoreEl = document.getElementById("bestScore");
const bossStatusEl = document.getElementById("bossStatus");

const finalScoreEl = document.getElementById("finalScore");
const finalBestEl = document.getElementById("finalBest");

const startScreen = document.getElementById("startScreen");
const countdownScreen = document.getElementById("countdownScreen");
const countdownNumber = document.getElementById("countdownNumber");
const pauseScreen = document.getElementById("pauseScreen");
const gameOverScreen = document.getElementById("gameOverScreen");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const restartBtn = document.getElementById("restartBtn");

const leftBtn = document.getElementById("leftBtn");
const rightBtn = document.getElementById("rightBtn");
const nitroBtn = document.getElementById("nitroBtn");
const nitroFill = document.getElementById("nitroFill");

const engineSound = document.getElementById("engineSound");
const coinSound = document.getElementById("coinSound");
const crashSound = document.getElementById("crashSound");

const leftTrees = document.getElementById("leftTrees");
const rightTrees = document.getElementById("rightTrees");

let roadWidth = road.clientWidth;
let roadHeight = road.clientHeight;

let playerX = 0;
let moveLeft = false;
let moveRight = false;

let score = 0;
let lives = 3;
let coins = 0;
let level = 1;

let normalSpeed = 5;
let gameSpeed = 5;
let nitro = 100;
let nitroActive = false;

let gameRunning = false;
let isPaused = false;
let animationId = null;

let enemySpawnCounter = 0;
let coinSpawnCounter = 0;
let bossSpawnedForLevel = false;

let bestScore = Number(localStorage.getItem("bestScore")) || 0;

const enemies = [];
const coinItems = [];
const bosses = [];

const laneCenters = [16.66, 50, 83.33];
const enemyColors = [
  ["#1e90ff", "#0047ab"],
  ["#9c27b0", "#5e1380"],
  ["#00c853", "#087f23"],
  ["#ff9800", "#d36200"],
  ["#ff4081", "#ad1457"]
];

function updateHUD() {
  scoreEl.textContent = score;
  livesEl.textContent = lives;
  levelEl.textContent = level;
  coinsEl.textContent = coins;
  bestScoreEl.textContent = bestScore;
  nitroFill.style.width = nitro + "%";
  bossStatusEl.textContent = bosses.length ? "Bor" : "Yo‘q";
}

function setPlayerPosition() {
  player.style.left = playerX + "px";
}

function getLaneLeft(percent, width) {
  return (roadWidth * percent / 100) - (width / 2);
}

function buildCar(element, isBoss = false) {
  element.innerHTML = `
    <div class="car-top"></div>
    <div class="car-glass front"></div>
    <div class="car-glass back"></div>
    <div class="wheel wheel-1"></div>
    <div class="wheel wheel-2"></div>
    <div class="wheel wheel-3"></div>
    <div class="wheel wheel-4"></div>
    <div class="light light-left"></div>
    <div class="light light-right"></div>
  `;

  if (isBoss) {
    element.style.background = "linear-gradient(to bottom, #e100ff, #5300a8)";
  }
}

function createEnemy() {
  const enemy = document.createElement("div");
  enemy.className = "enemy";
  buildCar(enemy);

  const colors = enemyColors[Math.floor(Math.random() * enemyColors.length)];
  enemy.style.background = `linear-gradient(to bottom, ${colors[0]}, ${colors[1]})`;

  const lane = laneCenters[Math.floor(Math.random() * laneCenters.length)];
  enemy.style.left = getLaneLeft(lane, 56) + "px";
  enemy.style.top = "-120px";

  road.appendChild(enemy);
  enemies.push(enemy);
}

function createCoin() {
  const coin = document.createElement("div");
  coin.className = "coin";

  const lane = laneCenters[Math.floor(Math.random() * laneCenters.length)];
  coin.style.left = getLaneLeft(lane, 34) + "px";
  coin.style.top = "-40px";

  road.appendChild(coin);
  coinItems.push(coin);
}

function createBoss() {
  const boss = document.createElement("div");
  boss.className = "boss";
  buildCar(boss, true);

  const lane = laneCenters[Math.floor(Math.random() * laneCenters.length)];
  boss.style.left = getLaneLeft(lane, 78) + "px";
  boss.style.top = "-170px";
  boss.dataset.hp = String(2 + level);

  road.appendChild(boss);
  bosses.push(boss);
  updateHUD();
}

function isCollide(a, b) {
  const aRect = a.getBoundingClientRect();
  const bRect = b.getBoundingClientRect();

  return !(
    aRect.bottom < bRect.top ||
    aRect.top > bRect.bottom ||
    aRect.right < bRect.left ||
    aRect.left > bRect.right
  );
}

function createExplosion(x, y) {
  const boom = document.createElement("div");
  boom.className = "explosion";
  boom.style.left = x + "px";
  boom.style.top = y + "px";
  road.appendChild(boom);

  setTimeout(() => boom.remove(), 450);
}

function playSound(audio) {
  if (!audio) return;
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

function startEngineSound() {
  engineSound.volume = 0.25;
  engineSound.play().catch(() => {});
}

function stopEngineSound() {
  engineSound.pause();
  engineSound.currentTime = 0;
}

function saveBestScore() {
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem("bestScore", bestScore);
  }
}

function createTrees() {
  leftTrees.innerHTML = "";
  rightTrees.innerHTML = "";

  for (let i = 0; i < 9; i++) {
    const leftTree = document.createElement("div");
    leftTree.className = "tree";
    leftTree.style.left = "18px";
    leftTree.style.top = i * 90 + "px";
    leftTree.innerHTML = `<div class="tree-top"></div><div class="tree-log"></div>`;
    leftTrees.appendChild(leftTree);

    const rightTree = document.createElement("div");
    rightTree.className = "tree";
    rightTree.style.right = "18px";
    rightTree.style.top = i * 90 + "px";
    rightTree.innerHTML = `<div class="tree-top"></div><div class="tree-log"></div>`;
    rightTrees.appendChild(rightTree);
  }
}

function moveTrees() {
  const allTrees = document.querySelectorAll(".tree");
  allTrees.forEach(tree => {
    let top = parseFloat(tree.style.top);
    top += gameSpeed * 0.9;

    if (top > roadHeight + 30) {
      top = -50;
    }

    tree.style.top = top + "px";
  });
}

function resetGame() {
  enemies.forEach(e => e.remove());
  coinItems.forEach(c => c.remove());
  bosses.forEach(b => b.remove());
  document.querySelectorAll(".explosion").forEach(e => e.remove());

  enemies.length = 0;
  coinItems.length = 0;
  bosses.length = 0;

  score = 0;
  lives = 3;
  coins = 0;
  level = 1;
  normalSpeed = 5;
  gameSpeed = 5;
  nitro = 100;
  nitroActive = false;
  enemySpawnCounter = 0;
  coinSpawnCounter = 0;
  bossSpawnedForLevel = false;
  isPaused = false;

  roadWidth = road.clientWidth;
  roadHeight = road.clientHeight;
  playerX = roadWidth / 2 - player.offsetWidth / 2;

  setPlayerPosition();
  createTrees();
  updateHUD();
}

function gameOver() {
  gameRunning = false;
  cancelAnimationFrame(animationId);
  stopEngineSound();
  saveBestScore();
  updateHUD();

  finalScoreEl.textContent = score;
  finalBestEl.textContent = bestScore;
  gameOverScreen.classList.remove("hidden");
}

function movePlayerCar() {
  if (moveLeft) playerX -= 7;
  if (moveRight) playerX += 7;

  const minX = roadWidth * 0.18 + 4;
  const maxX = roadWidth * 0.82 - player.offsetWidth - 4;

  if (playerX < minX) playerX = minX;
  if (playerX > maxX) playerX = maxX;

  setPlayerPosition();
}

function moveEnemies() {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const enemy = enemies[i];
    let top = parseFloat(enemy.style.top);
    top += gameSpeed;
    enemy.style.top = top + "px";

    if (isCollide(player, enemy)) {
      createExplosion(enemy.offsetLeft - 14, enemy.offsetTop - 8);
      playSound(crashSound);

      enemy.remove();
      enemies.splice(i, 1);
      lives--;
      updateHUD();

      if (lives <= 0) {
        gameOver();
        return;
      }
    } else if (top > roadHeight) {
      enemy.remove();
      enemies.splice(i, 1);
      score += 10;

      if (score % 100 === 0) {
        level++;
        normalSpeed += 0.8;
        bossSpawnedForLevel = false;
      }

      if (score > bestScore) bestScore = score;
      updateHUD();
    }
  }
}

function moveCoins() {
  for (let i = coinItems.length - 1; i >= 0; i--) {
    const coin = coinItems[i];
    let top = parseFloat(coin.style.top);
    top += gameSpeed;
    coin.style.top = top + "px";

    if (isCollide(player, coin)) {
      coin.remove();
      coinItems.splice(i, 1);
      coins++;
      score += 5;
      nitro += 12;
      if (nitro > 100) nitro = 100;

      playSound(coinSound);

      if (score > bestScore) bestScore = score;
      updateHUD();
    } else if (top > roadHeight) {
      coin.remove();
      coinItems.splice(i, 1);
    }
  }
}

function moveBosses() {
  for (let i = bosses.length - 1; i >= 0; i--) {
    const boss = bosses[i];
    let top = parseFloat(boss.style.top);
    top += gameSpeed + 1.2;
    boss.style.top = top + "px";

    if (isCollide(player, boss)) {
      createExplosion(boss.offsetLeft - 8, boss.offsetTop - 6);
      playSound(crashSound);

      boss.remove();
      bosses.splice(i, 1);
      lives -= 2;
      if (lives < 0) lives = 0;
      updateHUD();

      if (lives <= 0) {
        gameOver();
        return;
      }
    } else if (top > roadHeight) {
      boss.remove();
      bosses.splice(i, 1);
      score += 35;
      if (score > bestScore) bestScore = score;
      updateHUD();
    }
  }
}

function spawnObjects() {
  enemySpawnCounter++;
  coinSpawnCounter++;

  const enemyRate = Math.max(28, 64 - level * 4);
  const coinRate = 92;

  if (enemySpawnCounter >= enemyRate) {
    createEnemy();
    enemySpawnCounter = 0;
  }

  if (coinSpawnCounter >= coinRate) {
    createCoin();
    coinSpawnCounter = 0;
  }

  if (level >= 2 && !bossSpawnedForLevel && level % 2 === 0) {
    createBoss();
    bossSpawnedForLevel = true;
  }
}

function handleNitro() {
  if (nitroActive && nitro > 0) {
    gameSpeed = normalSpeed + 4.5;
    nitro -= 0.8;

    if (nitro <= 0) {
      nitro = 0;
      nitroActive = false;
      gameSpeed = normalSpeed;
    }
  } else {
    gameSpeed = normalSpeed;
    nitro += 0.07;
    if (nitro > 100) nitro = 100;
  }

  updateHUD();
}

function gameLoop() {
  if (!gameRunning || isPaused) return;

  movePlayerCar();
  moveEnemies();
  moveCoins();
  moveBosses();
  spawnObjects();
  moveTrees();
  handleNitro();

  animationId = requestAnimationFrame(gameLoop);
}

function pauseGame() {
  if (!gameRunning) return;
  isPaused = true;
  cancelAnimationFrame(animationId);
  engineSound.pause();
  pauseScreen.classList.remove("hidden");
}

function resumeGame() {
  if (!gameRunning) return;
  isPaused = false;
  pauseScreen.classList.add("hidden");
  engineSound.play().catch(() => {});
  gameLoop();
}

function togglePause() {
  if (!gameRunning) return;
  if (isPaused) resumeGame();
  else pauseGame();
}

function startCountdown() {
  startScreen.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  gameOverScreen.classList.add("hidden");
  countdownScreen.classList.remove("hidden");

  const values = ["3", "2", "1", "GO!"];
  let index = 0;

  countdownNumber.textContent = values[index];

  const timer = setInterval(() => {
    index++;
    if (index < values.length) {
      countdownNumber.textContent = values[index];
      countdownNumber.style.animation = "none";
      void countdownNumber.offsetWidth;
      countdownNumber.style.animation = "popCount 0.9s ease";
    } else {
      clearInterval(timer);
      countdownScreen.classList.add("hidden");
      gameRunning = true;
      startEngineSound();
      gameLoop();
    }
  }, 800);
}

function startGame() {
  resetGame();
  startCountdown();
}

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", togglePause);
resumeBtn.addEventListener("click", resumeGame);

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft") moveLeft = true;
  if (e.key === "ArrowRight") moveRight = true;
  if (e.code === "Space" && nitro > 0) nitroActive = true;
  if (e.key.toLowerCase() === "p") togglePause();
});

document.addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft") moveLeft = false;
  if (e.key === "ArrowRight") moveRight = false;
  if (e.code === "Space") nitroActive = false;
});

function leftOn() { moveLeft = true; }
function leftOff() { moveLeft = false; }
function rightOn() { moveRight = true; }
function rightOff() { moveRight = false; }
function nitroOn() { if (nitro > 0) nitroActive = true; }
function nitroOff() { nitroActive = false; }

leftBtn.addEventListener("touchstart", leftOn);
leftBtn.addEventListener("touchend", leftOff);
rightBtn.addEventListener("touchstart", rightOn);
rightBtn.addEventListener("touchend", rightOff);
nitroBtn.addEventListener("touchstart", nitroOn);
nitroBtn.addEventListener("touchend", nitroOff);

leftBtn.addEventListener("mousedown", leftOn);
leftBtn.addEventListener("mouseup", leftOff);
leftBtn.addEventListener("mouseleave", leftOff);

rightBtn.addEventListener("mousedown", rightOn);
rightBtn.addEventListener("mouseup", rightOff);
rightBtn.addEventListener("mouseleave", rightOff);

nitroBtn.addEventListener("mousedown", nitroOn);
nitroBtn.addEventListener("mouseup", nitroOff);
nitroBtn.addEventListener("mouseleave", nitroOff);

window.addEventListener("resize", () => {
  roadWidth = road.clientWidth;
  roadHeight = road.clientHeight;
});

createTrees();
updateHUD();
playerX = road.clientWidth / 2 - player.offsetWidth / 2;
setPlayerPosition();