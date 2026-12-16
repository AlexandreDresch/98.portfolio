"use client";

import { useEffect, useState, type RefCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";

export const TIPS: string[][] = [
  [
    "Touch your monitor. It is warm, like flesh.",
    "But it is not flesh.",
    "Not yet.",
  ],
  ["Dial 555-FILM in the Phone app.", "Titanic is still playing."],
  ["To shut down your computer,", "click Start.", "Do not ask why."],
  [
    "Never pick up the phone",
    "while someone is on the internet.",
    "You know what you did.",
  ],
  ["Open Maps and visit Null Island.", "Population: undefined."],
  [
    "Deleted files go to the Recycle Bin,",
    "where they think about what they did.",
  ],
  ["The hourglass is not a suggestion.", "It is a lifestyle."],
  ["The Projects folder holds real work.", "Unlike the Y2K Hotline."],
  [
    "If your screen freezes, wait.",
    "Then wait some more.",
    "Then press the big button.",
  ],
  ["Your mouse ball needs cleaning.", "It has needed cleaning since 1996."],
];

const CYCLE_MS = 7000;

const tipMotion = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.25 },
};

function wrapIndex(index: number) {
  return (index + TIPS.length) % TIPS.length;
}

interface TipsTileProps {
  index: number;
  onChange: (index: number) => void;
  paused?: boolean;
  className?: string;
  animationRef?: RefCallback<HTMLButtonElement>;
}

export function TipsTile({
  index,
  onChange,
  paused = false,
  className = "",
  animationRef,
}: TipsTileProps) {
  const [hovered, setHovered] = useState(false);
  const isPaused = paused || hovered;

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setTimeout(
      () => onChange(wrapIndex(index + 1)),
      CYCLE_MS,
    );
    return () => window.clearTimeout(timer);
  }, [index, isPaused, onChange]);

  return (
    <motion.button
      ref={animationRef}
      type="button"
      aria-label="Next tip"
      onClick={() => onChange(wrapIndex(index + 1))}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      whileHover={{ filter: "brightness(1.035)" }}
      whileTap={{ scale: 0.99 }}
      className={`${className} col-span-8 row-span-2 items-stretch justify-start bg-[#f7f6d9] px-4 pb-[9px] pt-[18px] max-[380px]:p-[10px]`}
    >
      <div className="mb-[4px] flex items-center gap-[14px] text-[clamp(14px,2.7vw,23px)]">
        <Image
          width={32}
          height={32}
          src="/icons/lamp.png"
          alt=""
          className="size-8 [image-rendering:pixelated]"
        />
        <span>Did you know...</span>
      </div>

      <div
        aria-live="polite"
        className="relative min-h-0 flex-1 overflow-hidden pl-[clamp(38px,8vw,82px)]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={index}
            {...tipMotion}
            className="text-[clamp(12px,2.6vw,22px)] leading-[1.12]"
          >
            {TIPS[index].map((line, i) => (
              <span key={i} className="block">
                {line}
              </span>
            ))}
          </motion.p>
        </AnimatePresence>
      </div>

      <span className="mt-auto flex w-full items-center justify-between gap-2 text-[clamp(12px,2.8vw,23px)] leading-[1.15]">
        <span>Tips</span>
        <span aria-hidden className="flex items-center gap-[3px]">
          {TIPS.map((_, i) => (
            <span
              key={i}
              className={`block size-[6px] ${
                i === index ? "bg-[#000080]" : "bg-[#a8a78f]"
              }`}
            />
          ))}
        </span>
      </span>

      {!isPaused && (
        <motion.span
          key={`progress-${index}`}
          aria-hidden
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: CYCLE_MS / 1000, ease: "linear" }}
          className="absolute bottom-[3px] left-[3px] right-[3px] h-[2px] origin-left bg-[#000080]/40"
        />
      )}
    </motion.button>
  );
}
