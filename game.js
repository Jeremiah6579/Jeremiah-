const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const hpEl = document.getElementById("hp");
const timeEl = document.getElementById("time");
const messageEl = document.getElementById("message");
const startBtn = document.getElementById("startBtn");

const ARENA = {
  x: 60,
  y: 40,
  w: 360,
  h: 280,
};

const player = {
  x: ARENA.x + ARENA.w / 2,
  y: ARENA.y + ARENA.h / 2,
  r: 8,
  speed: 175,
  hp: 20,
  invuln: 0,
};

const state = {
  running: false,
  timeLeft: 30,
  spawnTimer: 0,
  bullets: [],
  keys: new Set(),
  lastTs: 0,
};

function resetGame() {
  player.x = ARENA.x + ARENA.w / 2;
  player.y = ARENA.y + ARENA.h / 2;
  player.hp = 20;
  player.invuln = 0;
  state.timeLeft = 30;
  state.spawnTimer = 0;
  state.bullets = [];
  hpEl.textContent = String(player.hp);
  timeEl.textContent = state.timeLeft.toFixed(1);
}

function spawnBullet() {
  const edge = Math.floor(Math.random() * 4);
  let x;
  let y;

  if (edge === 0) {
    x = ARENA.x + Math.random() * ARENA.w;
    y = ARENA.y;
  } else if (edge === 1) {
    x = ARENA.x + ARENA.w;
    y = ARENA.y + Math.random() * ARENA.h;
  } else if (edge === 2) {
    x = ARENA.x + Math.random() * ARENA.w;
    y = ARENA.y + ARENA.h;
  } else {
    x = ARENA.x;
    y = ARENA.y + Math.random() * ARENA.h;
  }

  const dx = player.x - x;
  const dy = player.y - y;
  const len = Math.hypot(dx, dy) || 1;
  const speed = 70 + Math.random() * 120;

  state.bullets.push({
    x,
    y,
    vx: (dx / len) * speed,
    vy: (dy / len) * speed,
    r: 5,
  });
}

function clampPlayer() {
  player.x = Math.max(ARENA.x + player.r, Math.min(ARENA.x + ARENA.w - player.r, player.x));
  player.y = Math.max(ARENA.y + player.r, Math.min(ARENA.y + ARENA.h - player.r, player.y));
}

function update(dt) {
  if (!state.running) return;

  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.running = false;
    messageEl.textContent = "You stayed determined and survived. You win!";
    return;
  }

  const xAxis = (state.keys.has("ArrowRight") || state.keys.has("d") ? 1 : 0) -
    (state.keys.has("ArrowLeft") || state.keys.has("a") ? 1 : 0);
  const yAxis = (state.keys.has("ArrowDown") || state.keys.has("s") ? 1 : 0) -
    (state.keys.has("ArrowUp") || state.keys.has("w") ? 1 : 0);

  const moveLen = Math.hypot(xAxis, yAxis) || 1;
  player.x += (xAxis / moveLen) * player.speed * dt;
  player.y += (yAxis / moveLen) * player.speed * dt;
  clampPlayer();

  player.invuln = Math.max(0, player.invuln - dt);

  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    spawnBullet();
    state.spawnTimer = Math.max(0.12, 0.5 - (30 - state.timeLeft) * 0.01);
  }

  for (const bullet of state.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
  }

  state.bullets = state.bullets.filter((b) => {
    const inBounds =
      b.x > ARENA.x - 20 &&
      b.x < ARENA.x + ARENA.w + 20 &&
      b.y > ARENA.y - 20 &&
      b.y < ARENA.y + ARENA.h + 20;

    if (!inBounds) return false;

    const hit = Math.hypot(player.x - b.x, player.y - b.y) < player.r + b.r;
    if (hit && player.invuln <= 0) {
      player.hp -= 1;
      player.invuln = 0.7;
      hpEl.textContent = String(player.hp);
      if (player.hp <= 0) {
        state.running = false;
        messageEl.textContent = "You were defeated... Try again.";
      }
      return false;
    }

    return true;
  });

  timeEl.textContent = state.timeLeft.toFixed(1);
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  for (const bullet of state.bullets) {
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, bullet.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const blinking = player.invuln > 0 && Math.floor(player.invuln * 12) % 2 === 0;
  if (!blinking) {
    ctx.fillStyle = "#ff2a2a";
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function loop(ts) {
  if (!state.lastTs) state.lastTs = ts;
  const dt = Math.min(0.033, (ts - state.lastTs) / 1000);
  state.lastTs = ts;

  update(dt);
  draw();

  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(key)) {
    e.preventDefault();
    state.keys.add(key);
  }
});

window.addEventListener("keyup", (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  state.keys.delete(key);
});

startBtn.addEventListener("click", () => {
  resetGame();
  state.running = true;
  messageEl.textContent = "Stay in the box. Don't get hit.";
});

resetGame();
requestAnimationFrame(loop);
