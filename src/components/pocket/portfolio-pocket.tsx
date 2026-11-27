import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefCallback,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Variants } from "framer-motion";
import gsap from "gsap";
import ClockWidget from "./clock-widget";
import StatusBar from "./status-bar";
import PocketProjectsFolder from "./pocket-projects-folder";
import PocketCamera from "./pocket-camera";

type AppSize = "small" | "large";

type AppType = "internet" | "gallery" | "onedrive" | "maps" | "preferences";

interface AppDefinition {
  name: string;
  icon: string;
  size?: AppSize;
  label?: string;
  type?: AppType;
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
  { name: "Phone", icon: "☎️", size: "small" },
  { name: "Camera", icon: "📷", size: "small" },
  { name: "Calendar", icon: "🗓️", size: "large" },
  {
    name: "Microsoft 365",
    label: "Microsoft 365 (O...",
    icon: "🧩",
    size: "large",
  },
  { name: "Projects", icon: "📁", size: "small" },
  { name: "Tools", icon: "🗂️", size: "small" },
  {
    name: "Internet",
    icon: "e",
    size: "large",
    type: "internet",
  },
  {
    name: "Gallery",
    icon: "🏞️",
    size: "large",
    type: "gallery",
  },
  { name: "Play Store", icon: "▶️", size: "large" },
  {
    name: "OneDrive",
    icon: "☁",
    size: "large",
    type: "onedrive",
  },
  { name: "Maps", icon: "🌐", size: "large", type: "maps" },
  {
    name: "Preferences",
    icon: "⚙️",
    size: "large",
    type: "preferences",
  },
];

const miniApps: MiniAppDefinition[] = [
  { name: "Word", icon: "📝" },
  { name: "Calendar notes", icon: "📆" },
  { name: "PowerPoint", icon: "📊" },
  { name: "Excel", icon: "📈" },
];

const descriptions: Record<string, string> = {
  Phone: "Dial-up networking? Not quite. This is your phone.",
  Camera: "Capture a pixel-perfect memory.",
  Calendar: "Nothing scheduled. Probably.",
  "Microsoft 365": "Office productivity, with a familiar desktop.",
  Tools: "A collection of useful system tools.",
  Internet: "The information superhighway awaits.",
  Gallery: "Images, memories, and questionable wallpapers.",
  "Play Store": "More software than 37 floppy disks can hold.",
  OneDrive: "Your files are in the cloud. Do not shake the monitor.",
  Maps: "You are here. Probably.",
  Word: "Document1 — Microsoft Word",
  "Calendar notes": "Appointments and reminders.",
  PowerPoint: "Presentation1 — Microsoft PowerPoint",
  Excel: "Book1 — Microsoft Excel",
  Preferences: "Display Properties · Settings · Personalization",
  Tips: "Touch your monitor. It is warm, like flesh. But it is not flesh. Not yet.",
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

function AppTile({ app, onOpen, animationRef }: AppTileProps) {
  const isSmall = app.size === "small";

  const iconClasses: Record<AppType, string> = {
    internet:
      "font-sans text-[clamp(56px,13vw,105px)] font-bold " +
      "tracking-[-8px] text-[#0877d1] " +
      "[text-shadow:3px_3px_#f4d52c,-1px_-1px_#a7dcff]",
    gallery: "border-[5px] border-[#652a7b] bg-[#eee] p-1",
    onedrive: "opacity-50 grayscale blur-[1.5px]",
    maps: "saturate-150",
    preferences: "text-[clamp(39px,7vw,64px)]",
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
      <span
        className={[
          "my-auto leading-none [filter:drop-shadow(1px_1px_0_#444)]",
          isSmall
            ? "text-[clamp(25px,5.8vw,49px)]"
            : "text-[clamp(32px,7vw,64px)]",
          iconClass,
        ].join(" ")}
      >
        {app.icon}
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
      <span className="my-auto text-[clamp(25px,5.2vw,44px)] leading-none">
        {app.icon}
      </span>
    </motion.button>
  );
}

export default function PortfolioPocket() {
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [showAllApps, setShowAllApps] = useState(false);

  const gridRef = useRef<HTMLElement | null>(null);
  const tileRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const openApp = useCallback((name: string): void => {
    setActiveApp(name);
    setShowAllApps(false);
  }, []);

  const goHome = useCallback((): void => {
    setActiveApp(null);
    setShowAllApps(false);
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

  const allApps: MiniAppDefinition[] = [
    ...apps.map(({ name, icon }) => ({ name, icon })),
    ...miniApps,
    { name: "Tips", icon: "💡" },
    { name: "MS-DOS Prompt", icon: "▣" },
  ];

  return (
    <main className="relative mx-auto flex min-h-[100svh] w-full max-w-[832px] flex-col overflow-hidden bg-[#087f80] font-[Tahoma,Arial,sans-serif] text-white [isolation:isolate]">
      <header className="flex-1 overflow-y-auto px-2 py-4">
        <StatusBar />
      </header>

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

        <motion.button
          ref={setTileRef(16)}
          type="button"
          onClick={() => openApp("Tips")}
          whileHover={{ filter: "brightness(1.035)" }}
          whileTap={{ scale: 0.99 }}
          className={`${tileBase} col-span-8 row-span-2 items-stretch justify-start bg-[#f7f6d9] px-4 pb-[9px] pt-[18px] max-[380px]:p-[10px]`}
        >
          <div className="mb-[18px] flex items-center gap-[14px] text-[clamp(14px,2.7vw,23px)] max-[380px]:mb-[10px]">
            <span className="text-[clamp(25px,5vw,39px)]">💡</span>
            <span>Did you know...</span>
          </div>

          <p className="pl-[clamp(38px,8vw,82px)] text-[clamp(12px,2.6vw,22px)] leading-[1.12]">
            Touch your monitor. It is warm, like flesh.
            <br />
            But it is not flesh.
            <br />
            Not yet.
          </p>

          <span className="mt-auto block w-full text-[clamp(12px,2.8vw,23px)] leading-[1.15]">
            Tips
          </span>
        </motion.button>
      </section>

      <motion.button
        type="button"
        onClick={() => setShowAllApps((visible) => !visible)}
        whileTap={{ scale: 0.97 }}
        className="relative z-[2] flex min-h-[112px] items-center justify-end gap-5 px-[6%] pt-12 text-[clamp(18px,3.4vw,29px)] tracking-[1px]"
      >
        All Apps
        <span className="text-[1.8em] font-extralight">→</span>
      </motion.button>

      <AnimatePresence>
        {showAllApps && (
          <motion.section
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="absolute left-[9px] right-[9px] top-[73px] z-[8] grid grid-cols-3 gap-2 border-[3px] border-solid border-white bg-[#c6c6c6] p-[10px] text-[#111] shadow-[4px_4px_0_#000] max-h-max overflow-y-auto min-[700px]:left-[10px] min-[700px]:right-[10px] min-[700px]:top-[75px]"
          >
            {allApps.map((app) => (
              <motion.button
                key={app.name}
                type="button"
                onClick={() => openApp(app.name)}
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-[5px] border-2 border-solid border-white bg-[#c6c6c6] px-[3px] py-2 text-[12px] text-[#111]"
              >
                <span className="text-2xl">{app.icon}</span>
                <span className="max-w-full truncate">{app.name}</span>
              </motion.button>
            ))}
          </motion.section>
        )}
      </AnimatePresence>

      <section className="flex min-h-[280px] flex-1 items-end justify-end overflow-hidden px-[4%] pb-[26px] min-[700px]:min-h-[380px]">
        <div className="relative w-[min(60%,500px)] text-right leading-[0.79] tracking-[-2px]">
          <svg
            viewBox="0 0 240 190"
            className="h-auto w-full"
            aria-hidden="true"
          >
            <g fill="currentColor">
              <path d="M16 20h8v8h-8z M32 32h9v8h-9z M45 45h10v9H45z M57 58h11v9H57z M68 71h12v9H68z M78 84h13v9H78z M88 97h14v9H88z M96 110h15v9H96z M104 123h16v9h-16z M110 136h17v9h-17z" />
            </g>
            <g fill="none" stroke="currentColor" strokeWidth="10">
              <path d="M115 35 214 18 200 91 107 100Z" />
              <path d="M107 111 198 103 185 175 96 163Z" />
              <path d="M115 35 107 100 107 111 96 163" />
              <path d="M160 27 147 168" />
              <path d="M109 104 202 97" />
            </g>
          </svg>

          <div className="absolute bottom-0 right-0 flex flex-col items-end leading-[0.79]">
            <span className="text-[clamp(24px,5vw,42px)] font-light tracking-[-1px]">
              Microsoft
            </span>
            <span className="whitespace-nowrap text-[clamp(35px,8.5vw,70px)] font-bold tracking-[-3px]">
              Windows<span className="font-light">98</span>
            </span>
          </div>
        </div>
      </section>

      <nav className="relative z-[3] flex h-[104px] shrink-0 items-center justify-evenly border-t-4 border-[#e8e8e8] bg-[#bdbdbd] text-[#111] min-[700px]:h-[95px]">
        <motion.button
          type="button"
          aria-label="Terminal"
          onClick={() => openApp("MS-DOS Prompt")}
          whileTap={{ scale: 0.85 }}
          className="grid h-[68px] min-w-[70px] place-items-center text-[34px]"
        >
          ▣
        </motion.button>

        <motion.button
          type="button"
          aria-label="Home"
          onClick={goHome}
          whileTap={{ scale: 0.85 }}
          className="grid h-[68px] min-w-[70px] place-items-center text-[37px]"
        >
          🏠
        </motion.button>

        <motion.button
          type="button"
          aria-label="Back"
          onClick={() => {
            if (activeApp) setActiveApp(null);
            else setShowAllApps(false);
          }}
          whileTap={{ x: -4 }}
          className="grid h-[68px] min-w-[70px] place-items-center text-[34px] text-[#31baf1]"
        >
          ⬅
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
            className="absolute inset-[73px_10px_110px] z-10 flex items-center justify-center bg-black/40 p-[10px]"
          >
            {activeApp === "Projects" || activeApp === "Camera" ? (
              <motion.div
                variants={windowVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="flex size-full items-center justify-center"
              >
                {activeApp === "Projects" ? (
                  <PocketProjectsFolder onClose={() => setActiveApp(null)} />
                ) : (
                  <PocketCamera onClose={() => setActiveApp(null)} />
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
