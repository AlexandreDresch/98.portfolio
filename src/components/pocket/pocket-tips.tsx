"use client";

import { useEffect, useState, type RefCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { Button } from "../ui/button";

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

const bevelOut =
  "shadow-[inset_-1px_-1px_0_#0a0a0a,inset_1px_1px_0_#fff,inset_-2px_-2px_0_#808080,inset_2px_2px_0_#dfdfdf]";
const bevelIn =
  "shadow-[inset_-1px_-1px_0_#fff,inset_1px_1px_0_#808080,inset_-2px_-2px_0_#dfdfdf,inset_2px_2px_0_#0a0a0a]";
const buttonClass = `${bevelOut} min-w-[84px] bg-[#c6c6c6] px-3 py-1 text-[13px] text-[#111] active:translate-y-[1px] disabled:text-[#808080]`;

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
  onOpen: () => void;
  paused?: boolean;
  className?: string;
  animationRef?: RefCallback<HTMLButtonElement>;
}

export function TipsTile({
  index,
  onChange,
  onOpen,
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
      aria-label="Open Tip of the Day"
      onClick={onOpen}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      whileHover={{ filter: "brightness(1.035)" }}
      whileTap={{ scale: 0.99 }}
      className={`${className} col-span-8 row-span-2 items-stretch justify-start bg-[#f7f6d9] px-4 pb-[9px] pt-[18px] max-[380px]:p-[10px]`}
    >
      <div className="mb-[10px] flex items-center gap-[14px] text-[clamp(14px,2.7vw,23px)] max-[380px]:mb-[10px]">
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

interface PocketTipsProps {
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}

export default function PocketTips({
  index,
  onChange,
  onClose,
}: PocketTipsProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") onChange(wrapIndex(index + 1));
      else if (event.key === "ArrowLeft") onChange(wrapIndex(index - 1));
      else if (event.key === "Escape") onClose();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, onChange, onClose]);

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Tip of the Day"
      onClick={(event) => event.stopPropagation()}
      className={`${bevelOut} flex w-full max-w-[460px] flex-col bg-[#c6c6c6] p-[3px] text-[#111]`}
    >
      <header className="flex items-center justify-between bg-gradient-to-r from-[#000080] to-[#1084d0] px-2 py-1 font-bold text-white">
        <span className="flex items-center gap-2 truncate">
          <Image
            width={16}
            height={16}
            src="/icons/lamp.png"
            alt=""
            className="size-4 [image-rendering:pixelated]"
          />
          Tip of the Day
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

      <div className="p-3">
        <div className={`${bevelIn} flex min-h-[180px] bg-white p-[2px]`}>
          <div className="flex w-[64px] shrink-0 justify-center bg-[#808080] pt-4">
            <Image
              width={32}
              height={32}
              src="/icons/lamp.png"
              alt=""
              className="size-8 [image-rendering:pixelated]"
            />
          </div>

          <div className="flex min-w-0 flex-1 flex-col px-4 py-3">
            <h2 className="mb-3 border-b border-[#808080] pb-2 text-[20px] font-bold">
              Did you know...
            </h2>

            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={index}
                {...tipMotion}
                className="text-[15px] leading-snug"
              >
                {TIPS[index].map((line, i) => (
                  <span key={i} className="block">
                    {line}
                  </span>
                ))}
              </motion.p>
            </AnimatePresence>

            <p className="mt-auto pt-4 text-right text-[11px] text-[#808080]">
              Tip {index + 1} of {TIPS.length}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap justify-end gap-[6px]">
          <button
            type="button"
            onClick={() => onChange(wrapIndex(index - 1))}
            className={buttonClass}
          >
            &lt; Back
          </button>
          <button
            type="button"
            onClick={() => onChange(wrapIndex(index + 1))}
            className={`${buttonClass} font-bold`}
          >
            Next Tip &gt;
          </button>
          <button type="button" onClick={onClose} className={buttonClass}>
            Close
          </button>
        </div>
      </div>
    </section>
  );
}
