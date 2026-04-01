import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Slider } from "@/components/ui/slider";
import { Toaster } from "@/components/ui/sonner";
import { Gauge, Pause, Play, Trash2, Zap } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { SpeedRecord } from "./backend.d";
import {
  useAddSpeedRecord,
  useClearHistory,
  useGetAllRecords,
} from "./hooks/useQueries";

const MAX_SPEED = 200;
const PROCESS_WIDTH = 320;
const PROCESS_HEIGHT = 240;
const THRESHOLD = 25;
const MIN_MASS = 10000;
const MIN_SAVE_SPEED = 1;
const SAVE_THROTTLE_MS = 1000;

function formatTimestamp(ts: bigint): string {
  return new Date(Number(ts / 1_000_000n)).toLocaleTimeString();
}

function SpeedGauge({
  speed,
}: { speed: number; canvasRef: React.RefObject<HTMLCanvasElement | null> }) {
  const size = 280;
  const cx = size / 2;
  const cy = size / 2 + 20;
  const r = 110;
  const startAngle = (210 * Math.PI) / 180;
  const totalArc = (300 * Math.PI) / 180;
  const fraction = Math.min(speed / MAX_SPEED, 1);
  const currentEnd = startAngle + fraction * totalArc;
  const TICK_COUNT = 10;

  const tickMarks = Array.from({ length: TICK_COUNT + 1 }, (_, i) => {
    const a = startAngle + (i / TICK_COUNT) * totalArc;
    const inner = i % 2 === 0 ? r - 16 : r - 10;
    return {
      x1: cx + inner * Math.cos(a),
      y1: cy + inner * Math.sin(a),
      x2: cx + r * Math.cos(a),
      y2: cy + r * Math.sin(a),
      label: i * 20,
      lx: cx + (r - 30) * Math.cos(a),
      ly: cy + (r - 30) * Math.sin(a),
      major: i % 2 === 0,
    };
  });

  function arcPath(start: number, end: number, radius: number) {
    const x1 = cx + radius * Math.cos(start);
    const y1 = cy + radius * Math.sin(start);
    const x2 = cx + radius * Math.cos(end);
    const y2 = cy + radius * Math.sin(end);
    const large = end - start > Math.PI ? 1 : 0;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
  }

  return (
    <div className="relative flex flex-col items-center">
      <svg
        width={size}
        height={size}
        className="overflow-visible"
        role="img"
        aria-label={`Speed gauge showing ${speed.toFixed(1)} km/h`}
      >
        <defs>
          <filter id="cyan-glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="strong-glow">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient
            id="arcGrad"
            gradientUnits="userSpaceOnUse"
            x1={cx + r * Math.cos(startAngle)}
            y1={cy + r * Math.sin(startAngle)}
            x2={cx + r * Math.cos(startAngle + totalArc)}
            y2={cy + r * Math.sin(startAngle + totalArc)}
          >
            <stop offset="0%" stopColor="oklch(0.85 0.15 200)" />
            <stop offset="100%" stopColor="oklch(0.55 0.28 300)" />
          </linearGradient>
        </defs>

        {/* Track arc */}
        <path
          d={arcPath(startAngle, startAngle + totalArc, r)}
          fill="none"
          stroke="oklch(0.85 0.15 200 / 0.12)"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Active arc */}
        {fraction > 0.01 && (
          <path
            d={arcPath(startAngle, currentEnd, r)}
            fill="none"
            stroke="url(#arcGrad)"
            strokeWidth="8"
            strokeLinecap="round"
            filter="url(#cyan-glow)"
          />
        )}

        {/* Tick marks */}
        {tickMarks.map((t) => (
          <g key={t.label}>
            <line
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={
                t.major
                  ? "oklch(0.85 0.15 200 / 0.7)"
                  : "oklch(0.85 0.15 200 / 0.35)"
              }
              strokeWidth={t.major ? 2 : 1}
            />
            {t.major && (
              <text
                x={t.lx}
                y={t.ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="oklch(0.72 0.022 230)"
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                {t.label}
              </text>
            )}
          </g>
        ))}

        {/* Center needle dot */}
        <circle
          cx={cx}
          cy={cy}
          r={6}
          fill="oklch(0.85 0.15 200)"
          filter="url(#strong-glow)"
        />
      </svg>

      {/* Numeric readout */}
      <div
        className="absolute"
        style={{ top: "50%", left: "50%", transform: "translate(-50%, -20%)" }}
      >
        <div
          className="font-mono text-center leading-none"
          style={{
            fontSize: "4.5rem",
            fontWeight: 700,
            color: "oklch(0.85 0.15 200)",
            textShadow:
              "0 0 10px oklch(0.85 0.15 200 / 0.9), 0 0 30px oklch(0.85 0.15 200 / 0.5), 0 0 60px oklch(0.85 0.15 200 / 0.3)",
            fontFamily: "JetBrains Mono, monospace",
          }}
        >
          {speed.toFixed(1)}
        </div>
        <div
          className="text-center tracking-[0.3em] text-sm mt-1"
          style={{
            color: "oklch(0.72 0.022 230)",
            fontFamily: "General Sans, sans-serif",
          }}
        >
          KM/H
        </div>
      </div>
    </div>
  );
}

function SessionLog({ records }: { records: SpeedRecord[] }) {
  const sorted = [...records].sort((a, b) => Number(b.timestamp - a.timestamp));

  return (
    <div className="flex flex-col h-full" data-ocid="session.panel">
      <div className="flex items-center gap-2 mb-4 px-1">
        <Gauge size={14} style={{ color: "oklch(0.85 0.15 200)" }} />
        <span
          className="text-xs font-semibold tracking-[0.2em] uppercase"
          style={{ color: "oklch(0.85 0.15 200)" }}
        >
          Session Log
        </span>
        <span
          className="ml-auto text-xs px-2 py-0.5 rounded-full border font-mono"
          style={{
            color: "oklch(0.85 0.15 200)",
            borderColor: "oklch(0.85 0.15 200 / 0.3)",
            background: "oklch(0.85 0.15 200 / 0.08)",
          }}
        >
          {records.length}
        </span>
      </div>

      <ScrollArea className="flex-1 scrollbar-thin" data-ocid="session.list">
        <AnimatePresence initial={false}>
          {sorted.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
              data-ocid="session.empty_state"
            >
              <div
                style={{ color: "oklch(0.72 0.022 230)" }}
                className="text-sm"
              >
                No speeds recorded yet.
              </div>
              <div
                style={{ color: "oklch(0.72 0.022 230 / 0.6)" }}
                className="text-xs mt-1"
              >
                Start detection to begin logging.
              </div>
            </motion.div>
          ) : (
            sorted.map((rec, i) => (
              <motion.div
                key={`${rec.timestamp}`}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2 }}
                className="mb-2 p-3 rounded"
                style={{
                  background: "oklch(0.12 0.018 242 / 0.8)",
                  border: "1px solid oklch(0.85 0.15 200 / 0.12)",
                }}
                data-ocid={`session.item.${i + 1}`}
              >
                <div className="flex items-baseline justify-between mb-2">
                  <span
                    className="font-mono font-bold text-lg"
                    style={{
                      color: "oklch(0.85 0.15 200)",
                      textShadow: "0 0 8px oklch(0.85 0.15 200 / 0.5)",
                    }}
                  >
                    {rec.speed.toFixed(1)}
                    <span
                      className="text-xs ml-1"
                      style={{ color: "oklch(0.72 0.022 230)" }}
                    >
                      km/h
                    </span>
                  </span>
                  <span
                    className="text-xs font-mono"
                    style={{ color: "oklch(0.72 0.022 230 / 0.7)" }}
                  >
                    {formatTimestamp(rec.timestamp)}
                  </span>
                </div>
                <div
                  className="h-1 rounded-full overflow-hidden"
                  style={{ background: "oklch(0.85 0.15 200 / 0.1)" }}
                >
                  <motion.div
                    className="h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{
                      width: `${Math.min((rec.speed / MAX_SPEED) * 100, 100)}%`,
                    }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    style={{
                      background:
                        "linear-gradient(to right, oklch(0.85 0.15 200), oklch(0.55 0.28 300))",
                      boxShadow: "0 0 4px oklch(0.85 0.15 200 / 0.6)",
                    }}
                  />
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </ScrollArea>
    </div>
  );
}

export default function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const processCanvasRef = useRef<HTMLCanvasElement>(null);
  const animFrameRef = useRef<number>(0);
  const prevGrayRef = useRef<Uint8ClampedArray | null>(null);
  const prevCentroidRef = useRef<{ x: number; y: number } | null>(null);
  const prevTimeRef = useRef<number>(0);
  const lastSaveTimeRef = useRef<number>(0);

  const [speed, setSpeed] = useState(0);
  const [scaleFactor, setScaleFactor] = useState(0.04);
  const [isRunning, setIsRunning] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [streamReady, setStreamReady] = useState(false);

  const { data: records = [] } = useGetAllRecords();
  const addRecord = useAddSpeedRecord();
  const clearHistory = useClearHistory();

  const scaleFactorRef = useRef(scaleFactor);
  useEffect(() => {
    scaleFactorRef.current = scaleFactor;
  }, [scaleFactor]);

  const isRunningRef = useRef(isRunning);
  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  // Init webcam
  useEffect(() => {
    let stream: MediaStream | null = null;
    async function init() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setStreamReady(true);
        }
      } catch {
        setPermissionDenied(true);
      }
    }
    init();
    return () => {
      if (stream) {
        for (const track of stream.getTracks()) {
          track.stop();
        }
      }
    };
  }, []);

  const processFrame = useCallback(() => {
    const video = videoRef.current;
    const overlay = overlayCanvasRef.current;
    const proc = processCanvasRef.current;
    if (!video || !overlay || !proc || !isRunningRef.current) return;

    const pCtx = proc.getContext("2d", { willReadFrequently: true });
    const oCtx = overlay.getContext("2d");
    if (!pCtx || !oCtx) return;

    if (
      overlay.width !== video.clientWidth ||
      overlay.height !== video.clientHeight
    ) {
      overlay.width = video.clientWidth;
      overlay.height = video.clientHeight;
    }

    pCtx.drawImage(video, 0, 0, PROCESS_WIDTH, PROCESS_HEIGHT);
    const imgData = pCtx.getImageData(0, 0, PROCESS_WIDTH, PROCESS_HEIGHT);
    const pixels = imgData.data;

    const gray = new Uint8ClampedArray(PROCESS_WIDTH * PROCESS_HEIGHT);
    for (let i = 0; i < PROCESS_WIDTH * PROCESS_HEIGHT; i++) {
      const pr = pixels[i * 4];
      const pg = pixels[i * 4 + 1];
      const pb = pixels[i * 4 + 2];
      gray[i] = Math.round(0.299 * pr + 0.587 * pg + 0.114 * pb);
    }

    if (prevGrayRef.current) {
      const prev = prevGrayRef.current;
      let massSum = 0;
      let mx = 0;
      let my = 0;

      for (let y = 0; y < PROCESS_HEIGHT; y++) {
        for (let x = 0; x < PROCESS_WIDTH; x++) {
          const idx = y * PROCESS_WIDTH + x;
          const diff = Math.abs(gray[idx] - prev[idx]);
          const val = diff > THRESHOLD ? 255 : 0;
          massSum += val;
          mx += x * val;
          my += y * val;
        }
      }

      if (massSum > MIN_MASS) {
        const centX = mx / massSum;
        const centY = my / massSum;

        const scaleX = overlay.width / PROCESS_WIDTH;
        const scaleY = overlay.height / PROCESS_HEIGHT;
        const displayX = centX * scaleX;
        const displayY = centY * scaleY;

        oCtx.clearRect(0, 0, overlay.width, overlay.height);
        oCtx.beginPath();
        oCtx.arc(displayX, displayY, 10, 0, Math.PI * 2);
        oCtx.fillStyle = "oklch(0.85 0.15 200 / 0.9)";
        oCtx.fill();
        oCtx.beginPath();
        oCtx.arc(displayX, displayY, 14, 0, Math.PI * 2);
        oCtx.strokeStyle = "oklch(0.85 0.15 200 / 0.5)";
        oCtx.lineWidth = 2;
        oCtx.stroke();

        const now = performance.now();
        if (prevCentroidRef.current && prevTimeRef.current > 0) {
          const dx = centX - prevCentroidRef.current.x;
          const dy = centY - prevCentroidRef.current.y;
          const pixelDist = Math.sqrt(dx * dx + dy * dy);
          const realDist = pixelDist * scaleFactorRef.current;
          const dt = (now - prevTimeRef.current) / 1000;
          if (dt > 0) {
            const spd = (realDist / dt) * 3.6;
            setSpeed(spd);

            if (
              spd > MIN_SAVE_SPEED &&
              now - lastSaveTimeRef.current > SAVE_THROTTLE_MS
            ) {
              lastSaveTimeRef.current = now;
              addRecord.mutate(spd);
            }
          }
        }

        prevCentroidRef.current = { x: centX, y: centY };
        prevTimeRef.current = performance.now();
      } else {
        oCtx.clearRect(0, 0, overlay.width, overlay.height);
        setSpeed((s) => s * 0.85);
      }
    }

    prevGrayRef.current = gray;
    animFrameRef.current = requestAnimationFrame(processFrame);
  }, [addRecord]);

  useEffect(() => {
    if (isRunning && streamReady) {
      animFrameRef.current = requestAnimationFrame(processFrame);
    } else {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    }
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isRunning, streamReady, processFrame]);

  function handleClearHistory() {
    clearHistory.mutate(undefined, {
      onSuccess: () => toast.success("History cleared"),
      onError: () => toast.error("Failed to clear history"),
    });
  }

  return (
    <div
      className="flex flex-col h-screen overflow-hidden"
      style={{ background: "oklch(0.12 0.018 242)" }}
    >
      <Toaster theme="dark" />

      {/* Hidden process canvas */}
      <canvas
        ref={processCanvasRef}
        width={PROCESS_WIDTH}
        height={PROCESS_HEIGHT}
        className="hidden"
      />

      {/* Header */}
      <header
        className="flex items-center justify-between px-6 py-3 shrink-0"
        style={{
          borderBottom: "1px solid oklch(0.85 0.15 200 / 0.15)",
          background: "oklch(0.14 0.025 242 / 0.9)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div className="flex items-center gap-3">
          <Zap
            size={20}
            style={{
              color: "oklch(0.85 0.15 200)",
              filter: "drop-shadow(0 0 6px oklch(0.85 0.15 200 / 0.8))",
            }}
          />
          <div>
            <div className="flex items-baseline gap-2">
              <span
                className="font-bold text-xl tracking-widest uppercase"
                style={{
                  color: "oklch(0.85 0.15 200)",
                  textShadow:
                    "0 0 10px oklch(0.85 0.15 200 / 0.8), 0 0 25px oklch(0.85 0.15 200 / 0.4)",
                  fontFamily: "JetBrains Mono, monospace",
                }}
              >
                NEON
              </span>
              <span
                className="font-bold text-xl tracking-widest uppercase"
                style={{
                  color: "oklch(0.93 0.012 230)",
                  fontFamily: "JetBrains Mono, monospace",
                }}
              >
                SPEED
              </span>
            </div>
            <div
              className="text-xs tracking-[0.25em] uppercase"
              style={{ color: "oklch(0.72 0.022 230 / 0.7)" }}
            >
              Speed Meter
            </div>
          </div>
        </div>

        <Button
          onClick={() => setIsRunning((prev) => !prev)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-semibold uppercase tracking-widest"
          style={{
            background: isRunning
              ? "oklch(0.55 0.28 300 / 0.15)"
              : "oklch(0.85 0.15 200 / 0.12)",
            color: isRunning ? "oklch(0.55 0.28 300)" : "oklch(0.85 0.15 200)",
            border: `1px solid ${
              isRunning
                ? "oklch(0.55 0.28 300 / 0.4)"
                : "oklch(0.85 0.15 200 / 0.4)"
            }`,
            boxShadow: isRunning
              ? "0 0 12px oklch(0.55 0.28 300 / 0.3)"
              : "0 0 12px oklch(0.85 0.15 200 / 0.2)",
          }}
          data-ocid="controls.toggle"
        >
          {isRunning ? <Pause size={14} /> : <Play size={14} />}
          {isRunning ? "Stop" : "Start"}
        </Button>
      </header>

      {/* Main */}
      <main className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside
          className="w-72 shrink-0 flex flex-col p-4 overflow-hidden"
          style={{
            borderRight: "1px solid oklch(0.85 0.15 200 / 0.12)",
            background: "oklch(0.13 0.02 242)",
          }}
        >
          <SessionLog records={records} />
        </aside>

        {/* Right: video + gauge */}
        <section className="flex-1 flex flex-col relative overflow-hidden">
          {permissionDenied ? (
            <div
              className="flex-1 flex flex-col items-center justify-center gap-4"
              data-ocid="camera.error_state"
            >
              <Zap size={48} style={{ color: "oklch(0.85 0.15 200 / 0.4)" }} />
              <p
                className="text-lg font-semibold"
                style={{
                  color: "oklch(0.85 0.15 200)",
                  textShadow:
                    "0 0 10px oklch(0.85 0.15 200 / 0.8), 0 0 25px oklch(0.85 0.15 200 / 0.4)",
                }}
              >
                Camera Access Denied
              </p>
              <p className="text-sm" style={{ color: "oklch(0.72 0.022 230)" }}>
                Please allow camera access to use NEON SPEED.
              </p>
            </div>
          ) : (
            <>
              {/* Video + overlay */}
              <div className="flex-1 relative overflow-hidden">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                  style={{ display: "block" }}
                />
                {/* Dark overlay tint */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{ background: "oklch(0.12 0.018 242 / 0.45)" }}
                />
                {/* Motion tracking canvas */}
                <canvas
                  ref={overlayCanvasRef}
                  className="absolute inset-0 pointer-events-none"
                  style={{ width: "100%", height: "100%" }}
                />

                {/* Gauge overlay centered */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div
                    className="rounded-2xl p-4"
                    style={{
                      background: "oklch(0.12 0.018 242 / 0.6)",
                      border: "1px solid oklch(0.85 0.15 200 / 0.25)",
                      backdropFilter: "blur(8px)",
                      boxShadow:
                        "0 0 40px oklch(0.85 0.15 200 / 0.08), inset 0 0 40px oklch(0.85 0.15 200 / 0.03)",
                    }}
                    data-ocid="gauge.panel"
                  >
                    <SpeedGauge speed={speed} canvasRef={overlayCanvasRef} />
                  </div>
                </div>

                {/* Not running overlay */}
                <AnimatePresence>
                  {!isRunning && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                      style={{ background: "oklch(0.12 0.018 242 / 0.5)" }}
                    >
                      <div className="text-center">
                        <Play
                          size={40}
                          style={{
                            color: "oklch(0.85 0.15 200 / 0.4)",
                            margin: "0 auto 8px",
                          }}
                        />
                        <p
                          style={{ color: "oklch(0.72 0.022 230)" }}
                          className="text-sm tracking-widest uppercase"
                        >
                          Press Start to begin
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Calibration panel */}
              <div
                className="shrink-0 px-6 py-4 flex items-center gap-6"
                style={{
                  borderTop: "1px solid oklch(0.85 0.15 200 / 0.12)",
                  background: "oklch(0.13 0.022 242 / 0.95)",
                  backdropFilter: "blur(8px)",
                }}
              >
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="text-xs font-semibold tracking-[0.2em] uppercase"
                    style={{
                      color: "oklch(0.55 0.28 300)",
                      textShadow: "0 0 6px oklch(0.55 0.28 300 / 0.6)",
                    }}
                  >
                    Calibration
                  </span>
                </div>

                <div className="flex items-center gap-4 flex-1">
                  <span
                    className="text-xs"
                    style={{ color: "oklch(0.72 0.022 230)" }}
                  >
                    Scale
                  </span>
                  <Slider
                    min={0.01}
                    max={0.2}
                    step={0.001}
                    value={[scaleFactor]}
                    onValueChange={([v]) => setScaleFactor(v)}
                    className="flex-1"
                    data-ocid="calibration.select"
                  />
                  <span
                    className="font-mono text-sm px-2 py-1 rounded"
                    style={{
                      color: "oklch(0.85 0.15 200)",
                      background: "oklch(0.85 0.15 200 / 0.1)",
                      border: "1px solid oklch(0.85 0.15 200 / 0.25)",
                      minWidth: "52px",
                      textAlign: "center",
                    }}
                  >
                    {scaleFactor.toFixed(3)}
                  </span>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest"
                  style={{
                    color: "oklch(0.55 0.28 300)",
                    borderColor: "oklch(0.55 0.28 300 / 0.4)",
                    background: "transparent",
                  }}
                  onClick={handleClearHistory}
                  disabled={clearHistory.isPending}
                  data-ocid="history.delete_button"
                >
                  <Trash2 size={12} />
                  Clear History
                </Button>
              </div>
            </>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer
        className="py-2 text-center text-xs shrink-0"
        style={{
          color: "oklch(0.72 0.022 230 / 0.5)",
          borderTop: "1px solid oklch(0.85 0.15 200 / 0.08)",
        }}
      >
        © {new Date().getFullYear()}. Built with ❤️ using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          target="_blank"
          rel="noreferrer"
          style={{ color: "oklch(0.85 0.15 200 / 0.7)" }}
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}
