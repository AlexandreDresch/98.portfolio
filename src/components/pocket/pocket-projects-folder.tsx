"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Variants } from "framer-motion";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { getProjectsData } from "@/store/projects-slice";
import type { Project } from "@/types";
import { Button } from "../ui/button";
import Image from "next/image";

type Category = "frontend" | "backend" | "mobile";

const categories: { key: Category; label: string; icon: string }[] = [
  { key: "frontend", label: "Frontend", icon: "/icons/folder-frontend.png" },
  { key: "backend", label: "Backend", icon: "/icons/folder-backend.png" },
  { key: "mobile", label: "Mobile", icon: "/folder.png" },
];

const projectIcon: Record<Category, string> = {
  frontend: "/icons/frontend-icon.png",
  backend: "/icons/backend-icon.png",
  mobile: "/icons/frontend-icon.png",
};

const bevelOut =
  "shadow-[inset_-1px_-1px_0_#0a0a0a,inset_1px_1px_0_#fff,inset_-2px_-2px_0_#808080,inset_2px_2px_0_#dfdfdf]";
const bevelIn =
  "shadow-[inset_-1px_-1px_0_#fff,inset_1px_1px_0_#808080,inset_-2px_-2px_0_#dfdfdf,inset_2px_2px_0_#0a0a0a]";

const buttonClass = `${bevelOut} bg-[#c6c6c6] px-3 py-1 text-[13px] text-[#111] disabled:text-[#808080]`;

const viewVariants: Variants = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 24 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.16 } },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction * -24,
    transition: { duration: 0.1 },
  }),
};

interface PocketProjectsFolderProps {
  onClose: () => void;
}

export default function PocketProjectsFolder({
  onClose,
}: PocketProjectsFolderProps) {
  const dispatch = useAppDispatch();
  const { status, error, ...projects } = useAppSelector(
    (state) => state.projects,
  );

  const [category, setCategory] = useState<Category | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [direction, setDirection] = useState(1);

  useEffect(() => {
    if (status === "initial") dispatch(getProjectsData());
  }, [dispatch, status]);

  const openCategory = (key: Category) => {
    setDirection(1);
    setCategory(key);
  };

  const openProject = (item: Project) => {
    setDirection(1);
    setProject(item);
  };

  const goUp = () => {
    setDirection(-1);
    if (project) setProject(null);
    else setCategory(null);
  };

  const categoryLabel = categories.find((c) => c.key === category)?.label;
  const path = ["C:\\Projects", categoryLabel, project?.name]
    .filter(Boolean)
    .join("\\");

  const items = category ? projects[category] : [];
  const viewKey = project ? `project-${project.id}` : (category ?? "root");

  let itemCount = categories.length;
  if (project) itemCount = 1;
  else if (category) itemCount = items.length;

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-label="Projects"
      onClick={(event) => event.stopPropagation()}
      className={`${bevelOut} flex h-full max-h-[620px] w-full max-w-[560px] flex-col bg-[#c6c6c6] p-[3px] text-[#111]`}
    >
      <header className="flex items-center justify-between bg-gradient-to-r from-[#000080] to-[#1084d0] px-2 py-1 font-bold text-white">
        <span className="flex items-center gap-2 truncate">
          <Image
            width={16}
            height={16}
            src="/folder.png"
            alt=""
            className="size-4"
          />
          {project?.name ?? categoryLabel ?? "Projects"}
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

      <div className="flex items-center gap-2 px-1 py-[6px]">
        <button
          type="button"
          onClick={goUp}
          disabled={!category}
          className={`${buttonClass} flex items-center gap-1 disabled:grayscale`}
        >
          <Image
            width={16}
            height={16}
            src="/icons/back.svg"
            alt=""
            className="size-4"
          />
          Back
        </button>
        <div
          className={`${bevelIn} flex min-w-0 flex-1 items-center gap-1 bg-white px-2 py-1 text-[13px]`}
        >
          <span className="shrink-0 text-[#808080]">Address</span>
          <span className="truncate">{path}</span>
        </div>
      </div>

      <div
        className={`${bevelIn} relative min-h-[260px] flex-1 overflow-y-auto overflow-x-hidden bg-white p-[2px]`}
      >
        <AnimatePresence mode="wait" custom={direction} initial={false}>
          <motion.div
            key={viewKey}
            custom={direction}
            variants={viewVariants}
            initial="enter"
            animate="center"
            exit="exit"
            className="p-3"
          >
            {project ? (
              <ProjectDetails project={project} />
            ) : category ? (
              <ProjectList
                status={status}
                error={error?.message}
                items={items}
                icon={projectIcon[category]}
                onOpen={openProject}
                onRetry={() => dispatch(getProjectsData())}
              />
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {categories.map((c) => (
                  <FileIcon
                    key={c.key}
                    icon={c.icon}
                    label={c.label}
                    onOpen={() => openCategory(c.key)}
                  />
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <footer className="mt-[3px] flex gap-[3px] text-[12px]">
        <span className={`${bevelIn} flex-1 px-2 py-[2px]`}>
          {itemCount} object(s)
        </span>
        <span className={`${bevelIn} px-2 py-[2px]`}>
          {status === "pending" ? "Loading..." : "My Computer"}
        </span>
      </footer>
    </section>
  );
}

function FileIcon({
  icon,
  label,
  onOpen,
}: {
  icon: string;
  label: string;
  onOpen: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      whileTap={{ scale: 0.94 }}
      className="group flex min-w-0 flex-col items-center gap-1 p-1 text-center text-[13px]"
    >
      <Image
        width={40}
        height={40}
        src={icon}
        alt=""
        className="size-10 [image-rendering:pixelated] group-focus:brightness-75"
      />
      <span className="line-clamp-2 max-w-full break-words px-[2px] group-focus:bg-[#000080] group-focus:text-white">
        {label}
      </span>
    </motion.button>
  );
}

function ProjectList({
  status,
  error,
  items,
  icon,
  onOpen,
  onRetry,
}: {
  status: "initial" | "pending" | "fulfilled" | "rejected";
  error?: string;
  items: Project[];
  icon: string;
  onOpen: (project: Project) => void;
  onRetry: () => void;
}) {
  if (status === "pending" || status === "initial") {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-[13px]">
        <Image
          width={32}
          height={32}
          src="/hourglass-loading.gif"
          alt=""
          className="size-8"
        />
        Reading directory...
      </div>
    );
  }

  if (status === "rejected") {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center text-[13px]">
        <Image
          width={32}
          height={32}
          src="/error.png"
          alt=""
          className="size-8"
        />
        <p>{error ?? "This folder could not be read."}</p>
        <button type="button" onClick={onRetry} className={buttonClass}>
          Retry
        </button>
      </div>
    );
  }

  if (!items.length) {
    return (
      <p className="py-10 text-center text-[13px] text-[#808080]">
        This folder is empty.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-3">
      {items.map((item) => (
        <FileIcon
          key={item.id}
          icon={icon}
          label={item.name}
          onOpen={() => onOpen(item)}
        />
      ))}
    </div>
  );
}

function ProjectDetails({ project }: { project: Project }) {
  const [imageIndex, setImageIndex] = useState(0);
  const images = project.images ?? [];
  const year = project.date ? new Date(project.date).getFullYear() : null;

  return (
    <article className="flex flex-col gap-3 text-[13px]">
      {images.length > 1 && (
        <figure className="flex flex-col gap-1">
          <div className={`${bevelIn} bg-[#808080] p-[2px]`}>
            <Image
              width={48}
              height={32}
              src={images[imageIndex]}
              alt={`${project.name} screenshot ${imageIndex + 1}`}
              className="aspect-video w-full bg-black object-contain"
            />
          </div>
          {images.length > 1 && (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setImageIndex((i) => (i - 1 + images.length) % images.length)
                }
                className={buttonClass}
              >
                ◀
              </button>
              <span>
                {imageIndex + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={() => setImageIndex((i) => (i + 1) % images.length)}
                className={buttonClass}
              >
                ▶
              </button>
            </div>
          )}
        </figure>
      )}

      <div>
        <h2 className="text-base font-bold">{project.name}</h2>
        <p className="text-[12px] text-[#555]">
          {[year, project.done ? "Completed" : "In progress"]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      <p className="whitespace-pre-line leading-snug">{project.description}</p>

      <div className="flex flex-wrap gap-2">
        {project.deployment_url && (
          <a
            href={project.deployment_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonClass} flex items-center gap-2`}
          >
            <Image
              width={16}
              height={16}
              src="/icons/internet-file.png"
              alt=""
              className="size-4"
            />
            Open site
          </a>
        )}
        {project.github_url && (
          <a
            href={project.github_url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${buttonClass} flex items-center gap-2`}
          >
            <Image
              width={16}
              height={16}
              src="/icons/github-file.png"
              alt=""
              className="size-4"
            />
            GitHub
          </a>
        )}
      </div>
    </article>
  );
}
