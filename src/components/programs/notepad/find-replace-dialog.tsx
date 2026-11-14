import { Win98Button } from "@/components/shared/win-98-button";
import { Win98Checkbox } from "@/components/shared/win-98-checkbox";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { useState } from "react";

export function FindReplaceDialog({
  mode,
  initialFind = "",
  onClose,
  onFind,
  onReplace,
  onReplaceAll,
}: {
  mode: "find" | "replace";
  initialFind?: string;
  onClose: () => void;
  onFind: (text: string, matchCase: boolean) => void;
  onReplace: (find: string, replace: string, matchCase: boolean) => void;
  onReplaceAll: (find: string, replace: string, matchCase: boolean) => void;
}) {
  const [find, setFind] = useState(initialFind);
  const [replace, setReplace] = useState("");
  const [matchCase, setMatchCase] = useState(false);

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="bg-[#c0c0c0] w-80 crt"
        style={{
          border: "2px solid",
          borderColor: "#fff #808080 #808080 #fff",
          boxShadow: "3px 3px 0 #000",
        }}
      >
        <div
          className="flex items-center justify-between px-2 py-0.5"
          style={{
            background: "linear-gradient(to right, #000080, #1084d0)",
            height: 22,
          }}
        >
          <span className="text-white text-[12px] font-bold">
            {mode === "find" ? "Find" : "Replace"}
          </span>
          <Button
            variant="w98"
            className="bg-[#C0C0C0] w-5 h-4 p-1 flex items-center justify-center"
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
        </div>

        <div className="p-3 space-y-2 text-[12px]">
          <div className="flex items-center gap-2">
            <label className="w-20 text-right flex-shrink-0">Find what:</label>
            <input
              autoFocus
              value={find}
              onChange={(e) => setFind(e.target.value)}
              className="flex-1 px-1 py-0.5 outline-none"
              style={{
                border: "2px solid",
                borderColor: "#808080 #fff #fff #808080",
              }}
              onKeyDown={(e) => e.key === "Enter" && onFind(find, matchCase)}
            />
          </div>

          {mode === "replace" && (
            <div className="flex items-center gap-2">
              <label className="w-20 text-right flex-shrink-0">
                Replace with:
              </label>
              <input
                value={replace}
                onChange={(e) => setReplace(e.target.value)}
                className="flex-1 px-1 py-0.5 outline-none"
                style={{
                  border: "2px solid",
                  borderColor: "#808080 #fff #fff #808080",
                }}
              />
            </div>
          )}

          <Win98Checkbox
            label="Match case"
            checked={matchCase}
            onChange={setMatchCase}
          />

          <div className="flex justify-end gap-2 pt-1">
            <Win98Button onClick={() => onFind(find, matchCase)}>
              Find Next
            </Win98Button>
            {mode === "replace" && (
              <>
                <Win98Button
                  onClick={() => onReplace(find, replace, matchCase)}
                >
                  Replace
                </Win98Button>
                <Win98Button
                  onClick={() => onReplaceAll(find, replace, matchCase)}
                >
                  Replace All
                </Win98Button>
              </>
            )}
            <Win98Button onClick={onClose}>Cancel</Win98Button>
          </div>
        </div>
      </div>
    </div>
  );
}
