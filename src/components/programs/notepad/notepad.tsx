"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import WindowWrapper from "@/components/shared/window-wrapper";
import { cn } from "@/lib/utils";
import { MenuName } from "./types";
import { MenuItem } from "./menu-item";
import { FindReplaceDialog } from "./find-replace-dialog";
import { AboutDialog } from "./about-dialog";
import { useAppDispatch, useAppSelector } from "@/store/store";
import { openWindow, selectProgram } from "@/store/window-manager-slice";
import Image from "next/image";

export default function Notepad({
  renderTrigger = false,
  windowId,
}: {
  renderTrigger?: boolean;
  windowId: number;
}) {
  const [content, setContent] = useState("");
  const [fileName, setFileName] = useState("Untitled");
  const [modified, setModified] = useState(false);
  const [wordWrap, setWordWrap] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuName | null>(null);
  const [dialog, setDialog] = useState<"find" | "replace" | "about" | null>(
    null,
  );
  const [findInit, setFindInit] = useState("");
  const [lineCol, setLineCol] = useState({ line: 1, col: 1 });
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const dispatch = useAppDispatch();
  const { selectedProgram } = useAppSelector((state) => state.windows);

  const handleOpenWindow = () => {
    dispatch(openWindow(windowId));
  };

  const handleSelect = () => {
    dispatch(selectProgram(null));
    dispatch(selectProgram(windowId));
  };

  const isActive = selectedProgram?.id === windowId;

  const updateLineCol = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    const val = ta.value.slice(0, ta.selectionStart);
    const lines = val.split("\n");
    setLineCol({ line: lines.length, col: lines[lines.length - 1].length + 1 });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setUndoStack((prev) => [...prev.slice(-49), content]);
    setContent(e.target.value);
    setModified(true);
    updateLineCol();
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key === "n") {
        e.preventDefault();
        handleNew();
      }
      if (ctrl && e.key === "s") {
        e.preventDefault();
        handleSave();
      }
      if (ctrl && e.key === "f") {
        e.preventDefault();
        setFindInit("");
        setDialog("find");
      }
      if (ctrl && e.key === "h") {
        e.preventDefault();
        setFindInit("");
        setDialog("replace");
      }
      if (ctrl && e.key === "a") {
        e.preventDefault();
        textareaRef.current?.select();
      }
      if (e.key === "F5") {
        e.preventDefault();
        insertTimestamp();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content, modified, fileName]);

  const confirmDiscard = () =>
    !modified ||
    window.confirm(
      `The text in ${fileName} has not been saved.\nDo you want to save the changes?`,
    );

  const handleNew = () => {
    if (!confirmDiscard()) return;
    setContent("");
    setFileName("Untitled");
    setModified(false);
  };

  const handleOpen = () => {
    if (!confirmDiscard()) return;
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".txt,.md,.log,.csv,.ini,.bat";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      setContent(text);
      setFileName(file.name);
      setModified(false);
    };
    input.click();
  };

  const handleSave = () => {
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: fileName,
    });
    a.click();
    URL.revokeObjectURL(url);
    setModified(false);
  };

  const handleSaveAs = () => {
    const name = window.prompt("Save As:", fileName);
    if (name === null) return;
    setFileName(name || "Untitled");
    handleSave();
  };

  const undo = () => {
    if (!undoStack.length) return;
    setContent(undoStack[undoStack.length - 1]);
    setUndoStack((prev) => prev.slice(0, -1));
  };

  const insertTimestamp = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    const ts = new Date().toLocaleString();
    const s = ta.selectionStart,
      e2 = ta.selectionEnd;
    const val = content.slice(0, s) + ts + content.slice(e2);
    setContent(val);
    setModified(true);
    setTimeout(() => {
      ta.selectionStart = ta.selectionEnd = s + ts.length;
      ta.focus();
    }, 0);
  };

  const handleFind = (text: string, matchCase: boolean) => {
    if (!text || !textareaRef.current) return;
    const ta = textareaRef.current;
    const src = matchCase ? ta.value : ta.value.toLowerCase();
    const q = matchCase ? text : text.toLowerCase();
    const idx = src.indexOf(q, ta.selectionEnd);
    if (idx === -1) {
      window.alert(`Cannot find "${text}".`);
      return;
    }
    ta.focus();
    ta.setSelectionRange(idx, idx + text.length);
    updateLineCol();
  };

  const handleReplace = (find: string, replace: string, matchCase: boolean) => {
    const ta = textareaRef.current;
    if (!ta || !find) return;
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    const eq = matchCase
      ? sel === find
      : sel.toLowerCase() === find.toLowerCase();
    if (eq) {
      const s = ta.selectionStart;
      const val = content.slice(0, s) + replace + content.slice(s + sel.length);
      setContent(val);
      setModified(true);
      setTimeout(
        () => ta.setSelectionRange(s + replace.length, s + replace.length),
        0,
      );
    }
    handleFind(find, matchCase);
  };

  const handleReplaceAll = (
    find: string,
    replace: string,
    matchCase: boolean,
  ) => {
    if (!find) return;
    const flags = matchCase ? "g" : "gi";
    const escaped = find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const count = (content.match(new RegExp(escaped, flags)) || []).length;
    setContent((prev) => prev.replace(new RegExp(escaped, flags), replace));
    setModified(true);
    window.alert(`${count} replacement(s) made.`);
  };

  const menuDef: Record<MenuName, React.ReactNode> = {
    File: (
      <>
        <MenuItem
          label="New"
          shortcut="Ctrl+N"
          onClick={() => {
            handleNew();
            setOpenMenu(null);
          }}
        />
        <MenuItem
          label="Open..."
          shortcut="Ctrl+O"
          onClick={() => {
            handleOpen();
            setOpenMenu(null);
          }}
        />
        <MenuItem
          label="Save"
          shortcut="Ctrl+S"
          onClick={() => {
            handleSave();
            setOpenMenu(null);
          }}
        />
        <MenuItem
          label="Save As..."
          shortcut="Ctrl+Shift+S"
          onClick={() => {
            handleSaveAs();
            setOpenMenu(null);
          }}
        />
        <MenuItem separator />
        <MenuItem
          label="Print..."
          shortcut="Ctrl+P"
          onClick={() => {
            window.print();
            setOpenMenu(null);
          }}
        />
        <MenuItem separator />
        <MenuItem label="Exit" onClick={() => setOpenMenu(null)} />
      </>
    ),
    Edit: (
      <>
        <MenuItem
          label="Undo"
          shortcut="Ctrl+Z"
          disabled={!undoStack.length}
          onClick={() => {
            undo();
            setOpenMenu(null);
          }}
        />
        <MenuItem separator />
        <MenuItem
          label="Cut"
          shortcut="Ctrl+X"
          onClick={() => {
            document.execCommand("cut");
            setOpenMenu(null);
          }}
        />
        <MenuItem
          label="Copy"
          shortcut="Ctrl+C"
          onClick={() => {
            document.execCommand("copy");
            setOpenMenu(null);
          }}
        />
        <MenuItem
          label="Paste"
          shortcut="Ctrl+V"
          onClick={() => {
            document.execCommand("paste");
            setOpenMenu(null);
          }}
        />
        <MenuItem
          label="Delete"
          shortcut="Del"
          onClick={() => {
            document.execCommand("delete");
            setOpenMenu(null);
          }}
        />
        <MenuItem separator />
        <MenuItem
          label="Select All"
          shortcut="Ctrl+A"
          onClick={() => {
            textareaRef.current?.select();
            setOpenMenu(null);
          }}
        />
        <MenuItem separator />
        <MenuItem
          label="Time/Date"
          shortcut="F5"
          onClick={() => {
            insertTimestamp();
            setOpenMenu(null);
          }}
        />
      </>
    ),
    Format: (
      <>
        <MenuItem
          label={wordWrap ? "✓ Word Wrap" : "Word Wrap"}
          onClick={() => {
            setWordWrap((w) => !w);
            setOpenMenu(null);
          }}
        />
        <MenuItem label="Font..." disabled />
      </>
    ),
    Search: (
      <>
        <MenuItem
          label="Find..."
          shortcut="Ctrl+F"
          onClick={() => {
            setFindInit("");
            setDialog("find");
            setOpenMenu(null);
          }}
        />
        <MenuItem
          label="Find Next"
          shortcut="F3"
          onClick={() => {
            setOpenMenu(null);
          }}
        />
        <MenuItem
          label="Replace..."
          shortcut="Ctrl+H"
          onClick={() => {
            setFindInit("");
            setDialog("replace");
            setOpenMenu(null);
          }}
        />
        <MenuItem label="Go To..." shortcut="Ctrl+G" disabled />
      </>
    ),
    Help: (
      <>
        <MenuItem label="Help Topics" disabled />
        <MenuItem separator />
        <MenuItem
          label="About Notepad"
          onClick={() => {
            setDialog("about");
            setOpenMenu(null);
          }}
        />
      </>
    ),
  };

  const title = `${modified ? "*" : ""}${fileName} - Notepad`;
  const chars = content.length;
  const lines = content.split("\n").length;

  return (
    <>
      {renderTrigger && (
        <button
          type="button"
          onClick={handleSelect}
          onDoubleClick={handleOpenWindow}
          className="flex cursor-pointer flex-col items-center gap-1 bg-transparent border-0"
        >
          <Image
            src="/icons/notepad-2.png"
            alt="Notepad"
            width={38}
            height={38}
            draggable={false}
          />

          <span
            className={cn(
              "font-normal text-sm text-white px-2 bg-[#0c7f80] max-w-full",
              isActive && "bg-[#010f80]",
            )}
          >
            Notepad
          </span>
        </button>
      )}

      <WindowWrapper
        id={windowId}
        title={title}
        icon="/icons/notepad-2.png"
        controls={{ close: true, minimize: true, maximize: true }}
        className="!w-[560px]"
      >
        <div
          className="flex flex-col w-full min-h-0 flex-1 bg-[#c0c0c0] select-none"
          style={{ fontFamily: "Arial, sans-serif", fontSize: 12 }}
          onClick={() => setOpenMenu(null)}
        >
          <div
            className="flex h-6 items-center px-1 border-b border-[#808080] flex-shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {(["File", "Edit", "Format", "Search", "Help"] as MenuName[]).map(
              (name) => (
                <div key={name} className="relative">
                  <button
                    className={cn(
                      "px-2 py-px text-[12px] cursor-default",
                      openMenu === name
                        ? "bg-[#000080] text-white"
                        : "hover:bg-[#000080] hover:text-white",
                    )}
                    onClick={() =>
                      setOpenMenu((prev) => (prev === name ? null : name))
                    }
                  >
                    {name}
                  </button>

                  {openMenu === name && (
                    <div
                      className="absolute left-0 top-full z-50 bg-[#c0c0c0] min-w-[160px] py-0.5"
                      style={{
                        border: "2px solid",
                        borderColor: "#fff #808080 #808080 #fff",
                        boxShadow: "2px 2px 0 #000",
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {menuDef[name]}
                    </div>
                  )}
                </div>
              ),
            )}
          </div>

          <div
            className="flex-1 min-h-0 m-0.5 overflow-hidden"
            style={{
              border: "2px solid",
              borderColor: "#808080 #fff #fff #808080",
            }}
          >
            <textarea
              ref={textareaRef}
              value={content}
              onChange={handleChange}
              onClick={updateLineCol}
              onKeyUp={updateLineCol}
              spellCheck={false}
              className="w-full h-full resize-none outline-none p-1 bg-white text-black"
              style={{
                fontFamily: "'Courier New', Courier, monospace",
                fontSize: 13,
                lineHeight: 1.4,
                whiteSpace: wordWrap ? "pre-wrap" : "pre",
                overflowX: wordWrap ? "hidden" : "auto",
                overflowY: "auto",
              }}
            />
          </div>

          <div
            className="flex items-center justify-between px-2 h-5 border-t border-[#808080] flex-shrink-0 text-[11px]"
            style={{ background: "#c0c0c0" }}
          >
            <div className="flex gap-4">
              <span>
                Line {lineCol.line}, Col {lineCol.col}
              </span>
              <span className="text-[#808080]">
                {chars.toLocaleString()} chars • {lines} line
                {lines !== 1 ? "s" : ""}
              </span>
            </div>
            <div className="flex gap-2 text-[#808080]">
              <span>{wordWrap ? "Wrap" : "No wrap"}</span>
              <span>UTF-8</span>
            </div>
          </div>
        </div>
      </WindowWrapper>

      {(dialog === "find" || dialog === "replace") && (
        <FindReplaceDialog
          mode={dialog}
          initialFind={findInit}
          onClose={() => setDialog(null)}
          onFind={handleFind}
          onReplace={handleReplace}
          onReplaceAll={handleReplaceAll}
        />
      )}
      {dialog === "about" && <AboutDialog onClose={() => setDialog(null)} />}
    </>
  );
}
