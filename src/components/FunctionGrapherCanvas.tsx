import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { create, all } from 'mathjs';
import { Crosshair, Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { AngleUnit, MemoryRegisters } from '../types/calculator';
import { convertAngleFromRad, convertAngleToRad } from '../utils/mathCore';

const math = create(all, {});

interface FunctionGrapherCanvasProps {
  initialFx?: string;
  initialGx?: string;
  initialHx?: string;
  initialKx?: string;
  angleUnit?: AngleUnit;
  registers?: MemoryRegisters;
}

export const FunctionGrapherCanvas: React.FC<FunctionGrapherCanvasProps> = ({
  initialFx = 'x^3 - 3*x',
  initialGx = 'sin(x)',
  initialHx = 'cos(x)',
  initialKx = 'x^2 - 4',
  angleUnit = 'RAD',
  registers = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, M: 0, X: 0, Y: 0, Ans: 0 },
}) => {
  const [fxExpr, setFxExpr] = useState(initialFx);
  const [gxExpr, setGxExpr] = useState(initialGx);
  const [hxExpr, setHxExpr] = useState(initialHx);
  const [kxExpr, setKxExpr] = useState(initialKx);

  const [showFx, setShowFx] = useState(true);
  const [showGx, setShowGx] = useState(true);
  const [showHx, setShowHx] = useState(false);
  const [showKx, setShowKx] = useState(false);
  const [showTangent, setShowTangent] = useState(false);

  // View bounds
  const [xMin, setXMin] = useState(-10);
  const [xMax, setXMax] = useState(10);
  const [yMin, setYMin] = useState(-10);
  const [yMax, setYMax] = useState(10);

  // Hover & Drag Pan state
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    xMin: number;
    xMax: number;
    yMin: number;
    yMax: number;
  } | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 650, height: 360 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Keep latest bounds in a ref for non-passive wheel zoom-to-cursor
  const boundsRef = useRef({ xMin, xMax, yMin, yMax });
  boundsRef.current = { xMin, xMax, yMin, yMax };

  // Observe container resize so Retina canvas stays razor-sharp
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          setCanvasSize({ width, height });
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const compileFunc = useCallback(
    (expr: string): { fn: ((x: number) => number) | null; error: boolean } => {
      if (!expr || expr.trim() === '') return { fn: null, error: false };
      try {
        const sanitized = expr
          .replace(/×/g, '*')
          .replace(/÷/g, '/')
          .replace(/−/g, '-')
          .replace(/π/g, 'pi')
          .replace(/√\(([^)]+)\)/g, 'sqrt($1)')
          .replace(/√([0-9a-zA-Z._]+)/g, 'sqrt($1)');
        const compiled = math.compile(sanitized);
        const fn = (xVal: number): number => {
          try {
            const scope = {
              x: xVal,
              X: xVal,
              pi: Math.PI,
              e: Math.E,
              A: registers.A,
              B: registers.B,
              C: registers.C,
              D: registers.D,
              E: registers.E,
              F: registers.F,
              M: registers.M,
              Y: registers.Y,
              Ans: registers.Ans,
              sin: (v: number) => Math.sin(convertAngleToRad(v, angleUnit)),
              cos: (v: number) => Math.cos(convertAngleToRad(v, angleUnit)),
              tan: (v: number) => Math.tan(convertAngleToRad(v, angleUnit)),
              asin: (v: number) => convertAngleFromRad(Math.asin(v), angleUnit),
              acos: (v: number) => convertAngleFromRad(Math.acos(v), angleUnit),
              atan: (v: number) => convertAngleFromRad(Math.atan(v), angleUnit),
              sinh: (v: number) => Math.sinh(v),
              cosh: (v: number) => Math.cosh(v),
              tanh: (v: number) => Math.tanh(v),
              asinh: (v: number) => Math.asinh(v),
              acosh: (v: number) => Math.acosh(v),
              atanh: (v: number) => Math.atanh(v),
              ln: (v: number) => Math.log(v),
              log: (v: number, base?: number) =>
                base !== undefined ? Math.log(v) / Math.log(base) : Math.log10(v),
            };
            const res = compiled.evaluate(scope);
            return typeof res === 'number' && !isNaN(res) && isFinite(res) ? res : NaN;
          } catch {
            return NaN;
          }
        };
        return { fn, error: false };
      } catch {
        return { fn: null, error: true };
      }
    },
    [angleUnit, registers]
  );

  const fCompiled = useMemo(() => (showFx ? compileFunc(fxExpr) : { fn: null, error: false }), [fxExpr, showFx, compileFunc]);
  const gCompiled = useMemo(() => (showGx ? compileFunc(gxExpr) : { fn: null, error: false }), [gxExpr, showGx, compileFunc]);
  const hCompiled = useMemo(() => (showHx ? compileFunc(hxExpr) : { fn: null, error: false }), [hxExpr, showHx, compileFunc]);
  const kCompiled = useMemo(() => (showKx ? compileFunc(kxExpr) : { fn: null, error: false }), [kxExpr, showKx, compileFunc]);

  const fEval = fCompiled.fn;
  const gEval = gCompiled.fn;
  const hEval = hCompiled.fn;
  const kEval = kCompiled.fn;

  // Zoom / View Helpers
  const handleZoom = (factor: number, anchorXFrac = 0.5, anchorYFrac = 0.5) => {
    const { xMin: curXMin, xMax: curXMax, yMin: curYMin, yMax: curYMax } = boundsRef.current;
    const oldXSpan = curXMax - curXMin;
    const oldYSpan = curYMax - curYMin;
    const newXSpan = Math.min(1e6, Math.max(1e-4, oldXSpan * factor));
    const newYSpan = Math.min(1e6, Math.max(1e-4, oldYSpan * factor));

    const anchorX = curXMin + anchorXFrac * oldXSpan;
    const anchorY = curYMax - anchorYFrac * oldYSpan;

    setXMin(anchorX - anchorXFrac * newXSpan);
    setXMax(anchorX + (1 - anchorXFrac) * newXSpan);
    setYMax(anchorY + anchorYFrac * newYSpan);
    setYMin(anchorY - (1 - anchorYFrac) * newYSpan);
  };

  // Non-passive wheel listener so scroll-to-zoom never scrolls the page or runs away
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const fracX = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const fracY = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      const clampedDelta = Math.max(-100, Math.min(100, e.deltaY));
      const factor = Math.exp(clampedDelta * 0.0018);
      handleZoom(factor, fracX, fracY);
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  const handleResetView = () => {
    setXMin(-10);
    setXMax(10);
    setYMin(-10);
    setYMax(10);
  };

  const handleAutoFitY = () => {
    const activeFns = [fEval, gEval, hEval, kEval].filter((fn): fn is (x: number) => number => fn !== null);
    if (activeFns.length === 0) return;

    const samples: number[] = [];
    const N = 240;
    for (let i = 0; i <= N; i++) {
      const x = xMin + (i / N) * (xMax - xMin);
      for (const fn of activeFns) {
        const y = fn(x);
        if (Number.isFinite(y) && Math.abs(y) < 1e7) {
          samples.push(y);
        }
      }
    }
    if (samples.length < 2) return;
    samples.sort((a, b) => a - b);
    // Use 2nd..98th percentile to ignore asymptote spikes
    const lo = samples[Math.floor(samples.length * 0.02)];
    const hi = samples[Math.min(samples.length - 1, Math.ceil(samples.length * 0.98))];
    const span = hi - lo || Math.max(Math.abs(hi) * 0.5, 4);
    setYMin(lo - span * 0.15);
    setYMax(hi + span * 0.15);
  };

  const handleSetTrigView = () => {
    if (angleUnit === 'DEG') {
      setXMin(-360);
      setXMax(360);
      setYMin(-3);
      setYMax(3);
    } else if (angleUnit === 'GRAD') {
      setXMin(-400);
      setXMax(400);
      setYMin(-3);
      setYMax(3);
    } else {
      setXMin(-2 * Math.PI);
      setXMax(2 * Math.PI);
      setYMin(-3);
      setYMax(3);
    }
  };

  // High-DPI Canvas Drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = rect.width || canvasSize.width;
    const height = rect.height || canvasSize.height;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    const xSpan = xMax - xMin;
    const ySpan = yMax - yMin;

    const toCanvasX = (x: number) => ((x - xMin) / xSpan) * width;
    const toCanvasY = (y: number) => height - ((y - yMin) / ySpan) * height;
    const toRealX = (cx: number) => xMin + (cx / width) * xSpan;

    const niceStep = (span: number, targetTicks: number) => {
      const raw = span / targetTicks;
      const pow10 = Math.pow(10, Math.floor(Math.log10(raw)));
      const norm = raw / pow10;
      if (norm < 1.5) return pow10;
      if (norm < 3.5) return 2 * pow10;
      if (norm < 7.5) return 5 * pow10;
      return 10 * pow10;
    };

    const formatTick = (v: number) => {
      if (Math.abs(v) < 1e-10) return '0';
      if (Math.abs(v) >= 1e5 || Math.abs(v) < 1e-3) return v.toExponential(1);
      return Number(v.toFixed(4)).toString();
    };

    const y0 = toCanvasY(0);
    const x0 = toCanvasX(0);
    const clampedAxisY = Math.min(height - 8, Math.max(16, y0 - 5));
    const clampedAxisX = Math.min(width - 48, Math.max(6, x0 + 6));

    // Grid Lines
    ctx.strokeStyle = '#edf2f7';
    ctx.lineWidth = 1;
    ctx.font = '10px "Fira Code", monospace';

    const xStep = niceStep(xSpan, Math.max(5, Math.floor(width / 95)));
    const startX = Math.ceil(xMin / xStep) * xStep;
    for (let x = startX; x <= xMax + xStep * 0.01; x += xStep) {
      const cx = toCanvasX(x);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.stroke();

      // Skip labels too close to edges or origin to prevent clipping
      if (Math.abs(x) > xStep * 1e-4 && cx > 28 && cx < width - 46) {
        const label = formatTick(x);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        const tw = ctx.measureText(label).width;
        ctx.fillRect(cx + 2, clampedAxisY - 9, tw + 2, 11);
        ctx.fillStyle = '#64748b';
        ctx.fillText(label, cx + 3, clampedAxisY);
      }
    }

    const yStep = niceStep(ySpan, Math.max(4, Math.floor(height / 52)));
    const startY = Math.ceil(yMin / yStep) * yStep;
    for (let y = startY; y <= yMax + yStep * 0.01; y += yStep) {
      const cy = toCanvasY(y);
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(width, cy);
      ctx.stroke();

      if (Math.abs(y) > yStep * 1e-4 && cy > 16 && cy < height - 12) {
        const label = formatTick(y);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        const tw = ctx.measureText(label).width;
        ctx.fillRect(clampedAxisX - 1, cy - 10, tw + 2, 11);
        ctx.fillStyle = '#64748b';
        ctx.fillText(label, clampedAxisX, cy - 2);
      }
    }

    // Axes (X and Y)
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;

    if (y0 >= 0 && y0 <= height) {
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.lineTo(width, y0);
      ctx.stroke();
    }

    if (x0 >= 0 && x0 <= width) {
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0, height);
      ctx.stroke();
    }

    // Adaptive curve plotter: handles both ultra-steep continuous polynomials (e.g. x^3 zoomed out)
    // and true vertical asymptotes (e.g. 1/x, tan(x)) without dropping curves!
    const plotCurve = (evalFn: ((x: number) => number) | null, strokeColor: string) => {
      if (!evalFn) return;

      const points: { cx: number; cy: number; breakBefore: boolean }[] = [];
      const yPad = ySpan * 2;
      const yVisMin = yMin - yPad;
      const yVisMax = yMax + yPad;

      const isVisible = (y: number) => Number.isFinite(y) && y >= yVisMin && y <= yVisMax;

      const sampleSegment = (x1: number, y1: number, x2: number, y2: number, depth: number) => {
        const v1 = Number.isFinite(y1);
        const v2 = Number.isFinite(y2);

        // Both clearly on the same side outside the visible band
        if (v1 && v2 && ((y1 > yVisMax && y2 > yVisMax) || (y1 < yVisMin && y2 < yVisMin))) {
          return;
        }

        const xm = (x1 + x2) * 0.5;
        const ym = evalFn(xm);

        // If crossing the viewport or steep jump, subdivide up to depth 8
        const cy1 = v1 ? toCanvasY(y1) : NaN;
        const cy2 = v2 ? toCanvasY(y2) : NaN;
        const needsSubdivide =
          depth < 8 &&
          (x2 - x1 > xSpan * 1e-6) &&
          (!v1 ||
            !v2 ||
            !isVisible(y1) ||
            !isVisible(y2) ||
            Math.abs(cy2 - cy1) > 28);

        if (needsSubdivide) {
          sampleSegment(x1, y1, xm, ym, depth + 1);
          sampleSegment(xm, ym, x2, y2, depth + 1);
          return;
        }

        if (!v1 || !v2) return;

        // Detect true vertical asymptote: opposite extreme values with huge jump
        // where midpoint is NOT monotonic between y1 and y2
        const monotonicMid =
          Number.isFinite(ym) && ym >= Math.min(y1, y2) - ySpan * 0.25 && ym <= Math.max(y1, y2) + ySpan * 0.25;
        const isAsymptote = Math.abs(cy2 - cy1) > height * 0.85 && !monotonicMid;

        if (isAsymptote) return;

        // Clamp offscreen endpoints slightly past canvas bounds for crisp edge exits
        const clampCy = (c: number) => Math.max(-height * 2, Math.min(height * 3, c));
        const cx1 = toCanvasX(x1);
        const cx2 = toCanvasX(x2);
        const c1 = clampCy(cy1);
        const c2 = clampCy(cy2);

        const last = points[points.length - 1];
        const contiguous = last && Math.abs(last.cx - cx1) < 2 && Math.abs(last.cy - c1) < 2;
        if (!contiguous) {
          points.push({ cx: cx1, cy: c1, breakBefore: true });
        }
        points.push({ cx: cx2, cy: c2, breakBefore: false });
      };

      const stepPx = 1.5;
      let prevX = toRealX(0);
      let prevY = evalFn(prevX);

      for (let cx = stepPx; cx <= width + stepPx; cx += stepPx) {
        const currX = toRealX(Math.min(cx, width));
        const currY = evalFn(currX);
        sampleSegment(prevX, prevY, currX, currY, 0);
        prevX = currX;
        prevY = currY;
      }

      if (points.length < 2) return;

      ctx.beginPath();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 2.25;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      for (let i = 0; i < points.length; i++) {
        const pt = points[i];
        if (pt.breakBefore || i === 0) {
          ctx.moveTo(pt.cx, pt.cy);
        } else {
          ctx.lineTo(pt.cx, pt.cy);
        }
      }
      ctx.stroke();
    };

    plotCurve(fEval, '#0284c7'); // f(x) Cyan-Blue
    plotCurve(gEval, '#d97706'); // g(x) Amber
    plotCurve(hEval, '#059669'); // h(x) Emerald
    plotCurve(kEval, '#7c3aed'); // k(x) Purple

    // Tangent Line at hover position for f(x)
    if (showTangent && hoverX !== null && fEval) {
      const yVal = fEval(hoverX);
      const h = Math.max(1e-5, xSpan * 1e-5);
      const df = (fEval(hoverX + h) - fEval(hoverX - h)) / (2 * h);

      if (!isNaN(yVal) && isFinite(yVal) && !isNaN(df) && isFinite(df)) {
        ctx.beginPath();
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);

        const tanY1 = yVal + df * (xMin - hoverX);
        const tanY2 = yVal + df * (xMax - hoverX);

        ctx.moveTo(toCanvasX(xMin), toCanvasY(tanY1));
        ctx.lineTo(toCanvasX(xMax), toCanvasY(tanY2));
        ctx.stroke();
        ctx.setLineDash([]);

        // Highlight tangency point
        ctx.beginPath();
        ctx.arc(toCanvasX(hoverX), toCanvasY(yVal), 4.5, 0, 2 * Math.PI);
        ctx.fillStyle = '#e11d48';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Hover Crosshair
    if (hoverX !== null) {
      const cx = toCanvasX(hoverX);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }, [fEval, gEval, hEval, kEval, xMin, xMax, yMin, yMax, hoverX, showTangent, canvasSize]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      xMin,
      xMax,
      yMin,
      yMax,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    if (isDragging && dragStartRef.current) {
      const dxPx = e.clientX - dragStartRef.current.clientX;
      const dyPx = e.clientY - dragStartRef.current.clientY;
      const dxVal = (dxPx / rect.width) * (dragStartRef.current.xMax - dragStartRef.current.xMin);
      const dyVal = (dyPx / rect.height) * (dragStartRef.current.yMax - dragStartRef.current.yMin);

      setXMin(dragStartRef.current.xMin - dxVal);
      setXMax(dragStartRef.current.xMax - dxVal);
      setYMin(dragStartRef.current.yMin + dyVal);
      setYMax(dragStartRef.current.yMax + dyVal);
      return;
    }

    const cx = e.clientX - rect.left;
    const x = xMin + (cx / rect.width) * (xMax - xMin);
    setHoverX(x);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
    dragStartRef.current = null;
    setHoverX(null);
  };

  const hoverFxVal = hoverX !== null && fEval ? fEval(hoverX) : null;
  const hoverGxVal = hoverX !== null && gEval ? gEval(hoverX) : null;
  const hoverHxVal = hoverX !== null && hEval ? hEval(hoverX) : null;
  const hoverKxVal = hoverX !== null && kEval ? kEval(hoverX) : null;

  let tangentSlope: number | null = null;
  let tangentIntercept: number | null = null;
  if (hoverX !== null && fEval) {
    const h = Math.max(1e-5, (xMax - xMin) * 1e-5);
    const fx = fEval(hoverX);
    const df = (fEval(hoverX + h) - fEval(hoverX - h)) / (2 * h);
    if (!isNaN(fx) && isFinite(fx) && !isNaN(df) && isFinite(df)) {
      tangentSlope = df;
      tangentIntercept = fx - df * hoverX;
    }
  }

  const yIntercept0 = fEval ? fEval(0) : null;

  // Accurate root finder with asymptote rejection
  const roots = useMemo(() => {
    const found: number[] = [];
    if (!fEval) return found;
    const steps = 300;
    const dx = (xMax - xMin) / steps;
    let prevX = xMin;
    let prevY = fEval(prevX);

    for (let i = 1; i <= steps; i++) {
      const currX = xMin + i * dx;
      const currY = fEval(currX);
      if (!isNaN(prevY) && !isNaN(currY) && isFinite(prevY) && isFinite(currY)) {
        if (prevY * currY <= 0) {
          let a = prevX;
          let b = currX;
          let fa = prevY;
          let mid = (a + b) / 2;
          for (let iter = 0; iter < 28; iter++) {
            mid = (a + b) / 2;
            const fMid = fEval(mid);
            if (isNaN(fMid) || !isFinite(fMid)) break;
            if (Math.abs(fMid) < 1e-9) break;
            if (fa * fMid <= 0) {
              b = mid;
            } else {
              a = mid;
              fa = fMid;
            }
          }
          const checkY = fEval(mid);
          if (!isNaN(checkY) && Math.abs(checkY) < Math.max(0.05, (yMax - yMin) * 1e-4)) {
            const cleanRoot = Math.abs(mid) < 1e-6 ? 0 : mid;
            if (!found.some(r => Math.abs(r - cleanRoot) < dx * 0.5)) {
              found.push(cleanRoot);
            }
          }
        }
      }
      prevX = currX;
      prevY = currY;
    }
    return found;
  }, [fEval, xMin, xMax, yMin, yMax]);

  const formatRangeBound = (v: number) => {
    if (Math.abs(v) >= 1e4 || (Math.abs(v) > 0 && Math.abs(v) < 1e-2)) return v.toExponential(1);
    return v.toFixed(1);
  };

  return (
    <div className="w-full space-y-3 text-slate-900">
      {/* Compact View Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
        <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-600">
          <span className="px-2 py-0.5 rounded-md bg-slate-200/80 text-slate-800 font-bold border border-slate-300/70">
            {angleUnit}
          </span>
          <span className="hidden sm:inline">
            X: [{formatRangeBound(xMin)}, {formatRangeBound(xMax)}] · Y: [{formatRangeBound(yMin)}, {formatRangeBound(yMax)}]
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono font-bold">
          <button
            type="button"
            onClick={() => handleZoom(0.7)}
            className="tactile-btn p-1.5 rounded-lg text-slate-700"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(1.4)}
            className="tactile-btn p-1.5 rounded-lg text-slate-700"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="tactile-btn px-2 py-1 rounded-lg text-slate-700 flex items-center gap-1 text-[11px]"
            title="Reset [-10, 10] View"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleAutoFitY}
            className="tactile-btn px-2 py-1 rounded-lg text-slate-700 flex items-center gap-1 text-[11px]"
            title="Auto-fit Y range to active curves"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Fit Y</span>
          </button>
          <button
            type="button"
            onClick={handleSetTrigView}
            className="tactile-btn px-2.5 py-1 rounded-lg text-cyan-900 font-bold text-[11px] whitespace-nowrap"
          >
            {angleUnit === 'DEG' ? 'Trig [-360°, 360°]' : angleUnit === 'GRAD' ? 'Trig [-400g, 400g]' : 'Trig [-2π, 2π]'}
          </button>
          <button
            type="button"
            onClick={() => setShowTangent(prev => !prev)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition whitespace-nowrap ${
              showTangent
                ? 'bg-rose-600 border-rose-700 text-white shadow-xs'
                : 'tactile-btn text-slate-700'
            }`}
          >
            {showTangent ? 'Hide Tangent' : 'Tangent Line'}
          </button>
        </div>
      </div>

      {/* Function Inputs Grid (Uniformly Aligned) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 font-mono text-xs">
        {/* f(x) */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between h-6">
            <label className="text-[11px] font-bold text-cyan-700 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-cyan-600 inline-block" />
              <span>f(x)</span>
              {fCompiled.error && <span className="text-[10px] text-rose-600 font-sans">Syntax</span>}
            </label>
            <button
              type="button"
              onClick={() => setShowFx(prev => !prev)}
              className={`text-[10px] px-2 py-0.5 rounded-md border transition font-bold ${
                showFx ? 'bg-cyan-600 text-white border-cyan-700 shadow-2xs' : 'bg-slate-200 text-slate-600 border-slate-300'
              }`}
            >
              {showFx ? 'On' : 'Off'}
            </button>
          </div>
          <input
            type="text"
            disabled={!showFx}
            value={fxExpr}
            onChange={e => setFxExpr(e.target.value)}
            className={`w-full border rounded-lg px-2.5 py-1.5 font-bold outline-hidden transition ${
              showFx
                ? fCompiled.error
                  ? 'bg-white border-rose-400 text-slate-900'
                  : 'bg-white border-slate-300 text-slate-900 focus:border-cyan-600 shadow-inner'
                : 'bg-slate-100 border-slate-200 text-slate-400'
            }`}
            placeholder="x^3 - 3*x"
          />
        </div>

        {/* g(x) */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between h-6">
            <label className="text-[11px] font-bold text-amber-700 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-600 inline-block" />
              <span>g(x)</span>
              {gCompiled.error && <span className="text-[10px] text-rose-600 font-sans">Syntax</span>}
            </label>
            <button
              type="button"
              onClick={() => setShowGx(prev => !prev)}
              className={`text-[10px] px-2 py-0.5 rounded-md border transition font-bold ${
                showGx ? 'bg-amber-600 text-white border-amber-700 shadow-2xs' : 'bg-slate-200 text-slate-600 border-slate-300'
              }`}
            >
              {showGx ? 'On' : 'Off'}
            </button>
          </div>
          <input
            type="text"
            disabled={!showGx}
            value={gxExpr}
            onChange={e => setGxExpr(e.target.value)}
            className={`w-full border rounded-lg px-2.5 py-1.5 font-bold outline-hidden transition ${
              showGx
                ? gCompiled.error
                  ? 'bg-white border-rose-400 text-slate-900'
                  : 'bg-white border-slate-300 text-slate-900 focus:border-amber-600 shadow-inner'
                : 'bg-slate-100 border-slate-200 text-slate-400'
            }`}
            placeholder="sin(x)"
          />
        </div>

        {/* h(x) */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between h-6">
            <label className="text-[11px] font-bold text-emerald-700 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
              <span>h(x)</span>
              {hCompiled.error && <span className="text-[10px] text-rose-600 font-sans">Syntax</span>}
            </label>
            <button
              type="button"
              onClick={() => setShowHx(prev => !prev)}
              className={`text-[10px] px-2 py-0.5 rounded-md border transition font-bold ${
                showHx ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs' : 'bg-slate-200 text-slate-600 border-slate-300'
              }`}
            >
              {showHx ? 'On' : 'Off'}
            </button>
          </div>
          <input
            type="text"
            disabled={!showHx}
            value={hxExpr}
            onChange={e => setHxExpr(e.target.value)}
            className={`w-full border rounded-lg px-2.5 py-1.5 font-bold outline-hidden transition ${
              showHx
                ? hCompiled.error
                  ? 'bg-white border-rose-400 text-slate-900'
                  : 'bg-white border-slate-300 text-slate-900 focus:border-emerald-600 shadow-inner'
                : 'bg-slate-100 border-slate-200 text-slate-400'
            }`}
            placeholder="cos(x)"
          />
        </div>

        {/* k(x) */}
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between h-6">
            <label className="text-[11px] font-bold text-purple-700 flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-purple-600 inline-block" />
              <span>k(x)</span>
              {kCompiled.error && <span className="text-[10px] text-rose-600 font-sans">Syntax</span>}
            </label>
            <button
              type="button"
              onClick={() => setShowKx(prev => !prev)}
              className={`text-[10px] px-2 py-0.5 rounded-md border transition font-bold ${
                showKx ? 'bg-purple-600 text-white border-purple-700 shadow-2xs' : 'bg-slate-200 text-slate-600 border-slate-300'
              }`}
            >
              {showKx ? 'On' : 'Off'}
            </button>
          </div>
          <input
            type="text"
            disabled={!showKx}
            value={kxExpr}
            onChange={e => setKxExpr(e.target.value)}
            className={`w-full border rounded-lg px-2.5 py-1.5 font-bold outline-hidden transition ${
              showKx
                ? kCompiled.error
                  ? 'bg-white border-rose-400 text-slate-900'
                  : 'bg-white border-slate-300 text-slate-900 focus:border-purple-600 shadow-inner'
                : 'bg-slate-100 border-slate-200 text-slate-400'
            }`}
            placeholder="x^2 - 4"
          />
        </div>
      </div>

      {/* Canvas Plot Viewport */}
      <div
        ref={containerRef}
        className="relative border border-slate-300 rounded-xl overflow-hidden bg-white shadow-[inset_0_2px_6px_rgba(15,23,42,0.06)] h-80 sm:h-96"
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          className={`w-full h-full block ${isDragging ? 'cursor-grabbing' : 'cursor-crosshair'}`}
        />

        {/* Subtle pan/zoom hint */}
        <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-white/90 border border-slate-200 text-[10px] font-mono text-slate-500 pointer-events-none select-none shadow-2xs">
          Drag to pan · Scroll to zoom at cursor
        </div>

        {/* Hover Inspector Overlay */}
        {hoverX !== null && !isDragging && (
          <div className="absolute top-2 right-2 bg-white/95 backdrop-blur-xs border border-slate-200 p-2.5 rounded-lg text-xs font-mono tabular-nums shadow-md text-slate-800 space-y-0.5 pointer-events-none">
            <div className="flex items-center gap-1 font-bold text-slate-600">
              <Crosshair className="w-3 h-3 text-cyan-600" />
              <span>x = {hoverX.toFixed(4)}</span>
            </div>
            {hoverFxVal !== null && !isNaN(hoverFxVal) && (
              <div className="text-cyan-700 font-bold">f(x) = {hoverFxVal.toFixed(4)}</div>
            )}
            {hoverGxVal !== null && !isNaN(hoverGxVal) && (
              <div className="text-amber-700 font-bold">g(x) = {hoverGxVal.toFixed(4)}</div>
            )}
            {hoverHxVal !== null && !isNaN(hoverHxVal) && (
              <div className="text-emerald-700 font-bold">h(x) = {hoverHxVal.toFixed(4)}</div>
            )}
            {hoverKxVal !== null && !isNaN(hoverKxVal) && (
              <div className="text-purple-700 font-bold">k(x) = {hoverKxVal.toFixed(4)}</div>
            )}
            {tangentSlope !== null && (
              <div className="text-rose-700 font-bold">f′(x) = {tangentSlope.toFixed(4)}</div>
            )}
          </div>
        )}
      </div>

      {/* Properties Readout Strip */}
      <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums text-xs text-slate-800">
        <div>
          <span className="text-[10px] text-slate-500 block uppercase font-bold">y-Intercept f(0)</span>
          <span className="font-bold text-cyan-800 text-sm">
            {yIntercept0 !== null && !isNaN(yIntercept0) ? yIntercept0.toFixed(4) : 'Undefined'}
          </span>
        </div>

        <div>
          <span className="text-[10px] text-slate-500 block uppercase font-bold">Roots in View</span>
          <span className="font-bold text-emerald-700 text-sm truncate block" title={roots.map(r => r.toFixed(4)).join(', ')}>
            {roots.length > 0 ? roots.map(r => Number(r.toFixed(3))).join(', ') : 'None'}
          </span>
        </div>

        <div>
          <span className="text-[10px] text-slate-500 block uppercase font-bold">Tangent Slope (m)</span>
          <span className="font-bold text-rose-700 text-sm">
            {tangentSlope !== null ? tangentSlope.toFixed(4) : 'Hover graph'}
          </span>
        </div>

        <div>
          <span className="text-[10px] text-slate-500 block uppercase font-bold">Tangent Intercept (b)</span>
          <span className="font-bold text-rose-800 text-sm">
            {tangentIntercept !== null ? tangentIntercept.toFixed(4) : 'Hover graph'}
          </span>
        </div>
      </div>
    </div>
  );
};
