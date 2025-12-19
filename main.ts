const canvas = document.getElementById("game") as HTMLCanvasElement;
const statusEl = document.getElementById("status") as HTMLDivElement;
const ctx = canvas.getContext("2d");

if (!ctx) {
  throw new Error("Canvasが初期化できません。");
}

type Vector = {
  x: number;
  y: number;
};

type Paddle = {
  position: Vector;
  width: number;
  height: number;
};

type Ball = {
  position: Vector;
  velocity: Vector;
  radius: number;
};

type Block = {
  x: number;
  y: number;
  width: number;
  height: number;
  hue: number;
};

const paddle: Paddle = {
  position: { x: canvas.width / 2, y: canvas.height - 40 },
  width: 120,
  height: 14,
};

const ball: Ball = {
  position: { x: canvas.width / 2, y: canvas.height - 80 },
  velocity: { x: 240, y: -240 },
  radius: 8,
};

const blocks: Block[] = [];
let outs = 0;
const maxOuts = 3;
let lastTimestamp = 0;
let spawnTimer = 0;
let isGameOver = false;
let pointerX = paddle.position.x;
let keyDirection = 0;

const scrollSpeed = 24;
const spawnInterval = 2.2;
const blockRows = 2;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const resetBall = () => {
  ball.position = { x: paddle.position.x, y: canvas.height - 80 };
  const direction = Math.random() < 0.5 ? -1 : 1;
  ball.velocity = { x: 240 * direction, y: -240 };
};

const resetRound = () => {
  paddle.position.x = canvas.width / 2;
  pointerX = paddle.position.x;
  blocks.length = 0;
  resetBall();
};

const spawnBlocks = () => {
  const columnCount = 8;
  const gap = 12;
  const blockWidth = (canvas.width - gap * (columnCount + 1)) / columnCount;
  const blockHeight = 22;
  const rowHeight = blockHeight + gap;

  for (let row = 0; row < blockRows; row += 1) {
    for (let column = 0; column < columnCount; column += 1) {
      if (Math.random() < 0.18) {
        continue;
      }
      const x = gap + column * (blockWidth + gap);
      const y = canvas.height + row * rowHeight + 20;
      blocks.push({
        x,
        y,
        width: blockWidth,
        height: blockHeight,
        hue: 200 + Math.random() * 100,
      });
    }
  }
};

const ballIntersectsRect = (ball: Ball, rect: Block | Paddle) => {
  const closestX = clamp(ball.position.x, rect.position?.x ?? rect.x, (rect.position?.x ?? rect.x) + rect.width);
  const closestY = clamp(ball.position.y, rect.position?.y ?? rect.y, (rect.position?.y ?? rect.y) + rect.height);
  const dx = ball.position.x - closestX;
  const dy = ball.position.y - closestY;
  return dx * dx + dy * dy <= ball.radius * ball.radius;
};

const updateStatus = () => {
  statusEl.textContent = `アウト ${outs}/${maxOuts}`;
};

const handleOut = () => {
  outs += 1;
  if (outs >= maxOuts) {
    isGameOver = true;
  }
  resetRound();
  updateStatus();
};

const update = (delta: number) => {
  if (isGameOver) {
    return;
  }

  const targetX = pointerX + keyDirection * 420 * delta;
  paddle.position.x = clamp(targetX, paddle.width / 2, canvas.width - paddle.width / 2);

  ball.position.x += ball.velocity.x * delta;
  ball.position.y += ball.velocity.y * delta;

  if (ball.position.x - ball.radius < 0) {
    ball.position.x = ball.radius;
    ball.velocity.x *= -1;
  }
  if (ball.position.x + ball.radius > canvas.width) {
    ball.position.x = canvas.width - ball.radius;
    ball.velocity.x *= -1;
  }
  if (ball.position.y - ball.radius < 0) {
    ball.position.y = ball.radius;
    ball.velocity.y *= -1;
  }

  if (ball.position.y - ball.radius > canvas.height) {
    handleOut();
    return;
  }

  const paddleRect = {
    position: {
      x: paddle.position.x - paddle.width / 2,
      y: paddle.position.y - paddle.height / 2,
    },
    width: paddle.width,
    height: paddle.height,
  };

  if (ballIntersectsRect(ball, paddleRect)) {
    ball.position.y = paddleRect.position.y - ball.radius;
    ball.velocity.y = -Math.abs(ball.velocity.y);
    const offset = (ball.position.x - paddle.position.x) / (paddle.width / 2);
    ball.velocity.x = 260 * offset;
  }

  blocks.forEach((block) => {
    block.y -= scrollSpeed * delta;
  });

  spawnTimer += delta;
  if (spawnTimer >= spawnInterval) {
    spawnTimer = 0;
    spawnBlocks();
  }

  for (let index = blocks.length - 1; index >= 0; index -= 1) {
    const block = blocks[index];
    if (block.y + block.height < -40) {
      blocks.splice(index, 1);
      continue;
    }
    if (ballIntersectsRect(ball, block)) {
      blocks.splice(index, 1);
      ball.velocity.y *= -1;
    }
  }

  const paddleHitBlock = blocks.some((block) => {
    const paddleRectSimple = {
      x: paddle.position.x - paddle.width / 2,
      y: paddle.position.y - paddle.height / 2,
      width: paddle.width,
      height: paddle.height,
    };
    return (
      block.x < paddleRectSimple.x + paddleRectSimple.width &&
      block.x + block.width > paddleRectSimple.x &&
      block.y < paddleRectSimple.y + paddleRectSimple.height &&
      block.y + block.height > paddleRectSimple.y
    );
  });

  if (paddleHitBlock) {
    handleOut();
  }
};

const draw = () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(0, canvas.height - 70, canvas.width, 2);
  ctx.restore();

  blocks.forEach((block) => {
    ctx.fillStyle = `hsl(${block.hue} 80% 55%)`;
    ctx.fillRect(block.x, block.y, block.width, block.height);
  });

  ctx.save();
  ctx.fillStyle = "#f97316";
  ctx.fillRect(
    paddle.position.x - paddle.width / 2,
    paddle.position.y - paddle.height / 2,
    paddle.width,
    paddle.height
  );
  ctx.restore();

  ctx.beginPath();
  ctx.fillStyle = "#38bdf8";
  ctx.arc(ball.position.x, ball.position.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();

  if (isGameOver) {
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 42px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ゲームオーバー", canvas.width / 2, canvas.height / 2 - 12);
    ctx.font = "18px sans-serif";
    ctx.fillText("クリックで再開", canvas.width / 2, canvas.height / 2 + 24);
    ctx.restore();
  }
};

const loop = (timestamp: number) => {
  const delta = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  update(delta);
  draw();
  requestAnimationFrame(loop);
};

canvas.addEventListener("mousemove", (event) => {
  const rect = canvas.getBoundingClientRect();
  pointerX = ((event.clientX - rect.left) / rect.width) * canvas.width;
});

canvas.addEventListener("click", () => {
  if (!isGameOver) {
    return;
  }
  outs = 0;
  isGameOver = false;
  resetRound();
  updateStatus();
});

window.addEventListener("keydown", (event) => {
  if (["ArrowLeft", "a", "A"].includes(event.key)) {
    keyDirection = -1;
  }
  if (["ArrowRight", "d", "D"].includes(event.key)) {
    keyDirection = 1;
  }
});

window.addEventListener("keyup", (event) => {
  if (["ArrowLeft", "a", "A", "ArrowRight", "d", "D"].includes(event.key)) {
    keyDirection = 0;
  }
});

updateStatus();
resetRound();
requestAnimationFrame(loop);
