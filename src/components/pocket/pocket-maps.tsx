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

const TILE = 256;
const MIN_ZOOM = 2;
const MAX_ZOOM = 18;
const WHEEL_COOLDOWN = 220;

type MapStyle = "road" | "atlas" | "night";

interface Point {
  x: number;
  y: number;
}

interface Place {
  id: string;
  name: string;
  note: string;
  lat: number;
  lon: number;
  zoom: number;
}

const PLACES: Place[] = [
  {
    id: "redmond",
    name: "Redmond, WA",
    note: "Where the Start button was born.",
    lat: 47.6423,
    lon: -122.1391,
    zoom: 14,
  },
  {
    id: "paris",
    name: "Eiffel Tower",
    note: "324 m of wrought iron.",
    lat: 48.8584,
    lon: 2.2945,
    zoom: 15,
  },
  {
    id: "rio",
    name: "Rio de Janeiro",
    note: "Sugarloaf and the bay.",
    lat: -22.9519,
    lon: -43.2105,
    zoom: 12,
  },
  {
    id: "tokyo",
    name: "Tokyo",
    note: "Akihabara, for spare parts.",
    lat: 35.6984,
    lon: 139.7731,
    zoom: 15,
  },
  {
    id: "sydney",
    name: "Sydney Opera House",
    note: "Sails over the harbour.",
    lat: -33.8568,
    lon: 151.2153,
    zoom: 15,
  },
  {
    id: "null",
    name: "Null Island",
    note: "0°, 0°. Population: undefined.",
    lat: 0,
    lon: 0,
    zoom: 5,
  },
];

const STYLE_FILTERS: Record<MapStyle, string> = {
  road: "saturate(0.85) contrast(1.05)",
  atlas: "sepia(0.6) saturate(0.85) contrast(1.08) brightness(0.98)",
  night:
    "invert(1) hue-rotate(180deg) brightness(0.85) contrast(1.15) saturate(0.7)",
};

const STYLE_LABELS: Record<MapStyle, string> = {
  road: "Road Map",
  atlas: "Atlas",
  night: "Night",
};

const bevelOut =
  "shadow-[inset_-1px_-1px_0_#0a0a0a,inset_1px_1px_0_#fff,inset_-2px_-2px_0_#808080,inset_2px_2px_0_#dfdfdf]";
const bevelIn =
  "shadow-[inset_-1px_-1px_0_#fff,inset_1px_1px_0_#808080,inset_-2px_-2px_0_#dfdfdf,inset_2px_2px_0_#0a0a0a]";
const buttonClass = `${bevelOut} bg-[#c6c6c6] px-2 py-1 text-[13px] text-[#111] disabled:text-[#808080]`;

function wrap(value: number) {
  return ((value % 1) + 1) % 1;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function project(lat: number, lon: number): Point {
  const sin = Math.sin((lat * Math.PI) / 180);
  const y = 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
  return { x: wrap((lon + 180) / 360), y: clamp(y, 0, 1) };
}

function unproject(point: Point) {
  const lon = wrap(point.x) * 360 - 180;
  const n = Math.PI - 2 * Math.PI * point.y;
  const lat = (180 / Math.PI) * Math.atan(Math.sinh(n));
  return { lat, lon };
}

function formatCoord(value: number, positive: string, negative: string) {
  const abs = Math.abs(value);
  const degrees = Math.floor(abs);
  const minutes = Math.floor((abs - degrees) * 60);
  return `${degrees}°${minutes.toString().padStart(2, "0")}'${
    value >= 0 ? positive : negative
  }`;
}

function scaleBar(lat: number, zoom: number, maxWidth = 80) {
  const metersPerPixel =
    (156543.03392 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
  const maxMeters = metersPerPixel * maxWidth;
  const magnitude = 10 ** Math.floor(Math.log10(maxMeters));
  const step = [5, 2, 1].find((s) => s * magnitude <= maxMeters) ?? 1;
  const meters = step * magnitude;
  return {
    width: Math.round(meters / metersPerPixel),
    label: meters >= 1000 ? `${meters / 1000} km` : `${meters} m`,
  };
}

interface PocketMapsProps {
  onClose: () => void;
}

export default function PocketMaps({ onClose }: PocketMapsProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pointersRef = useRef(new Map<number, Point>());
  const pinchRef = useRef<number | null>(null);
  const movedRef = useRef(0);
  const lastWheelRef = useRef(0);

  const [size, setSize] = useState({ w: 0, h: 0 });
  const [center, setCenter] = useState<Point>(() => project(20, 0));
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [mapStyle, setMapStyle] = useState<MapStyle>("road");
  const [selectedPin, setSelectedPin] = useState<string | null>(null);
  const [userPlace, setUserPlace] = useState<Place | null>(null);
  const [status, setStatus] = useState("Ready");
  const [locating, setLocating] = useState(false);

  const worldSize = TILE * 2 ** zoom;

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;

    const observer = new ResizeObserver(([entry]) => {
      setSize({
        w: Math.round(entry.contentRect.width),
        h: Math.round(entry.contentRect.height),
      });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const zoomAt = useCallback(
    (delta: number, screen?: Point) => {
      const nextZoom = clamp(zoom + delta, MIN_ZOOM, MAX_ZOOM);
      if (nextZoom === zoom) return;

      const offset = screen
        ? { x: screen.x - size.w / 2, y: screen.y - size.h / 2 }
        : { x: 0, y: 0 };
      const anchor = {
        x: center.x + offset.x / worldSize,
        y: center.y + offset.y / worldSize,
      };
      const factor = 2 ** (zoom - nextZoom);

      setCenter({
        x: wrap(anchor.x + (center.x - anchor.x) * factor),
        y: clamp(anchor.y + (center.y - anchor.y) * factor, 0, 1),
      });
      setZoom(nextZoom);
    },
    [center, size, worldSize, zoom],
  );

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const now = performance.now();
      if (now - lastWheelRef.current < WHEEL_COOLDOWN) return;
      lastWheelRef.current = now;

      const rect = element.getBoundingClientRect();
      zoomAt(event.deltaY < 0 ? 1 : -1, {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };

    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, [zoomAt]);

  const localPoint = (event: ReactPointerEvent<HTMLDivElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointersRef.current.set(event.pointerId, localPoint(event));
    movedRef.current = 0;
    pinchRef.current = null;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pointers = pointersRef.current;
    const previous = pointers.get(event.pointerId);
    if (!previous) return;

    const current = localPoint(event);
    pointers.set(event.pointerId, current);

    if (pointers.size >= 2) {
      const [a, b] = Array.from(pointers.values());
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };

      if (pinchRef.current === null) {
        pinchRef.current = distance;
        return;
      }

      const ratio = distance / pinchRef.current;
      if (ratio > 1.5 || ratio < 0.66) {
        zoomAt(ratio > 1 ? 1 : -1, middle);
        pinchRef.current = distance;
      }
      movedRef.current += 10;
      return;
    }

    const dx = current.x - previous.x;
    const dy = current.y - previous.y;
    movedRef.current += Math.abs(dx) + Math.abs(dy);

    setCenter((c) => ({
      x: wrap(c.x - dx / worldSize),
      y: clamp(c.y - dy / worldSize, 0, 1),
    }));
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    if (pointersRef.current.size === 0 && movedRef.current < 4) {
      setSelectedPin(null);
    }
  };

  const goTo = (place: Place) => {
    setCenter(project(place.lat, place.lon));
    setZoom(place.zoom);
    setSelectedPin(place.id);
    setStatus(`Showing ${place.name}`);
  };

  const locate = () => {
    if (!navigator.geolocation) {
      setStatus("Location services are not installed.");
      return;
    }

    setLocating(true);
    setStatus("Contacting satellite...");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const place: Place = {
          id: "me",
          name: "You are here",
          note: `Accurate to about ${Math.round(position.coords.accuracy)} m.`,
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          zoom: 14,
        };
        setUserPlace(place);
        setLocating(false);
        goTo(place);
      },
      (error) => {
        setLocating(false);
        setStatus(
          error.code === error.PERMISSION_DENIED
            ? "Location access was denied."
            : "Could not find your position.",
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  const tileCount = 2 ** zoom;
  const left = center.x * worldSize - size.w / 2;
  const top = center.y * worldSize - size.h / 2;

  const tiles: Array<{ key: string; src: string; x: number; y: number }> = [];
  if (size.w > 0) {
    const startX = Math.floor(left / TILE);
    const endX = Math.floor((left + size.w) / TILE);
    const startY = Math.max(0, Math.floor(top / TILE));
    const endY = Math.min(tileCount - 1, Math.floor((top + size.h) / TILE));

    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        const wrappedX = ((tx % tileCount) + tileCount) % tileCount;
        tiles.push({
          key: `${zoom}/${tx}/${ty}`,
          src: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${ty}.png`,
          x: tx * TILE - left,
          y: ty * TILE - top,
        });
      }
    }
  }

  const pins = userPlace ? [...PLACES, userPlace] : PLACES;

  const toScreen = (place: Place): Point => {
    const point = project(place.lat, place.lon);
    let dx = point.x - center.x;
    if (dx > 0.5) dx -= 1;
    if (dx < -0.5) dx += 1;
    return {
      x: size.w / 2 + dx * worldSize,
      y: size.h / 2 + (point.y - center.y) * worldSize,
    };
  };

  const centerCoords = unproject(center);
  const scale = scaleBar(centerCoords.lat, zoom);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Maps"
      onClick={(event) => event.stopPropagation()}
      className={`${bevelOut} relative flex size-full max-h-full max-w-[560px] flex-col bg-[#c6c6c6] p-[3px] text-[#111]`}
    >
      <header className="flex items-center justify-between bg-gradient-to-r from-[#000080] to-[#1084d0] px-2 py-1 font-bold text-white">
        <span className="flex items-center gap-2 truncate">
          <Image
            width={16}
            height={16}
            src="/icons/world.png"
            alt=""
            className="size-4 [image-rendering:pixelated]"
          />
          Map Viewer - {STYLE_LABELS[mapStyle]}
        </span>

        <Button
          variant="w98"
          className="bg-[#C0C0C0] w-6 h-5 p-1 flex items-center justify-center"
          onClick={onClose}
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

      <div className="flex flex-wrap items-center gap-[3px] border-b border-[#808080] px-1 py-[3px] shadow-[0_1px_0_#fff]">
        <button
          type="button"
          aria-label="Zoom in"
          onClick={() => zoomAt(1)}
          disabled={zoom >= MAX_ZOOM}
          className={`${buttonClass} w-8 font-bold`}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          onClick={() => zoomAt(-1)}
          disabled={zoom <= MIN_ZOOM}
          className={`${buttonClass} w-8 font-bold`}
        >
          −
        </button>

        <span
          aria-hidden
          className="mx-1 h-6 w-[2px] border-x border-l-[#808080] border-r-white"
        />

        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className={`${buttonClass} flex items-center gap-1`}
        >
          <Image
            width={16}
            height={16}
            src="/icons/magnifying-glass.png"
            alt=""
            className="size-4 [image-rendering:pixelated]"
          />
          Find Me
        </button>
      </div>

      <div
        className={`${bevelIn} relative m-1 min-h-[220px] flex-1 bg-[#808080] p-[2px]`}
      >
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onDoubleClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            zoomAt(1, {
              x: event.clientX - rect.left,
              y: event.clientY - rect.top,
            });
          }}
          className="relative size-full cursor-grab touch-none select-none overflow-hidden bg-[#c0c0c0] bg-[conic-gradient(#b4b4b4_25%,#c6c6c6_0_50%,#b4b4b4_0_75%,#c6c6c6_0)] bg-[length:16px_16px] active:cursor-grabbing"
        >
          <div
            className="absolute inset-0"
            style={{ filter: STYLE_FILTERS[mapStyle] }}
          >
            {tiles.map((tile) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={tile.key}
                src={tile.src}
                alt=""
                draggable={false}
                width={TILE}
                height={TILE}
                className="pointer-events-none absolute max-w-none [image-rendering:pixelated]"
                style={{
                  transform: `translate(${Math.round(tile.x)}px, ${Math.round(tile.y)}px)`,
                }}
              />
            ))}
          </div>

          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.05)_0_1px,transparent_1px_3px)]"
          />

          {pins.map((place) => {
            const point = toScreen(place);
            if (
              point.x < -20 ||
              point.y < -30 ||
              point.x > size.w + 20 ||
              point.y > size.h + 30
            ) {
              return null;
            }

            const isSelected = selectedPin === place.id;
            const isUser = place.id === "me";

            return (
              <div
                key={place.id}
                className="absolute z-[1]"
                style={{ left: point.x, top: point.y }}
              >
                <button
                  type="button"
                  aria-label={place.name}
                  onPointerDown={(event) => event.stopPropagation()}
                  onDoubleClick={(event) => event.stopPropagation()}
                  onClick={() => setSelectedPin(isSelected ? null : place.id)}
                  className="absolute -translate-x-1/2 -translate-y-full p-1"
                >
                  <Pushpin color={isUser ? "#0000ff" : "#e00000"} />
                </button>

                <AnimatePresence>
                  {isSelected && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.12 }}
                      className="pointer-events-none absolute bottom-[30px] left-1/2 w-max max-w-[180px] -translate-x-1/2 border border-black bg-[#ffffe1] px-2 py-1 text-[12px] leading-tight shadow-[2px_2px_0_rgba(0,0,0,0.35)]"
                    >
                      <p className="font-bold">{place.name}</p>
                      <p>{place.note}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}

          <Compass />

          <div className="pointer-events-none absolute bottom-1 left-1 bg-white/80 px-1 pb-[1px] text-[11px] leading-tight">
            <div
              className="h-[5px] border-x-2 border-b-2 border-black"
              style={{ width: scale.width }}
            />
            {scale.label}
          </div>

          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            onPointerDown={(event) => event.stopPropagation()}
            className="absolute bottom-0 right-0 bg-white/80 px-1 text-[10px] text-[#000080] underline"
          >
            © OpenStreetMap
          </a>
        </div>
      </div>

      <div className="flex items-center gap-2 px-1 pb-1 text-[13px]">
        <span>View:</span>
        {(Object.keys(STYLE_LABELS) as MapStyle[]).map((style) => (
          <label key={style} className="flex items-center gap-1">
            <input
              type="radio"
              name="map-style"
              checked={mapStyle === style}
              onChange={() => setMapStyle(style)}
              className="accent-[#000080]"
            />
            {STYLE_LABELS[style]}
          </label>
        ))}
      </div>

      <footer className="flex gap-[3px] text-[12px]">
        <span className={`${bevelIn} min-w-0 flex-1 truncate px-2 py-[2px]`}>
          {locating ? "Locating..." : status}
        </span>
        <span className={`${bevelIn} shrink-0 px-2 py-[2px] font-mono`}>
          {formatCoord(centerCoords.lat, "N", "S")}{" "}
          {formatCoord(centerCoords.lon, "E", "W")}
        </span>
        <span className={`${bevelIn} shrink-0 px-2 py-[2px]`}>Z{zoom}</span>
      </footer>
    </section>
  );
}

function Pushpin({ color }: { color: string }) {
  return (
    <svg
      width="16"
      height="24"
      viewBox="0 0 16 24"
      shapeRendering="crispEdges"
      className="drop-shadow-[1px_1px_0_rgba(0,0,0,0.5)]"
    >
      <rect x="7" y="12" width="2" height="12" fill="#404040" />
      <rect x="2" y="2" width="12" height="10" fill={color} />
      <rect x="4" y="0" width="8" height="14" fill={color} />
      <rect x="4" y="2" width="3" height="3" fill="#fff" opacity="0.8" />
      <rect x="2" y="11" width="12" height="1" fill="#000" opacity="0.3" />
    </svg>
  );
}

function Compass() {
  return (
    <div
      aria-hidden
      className={`${bevelOut} pointer-events-none absolute right-1 top-1 grid size-10 place-items-center bg-[#c6c6c6]`}
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        shapeRendering="crispEdges"
      >
        <polygon points="13,2 16,13 10,13" fill="#e00000" />
        <polygon points="13,24 16,13 10,13" fill="#404040" />
        <polygon points="2,13 13,10 13,16" fill="#808080" />
        <polygon points="24,13 13,10 13,16" fill="#808080" />
        <text
          x="13"
          y="9"
          textAnchor="middle"
          fontSize="6"
          fontWeight="bold"
          fill="#fff"
        >
          N
        </text>
      </svg>
    </div>
  );
}
