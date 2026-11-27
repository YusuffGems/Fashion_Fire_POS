"use client";
import { Camera, Keyboard, ScanLine, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";

export function BarcodeScannerModal({
  open,
  onClose,
  onDetected,
  title = "Scan Barcode",
}: {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
  title?: string;
}) {
  const [manual, setManual] = useState("");
  const [camError, setCamError] = useState("");
  const [scanning, setScanning] = useState(false);
  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(null);
  const containerId = "ff-barcode-reader";

  useEffect(() => {
    if (!open) return;
    let active = true;
    setCamError("");

    async function startCamera() {
      try {
        const { Html5Qrcode } = await import("html5-qrcode");
        if (!active) return;
        const html5QrCode = new Html5Qrcode(containerId);
        scannerRef.current = html5QrCode;
        setScanning(true);
        await html5QrCode.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 250, height: 140 } },
          (decodedText) => {
            if (!active) return;
            onDetected(decodedText.trim());
            onClose();
          },
          () => {}
        );
      } catch (err) {
        if (active) {
          setScanning(false);
          setCamError(
            (err as Error)?.message?.includes("Permission")
              ? "Camera permission denied. Type or use a handheld USB/Bluetooth barcode scanner below."
              : "Camera unavailable on this device. Use a handheld scanner or type the barcode below."
          );
        }
      }
    }

    startCamera();

    return () => {
      active = false;
      const sc = scannerRef.current;
      scannerRef.current = null;
      if (sc) {
        sc.stop()
          .then(() => sc.clear())
          .catch(() => {});
      }
    };
  }, [open, onClose, onDetected]);

  if (!open) return null;

  const submitManual = () => {
    const code = manual.trim();
    if (!code) return;
    setManual("");
    onDetected(code);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" onClick={onClose} />
      <div className="relative w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl dark:bg-zinc-900">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-400">
              <ScanLine size={20} />
            </span>
            <div>
              <h3 className="font-bold">{title}</h3>
              <p className="text-xs text-zinc-500">Camera or USB/Bluetooth barcode scanner</p>
            </div>
          </div>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close">
            <X size={20} />
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl bg-zinc-950 ring-1 ring-zinc-800">
          <div id={containerId} className="min-h-[220px] w-full" />
        </div>

        {scanning && (
          <div className="mt-2 flex items-center justify-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <Camera size={14} /> Point camera at product barcode / QR label
          </div>
        )}
        {camError && <p className="mt-2 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">{camError}</p>}

        <div className="mt-4 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-zinc-500">
            <Keyboard size={14} /> Or scan / enter barcode manually
          </label>
          <div className="flex gap-2">
            <Input
              autoFocus
              value={manual}
              onChange={(e) => setManual(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitManual()}
              placeholder="e.g. FF1001"
            />
            <Button onClick={submitManual}>Apply</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
