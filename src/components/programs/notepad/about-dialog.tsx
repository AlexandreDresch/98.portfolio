import { Win98Button } from "@/components/shared/win-98-button";
import { Button } from "@/components/ui/button";
import Image from "next/image";

export function AboutDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      <div
        className="bg-[#c0c0c0] w-72 crt"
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
          <span
            className="text-white text-[12px] font-bold"
          >
            About Notepad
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
        <div
          className="p-4 space-y-2 text-[12px]"
        >
          <div className="flex items-center gap-3">
            <Image 
              src="/icons/notepad-2.png"
                alt="Notepad Icon"
                width={32}
                height={32}
            />
            <div>
              <p className="font-bold">Notepad</p>
              <p className="text-[11px]">98.Portfolio Edition</p>
              <p className="text-[11px] text-[#808080]">Version 4.10.1998</p>
            </div>
          </div>
          <hr className="border-[#808080]" />
          <p className="text-[11px]">
            This product is licensed to:
            <br />
            <strong>98.Portfolio</strong>
            <br />
            <span className="text-[#808080]">
              Not affiliated with Microsoft Corporation.
            </span>
          </p>
          <div className="flex justify-center pt-1">
            <Win98Button
              onClick={onClose}
            >
              OK
            </Win98Button>
          </div>
        </div>
      </div>
    </div>
  );
}
