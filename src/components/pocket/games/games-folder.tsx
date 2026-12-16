"use client";

import { useState, type ComponentType } from "react";
import { motion } from "framer-motion";
import Image from "next/image";
import { Button } from "../../ui/button";
import FloppyDisk from "./floppy-disk";

interface GameEntry {
  id: string;
  name: string;
  icon: string;
  component: ComponentType<{ onClose: () => void }>;
}

const games: GameEntry[] = [
  {
    id: "floppy-disk",
    name: "FloppyDisk.exe",
    icon: "/icons/floppy-drive.png",
    component: FloppyDisk,
  },
];

const bevelOut =
  "shadow-[inset_-1px_-1px_0_#0a0a0a,inset_1px_1px_0_#fff,inset_-2px_-2px_0_#808080,inset_2px_2px_0_#dfdfdf]";
const bevelIn =
  "shadow-[inset_-1px_-1px_0_#fff,inset_1px_1px_0_#808080,inset_-2px_-2px_0_#dfdfdf,inset_2px_2px_0_#0a0a0a]";

export default function GamesFolder({ onClose }: { onClose: () => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const openGame = games.find((game) => game.id === openId);

  if (openGame) {
    const Game = openGame.component;
    return <Game onClose={() => setOpenId(null)} />;
  }

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Games"
      onClick={(event) => event.stopPropagation()}
      className={`${bevelOut} flex h-full max-h-[620px] w-full max-w-[560px] flex-col bg-[#c6c6c6] p-[3px] text-[#111]`}
    >
      <header className="flex items-center justify-between bg-gradient-to-r from-[#000080] to-[#1084d0] px-2 py-1 font-bold text-white">
        <span className="flex items-center gap-2 truncate">
          <Image
            width={16}
            height={16}
            src="/icons/joystick-3.png"
            alt=""
            className="size-4"
          />
          Games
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

      <div className="flex items-center gap-2 px-1 py-[6px]">
        <div
          className={`${bevelIn} flex min-w-0 flex-1 items-center gap-1 bg-white px-2 py-1 text-[13px]`}
        >
          <span className="shrink-0 text-[#808080]">Address</span>
          <span className="truncate">C:\Games</span>
        </div>
      </div>

      <div
        className={`${bevelIn} relative min-h-[260px] flex-1 overflow-y-auto overflow-x-hidden bg-white p-[2px]`}
      >
        <div className="grid grid-cols-3 gap-3 p-3">
          {games.map((game) => {
            const isSelected = selectedId === game.id;
            return (
              <motion.button
                key={game.id}
                type="button"
                onClick={() => setOpenId(game.id)}
                onFocus={() => setSelectedId(game.id)}
                whileTap={{ scale: 0.94 }}
                className="flex min-w-0 flex-col items-center gap-1 p-1 text-center text-[13px] outline-none"
              >
                <Image
                  width={40}
                  height={40}
                  src={game.icon}
                  alt=""
                  className={`size-10 [image-rendering:pixelated] ${
                    isSelected ? "brightness-75" : ""
                  }`}
                />
                <span
                  className={`line-clamp-2 max-w-full break-words px-[2px] ${
                    isSelected ? "bg-[#000080] text-white" : ""
                  }`}
                >
                  {game.name}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <footer className="mt-[3px] flex gap-[3px] text-[12px]">
        <span className={`${bevelIn} flex-1 px-2 py-[2px]`}>
          {games.length} object(s)
        </span>
        <span className={`${bevelIn} px-2 py-[2px]`}>My Computer</span>
      </footer>
    </section>
  );
}
