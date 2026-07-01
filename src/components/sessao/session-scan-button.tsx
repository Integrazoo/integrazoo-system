"use client";

import { useEffect, useRef, useState } from "react";
import { ScanLine, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

// Narrow type for the (still experimental) native BarcodeDetector API, which
// has no DOM lib typings. Only the members this component touches are declared.
interface DetectedBarcode {
  rawValue: string;
}
interface BarcodeDetectorInstance {
  detect(source: CanvasImageSource): Promise<DetectedBarcode[]>;
}
interface BarcodeDetectorConstructor {
  new (): BarcodeDetectorInstance;
}
declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorConstructor;
  }
}

/**
 * Optional barcode scan button for the ear-tag field. Gated entirely behind
 * `"BarcodeDetector" in window` — when the browser has no native detector the
 * button never renders. No external library; manual typing is always primary.
 *
 * On a successful detection it calls onResult with the raw decoded value and
 * stops the camera stream.
 */
export function SessionScanButton({
  onResult,
}: {
  onResult: (value: string) => void;
}) {
  const [supported, setSupported] = useState(false);
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "BarcodeDetector" in window) {
      setSupported(true);
    }
  }, []);

  const stop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => stop, []);

  const start = async () => {
    if (scanning) {
      stop();
      return;
    }
    const Detector = window.BarcodeDetector;
    if (!Detector) return;
    try {
      const detector = new Detector();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScanning(true);

      // Defer so the <video> is mounted.
      requestAnimationFrame(async () => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play().catch(() => {});

        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes && codes.length > 0 && codes[0].rawValue) {
              onResult(String(codes[0].rawValue).trim());
              stop();
              return;
            }
          } catch {
            /* transient frame error — keep scanning */
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      });
    } catch (err) {
      // Distinguish an explicit permission denial from other camera failures
      // (no device, in use, etc.) so the rancher knows whether to grant access.
      const denied =
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "SecurityError");
      toast.error(
        denied
          ? "Permissão de câmera negada. Autorize o acesso para ler o código."
          : "Não foi possível acessar a câmera.",
      );
      stop();
    }
  };

  if (!supported) return null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={start}
        aria-label={scanning ? "Parar leitura" : "Ler código de barras"}
        className="h-12 w-12 shrink-0"
      >
        {scanning ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <ScanLine className="h-5 w-5" />
        )}
      </Button>
      {scanning && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/80 p-4">
          <video
            ref={videoRef}
            playsInline
            muted
            className="max-h-[60vh] w-full max-w-md rounded-lg"
          />
          <Button type="button" variant="secondary" onClick={stop}>
            Cancelar leitura
          </Button>
        </div>
      )}
    </>
  );
}
