"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { generateBootSequence } from "@/lib/utils";
import { useWindowsSound } from "../shared/sound-manager";

interface BootTerminalProps {
  onBootComplete: () => void;
}

export default function BootTerminal({ onBootComplete }: BootTerminalProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showCursor, setShowCursor] = useState(true);
  const [bootMessages, setBootMessages] = useState<string[]>([]);
  const terminalRef = useRef<HTMLDivElement>(null);

  const { playSound, stopSound } = useWindowsSound();

  useEffect(() => {
    setBootMessages(generateBootSequence());
  }, []);

  useEffect(() => {
    playSound("hardDrive");

    return () => {
      stopSound("hardDrive");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (bootMessages.length === 0) return;

    if (currentIndex < bootMessages.length) {
      const message = bootMessages[currentIndex];
      const isError = message.includes("ERROR") || message.includes("WARNING");

      const delay = isError
        ? Math.random() * 500 + 800
        : Math.random() * 300 + 300;

      const timer = setTimeout(() => {
        setCurrentIndex((prev) => prev + 1);
      }, delay);

      return () => clearTimeout(timer);
    } else {
      const finalTimer = setTimeout(() => {
        onBootComplete();
      }, 1500);

      return () => clearTimeout(finalTimer);
    }
  }, [currentIndex, bootMessages, onBootComplete]);

  useEffect(() => {
    const el = terminalRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [currentIndex]);

  useEffect(() => {
    const cursorTimer = setInterval(() => {
      setShowCursor((prev) => !prev);
    }, 500);

    return () => clearInterval(cursorTimer);
  }, []);

  const messages = bootMessages.slice(0, currentIndex);
  const isBooting =
    bootMessages.length === 0 || currentIndex < bootMessages.length;
  const progress =
    bootMessages.length > 0 ? (currentIndex / bootMessages.length) * 100 : 0;

  return (
    <motion.div
      className="bg-black text-green-500 font-mono w-full h-screen flex flex-col overflow-hidden crt"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="shrink-0 px-4 pt-4">
        <pre className="text-white leading-tight">
          {`
 █████╗  █████╗ 
██╔══██╗██╔══██╗
╚██████║╚█████╔╝
 ╚═══██║██╔══██╗
 █████╔╝╚█████╔╝
 ╚════╝  ╚════╝ .portfolio
`}
        </pre>
      </div>

      <div
        ref={terminalRef}
        className="flex-1 min-h-0 overflow-y-auto px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {messages.map((message, index) => {
          const isError = message.includes("ERROR");
          const isWarning = message.includes("WARNING");

          return (
            <div
              key={index}
              className={`mb-1 break-words ${
                isError ? "text-red-500" : isWarning ? "text-yellow-500" : ""
              }`}
            >
              {message}
            </div>
          );
        })}

        <div className="flex">
          <span>C:\&gt;</span>
          <span
            className={`ml-1 ${
              isBooting && showCursor ? "opacity-100" : "opacity-0"
            }`}
          >
            _
          </span>
        </div>
      </div>

      <div className="shrink-0 px-4 pb-4 pt-2">
        <div className="w-full max-w-2xl mx-auto">
          <div className="w-full bg-gray-700 h-2 overflow-hidden">
            <div
              className="bg-green-500 h-full transition-all duration-300 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="text-xs mt-1 text-center">
            {isBooting ? "Loading system..." : "Starting 98.portfolio..."}{" "}
            {Math.floor(progress)}%
          </div>
        </div>
      </div>
    </motion.div>
  );
}
