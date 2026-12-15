"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { Button } from "../ui/button";

type CallKind =
  | "answer"
  | "busy"
  | "voicemail"
  | "modem"
  | "hold"
  | "pager"
  | "intercept";

type Phase =
  | "dialing"
  | "ringing"
  | "connected"
  | "busy"
  | "intercept"
  | "ended";

type Tab = "keypad" | "recents" | "contacts";

type RecentType = "outgoing" | "incoming" | "missed";

interface Voice {
  pitch: number;
  rate: number;
}

interface Contact {
  id: string;
  name: string;
  number: string;
  icon: string;
  note: string;
  kind: CallKind;
  rings?: number;
  voice?: Voice;
  holdLines?: string[];
  script: () => string[];
}

interface RecentCall {
  id: string;
  contactId: string | null;
  name: string;
  number: string;
  type: RecentType;
  when: string;
  detail: string;
}

interface ActiveCall {
  id: number;
  contact: Contact;
  digits: string;
  phase: Phase;
  ring: number;
  lines: string[];
  seconds: number;
  sent: string;
}

const LETTERS: Record<string, string> = {
  A: "2",
  B: "2",
  C: "2",
  D: "3",
  E: "3",
  F: "3",
  G: "4",
  H: "4",
  I: "4",
  J: "5",
  K: "5",
  L: "5",
  M: "6",
  N: "6",
  O: "6",
  P: "7",
  Q: "7",
  R: "7",
  S: "7",
  T: "8",
  U: "8",
  V: "8",
  W: "9",
  X: "9",
  Y: "9",
  Z: "9",
};

function toDigits(number: string) {
  return number
    .toUpperCase()
    .split("")
    .map((char) => LETTERS[char] ?? char)
    .join("")
    .replace(/[^0-9*#]/g, "");
}

function formatNumber(digits: string) {
  if (/[*#]/.test(digits)) return digits;
  if (digits.length === 11 && digits.startsWith("1")) {
    return `1-${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length === 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return digits;
}

function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = (seconds % 60).toString().padStart(2, "0");
  return h ? `${h}:${m.toString().padStart(2, "0")}:${s}` : `${m}:${s}`;
}

function now1998() {
  const date = new Date();
  date.setFullYear(1998);
  return date;
}

function formatStamp(date: Date) {
  const hours = date.getHours() % 12 || 12;
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const ampm = date.getHours() >= 12 ? "PM" : "AM";
  return `${date.getMonth() + 1}/${date.getDate()}/98 ${hours}:${minutes} ${ampm}`;
}

function stampDaysAgo(days: number, hour: number, minute: number) {
  const date = now1998();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  date.setFullYear(1998);
  return formatStamp(date);
}

function abortError() {
  return new DOMException("Aborted", "AbortError");
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(abortError());
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      window.clearTimeout(timer);
      reject(abortError());
    }
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function cancelSpeech() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

const CONTACTS: Contact[] = [
  {
    id: "movies",
    name: "Movie Line",
    number: "555-FILM",
    icon: "M",
    note: "Showtimes, by a very patient robot.",
    kind: "answer",
    voice: { pitch: 0.7, rate: 1.05 },
    script: () => [
      "Hello, and welcome to the Movie Line!",
      "If you know the name of the movie you'd like to see, press 1 now.",
      "[you did not press anything]",
      "Why don't you just tell me the name of the movie you've selected?",
      "Titanic is playing at 7:00, 7:15, 7:30, 7:45... and also, forever.",
      "Running time: 3 hours and 14 minutes. Bring snacks. Bring a pillow.",
      "Thank you for using the Movie Line. Goodbye!",
    ],
  },
  {
    id: "jenny",
    name: "Jenny",
    number: "867-5309",
    icon: "J",
    note: "Got it off the wall. For a good time.",
    kind: "answer",
    rings: 4,
    voice: { pitch: 1.4, rate: 1.1 },
    script: () => [
      "Hello?",
      "...Who is this?",
      "How did you get this number?!",
      "Stop calling! It was just a SONG!",
    ],
  },
  {
    id: "time",
    name: "Time & Temperature",
    number: "555-TIME",
    icon: "T",
    note: "Accurate to the nearest 1998.",
    kind: "answer",
    rings: 1,
    voice: { pitch: 0.9, rate: 0.95 },
    script: () => {
      const date = now1998();
      const hours = date.getHours() % 12 || 12;
      const minutes = date.getMinutes().toString().padStart(2, "0");
      const ampm = date.getHours() >= 12 ? "P.M." : "A.M.";
      return [
        `At the tone, the time will be ${hours}:${minutes} ${ampm}, and ${date.getSeconds()} seconds.`,
        "[BEEP]",
        "The temperature is 72 degrees. It is always 72 degrees.",
        "The year is 1998. Please do not ask follow-up questions.",
      ];
    },
  },
  {
    id: "isp",
    name: "CompuNet Dial-Up",
    number: "555-0198",
    icon: "C",
    note: "50 free hours! (Do not pick up the other phone.)",
    kind: "modem",
    rings: 1,
    voice: { pitch: 1, rate: 1 },
    script: () => [
      "[CONNECT 56000]",
      "[Actually connected at 28.8 kbps]",
      "Welcome to CompuNet! You have one new e-mail.",
      "It is a chain letter. Forward it to ten friends or your hard drive dies.",
      "[Mom picked up the other phone. Connection lost.]",
    ],
  },
  {
    id: "y2k",
    name: "Y2K Readiness Hotline",
    number: "1-800-555-Y2K1",
    icon: "Y",
    note: "Stock up on beans. Just in case.",
    kind: "answer",
    voice: { pitch: 0.85, rate: 1.15 },
    script: () => {
      const days = Math.ceil(
        (new Date(2000, 0, 1).getTime() - now1998().getTime()) / 86_400_000,
      );
      return [
        "Thank you for calling the Y2K Readiness Hotline.",
        `In ${days} days, every computer on Earth will believe it is 1900.`,
        "Please stock up on canned beans, batteries, and a spare copy of Windows 98.",
        "Your VCR will be fine. It has been blinking twelve o'clock since 1991.",
        "Goodbye. Possibly forever.",
      ];
    },
  },
  {
    id: "pager",
    name: "SkyBeep Paging",
    number: "555-PAGE",
    icon: "S",
    note: "Page anyone, anywhere (within 12 miles).",
    kind: "pager",
    rings: 1,
    voice: { pitch: 1.1, rate: 0.95 },
    script: () => [
      "Please enter your callback number, followed by the pound sign.",
      "Your page has been sent.",
      "Pro tip: 0 7 7 3 4 means hello. Turn your pager upside down.",
    ],
  },
  {
    id: "psychic",
    name: "Cosmic Psychic Hotline",
    number: "1-900-555-ORBS",
    icon: "C",
    note: "$3.99/min. They already know why you called.",
    kind: "answer",
    rings: 3,
    voice: { pitch: 0.6, rate: 0.85 },
    script: () => [
      "Hello, caller. I was expecting you.",
      "I sense... that you are holding a telephone.",
      "I see a great change in your future. It is called the year 2000.",
      "That will be $3.99 per minute. I already know your credit card number.",
      "Just kidding. Unless...?",
    ],
  },
  {
    id: "pizza",
    name: "Pizza Palace",
    number: "555-7492",
    icon: "P",
    note: "30 minutes or it's free.",
    kind: "answer",
    voice: { pitch: 1.2, rate: 1.25 },
    script: () => [
      "Pizza Palace, pickup or delivery?",
      "Delivery to... a Windows 98 portfolio? Hold on, let me ask my manager.",
      "Okay. Thirty minutes or less, or it's free.",
      "Our driver is using printed directions, so... maybe forty-five.",
    ],
  },
  {
    id: "pets",
    name: "Virtual Pet Support",
    number: "555-PETS",
    icon: "V",
    note: "Grief counseling for pixel pets.",
    kind: "answer",
    voice: { pitch: 1.3, rate: 0.9 },
    script: () => [
      "Virtual Pet Support, how can I help?",
      "Oh no. You forgot to feed it during math class, didn't you?",
      "I'm so sorry. It's in a better place now. The reset button.",
      "[a tiny beep, then silence]",
    ],
  },
  {
    id: "rental",
    name: "Rewind Video",
    number: "555-RENT",
    icon: "R",
    note: "Be kind, please rewind.",
    kind: "answer",
    rings: 3,
    voice: { pitch: 0.95, rate: 1.05 },
    script: () => [
      "Rewind Video, be kind, please rewind!",
      "Our records show you still have Jurassic Park on VHS.",
      "Your late fees are currently forty-seven dollars and fifty cents.",
      "We accept cash, check, or the tape. Rewound.",
    ],
  },
  {
    id: "radio",
    name: "Hit Radio 98.1",
    number: "555-WINS",
    icon: "H",
    note: "Be caller number ten!",
    kind: "answer",
    rings: 6,
    voice: { pitch: 1.15, rate: 1.3 },
    script: () => [
      "Hit Radio 98.1, you're on the air!",
      "You are caller number... NINE!",
      "Caller number ten wins the concert tickets.",
      "So close! Thanks for listening!",
    ],
  },
  {
    id: "support",
    name: "PC Tech Support",
    number: "1-800-555-HELP",
    icon: "P",
    note: "Have you tried turning it off and on again?",
    kind: "hold",
    rings: 2,
    voice: { pitch: 0.9, rate: 1 },
    holdLines: [
      "Your call is important to us. Please continue to hold.",
      "Estimated wait time: two to three business millennia.",
      "Did you know? You can also reach us by fax. We won't answer that either.",
      "Have you tried turning it off and on again? While you wait?",
    ],
    script: () => [
      "Thank you for calling PC Tech Support.",
      "All of our technicians are busy reinstalling Windows. Please hold.",
    ],
  },
  {
    id: "mom",
    name: "Mom",
    number: "555-0123",
    icon: "M",
    note: "Probably on the phone with Aunt Linda.",
    kind: "busy",
    script: () => [
      "[busy signal]",
      "Mom is on the other line with Aunt Linda.",
      "Estimated time remaining: 3 hours.",
    ],
  },
  {
    id: "alexandre",
    name: "Alexandre",
    number: "555-CODE",
    icon: "A",
    note: "The guy who built this phone.",
    kind: "voicemail",
    rings: 3,
    voice: { pitch: 1, rate: 1 },
    script: () => [
      "Hi, you've reached Alexandre.",
      "I'm probably debugging something, or waiting for Windows to boot.",
      "Leave a message after the beep. Or better yet, go check out my projects.",
    ],
  },
];

const EMERGENCY: Contact = {
  id: "emergency",
  name: "Emergency",
  number: "911",
  icon: "E",
  note: "",
  kind: "intercept",
  script: () => [
    "This is a Windows 98 portfolio, not a real telephone.",
    "If this is a real emergency, please hang up and use a real phone.",
  ],
};

function resolveContact(digits: string): Contact {
  const match = CONTACTS.find((contact) => {
    const contactDigits = toDigits(contact.number);
    return (
      contactDigits === digits ||
      contactDigits === `1${digits}` ||
      `1${contactDigits}` === digits
    );
  });
  if (match) return match;
  if (digits === "911") return EMERGENCY;

  return {
    id: `unknown-${digits}`,
    name: formatNumber(digits),
    number: formatNumber(digits),
    icon: "❔",
    note: "",
    kind: "intercept",
    voice: { pitch: 0.95, rate: 0.95 },
    script: () =>
      digits.length < 7
        ? [
            "Your call cannot be completed as dialed.",
            "Please check the number and dial again.",
          ]
        : [
            "We're sorry. The number you have reached is not in service.",
            "If you feel you have reached this recording in error, please check the number and try your call again.",
          ],
  };
}

function seedRecents(): RecentCall[] {
  const pick = (id: string) => CONTACTS.find((contact) => contact.id === id)!;
  const entry = (
    key: string,
    contactId: string,
    type: RecentType,
    when: string,
    detail: string,
  ): RecentCall => {
    const contact = pick(contactId);
    return {
      id: key,
      contactId,
      name: contact.name,
      number: contact.number,
      type,
      when,
      detail,
    };
  };

  return [
    entry("seed-1", "mom", "missed", stampDaysAgo(0, 9, 14), "Missed (3)"),
    {
      id: "seed-2",
      contactId: null,
      name: "Private Number",
      number: "",
      type: "incoming",
      when: stampDaysAgo(1, 2, 3),
      detail: "0:07 · just fax noises",
    },
    entry("seed-3", "pizza", "outgoing", stampDaysAgo(1, 19, 41), "1:42"),
    entry(
      "seed-4",
      "psychic",
      "missed",
      stampDaysAgo(2, 23, 11),
      "They knew you wouldn't pick up",
    ),
    entry(
      "seed-5",
      "rental",
      "incoming",
      stampDaysAgo(3, 16, 20),
      "0:58 · about Jurassic Park",
    ),
    entry(
      "seed-6",
      "isp",
      "outgoing",
      stampDaysAgo(4, 21, 5),
      "4:12:33 · connected at 28.8k",
    ),
    entry(
      "seed-7",
      "radio",
      "outgoing",
      stampDaysAgo(6, 8, 2),
      "0:09 · caller #9",
    ),
  ];
}

const DTMF: Record<string, [number, number]> = {
  "1": [697, 1209],
  "2": [697, 1336],
  "3": [697, 1477],
  "4": [770, 1209],
  "5": [770, 1336],
  "6": [770, 1477],
  "7": [852, 1209],
  "8": [852, 1336],
  "9": [852, 1477],
  "*": [941, 1209],
  "0": [941, 1336],
  "#": [941, 1477],
};

const HOLD_MELODY: Array<[number, number]> = [
  [659.25, 1],
  [622.25, 1],
  [659.25, 1],
  [622.25, 1],
  [659.25, 1],
  [493.88, 1],
  [587.33, 1],
  [523.25, 1],
  [440, 3],
  [261.63, 1],
  [329.63, 1],
  [440, 1],
  [493.88, 3],
  [329.63, 1],
  [415.3, 1],
  [493.88, 1],
  [523.25, 3],
  [329.63, 1],
  [659.25, 1],
  [622.25, 1],
  [659.25, 1],
  [622.25, 1],
  [659.25, 1],
  [493.88, 1],
  [587.33, 1],
  [523.25, 1],
  [440, 4],
];

class PhoneAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sources = new Set<AudioScheduledSourceNode>();
  private muted = false;

  private ensure() {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 1;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
    return this.ctx;
  }

  private track(source: AudioScheduledSourceNode) {
    this.sources.add(source);
    source.onended = () => this.sources.delete(source);
  }

  private envelope(
    ctx: AudioContext,
    start: number,
    end: number,
    volume: number,
  ) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.setValueAtTime(volume, end - 0.01);
    gain.gain.linearRampToValueAtTime(0, end);
    gain.connect(this.master!);
    return gain;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx && this.master) {
      this.master.gain.setValueAtTime(muted ? 0 : 1, this.ctx.currentTime);
    }
  }

  tone(
    freqs: number[],
    duration: number,
    delay = 0,
    volume = 0.05,
    type: OscillatorType = "sine",
  ) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const start = ctx.currentTime + delay;
    const end = start + duration;
    const gain = this.envelope(ctx, start, end, volume);
    for (const freq of freqs) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start(start);
      osc.stop(end);
      this.track(osc);
    }
  }

  noise(duration: number, delay = 0, volume = 0.04) {
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const buffer = ctx.createBuffer(
      1,
      ctx.sampleRate * duration,
      ctx.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 0.8;
    const start = ctx.currentTime + delay;
    source.connect(filter);
    filter.connect(this.envelope(ctx, start, start + duration, volume));
    source.start(start);
    source.stop(start + duration);
    this.track(source);
  }

  dtmf(key: string, duration = 0.12) {
    const pair = DTMF[key];
    if (pair) this.tone(pair, duration, 0, 0.045);
  }

  ringback() {
    this.tone([440, 480], 2, 0, 0.04);
  }

  busy(cycles: number) {
    for (let i = 0; i < cycles; i++) this.tone([480, 620], 0.5, i, 0.04);
  }

  sit() {
    this.tone([913.8], 0.274, 0, 0.05);
    this.tone([1370.6], 0.274, 0.274, 0.05);
    this.tone([1776.7], 0.38, 0.548, 0.05);
    return 0.93;
  }

  beep(freq = 1000, duration = 0.5) {
    this.tone([freq], duration, 0, 0.05);
  }

  modem() {
    this.tone([2100], 1, 0, 0.035);
    for (let i = 0; i < 6; i++) {
      this.tone([980], 0.08, 1.1 + i * 0.16, 0.035, "square");
      this.tone([1180], 0.08, 1.18 + i * 0.16, 0.035, "square");
    }
    this.tone([1200, 2400], 0.5, 2.1, 0.03);
    this.noise(1.6, 2.7, 0.06);
    this.tone([1800], 1.6, 2.7, 0.015, "sawtooth");
    this.tone([600, 3000], 0.35, 4.3, 0.025);
    return 4.7;
  }

  holdMusic(beat = 0.19) {
    let time = 0;
    for (const [freq, beats] of HOLD_MELODY) {
      const length = beats * beat;
      this.tone([freq], length * 0.92, time, 0.025, "square");
      time += length;
    }
    return time;
  }

  stopAll() {
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {}
    }
    this.sources.clear();
  }
}

const KEYS: Array<[string, string]> = [
  ["1", ""],
  ["2", "ABC"],
  ["3", "DEF"],
  ["4", "GHI"],
  ["5", "JKL"],
  ["6", "MNO"],
  ["7", "PQRS"],
  ["8", "TUV"],
  ["9", "WXYZ"],
  ["*", ""],
  ["0", "+"],
  ["#", ""],
];

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "keypad", label: "Keypad" },
  { id: "recents", label: "Recents" },
  { id: "contacts", label: "Phone Book" },
];

const PHASE_LABELS: Record<Phase, string> = {
  dialing: "Dialing...",
  ringing: "Ringing...",
  connected: "Connected",
  busy: "Line busy",
  intercept: "Recording",
  ended: "Call ended",
};

const bevelOut =
  "shadow-[inset_-1px_-1px_0_#0a0a0a,inset_1px_1px_0_#fff,inset_-2px_-2px_0_#808080,inset_2px_2px_0_#dfdfdf]";
const bevelIn =
  "shadow-[inset_-1px_-1px_0_#fff,inset_1px_1px_0_#808080,inset_-2px_-2px_0_#dfdfdf,inset_2px_2px_0_#0a0a0a]";
const buttonClass = `${bevelOut} bg-[#c6c6c6] px-2 py-1 text-[13px] text-[#111] active:translate-y-[1px] disabled:text-[#808080]`;
const lcdClass = `${bevelIn} relative overflow-hidden bg-[#9fb48a] px-3 py-2 font-mono text-[#1d2b12]`;

interface PocketPhoneProps {
  onClose: () => void;
}

export default function PocketPhone({ onClose }: PocketPhoneProps) {
  const [tab, setTab] = useState<Tab>("keypad");
  const [input, setInput] = useState("");
  const [recents, setRecents] = useState<RecentCall[]>(seedRecents);
  const [call, setCall] = useState<ActiveCall | null>(null);
  const [speaker, setSpeaker] = useState(true);
  const [showCallPad, setShowCallPad] = useState(false);

  const audioRef = useRef<PhoneAudio | null>(null);
  const callRef = useRef<ActiveCall | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const endedIdRef = useRef<number | null>(null);
  const speakerRef = useRef(true);
  const poundRef = useRef<(() => void) | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    callRef.current = call;
  }, [call]);

  const getAudio = useCallback(() => {
    if (!audioRef.current) audioRef.current = new PhoneAudio();
    return audioRef.current;
  }, []);

  useEffect(() => {
    speakerRef.current = speaker;
    audioRef.current?.setMuted(!speaker);
    if (!speaker) cancelSpeech();
  }, [speaker]);

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
      audioRef.current?.stopAll();
      cancelSpeech();
    };
  }, []);

  const updateCall = useCallback(
    (
      id: number,
      patch:
        | Partial<ActiveCall>
        | ((current: ActiveCall) => Partial<ActiveCall>),
    ) => {
      setCall((current) => {
        if (!current || current.id !== id) return current;
        const next = typeof patch === "function" ? patch(current) : patch;
        return { ...current, ...next };
      });
    },
    [],
  );

  const say = useCallback(
    (text: string, voice: Voice | undefined, signal: AbortSignal) =>
      new Promise<void>((resolve, reject) => {
        const isCaption = text.startsWith("[");
        const synth =
          typeof window !== "undefined" && "speechSynthesis" in window
            ? window.speechSynthesis
            : undefined;
        const speak = speakerRef.current && synth && !isCaption;
        const estimate = isCaption
          ? Math.max(900, text.length * 35)
          : Math.max(1400, text.length * 70);

        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          window.clearTimeout(timer);
          signal.removeEventListener("abort", onAbort);
          resolve();
        };
        function onAbort() {
          done = true;
          window.clearTimeout(timer);
          synth?.cancel();
          reject(abortError());
        }

        const timer = window.setTimeout(
          finish,
          speak ? estimate + 4000 : estimate,
        );
        signal.addEventListener("abort", onAbort, { once: true });

        if (speak) {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.pitch = voice?.pitch ?? 1;
          utterance.rate = voice?.rate ?? 1;
          utterance.onend = finish;
          utterance.onerror = finish;
          synth.speak(utterance);
        }
      }),
    [],
  );

  const waitForPound = useCallback(
    (signal: AbortSignal, ms: number) =>
      new Promise<void>((resolve, reject) => {
        const finish = () => {
          window.clearTimeout(timer);
          poundRef.current = null;
          signal.removeEventListener("abort", onAbort);
          resolve();
        };
        function onAbort() {
          window.clearTimeout(timer);
          poundRef.current = null;
          reject(abortError());
        }
        const timer = window.setTimeout(finish, ms);
        poundRef.current = finish;
        signal.addEventListener("abort", onAbort, { once: true });
      }),
    [],
  );

  const finishCall = useCallback(() => {
    const current = callRef.current;
    if (!current || endedIdRef.current === current.id) return;
    endedIdRef.current = current.id;

    controllerRef.current?.abort();
    audioRef.current?.stopAll();
    cancelSpeech();
    poundRef.current = null;

    const detail =
      current.phase === "connected"
        ? formatDuration(current.seconds)
        : current.phase === "busy"
          ? "Busy"
          : current.phase === "intercept"
            ? "Not in service"
            : "No answer";

    setRecents((previous) =>
      [
        {
          id: `call-${current.id}`,
          contactId: current.contact.id.startsWith("unknown-")
            ? null
            : current.contact.id,
          name: current.contact.name,
          number: formatNumber(current.digits),
          type: "outgoing" as const,
          when: formatStamp(now1998()),
          detail,
        },
        ...previous,
      ].slice(0, 30),
    );

    setCall({ ...current, phase: "ended" });
    window.setTimeout(() => {
      setCall((c) => (c && c.id === current.id ? null : c));
    }, 1400);
  }, []);

  const runCall = useCallback(
    async (current: ActiveCall, signal: AbortSignal) => {
      const { id, contact, digits } = current;
      const audio = getAudio();
      const lines = contact.script();
      const addLine = (line: string) =>
        updateCall(id, (c) => ({ lines: [...c.lines, line] }));
      const speakLines = async (toSpeak: string[]) => {
        for (const line of toSpeak) {
          addLine(line);
          if (line === "[BEEP]") audio.beep(1000, 0.4);
          await say(line, contact.voice, signal);
          await sleep(300, signal);
        }
      };

      for (const digit of digits) {
        audio.dtmf(digit, 0.08);
        await sleep(115, signal);
      }
      await sleep(450, signal);

      if (contact.kind === "busy") {
        updateCall(id, { phase: "busy" });
        audio.busy(6);
        for (const line of lines) {
          addLine(line);
          await sleep(1600, signal);
        }
        await sleep(1400, signal);
        finishCall();
        return;
      }

      if (contact.kind === "intercept") {
        updateCall(id, { phase: "intercept" });
        await sleep(audio.sit() * 1000 + 200, signal);
        await speakLines(lines);
        await sleep(500, signal);
        finishCall();
        return;
      }

      const rings = contact.rings ?? 2;
      for (let ring = 1; ring <= rings; ring++) {
        updateCall(id, { phase: "ringing", ring });
        audio.ringback();
        await sleep(3000, signal);
      }

      updateCall(id, { phase: "connected" });
      await sleep(300, signal);

      switch (contact.kind) {
        case "modem": {
          addLine("[EEEE-ooo-EEEE... krrrsshhh... dinga-dinga... SCREEEEE]");
          await sleep(audio.modem() * 1000, signal);
          await speakLines(lines);
          break;
        }
        case "pager": {
          await speakLines(lines.slice(0, 1));
          addLine("[Open the keypad, type a number, then press #]");
          setShowCallPad(true);
          await waitForPound(signal, 15000);
          audio.beep(1400, 0.12);
          await sleep(200, signal);
          audio.beep(1400, 0.12);
          await sleep(400, signal);
          await speakLines(lines.slice(1));
          break;
        }
        case "voicemail": {
          await speakLines(lines);
          addLine("[BEEEEEP]");
          audio.beep(1000, 0.7);
          await sleep(900, signal);
          addLine("[Recording... say something nice]");
          await sleep(6000, signal);
          addLine("[Message saved to cassette tape. Thanks!]");
          await sleep(1200, signal);
          break;
        }
        case "hold": {
          await speakLines(lines);
          const holdLines = contact.holdLines ?? [];
          for (let round = 0; ; round++) {
            addLine("[♪ hold music ♪]");
            await sleep(audio.holdMusic() * 1000 + 400, signal);
            if (holdLines.length) {
              await speakLines([holdLines[round % holdLines.length]]);
            }
          }
        }
        default:
          await speakLines(lines);
      }

      await sleep(500, signal);
      addLine("[click]");
      await sleep(600, signal);
      finishCall();
    },
    [finishCall, getAudio, say, updateCall, waitForPound],
  );

  const callId = call?.id;

  useEffect(() => {
    const current = callRef.current;
    if (!callId || !current || current.id !== callId) return;

    const controller = new AbortController();
    controllerRef.current = controller;
    runCall(current, controller.signal).catch(() => {});

    return () => {
      controller.abort();
      audioRef.current?.stopAll();
      cancelSpeech();
    };
  }, [callId, runCall]);

  const isConnected = call?.phase === "connected";

  useEffect(() => {
    if (!isConnected || !callId) return;
    const timer = window.setInterval(() => {
      updateCall(callId, (c) => ({ seconds: c.seconds + 1 }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isConnected, callId, updateCall]);

  const lineCount = call?.lines.length ?? 0;

  useEffect(() => {
    const element = transcriptRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [lineCount]);

  const startCall = useCallback((digits: string, preset?: Contact) => {
    const active = callRef.current;
    if (active && active.phase !== "ended") return;
    if (!digits) return;

    const contact = preset ?? resolveContact(digits);
    const next: ActiveCall = {
      id: Date.now(),
      contact,
      digits,
      phase: "dialing",
      ring: 0,
      lines: [],
      seconds: 0,
      sent: "",
    };
    callRef.current = next;
    setShowCallPad(false);
    setCall(next);
  }, []);

  const callContact = useCallback(
    (contact: Contact) => startCall(toDigits(contact.number), contact),
    [startCall],
  );

  const pressKey = useCallback(
    (key: string) => {
      getAudio().dtmf(key);
      setInput((value) => (value + key).slice(0, 15));
    },
    [getAudio],
  );

  const pressCallKey = useCallback(
    (key: string) => {
      const current = callRef.current;
      if (!current || current.phase === "ended") return;
      getAudio().dtmf(key);
      updateCall(current.id, (c) => ({ sent: (c.sent + key).slice(-16) }));
      if (key === "#") poundRef.current?.();
    },
    [getAudio, updateCall],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key;
      const active = callRef.current;

      if (active && active.phase !== "ended") {
        if (DTMF[key]) pressCallKey(key);
        else if (key === "Escape") finishCall();
        else return;
        event.preventDefault();
        return;
      }

      if (tab !== "keypad") return;
      if (DTMF[key]) pressKey(key);
      else if (key === "Backspace") setInput((value) => value.slice(0, -1));
      else if (key === "Enter") startCall(input);
      else return;
      event.preventDefault();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finishCall, input, pressCallKey, pressKey, startCall, tab]);

  const match = input.length >= 3 ? resolveContact(input) : null;
  const matchedName = match && match.kind !== "intercept" ? match.name : null;

  const status = call
    ? call.phase === "ringing"
      ? `Ringing (${call.ring})...`
      : PHASE_LABELS[call.phase]
    : "Idle";

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Phone"
      onClick={(event) => event.stopPropagation()}
      className={`${bevelOut} relative flex size-full max-h-full max-w-[460px] flex-col bg-[#c6c6c6] p-[3px] text-[#111]`}
    >
      <header className="flex items-center justify-between bg-gradient-to-r from-[#000080] to-[#1084d0] px-2 py-1 font-bold text-white">
        <span className="flex items-center gap-2 truncate">
          <Image
            width={16}
            height={16}
            src="/icons/phone.png"
            alt=""
            className="size-4 [image-rendering:pixelated]"
          />
          Phone Dialer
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

      {call ? (
        <CallScreen
          call={call}
          status={status}
          speaker={speaker}
          showPad={showCallPad}
          transcriptRef={transcriptRef}
          onToggleSpeaker={() => setSpeaker((value) => !value)}
          onTogglePad={() => setShowCallPad((value) => !value)}
          onKey={pressCallKey}
          onHangUp={finishCall}
        />
      ) : (
        <>
          <div role="tablist" className="flex gap-[2px] px-1 pt-1">
            {TABS.map(({ id, label }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(id)}
                  className={`relative border-2 border-b-0 border-solid border-white border-r-[#404040] bg-[#c6c6c6] px-3 text-[13px] ${
                    active
                      ? "z-[1] -mb-[2px] pb-[6px] pt-[5px] font-bold"
                      : "mt-[3px] py-[3px]"
                  }`}
                >
                  {label}
                  {id === "recents" &&
                    recents.some((r) => r.type === "missed") && (
                      <span className="ml-1 text-[#c00000]">•</span>
                    )}
                </button>
              );
            })}
          </div>

          <div
            className={`${bevelOut} mx-1 flex min-h-0 flex-1 flex-col overflow-hidden p-2`}
          >
            {tab === "keypad" && (
              <div className="flex h-full min-h-0 flex-col gap-2">
                <div className={lcdClass}>
                  <div className="truncate text-[11px] uppercase tracking-wider opacity-70">
                    {matchedName ??
                      (input ? "Unknown number" : "Enter a number")}
                  </div>
                  <div className="truncate text-[clamp(20px,6vw,28px)] leading-tight">
                    {formatNumber(input) || " "}
                  </div>
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.06)_0_1px,transparent_1px_3px)]"
                  />
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-4 gap-[6px]">
                  {KEYS.map(([key, letters]) => (
                    <button
                      key={key}
                      type="button"
                      aria-label={key}
                      onClick={() => pressKey(key)}
                      className={`${buttonClass} flex min-h-[38px] flex-col items-center justify-center leading-none`}
                    >
                      <span className="text-[clamp(18px,5vw,24px)] font-bold">
                        {key}
                      </span>
                      <span className="mt-[2px] h-[10px] text-[9px] tracking-widest text-[#404040]">
                        {letters}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex gap-[6px]">
                  <button
                    type="button"
                    onClick={() => startCall(input)}
                    disabled={!input}
                    className={`${buttonClass} flex flex-1 items-center justify-center gap-2 py-2 font-bold`}
                  >
                    <Image
                      width={16}
                      height={16}
                      src="/icons/phone.png"
                      alt=""
                      className="size-4 [image-rendering:pixelated]"
                    />
                    Dial
                  </button>
                  <button
                    type="button"
                    aria-label="Delete digit"
                    onClick={() => setInput((value) => value.slice(0, -1))}
                    onDoubleClick={() => setInput("")}
                    disabled={!input}
                    className={`${buttonClass} w-14 py-2 font-bold`}
                  >
                    ←
                  </button>
                </div>
              </div>
            )}

            {tab === "recents" && (
              <ul
                className={`${bevelIn} min-h-0 flex-1 overflow-y-auto bg-white p-[2px]`}
              >
                {recents.map((recent) => {
                  const contact = recent.contactId
                    ? CONTACTS.find((c) => c.id === recent.contactId)
                    : undefined;
                  const digits = contact
                    ? toDigits(contact.number)
                    : toDigits(recent.number);
                  const canCall = Boolean(digits);
                  const arrow =
                    recent.type === "outgoing"
                      ? { glyph: "↗", color: "text-[#008000]" }
                      : recent.type === "incoming"
                        ? { glyph: "↙", color: "text-[#000080]" }
                        : { glyph: "↙", color: "text-[#c00000]" };

                  return (
                    <li key={recent.id}>
                      <button
                        type="button"
                        disabled={!canCall}
                        onClick={() =>
                          contact ? callContact(contact) : startCall(digits)
                        }
                        className="flex w-full items-center gap-2 px-2 py-[5px] text-left text-[13px] hover:bg-[#000080] hover:text-white disabled:hover:bg-transparent disabled:hover:text-inherit"
                      >
                        <span
                          className={`w-4 shrink-0 text-center font-bold ${arrow.color}`}
                        >
                          {arrow.glyph}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block truncate font-bold ${
                              recent.type === "missed" ? "text-[#c00000]" : ""
                            }`}
                          >
                            {recent.name}
                          </span>
                          <span className="block truncate text-[11px] opacity-70">
                            {recent.number || "Number withheld"} ·{" "}
                            {recent.detail}
                          </span>
                        </span>
                        <span className="shrink-0 text-right text-[11px] opacity-70">
                          {recent.when}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {tab === "contacts" && (
              <div className="flex min-h-0 flex-1 flex-col gap-1">
                <p className="text-[12px] text-[#404040]">
                  {CONTACTS.length} entries · tap to dial
                </p>
                <ul
                  className={`${bevelIn} min-h-0 flex-1 overflow-y-auto bg-white p-[2px]`}
                >
                  {CONTACTS.map((contact) => (
                    <li key={contact.id}>
                      <button
                        type="button"
                        onClick={() => callContact(contact)}
                        className="group flex w-full items-center gap-2 px-2 py-[5px] text-left text-[13px] hover:bg-[#000080] hover:text-white"
                      >
                        <span
                          className={`${bevelOut} grid size-8 shrink-0 place-items-center bg-[#c6c6c6] font-mono text-[17px] font-bold text-[#000080] group-hover:text-[#000080]`}
                        >
                          {contact.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-2">
                            <span className="truncate font-bold">
                              {contact.name}
                            </span>
                            <span className="shrink-0 font-mono text-[12px]">
                              {contact.number}
                            </span>
                          </span>
                          <span className="block truncate text-[11px] opacity-70">
                            {contact.note}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </>
      )}

      <footer className="mt-1 flex gap-[3px] text-[12px]">
        <span className={`${bevelIn} min-w-0 flex-1 truncate px-2 py-[2px]`}>
          Line 1: {status}
        </span>
        <span className={`${bevelIn} shrink-0 px-2 py-[2px]`}>
          {speaker ? "🔊 Speaker" : "🔇 Muted"}
        </span>
        <span className={`${bevelIn} shrink-0 px-2 py-[2px]`}>Touch-Tone</span>
      </footer>
    </section>
  );
}

interface CallScreenProps {
  call: ActiveCall;
  status: string;
  speaker: boolean;
  showPad: boolean;
  transcriptRef: React.RefObject<HTMLDivElement>;
  onToggleSpeaker: () => void;
  onTogglePad: () => void;
  onKey: (key: string) => void;
  onHangUp: () => void;
}

function CallScreen({
  call,
  status,
  speaker,
  showPad,
  transcriptRef,
  onToggleSpeaker,
  onTogglePad,
  onKey,
  onHangUp,
}: CallScreenProps) {
  const ended = call.phase === "ended";
  const ringing = call.phase === "ringing" || call.phase === "dialing";

  return (
    <div className="mx-1 mt-1 flex min-h-0 flex-1 flex-col gap-2">
      <div className={lcdClass}>
        <div className="flex items-center gap-3">
          <motion.span
            animate={
              ringing ? { rotate: [0, -14, 14, -14, 14, 0] } : { rotate: 0 }
            }
            transition={
              ringing
                ? { duration: 0.6, repeat: Infinity, repeatDelay: 0.6 }
                : undefined
            }
            className="grid size-11 shrink-0 place-items-center border border-[#1d2b12]/40 bg-[#b5c8a0] text-[24px]"
          >
            {call.contact.icon}
          </motion.span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[clamp(15px,4.4vw,19px)] font-bold leading-tight">
              {call.contact.name}
            </div>
            <div className="truncate text-[12px] opacity-75">
              {formatNumber(call.digits)}
            </div>
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-dashed border-[#1d2b12]/40 pt-1 text-[12px] uppercase tracking-wider">
          <span className={ended ? "" : "animate-pulse"}>{status}</span>
          <span>{formatDuration(call.seconds)}</span>
        </div>
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(0,0,0,0.06)_0_1px,transparent_1px_3px)]"
        />
      </div>

      <div
        ref={transcriptRef}
        aria-live="polite"
        className={`${bevelIn} min-h-[90px] flex-1 overflow-y-auto bg-white px-2 py-1 text-[13px] leading-snug`}
      >
        {call.lines.length === 0 && (
          <p className="italic text-[#808080]">
            {call.phase === "ringing" ? "Brrring... brrring..." : "Dialing..."}
          </p>
        )}
        <AnimatePresence initial={false}>
          {call.lines.map((line, index) => {
            const caption = line.startsWith("[");
            return (
              <motion.p
                key={index}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15 }}
                className={
                  caption ? "my-[2px] italic text-[#808080]" : "my-[2px]"
                }
              >
                {caption ? line : `“${line}”`}
              </motion.p>
            );
          })}
        </AnimatePresence>
      </div>

      {showPad && !ended && (
        <div className="flex flex-col gap-1">
          <div
            className={`${bevelIn} truncate bg-white px-2 py-[2px] text-right font-mono text-[13px]`}
          >
            {call.sent || " "}
          </div>
          <div className="grid grid-cols-6 gap-[4px]">
            {KEYS.map(([key]) => (
              <button
                key={key}
                type="button"
                aria-label={key}
                onClick={() => onKey(key)}
                className={`${buttonClass} py-1 font-bold`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mb-1 flex gap-[6px]">
        <button
          type="button"
          aria-pressed={speaker}
          onClick={onToggleSpeaker}
          className={`${speaker ? bevelIn : bevelOut} flex-1 bg-[#c6c6c6] px-2 py-2 text-[13px]`}
        >
          {speaker ? "🔊 Speaker" : "🔇 Speaker"}
        </button>
        <button
          type="button"
          aria-pressed={showPad}
          onClick={onTogglePad}
          disabled={ended}
          className={`${showPad ? bevelIn : bevelOut} flex-1 bg-[#c6c6c6] px-2 py-2 text-[13px] disabled:text-[#808080]`}
        >
          ⌨ Keypad
        </button>
        <button
          type="button"
          onClick={onHangUp}
          disabled={ended}
          className={`${bevelOut} flex-1 bg-[#c00000] px-2 py-2 text-[13px] font-bold text-white disabled:bg-[#808080]`}
        >
          Hang Up
        </button>
      </div>
    </div>
  );
}
