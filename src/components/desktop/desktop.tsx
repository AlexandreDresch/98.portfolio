"use client";

import Clippy from "../clippy/clippy";
import Shortcut from "../dock/shortcut";
import { useAppDispatch, useAppSelector } from "@/store/store";
import ProjectContainer from "../folder/project-container";
import NotAvailable from "../shared/not-available";
import { Folder } from "@/types";
import ProgramsContainer from "../folder/programs-container";
import { programs } from "@/constants";
import Doom from "../programs/DOOM/doom";
import DesktopContextMenu from "./desktop-context-menu";
import ControlPanel from "../programs/control-panel";
import FolderContainer from "../folder/folder-container";
import { DisplayProperties } from "../programs/display-properties/display-properties";
import Terminal from "../programs/terminal/terminal";
import Winamp from "../programs/winamp/winamp";
import InternetExplorer from "../programs/IE/internet-explorer";
import dynamic from "next/dynamic";
import { useMonitor } from "@/hooks/use-monitor";
import MonitorReceiver from "@/components/shared/monitor-receiver";
import ImageViewer from "../programs/image-viewer/image-viewer";
import DocumentViewer from "../programs/document-viewer/document-viewer";
import DocumentViewerShortcut from "../programs/document-viewer/document-viewer-shortcut";
import MyComputer from "../programs/my-computer/my-computer";
import RecycleBin from "../programs/recycle-bin/recycle-bin";
import TaskManager from "../programs/task-manager/task-manager";
import About from "../programs/about/about";
import { openWindow } from "@/store/window-manager-slice";
import { useEffect } from "react";
import Notepad from "../programs/notepad/notepad";

const Paint = dynamic(() => import("../programs/paint/paint"), {
  ssr: false,
  loading: () => null,
});

export default function Desktop() {
  const { frontend, backend } = useAppSelector((state) => state.projects);
  const { windows } = useAppSelector((state) => state.windows);
  const folders = windows.filter((window) => window.type === "folder");

  const { isMonitor2 } = useMonitor();

  const dispatch = useAppDispatch();
  useEffect(() => {
    dispatch(openWindow(28));
  }, [dispatch]);

  return (
    <DesktopContextMenu>
      <div className="relative size-full">
        {!isMonitor2 && (
          <div className="pt-4 grid grid-flow-col auto-cols-[106px] grid-rows-[repeat(auto-fit,66px)] gap-x-6 gap-y-8 size-full relative overflow-hidden">
            <RecycleBin renderTrigger={true} windowId={1} />
            {folders.map((folder) => (
              <Shortcut folder={folder as Folder} key={folder.id}>
                {folder.name === "Backend" && (
                  <ProjectContainer projects={backend} />
                )}
                {folder.name === "Frontend" && (
                  <ProjectContainer projects={frontend} />
                )}
                {folder.name === "Games" && (
                  <ProgramsContainer
                    programs={[programs.find((p) => p.id === 15)!]}
                  />
                )}
                {folder.name === "Mobile" && (
                  <NotAvailable message="Not available yet." />
                )}
                {folder.name === "Contact me" && (
                  <NotAvailable message="Not available yet." />
                )}
                {folder.name === "Control Panel" && (
                  <FolderContainer>
                    <ControlPanel />
                  </FolderContainer>
                )}
              </Shortcut>
            ))}

            <DocumentViewerShortcut
              id={25}
              title="98.docs"
              documentPath="/AlexandreDresch/98.portfolio"
              documentType="markdown"
              folderName="98.docs"
              icon="/icons/help-book.png"
            />

            <DocumentViewerShortcut
              id={25}
              title="My Resume"
              documentPath="./englishCV.pdf"
              documentType="pdf"
              folderName="My Resume"
              icon="/icons/file.png"
            />

            <MyComputer renderTrigger={true} windowId={2} />

            <Notepad renderTrigger={true} windowId={12} />

            <About />

            <Clippy />
          </div>
        )}

        <Doom />

        <DisplayProperties />

        <Terminal />

        <Winamp />

        <Paint />

        <InternetExplorer />

        <MonitorReceiver />

        <ImageViewer />

        <TaskManager />

        <DocumentViewer />
      </div>
    </DesktopContextMenu>
  );
}
