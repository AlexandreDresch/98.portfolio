"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Button } from "../../ui/button";

const WIDTH = 288;
const HEIGHT = 420;
const GROUND_HEIGHT = 48;
const PLAY_HEIGHT = HEIGHT - GROUND_HEIGHT;

const DISK_SIZE = 22;
const DISK_X = 70;

const GRAVITY = 1400;
const FLAP_VELOCITY = -390;
const MAX_FALL_SPEED = 620;

const COLUMN_WIDTH = 50;
const COLUMN_GAP = 118;
const COLUMN_SPACING = 168;
const SCROLL_SPEED = 120;

const BEST_SCORE_KEY = "floppy-disk:best";

type GameState = "ready" | "playing" | "over";

interface Column {
  x: number;
  gapY: number;
  scored: boolean;
}

interface Cloud {
  x: number;
  y: number;
  scale: number;
}

interface World {
  state: GameState;
  diskY: number;
  velocity: number;
  rotation: number;
  columns: Column[];
  clouds: Cloud[];
  groundOffset: number;
  score: number;
  time: number;
}

const bevelOut =
  "shadow-[inset_-1px_-1px_0_#0a0a0a,inset_1px_1px_0_#fff,inset_-2px_-2px_0_#808080,inset_2px_2px_0_#dfdfdf]";
const bevelIn =
  "shadow-[inset_-1px_-1px_0_#fff,inset_1px_1px_0_#808080,inset_-2px_-2px_0_#dfdfdf,inset_2px_2px_0_#0a0a0a]";

function randomGapY(): number {
  const margin = 40;
  return margin + Math.random() * (PLAY_HEIGHT - COLUMN_GAP - margin * 2);
}

function createWorld(): World {
  return {
    state: "ready",
    diskY: PLAY_HEIGHT / 2 - DISK_SIZE / 2,
    velocity: 0,
    rotation: 0,
    columns: [],
    clouds: [
      { x: 30, y: 60, scale: 1 },
      { x: 170, y: 120, scale: 0.7 },
      { x: 250, y: 40, scale: 0.85 },
    ],
    groundOffset: 0,
    score: 0,
    time: 0,
  };
}

function readBestScore(): number {
  if (typeof window === "undefined") return 0;
  const stored = Number(window.localStorage.getItem(BEST_SCORE_KEY));
  return Number.isFinite(stored) ? stored : 0;
}

function drawBevelRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.fillStyle = "#c0c0c0";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(x, y, w, 2);
  ctx.fillRect(x, y, 2, h);
  ctx.fillStyle = "#808080";
  ctx.fillRect(x, y + h - 2, w, 2);
  ctx.fillRect(x + w - 2, y, 2, h);
  ctx.fillStyle = "#0a0a0a";
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x + w - 1, y, 1, h);
}

function drawCloud(ctx: CanvasRenderingContext2D, cloud: Cloud) {
  const s = cloud.scale;
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.ellipse(cloud.x, cloud.y, 26 * s, 12 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(
    cloud.x + 18 * s,
    cloud.y - 8 * s,
    18 * s,
    12 * s,
    0,
    0,
    Math.PI * 2,
  );
  ctx.ellipse(cloud.x + 34 * s, cloud.y, 22 * s, 10 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawColumn(ctx: CanvasRenderingContext2D, column: Column) {
  const { x, gapY } = column;
  const capHeight = 14;
  const capOverhang = 4;

  drawBevelRect(ctx, x, -4, COLUMN_WIDTH, gapY - capHeight + 4);
  drawBevelRect(
    ctx,
    x - capOverhang,
    gapY - capHeight,
    COLUMN_WIDTH + capOverhang * 2,
    capHeight,
  );

  const bottomY = gapY + COLUMN_GAP;
  drawBevelRect(
    ctx,
    x - capOverhang,
    bottomY,
    COLUMN_WIDTH + capOverhang * 2,
    capHeight,
  );
  drawBevelRect(
    ctx,
    x,
    bottomY + capHeight,
    COLUMN_WIDTH,
    PLAY_HEIGHT - bottomY - capHeight + 4,
  );

  ctx.fillStyle = "#0a0a0a";
  for (let y = gapY - capHeight - 22; y > 0; y -= 28) {
    ctx.fillRect(x + 10, y, COLUMN_WIDTH - 20, 3);
  }
  for (let y = bottomY + capHeight + 18; y < PLAY_HEIGHT; y += 28) {
    ctx.fillRect(x + 10, y, COLUMN_WIDTH - 20, 3);
  }
}

function drawDisk(ctx: CanvasRenderingContext2D, y: number, rotation: number) {
  const s = DISK_SIZE;
  ctx.save();
  ctx.translate(DISK_X + s / 2, y + s / 2);
  ctx.rotate(rotation);
  ctx.translate(-s / 2, -s / 2);

  ctx.fillStyle = "#1a1a6e";
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = "#4aa3df";
  ctx.beginPath();
  ctx.moveTo(s - 4, 0);
  ctx.lineTo(s, 0);
  ctx.lineTo(s, 4);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#c8c8c8";
  ctx.fillRect(5, 0, 11, 8);
  ctx.fillStyle = "#7a7a7a";
  ctx.fillRect(11, 1, 3, 6);

  ctx.fillStyle = "#f4f4f4";
  ctx.fillRect(3, 11, s - 6, s - 13);
  ctx.fillStyle = "#c00000";
  ctx.fillRect(3, 11, s - 6, 2);
  ctx.fillStyle = "#808080";
  ctx.fillRect(5, 15, s - 10, 1);
  ctx.fillRect(5, 18, s - 12, 1);

  ctx.strokeStyle = "#000";
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, s - 1, s - 1);

  ctx.restore();
}

function drawGround(ctx: CanvasRenderingContext2D, offset: number) {
  const y = PLAY_HEIGHT;
  ctx.fillStyle = "#c0c0c0";
  ctx.fillRect(0, y, WIDTH, GROUND_HEIGHT);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, y + 1, WIDTH, 2);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, y, WIDTH, 1);

  ctx.fillStyle = "#a8a8a8";
  for (let x = -offset; x < WIDTH; x += 24) {
    ctx.fillRect(x, y + 10, 12, 4);
  }
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, y + 22, WIDTH, 1);
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
) {
  ctx.font = `bold ${size}px "MS Sans Serif", Tahoma, Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#000";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = "#fff";
  ctx.fillText(text, x, y);
}

function render(ctx: CanvasRenderingContext2D, world: World, best: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, PLAY_HEIGHT);
  sky.addColorStop(0, "#1d6fc9");
  sky.addColorStop(1, "#8ec5f0");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, PLAY_HEIGHT);

  world.clouds.forEach((cloud) => drawCloud(ctx, cloud));
  world.columns.forEach((column) => drawColumn(ctx, column));
  drawGround(ctx, world.groundOffset);
  drawDisk(ctx, world.diskY, world.rotation);

  if (world.state === "playing") {
    drawText(ctx, String(world.score), WIDTH / 2, 40, 30);
  }

  if (world.state === "ready") {
    drawText(ctx, "FloppyDisk", WIDTH / 2, 110, 30);
    drawText(ctx, "Tap or press Space", WIDTH / 2, PLAY_HEIGHT - 90, 14);
    drawText(ctx, "to save your data", WIDTH / 2, PLAY_HEIGHT - 70, 14);
  }

  if (world.state === "over") {
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const w = 220;
    const h = 130;
    const x = (WIDTH - w) / 2;
    const y = 110;
    drawBevelRect(ctx, x, y, w, h);
    ctx.fillStyle = "#000080";
    ctx.fillRect(x + 3, y + 3, w - 6, 18);
    ctx.font = 'bold 11px "MS Sans Serif", Tahoma, Arial, sans-serif';
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.fillText("A:\\ Drive Error", x + 8, y + 12);

    ctx.fillStyle = "#000";
    ctx.font = '12px "MS Sans Serif", Tahoma, Arial, sans-serif';
    ctx.fillText("Disk crashed! Data lost.", x + 14, y + 40);
    ctx.fillText(`Score: ${world.score}`, x + 14, y + 62);
    ctx.fillText(`Best:  ${best}`, x + 14, y + 80);
    ctx.textAlign = "center";
    ctx.fillStyle = "#444";
    ctx.fillText("Tap to retry", x + w / 2, y + h - 18);
  }
}

function collides(world: World): boolean {
  const inset = 3;
  const top = world.diskY + inset;
  const bottom = world.diskY + DISK_SIZE - inset;
  const left = DISK_X + inset;
  const right = DISK_X + DISK_SIZE - inset;

  if (bottom >= PLAY_HEIGHT) return true;

  return world.columns.some((column) => {
    const colLeft = column.x - 4;
    const colRight = column.x + COLUMN_WIDTH + 4;
    if (right < colLeft || left > colRight) return false;
    return top < column.gapY || bottom > column.gapY + COLUMN_GAP;
  });
}

function step(world: World, dt: number): void {
  world.time += dt;

  if (world.state === "ready") {
    world.diskY =
      PLAY_HEIGHT / 2 - DISK_SIZE / 2 + Math.sin(world.time * 4) * 6;
    world.groundOffset = (world.groundOffset + SCROLL_SPEED * dt) % 24;
    return;
  }

  if (world.state === "over") {
    if (world.diskY + DISK_SIZE < PLAY_HEIGHT) {
      world.velocity = Math.min(world.velocity + GRAVITY * dt, MAX_FALL_SPEED);
      world.diskY = Math.min(
        world.diskY + world.velocity * dt,
        PLAY_HEIGHT - DISK_SIZE,
      );
      world.rotation = Math.min(world.rotation + 6 * dt, Math.PI / 2);
    }
    return;
  }

  world.velocity = Math.min(world.velocity + GRAVITY * dt, MAX_FALL_SPEED);
  world.diskY = Math.max(world.diskY + world.velocity * dt, -DISK_SIZE);
  world.rotation = Math.max(-0.45, Math.min(Math.PI / 2, world.velocity / 700));

  const dx = SCROLL_SPEED * dt;
  world.groundOffset = (world.groundOffset + dx) % 24;

  world.clouds.forEach((cloud) => {
    cloud.x -= dx * 0.25 * cloud.scale;
    if (cloud.x < -70) {
      cloud.x = WIDTH + 20;
      cloud.y = 30 + Math.random() * 140;
    }
  });

  world.columns.forEach((column) => {
    column.x -= dx;
    if (!column.scored && column.x + COLUMN_WIDTH < DISK_X) {
      column.scored = true;
      world.score += 1;
    }
  });
  world.columns = world.columns.filter((c) => c.x + COLUMN_WIDTH + 8 > 0);

  const last = world.columns[world.columns.length - 1];
  if (!last || last.x < WIDTH - COLUMN_SPACING) {
    world.columns.push({
      x: last ? last.x + COLUMN_SPACING : WIDTH + 40,
      gapY: randomGapY(),
      scored: false,
    });
  }

  if (collides(world)) {
    world.state = "over";
    world.velocity = Math.max(world.velocity, 0);
  }
}

export default function FloppyDisk({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<World>(createWorld());
  const bestRef = useRef(0);
  const overAtRef = useRef(0);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);

  useEffect(() => {
    bestRef.current = readBestScore();
    setBest(bestRef.current);
  }, []);

  const flap = useCallback(() => {
    const world = worldRef.current;

    if (world.state === "over") {
      if (world.time - overAtRef.current < 0.5) return;
      worldRef.current = createWorld();
      setScore(0);
      return;
    }

    if (world.state === "ready") {
      world.state = "playing";
    }

    world.velocity = FLAP_VELOCITY;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = false;

    let frame = 0;
    let last = performance.now();
    let lastScore = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;

      const world = worldRef.current;
      const wasPlaying = world.state === "playing";
      step(world, dt);

      if (wasPlaying && world.state === "over") {
        overAtRef.current = world.time;
        if (world.score > bestRef.current) {
          bestRef.current = world.score;
          setBest(world.score);
          window.localStorage.setItem(BEST_SCORE_KEY, String(world.score));
        }
      }

      if (world.score !== lastScore) {
        lastScore = world.score;
        setScore(world.score);
      }

      render(ctx, world, bestRef.current);
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === "Space" || event.code === "ArrowUp") {
        event.preventDefault();
        flap();
      } else if (event.code === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [flap, onClose]);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="FloppyDisk"
      onClick={(event) => event.stopPropagation()}
      className={`${bevelOut} relative flex size-full max-h-full max-w-[420px] flex-col bg-[#c6c6c6] p-[3px] text-[#111]`}
    >
      <header className="flex items-center justify-between bg-gradient-to-r from-[#000080] to-[#1084d0] px-2 py-1 font-bold text-white">
        <span className="flex min-w-0 items-center gap-2">
          <Image
            width={16}
            height={16}
            src="/icons/floppy-drive.png"
            alt=""
            className="size-4 [image-rendering:pixelated]"
          />
          <span className="truncate">FloppyDisk</span>
        </span>

        <Button
          variant="w98"
          className="flex h-5 w-6 items-center justify-center bg-[#C0C0C0] p-1"
          onClick={onClose}
        >
          <Image
            width={0}
            height={0}
            alt="close icon"
            src="/close.svg"
            className="h-auto w-3"
          />
        </Button>
      </header>

      <div
        className={`${bevelIn} m-[3px] flex min-h-0 flex-1 items-center justify-center bg-black p-[2px]`}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={(event) => {
            event.preventDefault();
            flap();
          }}
          className="block max-h-full max-w-full touch-none select-none [image-rendering:pixelated]"
          style={{ aspectRatio: `${WIDTH} / ${HEIGHT}`, height: "100%" }}
        />
      </div>

      <footer className="flex gap-[3px] text-[12px]">
        <span className={`${bevelIn} flex-1 px-2 py-[2px]`}>
          Score: {score}
        </span>
        <span className={`${bevelIn} flex-1 px-2 py-[2px]`}>Best: {best}</span>
      </footer>
    </section>
  );
}
