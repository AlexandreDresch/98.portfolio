"use client";

import { useState } from "react";
import BootAnimation from "./boot-animation";
import { AnimatePresence } from "framer-motion";
import PortfolioPocket from "./portfolio-pocket";

export default function MobileLayout() {
  const [showBoot, setShowBoot] = useState(true);

  if (showBoot) {
    return (
      <AnimatePresence>
        <BootAnimation onComplete={() => setShowBoot(false)} />
      </AnimatePresence>
    );
  }

  return <PortfolioPocket />;
}
