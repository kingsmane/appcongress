import { Camera, CameraOff } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { useEffect, useId, useRef, useState } from 'react';

interface QrCameraScannerProps {
  isId: boolean;
  onScan: (decodedText: string) => void;
}

export function QrCameraScanner({ isId, onScan }: QrCameraScannerProps) {
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const containerId = `qr-reader-${rawId}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ text: string; at: number }>({ text: '', at: 0 });
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;

  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function stopScanner() {
    const inst = scannerRef.current;
    scannerRef.current = null;
    if (inst) {
      try {
        if (inst.isScanning) {
          await inst.stop();
        }
        inst.clear();
      } catch {
        // Ignore cleanup errors if camera already stopped
      }
    }
    setActive(false);
    setStarting(false);
  }

  async function startScanner() {
    setError(null);
    setStarting(true);
    try {
      await stopScanner();
      const html5Qr = new Html5Qrcode(containerId);
      scannerRef.current = html5Qr;
      await html5Qr.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1.333,
        },
        (decodedText) => {
          const now = Date.now();
          if (
            decodedText === lastScannedRef.current.text &&
            now - lastScannedRef.current.at < 2500
          ) {
            return;
          }
          lastScannedRef.current = { text: decodedText, at: now };
          onScanRef.current(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        },
      );
      setActive(true);
    } catch (err) {
      await stopScanner();
      const msg = err instanceof Error ? err.message : String(err);
      setError(
        isId
          ? `Kamera tidak dapat diakses (${msg}). Pastikan izin kamera diizinkan dan situs dibuka via HTTPS.`
          : `Unable to access camera (${msg}). Ensure camera permissions are granted over HTTPS.`,
      );
    } finally {
      setStarting(false);
    }
  }

  useEffect(() => {
    return () => {
      void stopScanner();
    };
  }, []);

  return (
    <div className="rounded-[5px] border border-[#D8D4EB] bg-[#F7F7FD] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-[#1B1550]">
            {isId ? 'Pemindai Kamera Browser (Langsung)' : 'Live Browser Camera QR Scanner'}
          </div>
          <p className="text-[11px] text-[#332E4D]">
            {isId
              ? 'Arahkan kamera belakang HP/tablet ke QR E-Ticket peserta.'
              : 'Point your phone/tablet rear camera at the delegate E-Ticket QR.'}
          </p>
        </div>

        {active ? (
          <button
            type="button"
            onClick={() => void stopScanner()}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer"
          >
            <CameraOff className="w-3.5 h-3.5" />
            <span>{isId ? 'Matikan Kamera' : 'Stop Camera'}</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={starting}
            onClick={() => void startScanner()}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#1B1550] px-4 py-2 text-xs font-semibold text-white hover:bg-[#302072] disabled:opacity-60 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>
              {starting
                ? isId
                  ? 'Membuka Kamera...'
                  : 'Starting Camera...'
                : isId
                  ? 'Aktifkan Kamera QR'
                  : 'Start QR Camera'}
            </span>
          </button>
        )}
      </div>

      <div
        id={containerId}
        className={`w-full overflow-hidden rounded-[5px] bg-[#120D3A] ${active ? 'min-h-[260px]' : 'h-0'}`}
      />

      {error && (
        <div className="rounded-[5px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
