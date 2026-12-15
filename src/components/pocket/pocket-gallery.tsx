"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { Button } from "../ui/button";

type Album = "all" | "wallpapers" | "animations" | "clipart";
type ViewMode = "thumbnails" | "details";

interface Photo {
  id: string;
  src: string;
  name: string;
  album: Exclude<Album, "all">;
  note: string;
  width: number;
  height: number;
  sizeKb: number;
}

const PHOTOS: Photo[] = [
  {
    id: "clouds",
    src: "/wallpaper/default.jpg",
    name: "Clouds.jpg",
    album: "wallpapers",
    note: "The official sky of 1998.",
    width: 850,
    height: 478,
    sizeKb: 56,
  },
  {
    id: "mountains",
    src: "/wallpaper/mountains.jpg",
    name: "Mountains.jpg",
    album: "wallpapers",
    note: "Probably borrowed from a screensaver.",
    width: 5496,
    height: 3670,
    sizeKb: 2252,
  },
  {
    id: "tiger",
    src: "/wallpaper/tiger.jpg",
    name: "Tiger.jpg",
    album: "wallpapers",
    note: "This tiger has seen your browser history.",
    width: 6000,
    height: 4000,
    sizeKb: 1876,
  },
  {
    id: "cat",
    src: "/wallpaper/cat.jpg",
    name: "Cat.jpg",
    album: "wallpapers",
    note: "Meow.",
    width: 3456,
    height: 2304,
    sizeKb: 328,
  },
  {
    id: "sunflowers",
    src: "/wallpaper/sunflowers.jpg",
    name: "Sunflowers.jpg",
    album: "wallpapers",
    note: "Took 14 minutes to download. Worth it.",
    width: 4500,
    height: 3000,
    sizeKb: 1836,
  },
  {
    id: "car",
    src: "/wallpaper/car.jpg",
    name: "Car.jpg",
    album: "wallpapers",
    note: "Zero to sixty in one modem handshake.",
    width: 5712,
    height: 4284,
    sizeKb: 2676,
  },
  {
    id: "cassette",
    src: "/wallpaper/cassette.jpg",
    name: "Mixtape.jpg",
    album: "wallpapers",
    note: "Pencil for rewinding not included.",
    width: 4752,
    height: 3168,
    sizeKb: 1656,
  },
  {
    id: "folder-bg",
    src: "/folder-background.jpg",
    name: "Folder Background.jpg",
    album: "wallpapers",
    note: "Extremely corporate. Very synergy.",
    width: 1280,
    height: 800,
    sizeKb: 28,
  },
  {
    id: "family-pc",
    src: "/images/98-computer.gif",
    name: "Family PC.gif",
    album: "animations",
    note: "Do not touch Dad's files.",
    width: 499,
    height: 443,
    sizeKb: 44,
  },
  {
    id: "clippy",
    src: "/clippy.gif",
    name: "Assistant.gif",
    album: "animations",
    note: "It looks like you're browsing a gallery. Need help?",
    width: 360,
    height: 333,
    sizeKb: 320,
  },
  {
    id: "clippy-thinking",
    src: "/clippy-thinking.gif",
    name: "Assistant Thinking.gif",
    album: "animations",
    note: "Rare footage of the assistant thinking.",
    width: 200,
    height: 187,
    sizeKb: 88,
  },
  {
    id: "hourglass",
    src: "/hourglass-loading.gif",
    name: "Please Wait.gif",
    album: "animations",
    note: "Loading... (1998 – present)",
    width: 540,
    height: 500,
    sizeKb: 12,
  },
  {
    id: "computer",
    src: "/computer.gif",
    name: "Spinning PC.gif",
    album: "animations",
    note: "Has been spinning since 1998. Nobody knows how to stop it.",
    width: 500,
    height: 500,
    sizeKb: 128,
  },
  {
    id: "respect",
    src: "/images/pay-respect.gif",
    name: "Respect.gif",
    album: "animations",
    note: "Press F to pay respects.",
    width: 640,
    height: 640,
    sizeKb: 16,
  },
  {
    id: "doom",
    src: "/doom.png",
    name: "Demon Game.png",
    album: "clipart",
    note: "Installed on 3 floppies. Uninstalled on 0.",
    width: 256,
    height: 256,
    sizeKb: 36,
  },
  {
    id: "chip",
    src: "/images/chip.png",
    name: "Processor.png",
    album: "clipart",
    note: "466 MHz of raw, unstoppable power.",
    width: 1216,
    height: 1216,
    sizeKb: 52,
  },
  {
    id: "modem",
    src: "/modem.png",
    name: "Modem.png",
    album: "clipart",
    note: "56k. Shown at actual size. Zoom in for drama.",
    width: 48,
    height: 48,
    sizeKb: 4,
  },
];

const ALBUMS: Array<{ id: Album; label: string }> = [
  { id: "all", label: "All Pictures" },
  { id: "wallpapers", label: "Wallpapers" },
  { id: "animations", label: "Animations" },
  { id: "clipart", label: "Clip Art" },
];

const ZOOMS = [1, 2, 4];
const SLIDESHOW_MS = 3500;

const bevelOut =
  "shadow-[inset_-1px_-1px_0_#0a0a0a,inset_1px_1px_0_#fff,inset_-2px_-2px_0_#808080,inset_2px_2px_0_#dfdfdf]";
const bevelIn =
  "shadow-[inset_-1px_-1px_0_#fff,inset_1px_1px_0_#808080,inset_-2px_-2px_0_#dfdfdf,inset_2px_2px_0_#0a0a0a]";
const buttonClass = `${bevelOut} bg-[#c6c6c6] px-2 py-1 text-[13px] text-[#111] active:translate-y-[1px] disabled:text-[#808080]`;
const checker =
  "bg-[#808080] bg-[conic-gradient(#8c8c8c_25%,#767676_0_50%,#8c8c8c_0_75%,#767676_0)] bg-[length:16px_16px]";

function fileType(photo: Photo) {
  const ext = photo.src.split(".").pop()?.toUpperCase() ?? "";
  return ext === "JPG" ? "JPEG Image" : `${ext} Image`;
}

function formatSize(kb: number) {
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
}

function isPixelArt(photo: Photo) {
  return photo.width <= 256;
}

interface PocketGalleryProps {
  onClose: () => void;
}

export default function PocketGallery({ onClose }: PocketGalleryProps) {
  const [album, setAlbum] = useState<Album>("all");
  const [view, setView] = useState<ViewMode>("thumbnails");
  const [openId, setOpenId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const photos =
    album === "all" ? PHOTOS : PHOTOS.filter((photo) => photo.album === album);
  const openIndex = openId
    ? photos.findIndex((photo) => photo.id === openId)
    : -1;
  const selected = PHOTOS.find((photo) => photo.id === selectedId) ?? null;

  const openPhoto = (photo: Photo) => {
    setSelectedId(photo.id);
    setOpenId(photo.id);
  };

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Gallery"
      onClick={(event) => event.stopPropagation()}
      className={`${bevelOut} relative flex size-full max-h-full max-w-[560px] flex-col bg-[#c6c6c6] p-[3px] text-[#111]`}
    >
      <header className="flex items-center justify-between bg-gradient-to-r from-[#000080] to-[#1084d0] px-2 py-1 font-bold text-white">
        <span className="flex min-w-0 items-center gap-2">
          <Image
            width={16}
            height={16}
            src="/icons/kodak-image.png"
            alt=""
            className="size-4 [image-rendering:pixelated]"
          />
          <span className="truncate">
            Imaging - {openIndex >= 0 ? photos[openIndex].name : "Gallery"}
          </span>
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

      {openIndex >= 0 ? (
        <Viewer
          photos={photos}
          index={openIndex}
          onNavigate={(index) => {
            setOpenId(photos[index].id);
            setSelectedId(photos[index].id);
          }}
          onBack={() => setOpenId(null)}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-[3px] border-b border-[#808080] px-1 py-[3px] shadow-[0_1px_0_#fff]">
            <label className="flex items-center gap-1 text-[13px]">
              <span className="max-[380px]:hidden">Album:</span>
              <select
                value={album}
                onChange={(event) => {
                  setAlbum(event.target.value as Album);
                  setSelectedId(null);
                }}
                className={`${bevelIn} rounded-none bg-white px-1 py-[3px] text-[13px] outline-none`}
              >
                {ALBUMS.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <span
              aria-hidden
              className="mx-1 h-6 w-[2px] border-x border-l-[#808080] border-r-white"
            />

            {(["thumbnails", "details"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={view === mode}
                onClick={() => setView(mode)}
                className={`${view === mode ? bevelIn : bevelOut} flex items-center gap-1 bg-[#c6c6c6] px-2 py-1 text-[13px]`}
              >
                <Image
                  width={16}
                  height={16}
                  src={
                    mode === "thumbnails"
                      ? "/icons/grid.png"
                      : "/icons/list-details.png"
                  }
                  alt=""
                  className="size-4 [image-rendering:pixelated]"
                />
                <span className="max-[380px]:hidden">
                  {mode === "thumbnails" ? "Thumbnails" : "Details"}
                </span>
              </button>
            ))}
          </div>

          <div
            className={`${bevelIn} m-1 min-h-0 flex-1 overflow-y-auto bg-white p-[2px]`}
          >
            {view === "thumbnails" ? (
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2 p-2">
                {photos.map((photo, index) => {
                  const isSelected = photo.id === selectedId;
                  return (
                    <motion.li
                      key={photo.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.02, duration: 0.18 }}
                    >
                      <button
                        type="button"
                        onClick={() => openPhoto(photo)}
                        onFocus={() => setSelectedId(photo.id)}
                        className="group flex w-full flex-col items-center gap-1 text-[12px] outline-none"
                      >
                        <span
                          className={`${bevelIn} ${checker} relative block aspect-square w-full overflow-hidden p-[2px] ${
                            isSelected
                              ? "outline outline-2 outline-[#000080]"
                              : ""
                          }`}
                        >
                          <Image
                            src={photo.src}
                            alt={photo.name}
                            fill
                            sizes="140px"
                            className={`${
                              photo.album === "wallpapers"
                                ? "object-cover"
                                : "object-contain p-2"
                            } ${isPixelArt(photo) ? "[image-rendering:pixelated]" : ""} transition-transform duration-200 group-hover:scale-105`}
                          />
                        </span>
                        <span
                          className={`max-w-full truncate px-1 ${
                            isSelected
                              ? "bg-[#000080] text-white"
                              : "group-hover:underline"
                          }`}
                        >
                          {photo.name}
                        </span>
                      </button>
                    </motion.li>
                  );
                })}
              </ul>
            ) : (
              <table className="w-full border-collapse text-left text-[12px]">
                <thead className="sticky top-0 z-[1]">
                  <tr>
                    {["Name", "Size", "Dimensions"].map((heading) => (
                      <th
                        key={heading}
                        className={`${bevelOut} bg-[#c6c6c6] px-2 py-[3px] font-normal ${
                          heading === "Dimensions" ? "max-[380px]:hidden" : ""
                        }`}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {photos.map((photo) => {
                    const isSelected = photo.id === selectedId;
                    return (
                      <tr
                        key={photo.id}
                        tabIndex={0}
                        onClick={() => openPhoto(photo)}
                        onFocus={() => setSelectedId(photo.id)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") openPhoto(photo);
                        }}
                        className={`cursor-pointer outline-none ${
                          isSelected
                            ? "bg-[#000080] text-white"
                            : "hover:bg-[#e6e6e6]"
                        }`}
                      >
                        <td className="px-2 py-[3px]">
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="relative size-6 shrink-0 overflow-hidden bg-[#c6c6c6]">
                              <Image
                                src={photo.src}
                                alt=""
                                fill
                                sizes="24px"
                                className="object-cover [image-rendering:pixelated]"
                              />
                            </span>
                            <span className="truncate">{photo.name}</span>
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-2 py-[3px]">
                          {formatSize(photo.sizeKb)}
                        </td>
                        <td className="whitespace-nowrap px-2 py-[3px] max-[380px]:hidden">
                          {photo.width} × {photo.height}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          <footer className="flex gap-[3px] text-[12px]">
            <span className={`${bevelIn} shrink-0 px-2 py-[2px]`}>
              {photos.length} object(s)
            </span>
            <span
              className={`${bevelIn} min-w-0 flex-1 truncate px-2 py-[2px]`}
            >
              {selected
                ? `${selected.name} · ${fileType(selected)} · ${formatSize(selected.sizeKb)}`
                : "Tap a picture to open it"}
            </span>
          </footer>
        </>
      )}
    </section>
  );
}

interface ViewerProps {
  photos: Photo[];
  index: number;
  onNavigate: (index: number) => void;
  onBack: () => void;
}

function Viewer({ photos, index, onNavigate, onBack }: ViewerProps) {
  const photo = photos[index];
  const [zoomStep, setZoomStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loaded, setLoaded] = useState<Record<string, boolean>>({});
  const [direction, setDirection] = useState(1);

  const swipeRef = useRef<{ x: number; y: number } | null>(null);
  const filmstripRef = useRef<HTMLUListElement | null>(null);

  const zoom = ZOOMS[zoomStep];

  const go = useCallback(
    (delta: number) => {
      setDirection(delta);
      setZoomStep(0);
      onNavigate((index + delta + photos.length) % photos.length);
    },
    [index, onNavigate, photos.length],
  );

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => go(1), SLIDESHOW_MS);
    return () => window.clearTimeout(timer);
  }, [playing, go]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
      else if (event.key === "Escape") onBack();
      else if (event.key === "+" || event.key === "=")
        setZoomStep((step) => Math.min(ZOOMS.length - 1, step + 1));
      else if (event.key === "-") setZoomStep((step) => Math.max(0, step - 1));
      else if (event.key === " ") setPlaying((value) => !value);
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onBack]);

  useEffect(() => {
    const strip = filmstripRef.current;
    const item = strip?.children[index] as HTMLElement | undefined;
    item?.scrollIntoView({
      block: "nearest",
      inline: "center",
      behavior: "smooth",
    });
  }, [index]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (zoom !== 1) return;
    swipeRef.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      setPlaying(false);
      go(dx < 0 ? 1 : -1);
    }
  };

  const isLoaded = loaded[photo.id];
  const tiny = isPixelArt(photo);
  const actualSize = photo.width < 100;
  const markLoaded = () =>
    setLoaded((current) => ({ ...current, [photo.id]: true }));

  return (
    <>
      <div className="flex flex-wrap items-center gap-[3px] border-b border-[#808080] px-1 py-[3px] shadow-[0_1px_0_#fff]">
        <button
          type="button"
          onClick={onBack}
          className={`${buttonClass} flex items-center gap-1`}
        >
          <Image
            width={16}
            height={16}
            src="/icons/back.svg"
            alt=""
            className="size-4"
          />
          <span className="max-[380px]:hidden">Gallery</span>
        </button>

        <span
          aria-hidden
          className="mx-1 h-6 w-[2px] border-x border-l-[#808080] border-r-white"
        />

        <button
          type="button"
          aria-label="Previous picture"
          onClick={() => {
            setPlaying(false);
            go(-1);
          }}
          className={`${buttonClass} w-8 font-bold`}
        >
          ◀
        </button>
        <button
          type="button"
          aria-label="Next picture"
          onClick={() => {
            setPlaying(false);
            go(1);
          }}
          className={`${buttonClass} w-8 font-bold`}
        >
          ▶
        </button>

        <span
          aria-hidden
          className="mx-1 h-6 w-[2px] border-x border-l-[#808080] border-r-white"
        />

        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => setZoomStep((step) => Math.max(0, step - 1))}
          disabled={zoomStep === 0}
          className={`${buttonClass} w-8 font-bold`}
        >
          −
        </button>
        <span
          className={`${bevelIn} w-12 bg-white py-[3px] text-center text-[12px]`}
        >
          {zoom === 1 ? "Fit" : `${zoom}×`}
        </span>
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => {
            setPlaying(false);
            setZoomStep((step) => Math.min(ZOOMS.length - 1, step + 1));
          }}
          disabled={zoomStep === ZOOMS.length - 1}
          className={`${buttonClass} w-8 font-bold`}
        >
          +
        </button>

        <span
          aria-hidden
          className="mx-1 h-6 w-[2px] border-x border-l-[#808080] border-r-white"
        />

        <button
          type="button"
          aria-pressed={playing}
          onClick={() => {
            setZoomStep(0);
            setPlaying((value) => !value);
          }}
          className={`${playing ? bevelIn : bevelOut} bg-[#c6c6c6] px-2 py-1 text-[13px]`}
        >
          {playing ? "❚❚ Stop" : "▶ Slideshow"}
        </button>

        <a
          href={photo.src}
          download={photo.name}
          aria-label={`Save ${photo.name}`}
          className={`${buttonClass} ml-auto flex items-center gap-1`}
        >
          <Image
            width={16}
            height={16}
            src="/icons/floppy-drive.png"
            alt=""
            className="size-4 [image-rendering:pixelated]"
          />
          <span className="max-[380px]:hidden">Save</span>
        </a>
      </div>

      <div className={`${bevelIn} relative m-1 min-h-[180px] flex-1 p-[2px]`}>
        <div
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => (swipeRef.current = null)}
          onDoubleClick={() => {
            setPlaying(false);
            setZoomStep((step) => (step + 1) % ZOOMS.length);
          }}
          className={`${checker} relative size-full select-none ${
            zoom === 1 ? "touch-pan-y overflow-hidden" : "overflow-auto"
          }`}
        >
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.div
              key={photo.id}
              custom={direction}
              initial={{ opacity: 0, x: direction * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -40 }}
              transition={{ duration: 0.2 }}
              className="relative flex items-center justify-center"
              style={
                actualSize
                  ? { width: "100%", height: "100%" }
                  : { width: `${zoom * 100}%`, height: `${zoom * 100}%` }
              }
            >
              {actualSize ? (
                <Image
                  src={photo.src}
                  alt={photo.name}
                  width={photo.width}
                  height={photo.height}
                  draggable={false}
                  onLoad={markLoaded}
                  className="[image-rendering:pixelated]"
                  style={{
                    width: photo.width * zoom,
                    height: photo.height * zoom,
                  }}
                />
              ) : (
                <Image
                  src={photo.src}
                  alt={photo.name}
                  fill
                  draggable={false}
                  sizes={`(max-width: 560px) ${zoom * 100}vw, ${zoom * 560}px`}
                  onLoad={markLoaded}
                  className={`object-contain ${tiny ? "[image-rendering:pixelated]" : ""}`}
                />
              )}
            </motion.div>
          </AnimatePresence>

          {!isLoaded && (
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <span
                className={`${bevelOut} flex items-center gap-2 bg-[#c6c6c6] px-3 py-2 text-[12px]`}
              >
                <Image
                  width={16}
                  height={16}
                  src="/hourglass-loading.gif"
                  alt=""
                  unoptimized
                  className="size-4"
                />
                Loading {formatSize(photo.sizeKb)}...
              </span>
            </div>
          )}

          {playing && (
            <motion.span
              key={`slideshow-${photo.id}`}
              aria-hidden
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: SLIDESHOW_MS / 1000, ease: "linear" }}
              className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] origin-left bg-[#000080]"
            />
          )}
        </div>
      </div>

      <div className="mx-1 mb-1 text-[12px]">
        <p className="truncate">
          <span className="font-bold">{photo.name}</span>
          <span className="text-[#404040]"> — {photo.note}</span>
        </p>
      </div>

      <ul
        ref={filmstripRef}
        className={`${bevelIn} mx-1 mb-1 flex shrink-0 gap-1 overflow-x-auto bg-[#808080] p-1 [scrollbar-width:thin]`}
      >
        {photos.map((item, itemIndex) => (
          <li key={item.id} className="shrink-0">
            <button
              type="button"
              aria-label={item.name}
              aria-current={itemIndex === index}
              onClick={() => {
                setPlaying(false);
                setDirection(itemIndex > index ? 1 : -1);
                setZoomStep(0);
                onNavigate(itemIndex);
              }}
              className={`relative block size-11 overflow-hidden bg-[#c6c6c6] ${
                itemIndex === index
                  ? "outline outline-2 -outline-offset-2 outline-white"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              <Image
                src={item.src}
                alt=""
                fill
                sizes="44px"
                className={`object-cover ${isPixelArt(item) ? "[image-rendering:pixelated]" : ""}`}
              />
            </button>
          </li>
        ))}
      </ul>

      <footer className="flex gap-[3px] text-[12px]">
        <span className={`${bevelIn} shrink-0 px-2 py-[2px]`}>
          {index + 1} / {photos.length}
        </span>
        <span className={`${bevelIn} min-w-0 flex-1 truncate px-2 py-[2px]`}>
          {fileType(photo)} · {formatSize(photo.sizeKb)}
        </span>
        <span
          className={`${bevelIn} shrink-0 px-2 py-[2px] max-[380px]:hidden`}
        >
          {photo.width} × {photo.height}
        </span>
      </footer>
    </>
  );
}
