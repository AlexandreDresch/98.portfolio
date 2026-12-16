import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefCallback,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Variants } from "framer-motion";
import gsap from "gsap";
import ClockWidget from "./clock-widget";
import StatusBar from "./status-bar";
import PocketProjectsFolder from "./pocket-projects-folder";
import PocketCamera from "./pocket-camera";
import PocketMaps from "./pocket-maps";
import PocketPhone from "./pocket-phone";
import { TipsTile } from "./pocket-tips";
import PocketGallery from "./pocket-gallery";
import GamesFolder from "./games/games-folder";
import Image from "next/image";

type AppSize = "small" | "large";

type AppType = "internet" | "gallery" | "onedrive" | "maps" | "preferences";

interface AppDefinition {
  name: string;
  icon: string;
  size?: AppSize;
  label?: string;
  type?: AppType;
  highlight?: boolean;
}

interface MiniAppDefinition {
  name: string;
  icon: string;
}

interface AppTileProps {
  app: AppDefinition;
  onOpen: (name: string) => void;
  animationRef?: RefCallback<HTMLButtonElement>;
}

const apps: AppDefinition[] = [
  { name: "Phone", icon: "/icons/phone.png", size: "small" },
  { name: "Camera", icon: "/icons/camera-1.png", size: "small" },
  { name: "Calendar", icon: "/calendar-3.png", size: "large" },
  {
    name: "Microsoft 365",
    label: "Microsoft 365 (O...",
    icon: "/icons/office365.png",
    size: "large",
  },
  { name: "Projects", icon: "/folder.png", size: "small", highlight: true },
  { name: "Tools", icon: "/icons/tools.png", size: "small" },
  {
    name: "Internet",
    icon: "/icons/internet-explorer.png",
    size: "large",
    type: "internet",
  },
  {
    name: "Gallery",
    icon: "/icons/kodak-image.png",
    size: "large",
    type: "gallery",
  },
  { name: "Play Store", icon: "/icons/play-store.png", size: "large" },
  {
    name: "OneDrive",
    icon: "/icons/onedrive.png",
    size: "large",
    type: "onedrive",
  },
  { name: "Maps", icon: "/icons/world.png", size: "large", type: "maps" },
  {
    name: "Preferences",
    icon: "/icons/settings.png",
    size: "large",
    type: "preferences",
  },
];

const miniApps: MiniAppDefinition[] = [
  { name: "Notepad", icon: "/icons/notepad.png" },
  { name: "GitHub", icon: "/github.svg" },
  { name: "Games", icon: "/icons/joystick-3.png" },
  { name: "LinkedIn", icon: "/icons/linkedin.png" },
];

const descriptions: Record<string, string> = {
  Phone: "Dial-up networking? Not quite. This is your phone.",
  Camera: "Capture a pixel-perfect memory.",
  Calendar: "Nothing scheduled. Probably.",
  "Microsoft 365": "Office productivity, with a familiar desktop.",
  Tools: "A collection of useful system tools.",
  Internet: "The information superhighway awaits.",
  "Play Store": "More software than 37 floppy disks can hold.",
  OneDrive: "Your files are in the cloud. Do not shake the monitor.",
  Maps: "You are here. Probably.",
  Word: "Document1 — Microsoft Word",
  "Calendar notes": "Appointments and reminders.",
  PowerPoint: "Presentation1 — Microsoft PowerPoint",
  Excel: "Book1 — Microsoft Excel",
  Preferences: "Display Properties · Settings · Personalization",
  "MS-DOS Prompt": "C:\\WINDOWS> _",
};

const tileBase =
  "relative flex min-h-0 min-w-0 flex-col items-center justify-center " +
  "overflow-hidden border-0 bg-[#c6c6c6] px-2 pb-2 pt-1 text-left text-[#080808] " +
  "shadow-[inset_3px_3px_0_#fff,inset_-3px_-3px_0_#777,4px_4px_0_#080808] " +
  "active:translate-x-[2px] active:translate-y-[2px]";

const windowVariants: Variants = {
  hidden: { opacity: 0, y: 28, scale: 0.92 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 340,
      damping: 27,
    },
  },
  exit: {
    opacity: 0,
    y: 16,
    scale: 0.96,
    transition: { duration: 0.15 },
  },
};

function TileHighlight() {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-[4px] z-[1] h-[calc(100%-8px)] w-[calc(100%-8px)] overflow-visible"
    >
      <motion.rect
        x="0"
        y="0"
        width="100%"
        height="100%"
        pathLength={100}
        fill="none"
        stroke="#000080"
        strokeWidth={3}
        strokeDasharray="22 28"
        initial={{ strokeDashoffset: 0 }}
        animate={reduceMotion ? undefined : { strokeDashoffset: -100 }}
        transition={{ duration: 2.4, ease: "linear", repeat: Infinity }}
      />
    </svg>
  );
}

function AppTile({ app, onOpen, animationRef }: AppTileProps) {
  const isSmall = app.size === "small";

  const iconClasses: Record<AppType, string> = {
    internet: "",
    gallery: "border-[5px] border-[#652a7b] bg-[#eee] p-1",
    onedrive: "opacity-50 grayscale blur-[1.5px]",
    maps: "saturate-150",
    preferences: "",
  };

  const iconClass = app.type ? iconClasses[app.type] : "";

  return (
    <motion.button
      ref={animationRef}
      type="button"
      aria-label={`Open ${app.name}`}
      onClick={() => onOpen(app.name)}
      whileHover={{
        y: -2,
        filter: "brightness(1.06)",
        transition: { duration: 0.12 },
      }}
      whileTap={{ scale: 0.97 }}
      className={`${tileBase} ${
        isSmall ? "col-span-2 row-span-1" : "col-span-4 row-span-2"
      }`}
    >
      {app.highlight && <TileHighlight />}

      <span
        className={[
          "my-auto flex items-center justify-center leading-none [filter:drop-shadow(1px_1px_0_#444)]",
          isSmall
            ? "size-[clamp(28px,6vw,48px)]"
            : "size-[clamp(44px,9vw,80px)]",
          iconClass,
        ].join(" ")}
      >
        <Image
          src={app.icon}
          alt={app.name}
          width={isSmall ? 48 : 80}
          height={isSmall ? 48 : 80}
          className="size-full object-contain [image-rendering:pixelated]"
        />
      </span>

      {!isSmall && (
        <span className="mt-auto block w-full truncate text-[clamp(12px,2.8vw,23px)] leading-[1.15]">
          {app.label ?? app.name}
        </span>
      )}
    </motion.button>
  );
}

function OfficeTile({
  app,
  onOpen,
  animationRef,
}: {
  app: MiniAppDefinition;
  onOpen: (name: string) => void;
  animationRef?: RefCallback<HTMLButtonElement>;
}) {
  return (
    <motion.button
      ref={animationRef}
      type="button"
      aria-label={`Open ${app.name}`}
      onClick={() => onOpen(app.name)}
      whileHover={{ y: -2, filter: "brightness(1.06)" }}
      whileTap={{ scale: 0.96 }}
      className={`${tileBase} p-1`}
    >
      <span className="my-auto flex size-[clamp(24px,5vw,40px)] items-center justify-center leading-none">
        <Image
          src={app.icon}
          width={40}
          height={40}
          alt={app.name}
          className="size-full object-contain [image-rendering:pixelated]"
        />
      </span>
    </motion.button>
  );
}

export default function PortfolioPocket() {
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [tipIndex, setTipIndex] = useState(0);

  const gridRef = useRef<HTMLElement | null>(null);
  const tileRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const openApp = useCallback((name: string): void => {
    setActiveApp(name);
  }, []);

  const goHome = useCallback((): void => {
    setActiveApp(null);
  }, []);

  const setTileRef = useCallback(
    (index: number): RefCallback<HTMLButtonElement> =>
      (element) => {
        tileRefs.current[index] = element;
      },
    [],
  );

  useEffect(() => {
    const tiles = tileRefs.current.filter(
      (element): element is HTMLButtonElement => element !== null,
    );

    if (!tiles.length) return;

    const context = gsap.context(() => {
      gsap.fromTo(
        tiles,
        { opacity: 0, y: 14, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.42,
          stagger: 0.045,
          ease: "power2.out",
          clearProps: "transform",
        },
      );
    }, gridRef);

    return () => context.revert();
  }, []);

  const smallApps = apps.slice(0, 6);
  const largeApps = apps.slice(6, 11);
  const preferences = apps[11];

  return (
    <main className="relative mx-auto flex h-[100dvh] w-full flex-col overflow-hidden bg-[#087f80] text-white [isolation:isolate]">
      <header className="relative z-[3] shrink-0 px-2 pb-2 pt-[calc(1rem+env(safe-area-inset-top,0px))]">
        <StatusBar />
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain pb-4">
        <div aria-hidden className="flex-1" />

        <section className="relative z-[1] flex h-[112px] shrink-0 items-center justify-center bg-[#087f80] px-[4%] text-[clamp(18px,3.4vw,29px)] tracking-[1px]">
          <ClockWidget />
        </section>

        <section
          ref={gridRef}
          className="relative z-[2] grid grid-cols-12 auto-rows-[clamp(60px,10.7vw,90px)] gap-[10px] px-[9px] max-[380px]:gap-[7px] max-[380px]:px-[7px] min-[700px]:auto-rows-[88px] pt-10"
        >
          {smallApps.map((app, index) => (
            <AppTile
              key={app.name}
              app={app}
              onOpen={openApp}
              animationRef={setTileRef(index)}
            />
          ))}

          {largeApps.map((app, index) => (
            <AppTile
              key={app.name}
              app={app}
              onOpen={openApp}
              animationRef={setTileRef(index + 6)}
            />
          ))}

          <div className="col-span-4 row-span-2 grid grid-cols-2 grid-rows-2 gap-[10px] max-[380px]:gap-[7px]">
            {miniApps.map((app, index) => (
              <OfficeTile
                key={app.name}
                app={app}
                onOpen={openApp}
                animationRef={setTileRef(index + 11)}
              />
            ))}
          </div>

          <AppTile
            app={preferences}
            onOpen={openApp}
            animationRef={setTileRef(15)}
          />

          <TipsTile
            index={tipIndex}
            onChange={setTipIndex}
            paused={activeApp !== null}
            className={tileBase}
            animationRef={setTileRef(16)}
          />
        </section>
      </div>

      <nav className="relative z-[3] flex h-[calc(64px+env(safe-area-inset-bottom,0px))] shrink-0 items-center justify-evenly border-t-4 border-[#e8e8e8] bg-[#bdbdbd] pb-[env(safe-area-inset-bottom,0px)] text-[#111] min-[700px]:h-[calc(50px+env(safe-area-inset-bottom,0px))]">
        <motion.button
          type="button"
          aria-label="Terminal"
          onClick={() => openApp("MS-DOS Prompt")}
          whileTap={{ scale: 0.85 }}
          className="grid h-[32px] min-w-[70px] place-items-center text-[34px]"
        >
          <Image
            src="/icons/console-prompt.png"
            width={30}
            height={30}
            alt="Terminal"
          />
        </motion.button>

        <motion.button
          type="button"
          aria-label="Home"
          onClick={goHome}
          whileTap={{ scale: 0.85 }}
          className="grid h-[32px] min-w-[70px] place-items-center text-[37px]"
        >
          <Image src="/windows.png" width={30} height={30} alt="Home" />
        </motion.button>

        <motion.button
          type="button"
          aria-label="Back"
          onClick={() => {
            if (activeApp) setActiveApp(null);
          }}
          whileTap={{ x: -4 }}
          className="grid h-[32px] min-w-[70px] place-items-center text-[34px] text-[#31baf1]"
        >
          <Image src="/icons/back.svg" width={30} height={30} alt="Back" />
        </motion.button>
      </nav>

      <AnimatePresence>
        {activeApp !== null && (
          <motion.div
            key="window-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveApp(null)}
            className="absolute inset-[73px_10px_110px] z-10 flex items-center justify-center p-[10px]"
          >
            {activeApp === "Projects" ||
            activeApp === "Camera" ||
            activeApp === "Maps" ||
            activeApp === "Phone" ||
            activeApp === "Gallery" ||
            activeApp === "Games" ? (
              <motion.div
                variants={windowVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="flex size-full items-center justify-center"
              >
                {activeApp === "Projects" && (
                  <PocketProjectsFolder onClose={() => setActiveApp(null)} />
                )}
                {activeApp === "Camera" && (
                  <PocketCamera onClose={() => setActiveApp(null)} />
                )}
                {activeApp === "Maps" && (
                  <PocketMaps onClose={() => setActiveApp(null)} />
                )}
                {activeApp === "Phone" && (
                  <PocketPhone onClose={() => setActiveApp(null)} />
                )}
                {activeApp === "Gallery" && (
                  <PocketGallery onClose={() => setActiveApp(null)} />
                )}
                {activeApp === "Games" && (
                  <GamesFolder onClose={() => setActiveApp(null)} />
                )}
              </motion.div>
            ) : (
              <motion.section
                variants={windowVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                role="dialog"
                aria-modal="true"
                aria-label={activeApp}
                onClick={(event) => event.stopPropagation()}
                className="min-h-[240px] w-full max-w-[520px] border-2 border-solid border-white bg-[#c6c6c6] p-1 text-[#111] shadow-[5px_5px_0_#000]"
              >
                <header className="flex items-center justify-between bg-[#000080] p-2 font-bold text-white">
                  <span>{activeApp}</span>
                  <button
                    type="button"
                    aria-label="Close"
                    onClick={() => setActiveApp(null)}
                    className="h-6 w-[26px] border-2 border-solid border-white bg-[#c6c6c6] font-bold leading-4 text-[#111]"
                  >
                    ×
                  </button>
                </header>

                <div className="p-[18px] text-base">
                  <p>{descriptions[activeApp] ?? `Opening ${activeApp}...`}</p>
                  <button
                    type="button"
                    onClick={() => setActiveApp(null)}
                    className="mt-3 border-2 border-solid border-white bg-[#c6c6c6] px-3 py-1.5 text-[#111]"
                  >
                    OK
                  </button>
                </div>
              </motion.section>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
