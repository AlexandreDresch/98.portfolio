"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { Button } from "../ui/button";

type CameraStatus = "idle" | "requesting" | "live" | "denied" | "unsupported";
type Resolution = "160x120" | "320x240";
type FacingMode = "user" | "environment";

interface Snapshot {
  id: number;
  url: string;
  takenAt: Date;
}

const RESOLUTIONS: Record<Resolution, { width: number; height: number }> = {
  "160x120": { width: 160, height: 120 },
  "320x240": { width: 320, height: 240 },
};

const FPS = 12;
const LEVELS = 6;
const MAX_SNAPSHOTS = 8;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => v / 16 - 0.5,
);

const bevelOut =
  "shadow-[inset_-1px_-1px_0_#0a0a0a,inset_1px_1px_0_#fff,inset_-2px_-2px_0_#808080,inset_2px_2px_0_#dfdfdf]";
const bevelIn =
  "shadow-[inset_-1px_-1px_0_#fff,inset_1px_1px_0_#808080,inset_-2px_-2px_0_#dfdfdf,inset_2px_2px_0_#0a0a0a]";
const buttonClass = `${bevelOut} bg-[#c6c6c6] px-3 py-1 text-[13px] text-[#111] disabled:text-[#808080]`;

function pad(value: number) {
  return value.toString().padStart(2, "0");
}

function formatStamp(date: Date) {
  return (
    `${pad(date.getMonth() + 1)}/${pad(date.getDate())}/98 ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

function applyRetroFilter(image: ImageData, frame: number) {
  const { data, width, height } = image;
  const step = 255 / (LEVELS - 1);
  const cx = width / 2;
  const cy = height / 2;
  const maxDist = Math.sqrt(cx * cx + cy * cy);
  const exposure = 1 + Math.sin(frame / 23) * 0.04;
  const glitchRow =
    Math.random() < 0.06 ? Math.floor(Math.random() * height) : -1;
  const glitchSize = 3 + Math.floor(Math.random() * 6);

  for (let y = 0; y < height; y++) {
    const scanline = y % 2 === 0 ? 1 : 0.86;
    const inGlitch =
      glitchRow >= 0 && y >= glitchRow && y < glitchRow + glitchSize;

    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      r = ((r - 128) * 1.25 + 128 + 10) * exposure;
      g = ((g - 128) * 1.25 + 128 + 10) * exposure;
      b = ((b - 128) * 1.25 + 128 + 10) * exposure;

      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      r = (r * 0.55 + luma * 0.45) * 0.92;
      g = (g * 0.55 + luma * 0.45) * 1.04;
      b = (b * 0.55 + luma * 0.45) * 0.98 + 6;

      const noise = (Math.random() - 0.5) * (luma < 80 ? 34 : 20);
      r += noise;
      g += noise;
      b += noise;

      const dx = x - cx;
      const dy = y - cy;
      const vignette =
        1 - Math.pow(Math.sqrt(dx * dx + dy * dy) / maxDist, 2.2) * 0.65;

      let shade = scanline * vignette;
      if (inGlitch) shade *= 1.18;

      const dither = BAYER[(y % 4) * 4 + (x % 4)] * step;
      data[i] = Math.round((r * shade + dither) / step) * step;
      data[i + 1] = Math.round((g * shade + dither) / step) * step;
      data[i + 2] = Math.round((b * shade + dither) / step) * step;
    }

    if (inGlitch) {
      const offset = (4 + Math.floor(Math.random() * 10)) * 4;
      const start = y * width * 4;
      const row = data.slice(start, start + width * 4);
      data.set(row.subarray(0, width * 4 - offset), start + offset);
    }
  }
}

function drawOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: number,
  date: Date,
) {
  const fontSize = Math.max(7, Math.round(height / 15));
  ctx.font = `bold ${fontSize}px "Courier New", monospace`;
  ctx.textBaseline = "bottom";

  const stamp = formatStamp(date);
  ctx.fillStyle = "#000";
  ctx.fillText(stamp, 5, height - 3);
  ctx.fillStyle = "#ffb000";
  ctx.fillText(stamp, 4, height - 4);

  if (Math.floor(frame / (FPS / 2)) % 2 === 0) {
    ctx.fillStyle = "#e01010";
    ctx.fillRect(width - fontSize - 4, 4, fontSize - 2, fontSize - 2);
  }
}

interface PocketCameraProps {
  onClose: () => void;
}

export default function PocketCamera({ onClose }: PocketCameraProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const snapshotsRef = useRef<Snapshot[]>([]);

  const [status, setStatus] = useState<CameraStatus>("idle");
  const [resolution, setResolution] = useState<Resolution>("160x120");
  const [facingMode, setFacingMode] = useState<FacingMode>("user");
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [preview, setPreview] = useState<Snapshot | null>(null);
  const [flash, setFlash] = useState(0);

  snapshotsRef.current = snapshots;

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(
    async (mode: FacingMode = facingMode) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("unsupported");
        return;
      }

      stopStream();
      setStatus("requesting");

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: mode,
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
        streamRef.current = stream;

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => undefined);
        }
        setStatus("live");
      } catch (error) {
        const name = error instanceof DOMException ? error.name : "";
        setStatus(
          name === "NotFoundError" || name === "OverconstrainedError"
            ? "unsupported"
            : "denied",
        );
      }
    },
    [facingMode, stopStream],
  );

  useEffect(() => {
    if (status !== "live") return;

    const canvas = canvasRef.current;
    const video = videoRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !video || !ctx) return;

    const { width, height } = RESOLUTIONS[resolution];
    canvas.width = width;
    canvas.height = height;
    ctx.imageSmoothingEnabled = true;

    let frame = 0;
    let rafId = 0;
    let last = 0;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (now - last < 1000 / FPS) return;
      last = now;
      if (video.readyState < 2 || !video.videoWidth) return;

      const targetRatio = width / height;
      const sourceRatio = video.videoWidth / video.videoHeight;
      let sw = video.videoWidth;
      let sh = video.videoHeight;
      if (sourceRatio > targetRatio) sw = sh * targetRatio;
      else sh = sw / targetRatio;
      const sx = (video.videoWidth - sw) / 2;
      const sy = (video.videoHeight - sh) / 2;

      ctx.save();
      if (facingMode === "user") {
        ctx.translate(width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
      ctx.restore();

      const image = ctx.getImageData(0, 0, width, height);
      applyRetroFilter(image, frame);
      ctx.putImageData(image, 0, 0);
      drawOverlay(ctx, width, height, frame, new Date());
      frame++;
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [status, resolution, facingMode]);

  useEffect(() => {
    return () => {
      stopStream();
      snapshotsRef.current.forEach((snapshot) =>
        URL.revokeObjectURL(snapshot.url),
      );
    };
  }, [stopStream]);

  const takeSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas || status !== "live") return;

    setFlash((n) => n + 1);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const snapshot: Snapshot = {
        id: Date.now(),
        url: URL.createObjectURL(blob),
        takenAt: new Date(),
      };
      setSnapshots((current) => {
        const next = [snapshot, ...current];
        next
          .slice(MAX_SNAPSHOTS)
          .forEach((old) => URL.revokeObjectURL(old.url));
        return next.slice(0, MAX_SNAPSHOTS);
      });
    }, "image/png");
  };

  const switchCamera = () => {
    const next: FacingMode = facingMode === "user" ? "environment" : "user";
    setFacingMode(next);
    void startCamera(next);
  };

  const deleteSnapshot = (snapshot: Snapshot) => {
    URL.revokeObjectURL(snapshot.url);
    setSnapshots((current) => current.filter((s) => s.id !== snapshot.id));
    setPreview(null);
  };

  const handleClose = () => {
    stopStream();
    onClose();
  };

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Camera"
      onClick={(event) => event.stopPropagation()}
      className={`${bevelOut} relative flex max-h-full w-full max-w-[560px] flex-col bg-[#c6c6c6] p-[3px] text-[#111]`}
    >
      <header className="flex items-center justify-between bg-gradient-to-r from-[#000080] to-[#1084d0] px-2 py-1 font-bold text-white">
        <span className="flex items-center gap-2 truncate">
          <Image
            width={16}
            height={16}
            src="/icons/camera.png"
            alt=""
            className="size-4"
          />
          WebCam
        </span>

        <Button
          variant="w98"
          className="bg-[#C0C0C0] w-6 h-5 p-1 flex items-center justify-center"
          onClick={handleClose}
        >
          <Image
            width={0}
            height={0}
            alt="close icon"
            src="/close.svg"
            className="w-3 h-auto"
          />
        </Button>
      </header>

      <div className="flex flex-col gap-2 overflow-y-auto p-2">
        <div className={`${bevelIn} relative bg-black p-[2px]`}>
          <video ref={videoRef} playsInline muted className="hidden" />

          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#101010]">
            <canvas
              ref={canvasRef}
              className={`size-full [image-rendering:pixelated] ${status === "live" ? "" : "hidden"}`}
            />

            {status !== "live" && (
              <CameraMessage
                status={status}
                onStart={() => void startCamera()}
              />
            )}

            <AnimatePresence>
              {flash > 0 && (
                <motion.div
                  key={flash}
                  initial={{ opacity: 0.9 }}
                  animate={{ opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="pointer-events-none absolute inset-0 bg-white"
                />
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={takeSnapshot}
            disabled={status !== "live"}
            className={`${buttonClass} flex items-center gap-2 font-bold`}
          >
            <span aria-hidden>●</span> Capture
          </button>
          <button
            type="button"
            onClick={switchCamera}
            disabled={status !== "live"}
            className={buttonClass}
          >
            Switch
          </button>
          <label className="ml-auto flex items-center gap-2 text-[13px]">
            Size
            <select
              value={resolution}
              onChange={(event) =>
                setResolution(event.target.value as Resolution)
              }
              className={`${bevelIn} bg-white px-1 py-[2px] text-[13px]`}
            >
              {Object.keys(RESOLUTIONS).map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </label>
        </div>

        <fieldset className="border border-[#808080] px-2 pb-2 pt-1 shadow-[1px_1px_0_#fff]">
          <legend className="px-1 text-[12px]">
            Captured images ({snapshots.length})
          </legend>
          {snapshots.length === 0 ? (
            <p className="py-2 text-[12px] text-[#555]">
              No pictures yet. Say cheese!
            </p>
          ) : (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {snapshots.map((snapshot) => (
                <button
                  key={snapshot.id}
                  type="button"
                  onClick={() => setPreview(snapshot)}
                  className={`${bevelIn} shrink-0 bg-black p-[2px]`}
                >
                  <Image
                    src={snapshot.url}
                    alt={`Snapshot from ${formatStamp(snapshot.takenAt)}`}
                    className="h-12 w-16 [image-rendering:pixelated]"
                    width={48}
                    height={64}
                  />
                </button>
              ))}
            </div>
          )}
        </fieldset>
      </div>

      <footer className="mt-[3px] flex gap-[3px] text-[12px]">
        <span className={`${bevelIn} flex-1 px-2 py-[2px]`}>
          {status === "live"
            ? `Live · ${resolution} · ${FPS} fps`
            : "Not connected"}
        </span>
        <span className={`${bevelIn} px-2 py-[2px]`}>USB</span>
      </footer>

      <AnimatePresence>
        {preview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreview(null)}
            className="absolute inset-0 z-20 flex items-center justify-center bg-black/50 p-3"
          >
            <motion.div
              initial={{ scale: 0.94 }}
              animate={{ scale: 1 }}
              onClick={(event) => event.stopPropagation()}
              className={`${bevelOut} w-full max-w-[420px] bg-[#c6c6c6] p-[3px]`}
            >
              <header className="flex items-center justify-between bg-[#000080] px-2 py-1 text-[13px] font-bold text-white">
                <span>{formatStamp(preview.takenAt)}</span>
                <button
                  type="button"
                  aria-label="Close preview"
                  onClick={() => setPreview(null)}
                  className={`${bevelOut} grid h-5 w-[22px] place-items-center bg-[#c6c6c6] text-sm leading-none text-[#111]`}
                >
                  ×
                </button>
              </header>
              <div className={`${bevelIn} m-2 bg-black p-[2px]`}>
                <Image
                  src={preview.url}
                  alt="Captured snapshot"
                  width={48}
                  height={32}
                  className="aspect-[4/3] w-full [image-rendering:pixelated]"
                />
              </div>
              <div className="flex justify-end gap-2 px-2 pb-2">
                <a
                  href={preview.url}
                  download={`webcam-${preview.id}.png`}
                  className={buttonClass}
                >
                  Save
                </a>
                <button
                  type="button"
                  onClick={() => deleteSnapshot(preview)}
                  className={buttonClass}
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function CameraMessage({
  status,
  onStart,
}: {
  status: CameraStatus;
  onStart: () => void;
}) {
  const content: Record<
    Exclude<CameraStatus, "live">,
    { title: string; body: string; action?: string }
  > = {
    idle: {
      title: "No video source",
      body: "Connect to your webcam to start the preview. Nothing is recorded or uploaded.",
      action: "Connect",
    },
    requesting: {
      title: "Detecting camera...",
      body: "Allow camera access in your browser to continue.",
    },
    denied: {
      title: "Access denied",
      body: "The camera is blocked. Allow access in your browser settings and try again.",
      action: "Try again",
    },
    unsupported: {
      title: "No camera found",
      body: "This device does not have a camera, or the browser does not support it.",
      action: "Try again",
    },
  };

  const message = content[status as Exclude<CameraStatus, "live">];

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[repeating-linear-gradient(0deg,#141414_0_2px,#1c1c1c_2px_4px)] p-4 text-center font-mono text-[#c0c0c0]">
      {status === "requesting" ? (
        <Image
          width={32}
          height={32}
          src="/hourglass-loading.gif"
          alt=""
          className="size-8"
        />
      ) : (
        <Image
          width={32}
          height={32}
          src="/icons/camera.png"
          alt=""
          className="size-8 opacity-80"
        />
      )}
      <p className="text-[14px] font-bold text-[#ffb000]">{message.title}</p>
      <p className="max-w-[300px] text-[12px] leading-snug">{message.body}</p>
      {message.action && (
        <button
          type="button"
          onClick={onStart}
          className={`${buttonClass} mt-1 font-sans`}
        >
          {message.action}
        </button>
      )}
    </div>
  );
}
