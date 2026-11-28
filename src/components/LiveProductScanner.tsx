import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Loader2,
  ScanLine,
  Sparkles,
  SwitchCamera,
  Upload,
  X,
  Zap,
} from 'lucide-react';

interface BarcodeDetectionResult {
  rawValue?: string;
}

interface NativeBarcodeDetector {
  detect: (source: ImageBitmapSource) => Promise<BarcodeDetectionResult[]>;
}

interface BarcodeDetectorCtor {
  new (options?: { formats?: string[] }): NativeBarcodeDetector;
}

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorCtor;
  }
}

interface LiveProductScannerProps {
  onCapture: (imageDataUrl: string, detectedBarcode?: string) => void;
  onClose: () => void;
  onFallbackFilePick: () => void;
}

export function LiveProductScanner({
  onCapture,
  onClose,
  onFallbackFilePick,
}: LiveProductScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const hasCapturedRef = useRef(false);

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [isReady, setIsReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [autoScan, setAutoScan] = useState(true);
  const [detectedBarcode, setDetectedBarcode] = useState('');
  const [countdownMs, setCountdownMs] = useState<number | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const captureFrame = useCallback(
    (barcodeOverride?: string) => {
      if (hasCapturedRef.current) return;
      const video = videoRef.current;
      if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) return;

      hasCapturedRef.current = true;

      const maxSide = 640;
      const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        hasCapturedRef.current = false;
        return;
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
      const finalBarcode = (barcodeOverride ?? detectedBarcode).replace(/\D/g, '');

      stopCamera();
      onCapture(dataUrl, finalBarcode.length >= 6 ? finalBarcode : undefined);
    },
    [detectedBarcode, onCapture, stopCamera]
  );

  // Start / restart camera stream when facingMode changes
  useEffect(() => {
    let cancelled = false;
    hasCapturedRef.current = false;
    setIsReady(false);
    setCameraError('');
    setDetectedBarcode('');

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(
          'Browser tidak mendukung akses kamera langsung. Gunakan kamera bawaan HP atau pilih foto dari galeri.'
        );
        return;
      }

      stopCamera();

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
          if (!cancelled) {
            setIsReady(true);
          }
        }
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Izin kamera ditolak. Izinkan akses kamera di browser atau gunakan kamera bawaan HP.'
            : 'Kamera tidak tersedia pada perangkat ini. Gunakan kamera bawaan HP atau pilih foto.';
        setCameraError(msg);
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [facingMode, stopCamera]);

  // Real-time native BarcodeDetector loop (Chrome Android / supported browsers)
  useEffect(() => {
    if (!isReady || cameraError || !window.BarcodeDetector) return;

    let active = true;
    let detector: NativeBarcodeDetector | null = null;
    try {
      detector = new window.BarcodeDetector({
        formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39'],
      });
    } catch {
      return;
    }

    const timer = window.setInterval(() => {
      if (!active || hasCapturedRef.current || !videoRef.current || !detector) return;
      if (videoRef.current.readyState < 2) return;

      void detector
        .detect(videoRef.current)
        .then((results) => {
          if (!active || hasCapturedRef.current) return;
          const match = results.find(
            (item) => typeof item.rawValue === 'string' && item.rawValue.replace(/\D/g, '').length >= 6
          );
          if (match?.rawValue) {
            const digits = match.rawValue.replace(/\D/g, '');
            setDetectedBarcode(digits);
            if (autoScan) {
              window.setTimeout(() => {
                if (active && !hasCapturedRef.current) {
                  captureFrame(digits);
                }
              }, 260);
            }
          }
        })
        .catch(() => undefined);
    }, 260);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [autoScan, cameraError, captureFrame, isReady]);

  // Smart Auto-Scan timer (captures automatically ~1.4s after camera stabilizes)
  useEffect(() => {
    if (!isReady || cameraError || !autoScan) {
      setCountdownMs(null);
      return;
    }

    const totalMs = 1400;
    const startedAt = Date.now();
    setCountdownMs(totalMs);

    const tick = window.setInterval(() => {
      if (hasCapturedRef.current) {
        window.clearInterval(tick);
        return;
      }
      const remaining = Math.max(0, totalMs - (Date.now() - startedAt));
      setCountdownMs(remaining);
      if (remaining <= 0) {
        window.clearInterval(tick);
        captureFrame();
      }
    }, 100);

    return () => {
      window.clearInterval(tick);
    };
  }, [autoScan, cameraError, captureFrame, isReady]);

  return (
    <div className="rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-lg">
      {/* Top Bar */}
      <div className="px-3.5 py-2.5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="text-xs font-bold text-white truncate">
            Kamera Pencarian Produk AI
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setAutoScan((prev) => !prev)}
            className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
              autoScan
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-slate-800 text-slate-300 border border-slate-700'
            }`}
          >
            <Zap className="w-3 h-3" />
            <span>{autoScan ? 'Auto: Aktif' : 'Manual'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Tutup kamera"
            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Viewfinder Area */}
      <div className="relative aspect-[4/3] w-full bg-slate-950 overflow-hidden flex items-center justify-center">
        {cameraError ? (
          <div className="p-5 text-center space-y-3 max-w-xs">
            <div className="w-11 h-11 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mx-auto">
              <Camera className="w-5 h-5" />
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">{cameraError}</p>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onFallbackFilePick();
              }}
              className="h-9 px-4 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Buka Kamera HP / Pilih Foto</span>
            </button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="w-full h-full object-cover"
            />

            {!isReady && (
              <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center gap-2 text-slate-200">
                <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
                <span className="text-xs font-medium">Menyalakan kamera...</span>
              </div>
            )}

            {/* Google Lens style targeting reticle */}
            {isReady && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-7">
                <div className="relative w-full max-w-[230px] aspect-square">
                  <span className="absolute top-0 left-0 w-7 h-7 border-t-[3px] border-l-[3px] border-emerald-400 rounded-tl-xl" />
                  <span className="absolute top-0 right-0 w-7 h-7 border-t-[3px] border-r-[3px] border-emerald-400 rounded-tr-xl" />
                  <span className="absolute bottom-0 left-0 w-7 h-7 border-b-[3px] border-l-[3px] border-emerald-400 rounded-bl-xl" />
                  <span className="absolute bottom-0 right-0 w-7 h-7 border-b-[3px] border-r-[3px] border-emerald-400 rounded-br-xl" />
                  <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent opacity-80 animate-pulse" />
                </div>
              </div>
            )}

            {/* Top HUD pill */}
            {isReady && (
              <div className="pointer-events-none absolute top-3 inset-x-3 flex justify-center">
                {detectedBarcode ? (
                  <div className="px-3 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-bold inline-flex items-center gap-1.5 shadow-md">
                    <ScanLine className="w-3.5 h-3.5" />
                    <span>Barcode terbaca: {detectedBarcode}</span>
                  </div>
                ) : (
                  <div className="px-3 py-1 rounded-full bg-slate-950/70 backdrop-blur-xs text-slate-100 text-[11px] font-medium inline-flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 text-emerald-400" />
                    <span>
                      {autoScan && countdownMs !== null
                        ? `Arahkan ke kemasan produk (${(countdownMs / 1000).toFixed(1)}d)...`
                        : 'Arahkan kemasan produk ke dalam kotak'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Bottom Controls */}
      {!cameraError && (
        <div className="px-4 py-3 bg-slate-900 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
            }
            aria-label="Ganti kamera depan atau belakang"
            className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SwitchCamera className="w-4 h-4" />
            <span>Putar</span>
          </button>

          <button
            type="button"
            disabled={!isReady}
            onClick={() => captureFrame()}
            className="flex-1 h-10 px-4 rounded-xl bg-[#0F6B36] hover:bg-[#0B532A] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <Camera className="w-4 h-4" />
            <span>Deteksi Sekarang</span>
          </button>
        </div>
      )}
    </div>
  );
}
