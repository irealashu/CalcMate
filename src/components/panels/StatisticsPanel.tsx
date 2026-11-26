import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import {
  binomialCD,
  binomialPD,
  computeDescriptiveStats,
  computeExponentialRegression,
  computeLinearRegression,
  computeLogarithmicRegression,
  computePowerRegression,
  computeQuadraticRegression,
  confidenceIntervalMean,
  inverseNormalCDF,
  normalCDF,
  normalPDF,
  oneSampleTTest,
  poissonCD,
  poissonPD,
  RegressionResult,
} from '../../utils/statisticsEngine';

interface StatisticsPanelProps {
  onPushHistory: (expr: string, res: string) => void;
}

interface DataRow {
  id: string;
  x: string;
  y: string;
}

type RegType = 'Linear' | 'Quadratic' | 'Logarithmic' | 'Exponential' | 'Power';

const formatNum = (val: number, digits = 6): string => {
  if (!Number.isFinite(val)) return 'N/A';
  if (Math.abs(val) === 0) return '0';
  if (Math.abs(val) < 1e-4 || Math.abs(val) >= 1e7) return val.toExponential(4);
  return Number(val.toFixed(digits)).toString();
};

export const StatisticsPanel: React.FC<StatisticsPanelProps> = ({ onPushHistory }) => {
  const [subTab, setSubTab] = useState<'DATA' | 'STATS' | 'REGRESSION' | 'HYPOTHESIS' | 'PROBABILITY'>('DATA');

  const [dataPoints, setDataPoints] = useState<DataRow[]>([
    { id: '1', x: '1', y: '2.1' },
    { id: '2', x: '2', y: '3.9' },
    { id: '3', x: '3', y: '6.2' },
    { id: '4', x: '4', y: '8.1' },
    { id: '5', x: '5', y: '10.3' },
  ]);

  const [selectedRegType, setSelectedRegType] = useState<RegType>('Linear');

  const loadDataset = (type: 'LINEAR_TREND' | 'PARABOLIC' | 'EXP_GROWTH' | 'RANDOM_SCATTER') => {
    if (type === 'LINEAR_TREND') {
      setDataPoints([
        { id: '1', x: '1', y: '12.2' },
        { id: '2', x: '2', y: '24.5' },
        { id: '3', x: '3', y: '35.1' },
        { id: '4', x: '4', y: '48.0' },
        { id: '5', x: '5', y: '61.3' },
        { id: '6', x: '6', y: '73.0' },
      ]);
      setSelectedRegType('Linear');
    } else if (type === 'PARABOLIC') {
      setDataPoints([
        { id: '1', x: '-3', y: '9.1' },
        { id: '2', x: '-2', y: '4.2' },
        { id: '3', x: '-1', y: '1.1' },
        { id: '4', x: '0', y: '0.2' },
        { id: '5', x: '1', y: '1.0' },
        { id: '6', x: '2', y: '3.9' },
        { id: '7', x: '3', y: '9.3' },
      ]);
      setSelectedRegType('Quadratic');
    } else if (type === 'EXP_GROWTH') {
      setDataPoints([
        { id: '1', x: '1', y: '2.1' },
        { id: '2', x: '2', y: '4.2' },
        { id: '3', x: '3', y: '8.5' },
        { id: '4', x: '4', y: '16.1' },
        { id: '5', x: '5', y: '32.4' },
      ]);
      setSelectedRegType('Exponential');
    } else if (type === 'RANDOM_SCATTER') {
      setDataPoints([
        { id: '1', x: '2', y: '5' },
        { id: '2', x: '4', y: '3' },
        { id: '3', x: '6', y: '8' },
        { id: '4', x: '8', y: '7' },
        { id: '5', x: '10', y: '11' },
        { id: '6', x: '12', y: '9' },
      ]);
      setSelectedRegType('Linear');
    }
    setTTestResult(null);
    setTTestError(null);
  };

  // Probability distribution state (string-backed for smooth decimal/negative entry)
  const [probType, setProbType] = useState<'NORMAL' | 'BINOMIAL' | 'POISSON'>('NORMAL');
  const [normXStr, setNormXStr] = useState('0');
  const [normMeanStr, setNormMeanStr] = useState('0');
  const [normSdStr, setNormSdStr] = useState('1');
  const [normProbStr, setNormProbStr] = useState('0.95');

  const [binomKStr, setBinomKStr] = useState('3');
  const [binomNStr, setBinomNStr] = useState('10');
  const [binomPStr, setBinomPStr] = useState('0.5');

  const [poissXStr, setPoissXStr] = useState('2');
  const [poissLambdaStr, setPoissLambdaStr] = useState('3');

  // Hypothesis Test state
  const [hypoColumn, setHypoColumn] = useState<'X' | 'Y'>('X');
  const [hypoMu0Str, setHypoMu0Str] = useState('5.0');
  const [tTestResult, setTTestResult] = useState<{ tStat: number; df: number; mean: number; pValue: number } | null>(null);
  const [tTestError, setTTestError] = useState<string | null>(null);
  const [confLevel, setConfLevel] = useState(0.95);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [canvasTick, setCanvasTick] = useState(0);

  const handleAddPoint = () => {
    setDataPoints(prev => [
      ...prev,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, x: String(prev.length + 1), y: '0' },
    ]);
  };

  const handleRemovePoint = (id: string) => {
    setDataPoints(prev => prev.filter(p => p.id !== id));
  };

  // Only include rows where both X and Y parse to finite numbers
  const validDataPoints = useMemo(() => {
    const out: { id: string; x: number; y: number }[] = [];
    for (const p of dataPoints) {
      const px = parseFloat(p.x);
      const py = parseFloat(p.y);
      if (Number.isFinite(px) && Number.isFinite(py)) {
        out.push({ id: p.id, x: px, y: py });
      }
    }
    return out;
  }, [dataPoints]);

  const xValues = useMemo(() => validDataPoints.map(p => p.x), [validDataPoints]);
  const yValues = useMemo(() => validDataPoints.map(p => p.y), [validDataPoints]);

  const statsX = useMemo(() => computeDescriptiveStats(xValues), [xValues]);
  const statsY = useMemo(() => computeDescriptiveStats(yValues), [yValues]);

  const hypoSample = hypoColumn === 'X' ? xValues : yValues;

  const confInterval = useMemo(() => {
    if (hypoSample.length < 2) return null;
    try {
      return confidenceIntervalMean(hypoSample, confLevel);
    } catch {
      return null;
    }
  }, [hypoSample, confLevel]);

  const regressionComputation = useMemo(() => {
    const tryFit = (fn: () => RegressionResult): { result: RegressionResult | null; error: string | null } => {
      try {
        return { result: fn(), error: null };
      } catch (e) {
        return { result: null, error: e instanceof Error ? e.message : 'Unable to fit model.' };
      }
    };

    const fits: Record<RegType, { result: RegressionResult | null; error: string | null }> = {
      Linear: tryFit(() => computeLinearRegression(validDataPoints)),
      Quadratic: tryFit(() => computeQuadraticRegression(validDataPoints)),
      Logarithmic: tryFit(() => computeLogarithmicRegression(validDataPoints)),
      Exponential: tryFit(() => computeExponentialRegression(validDataPoints)),
      Power: tryFit(() => computePowerRegression(validDataPoints)),
    };

    return fits;
  }, [validDataPoints]);

  const activeRegEntry = regressionComputation[selectedRegType];
  const activeReg = activeRegEntry.result;
  const activeRegError = activeRegEntry.error;

  // Observe canvas container resize
  useEffect(() => {
    if (subTab !== 'REGRESSION' || !canvasRef.current) return;
    const observer = new ResizeObserver(() => setCanvasTick(t => t + 1));
    observer.observe(canvasRef.current);
    return () => observer.disconnect();
  }, [subTab]);

  // Draw Scatter Plot + Regression Curve on Canvas
  useEffect(() => {
    if (subTab !== 'REGRESSION' || !canvasRef.current || validDataPoints.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssWidth = Math.max(rect.width || 500, 200);
    const cssHeight = Math.max(rect.height || 260, 180);

    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);

    const width = cssWidth;
    const height = cssHeight;
    ctx.clearRect(0, 0, width, height);

    const padLeft = 48;
    const padRight = 20;
    const padTop = 18;
    const padBottom = 32;

    const rawMinX = Math.min(...xValues);
    const rawMaxX = Math.max(...xValues);
    const rawMinY = Math.min(...yValues);
    const rawMaxY = Math.max(...yValues);

    const spanX = rawMaxX - rawMinX || Math.max(Math.abs(rawMaxX) * 0.4, 2);
    const spanY = rawMaxY - rawMinY || Math.max(Math.abs(rawMaxY) * 0.4, 2);

    const minX = rawMinX - spanX * 0.12;
    const maxX = rawMaxX + spanX * 0.12;
    const minY = rawMinY - spanY * 0.15;
    const maxY = rawMaxY + spanY * 0.15;

    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const toCanvasX = (x: number) => padLeft + ((x - minX) / (maxX - minX)) * plotW;
    const toCanvasY = (y: number) => height - padBottom - ((y - minY) / (maxY - minY)) * plotH;

    // Grid lines & tick labels
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#64748b';
    ctx.font = '10px "Fira Code", monospace';

    for (let i = 0; i <= 5; i++) {
      const xVal = minX + (i / 5) * (maxX - minX);
      const yVal = minY + (i / 5) * (maxY - minY);
      const cx = toCanvasX(xVal);
      const cy = toCanvasY(yVal);

      ctx.beginPath();
      ctx.moveTo(cx, padTop);
      ctx.lineTo(cx, height - padBottom);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(padLeft, cy);
      ctx.lineTo(width - padRight, cy);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillText(formatNum(xVal, 2), cx, height - padBottom + 15);
      ctx.textAlign = 'right';
      ctx.fillText(formatNum(yVal, 2), padLeft - 6, cy + 3);
    }

    // Plot frame axes
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(padLeft, padTop);
    ctx.lineTo(padLeft, height - padBottom);
    ctx.lineTo(width - padRight, height - padBottom);
    ctx.stroke();

    // Zero axes inside viewport if visible
    if (minX < 0 && maxX > 0) {
      const zeroX = toCanvasX(0);
      ctx.strokeStyle = '#cbd5e1';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(zeroX, padTop);
      ctx.lineTo(zeroX, height - padBottom);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (minY < 0 && maxY > 0) {
      const zeroY = toCanvasY(0);
      ctx.strokeStyle = '#cbd5e1';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(padLeft, zeroY);
      ctx.lineTo(width - padRight, zeroY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Clip region for curve
    ctx.save();
    ctx.beginPath();
    ctx.rect(padLeft, padTop, plotW, plotH);
    ctx.clip();

    if (activeReg) {
      ctx.beginPath();
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.25;

      const steps = 200;
      let penDown = false;
      for (let i = 0; i <= steps; i++) {
        const x = minX + (i / steps) * (maxX - minX);
        const y = activeReg.predictY(x);
        if (!Number.isFinite(y) || Math.abs(y) > Math.max(Math.abs(maxY), Math.abs(minY), 1) * 1e4) {
          penDown = false;
          continue;
        }
        const cx = toCanvasX(x);
        const cy = toCanvasY(y);
        if (!penDown) {
          ctx.moveTo(cx, cy);
          penDown = true;
        } else {
          ctx.lineTo(cx, cy);
        }
      }
      ctx.stroke();
    }
    ctx.restore();

    // Draw Data Points
    validDataPoints.forEach(p => {
      const cx = toCanvasX(p.x);
      const cy = toCanvasY(p.y);

      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, 2 * Math.PI);
      ctx.fillStyle = '#d97706';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    ctx.restore();
  }, [subTab, validDataPoints, xValues, yValues, activeReg, canvasTick]);

  const handleRunTTest = () => {
    setTTestError(null);
    const mu0 = parseFloat(hypoMu0Str);
    if (!Number.isFinite(mu0)) {
      setTTestResult(null);
      setTTestError('Enter a valid numeric null mean μ₀.');
      return;
    }
    try {
      const res = oneSampleTTest(hypoSample, mu0);
      setTTestResult(res);
      onPushHistory(
        `t-Test ${hypoColumn} (μ₀=${mu0})`,
        `t=${res.tStat.toFixed(4)}, p=${res.pValue < 0.0001 ? '<0.0001' : res.pValue.toFixed(4)}`
      );
    } catch (e) {
      setTTestResult(null);
      setTTestError(e instanceof Error ? e.message : 'Unable to compute t-Test.');
    }
  };

  // Parsed probability values with validation
  const normX = parseFloat(normXStr);
  const normMean = parseFloat(normMeanStr);
  const normSd = parseFloat(normSdStr);
  const normProb = parseFloat(normProbStr);
  const normValid = Number.isFinite(normX) && Number.isFinite(normMean) && Number.isFinite(normSd) && normSd > 0;
  const invNormValid = normValid && Number.isFinite(normProb) && normProb > 0 && normProb < 1;

  const binomK = Number(binomKStr);
  const binomN = Number(binomNStr);
  const binomP = parseFloat(binomPStr);
  const binomValid =
    binomKStr.trim() !== '' &&
    binomNStr.trim() !== '' &&
    Number.isInteger(binomK) &&
    Number.isInteger(binomN) &&
    binomN >= 0 &&
    binomK >= 0 &&
    binomK <= binomN &&
    Number.isFinite(binomP) &&
    binomP >= 0 &&
    binomP <= 1;

  const poissX = Number(poissXStr);
  const poissLambda = parseFloat(poissLambdaStr);
  const poissValid =
    poissXStr.trim() !== '' &&
    Number.isInteger(poissX) &&
    poissX >= 0 &&
    Number.isFinite(poissLambda) &&
    poissLambda >= 0;

  return (
    <div className="w-full space-y-3 bg-transparent text-slate-900">
      {/* Sub tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 pb-2 text-xs font-semibold overflow-x-auto scrollbar-none">
        {(
          [
            { id: 'DATA', label: `Data Table (${dataPoints.length})` },
            { id: 'STATS', label: 'Descriptive Metrics' },
            { id: 'REGRESSION', label: 'Scatter Plot & Regression' },
            { id: 'HYPOTHESIS', label: 'Hypothesis Tests & C.I.' },
            { id: 'PROBABILITY', label: 'Distributions' },
          ] as const
        ).map(tab => (
          <button
            key={tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
              subTab === tab.id ? 'bg-cyan-600 text-white font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Data Table */}
      {subTab === 'DATA' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-white p-2.5 rounded-xl border border-slate-200 text-[11px]">
            <span className="text-slate-500 font-bold uppercase mr-1">Sample Datasets:</span>
            <button
              onClick={() => loadDataset('LINEAR_TREND')}
              className="px-2 py-1 bg-slate-100 hover:bg-cyan-50 border border-slate-200 rounded font-semibold text-slate-700 hover:text-cyan-800 transition"
            >
              Linear Trend (y = 12x + b)
            </button>
            <button
              onClick={() => loadDataset('PARABOLIC')}
              className="px-2 py-1 bg-slate-100 hover:bg-cyan-50 border border-slate-200 rounded font-semibold text-slate-700 hover:text-cyan-800 transition"
            >
              Parabolic Curve (y = x²)
            </button>
            <button
              onClick={() => loadDataset('EXP_GROWTH')}
              className="px-2 py-1 bg-slate-100 hover:bg-cyan-50 border border-slate-200 rounded font-semibold text-slate-700 hover:text-cyan-800 transition"
            >
              Exponential Growth (2ˣ)
            </button>
            <button
              onClick={() => loadDataset('RANDOM_SCATTER')}
              className="px-2 py-1 bg-slate-100 hover:bg-cyan-50 border border-slate-200 rounded font-semibold text-slate-700 hover:text-cyan-800 transition"
            >
              Random Scatter
            </button>
          </div>

          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800">Statistical Data Entry</h3>
            <button
              onClick={handleAddPoint}
              className="px-3 py-1 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Row</span>
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto p-2 bg-white rounded-xl border border-slate-200">
            {dataPoints.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                No rows in dataset. Click <strong className="text-slate-600">Add Row</strong> or load a sample dataset above.
              </div>
            ) : (
              <table className="w-full text-left font-mono text-xs text-slate-800">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="p-1.5 w-12 text-center">#</th>
                    <th className="p-1.5">X Value</th>
                    <th className="p-1.5">Y Value</th>
                    <th className="p-1.5 w-12 text-center">Del</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dataPoints.map((pt, idx) => (
                    <tr key={pt.id}>
                      <td className="p-1.5 text-center text-slate-400 font-bold">{idx + 1}</td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={pt.x}
                          onChange={e => {
                            const raw = e.target.value;
                            setDataPoints(prev => prev.map(p => (p.id === pt.id ? { ...p, x: raw } : p)));
                          }}
                          className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                        />
                      </td>
                      <td className="p-1.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={pt.y}
                          onChange={e => {
                            const raw = e.target.value;
                            setDataPoints(prev => prev.map(p => (p.id === pt.id ? { ...p, y: raw } : p)));
                          }}
                          className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-amber-900 font-bold outline-hidden focus:border-amber-600"
                        />
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          onClick={() => handleRemovePoint(pt.id)}
                          className="p-1 text-rose-600 hover:text-rose-700 rounded hover:bg-rose-50 transition"
                          title="Remove row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Comprehensive Descriptive Metrics */}
      {subTab === 'STATS' && (
        <div className="space-y-3">
          {validDataPoints.length === 0 ? (
            <div className="p-6 bg-white rounded-xl border border-slate-200 text-center text-xs text-slate-500">
              Add at least one valid (X, Y) data row in the Data Table to compute descriptive statistics.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs tabular-nums">
              {/* X Summary */}
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1.5">
                <div className="font-bold text-cyan-700 text-sm mb-2 pb-1 border-b border-slate-200">X Variable Metrics</div>
                <div className="flex justify-between"><span>Sample Size (n):</span><span className="font-bold text-slate-900">{statsX.n}</span></div>
                <div className="flex justify-between"><span>Mean (x̄):</span><span className="font-bold text-cyan-800">{formatNum(statsX.mean)}</span></div>
                <div className="flex justify-between"><span>Median:</span><span>{formatNum(statsX.median, 4)}</span></div>
                <div className="flex justify-between"><span>Geometric Mean:</span><span>{statsX.geometricMean !== null ? formatNum(statsX.geometricMean) : 'N/A'}</span></div>
                <div className="flex justify-between"><span>Harmonic Mean:</span><span>{statsX.harmonicMean !== null ? formatNum(statsX.harmonicMean) : 'N/A'}</span></div>
                <div className="flex justify-between"><span>Sample Variance (s²):</span><span>{formatNum(statsX.sampleVariance)}</span></div>
                <div className="flex justify-between"><span>Sample Std Dev (sₓ):</span><span className="text-amber-800 font-bold">{formatNum(statsX.sampleStdDev)}</span></div>
                <div className="flex justify-between"><span>Std Error Mean (SE):</span><span>{formatNum(statsX.stdErrMean)}</span></div>
                <div className="flex justify-between"><span>Coeff of Variation (CV%):</span><span>{statsX.coeffVariation.toFixed(2)}%</span></div>
                <div className="flex justify-between"><span>Skewness:</span><span>{statsX.skewness.toFixed(4)}</span></div>
                <div className="flex justify-between"><span>Excess Kurtosis:</span><span>{statsX.kurtosis.toFixed(4)}</span></div>
                <div className="flex justify-between"><span>Min / Max (Range):</span><span>{formatNum(statsX.min, 4)} / {formatNum(statsX.max, 4)} ({formatNum(statsX.range, 4)})</span></div>
                <div className="flex justify-between"><span>IQR (Q₃ − Q₁):</span><span>{formatNum(statsX.iqr, 4)}</span></div>
              </div>

              {/* Y Summary */}
              <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-1.5">
                <div className="font-bold text-amber-700 text-sm mb-2 pb-1 border-b border-slate-200">Y Variable Metrics</div>
                <div className="flex justify-between"><span>Sample Size (n):</span><span className="font-bold text-slate-900">{statsY.n}</span></div>
                <div className="flex justify-between"><span>Mean (ȳ):</span><span className="font-bold text-amber-800">{formatNum(statsY.mean)}</span></div>
                <div className="flex justify-between"><span>Median:</span><span>{formatNum(statsY.median, 4)}</span></div>
                <div className="flex justify-between"><span>Geometric Mean:</span><span>{statsY.geometricMean !== null ? formatNum(statsY.geometricMean) : 'N/A'}</span></div>
                <div className="flex justify-between"><span>Harmonic Mean:</span><span>{statsY.harmonicMean !== null ? formatNum(statsY.harmonicMean) : 'N/A'}</span></div>
                <div className="flex justify-between"><span>Sample Variance (s²):</span><span>{formatNum(statsY.sampleVariance)}</span></div>
                <div className="flex justify-between"><span>Sample Std Dev (sᵧ):</span><span className="text-amber-800 font-bold">{formatNum(statsY.sampleStdDev)}</span></div>
                <div className="flex justify-between"><span>Std Error Mean (SE):</span><span>{formatNum(statsY.stdErrMean)}</span></div>
                <div className="flex justify-between"><span>Coeff of Variation (CV%):</span><span>{statsY.coeffVariation.toFixed(2)}%</span></div>
                <div className="flex justify-between"><span>Skewness:</span><span>{statsY.skewness.toFixed(4)}</span></div>
                <div className="flex justify-between"><span>Excess Kurtosis:</span><span>{statsY.kurtosis.toFixed(4)}</span></div>
                <div className="flex justify-between"><span>Min / Max (Range):</span><span>{formatNum(statsY.min, 4)} / {formatNum(statsY.max, 4)} ({formatNum(statsY.range, 4)})</span></div>
                <div className="flex justify-between"><span>IQR (Q₃ − Q₁):</span><span>{formatNum(statsY.iqr, 4)}</span></div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Regressions & Scatter Plot Canvas */}
      {subTab === 'REGRESSION' && (
        <div className="space-y-3 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-sans font-bold text-slate-800">Scatter Plot &amp; Regression Curve</h3>
            <div className="flex flex-wrap rounded-lg border border-slate-300 bg-slate-200 text-xs p-0.5 gap-0.5">
              {(['Linear', 'Quadratic', 'Logarithmic', 'Exponential', 'Power'] as const).map(type => (
                <button
                  key={type}
                  onClick={() => setSelectedRegType(type)}
                  className={`px-2 py-1 rounded-md font-bold transition ${
                    selectedRegType === type ? 'bg-cyan-600 text-white' : 'text-slate-700 hover:bg-slate-300/60'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {validDataPoints.length === 0 ? (
            <div className="p-6 bg-white rounded-xl border border-slate-200 text-center text-xs font-sans text-slate-500">
              Add at least 2 valid data rows in the Data Table to plot and fit regression curves.
            </div>
          ) : (
            <div className="p-3 bg-white rounded-xl border border-slate-200 flex flex-col items-center space-y-3">
              <canvas
                ref={canvasRef}
                className="w-full max-w-2xl h-64 border border-slate-200 rounded-lg bg-slate-50"
              />

              {activeRegError && (
                <div className="w-full flex items-center gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 font-sans text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                  <span>{activeRegError}</span>
                </div>
              )}

              {activeReg && (
                <div className="w-full space-y-2 tabular-nums">
                  <div className="p-2.5 bg-cyan-50 border border-cyan-200 rounded-lg text-center font-bold text-cyan-950 text-sm">
                    {activeReg.equation}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-0.5">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">
                        {selectedRegType === 'Linear' ? 'Slope (m)' : 'Param b'}
                      </span>
                      <span className="font-bold text-cyan-800 text-sm">
                        {activeReg.slope !== undefined ? activeReg.slope.toFixed(6) : 'N/A'}
                      </span>
                    </div>

                    <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-0.5">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">
                        {selectedRegType === 'Linear' ? 'Intercept (b)' : 'Param a'}
                      </span>
                      <span className="font-bold text-cyan-800 text-sm">
                        {activeReg.intercept !== undefined ? activeReg.intercept.toFixed(6) : 'N/A'}
                      </span>
                    </div>

                    <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-0.5">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">Correlation (r)</span>
                      <span className="font-bold text-amber-800 text-sm">
                        {activeReg.r !== undefined ? activeReg.r.toFixed(6) : 'N/A'}
                      </span>
                    </div>

                    <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg space-y-0.5">
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">R² Goodness of Fit</span>
                      <span className="font-bold text-emerald-800 text-sm">
                        {activeReg.r2.toFixed(6)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Hypothesis Testing & Confidence Intervals */}
      {subTab === 'HYPOTHESIS' && (
        <div className="space-y-3 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-sans font-bold text-slate-800">Hypothesis Testing &amp; Confidence Intervals</h3>
            <div className="flex items-center gap-1 bg-slate-200 p-0.5 rounded-lg border border-slate-300 text-xs">
              {(['X', 'Y'] as const).map(col => (
                <button
                  key={col}
                  onClick={() => {
                    setHypoColumn(col);
                    setTTestResult(null);
                    setTTestError(null);
                  }}
                  className={`px-2.5 py-0.5 rounded-md font-bold transition ${
                    hypoColumn === col ? 'bg-cyan-600 text-white' : 'text-slate-700 hover:bg-slate-300/60'
                  }`}
                >
                  {col} Column
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 tabular-nums">
            {/* One Sample t-Test */}
            <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2.5">
              <div className="font-sans font-bold text-cyan-700 text-sm">One-Sample t-Test ({hypoColumn} Data)</div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-slate-500 font-sans">Null μ₀:</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={hypoMu0Str}
                  onChange={e => setHypoMu0Str(e.target.value)}
                  className="w-28 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                />
                <button
                  onClick={handleRunTTest}
                  className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-sans font-bold shadow-2xs transition"
                >
                  Run Test
                </button>
              </div>

              {tTestError && (
                <div className="flex items-center gap-1.5 p-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-sans text-xs">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{tTestError}</span>
                </div>
              )}

              {tTestResult && (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1 text-slate-900">
                  <div>Sample Mean: <span className="font-bold">{tTestResult.mean.toFixed(6)}</span></div>
                  <div>t-Statistic: <span className="font-bold text-cyan-800">{tTestResult.tStat.toFixed(6)}</span></div>
                  <div>
                    df: <span className="font-bold">{tTestResult.df}</span> | Two-tailed p-Value:{' '}
                    <span className="font-bold text-amber-800">
                      {tTestResult.pValue < 1e-6 ? tTestResult.pValue.toExponential(3) : tTestResult.pValue.toFixed(6)}
                    </span>
                  </div>
                  <div className="text-[11px] font-sans text-slate-600 pt-0.5">
                    {tTestResult.pValue < 0.05
                      ? 'Statistically significant at α = 0.05 (Reject H₀)'
                      : 'Not statistically significant at α = 0.05 (Fail to reject H₀)'}
                  </div>
                </div>
              )}
            </div>

            {/* Confidence Interval */}
            <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2.5">
              <div className="font-sans font-bold text-amber-700 text-sm">Confidence Interval for Mean μ ({hypoColumn} Data)</div>
              <div className="flex items-center gap-2">
                <label className="text-slate-500 font-sans">Confidence Level:</label>
                <select
                  value={confLevel}
                  onChange={e => setConfLevel(parseFloat(e.target.value))}
                  className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                >
                  <option value={0.90}>90% C.I.</option>
                  <option value={0.95}>95% C.I.</option>
                  <option value={0.99}>99% C.I.</option>
                </select>
              </div>

              {confInterval ? (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1 text-slate-900">
                  <div>
                    Interval:{' '}
                    <span className="font-bold text-amber-800">
                      [{confInterval.lower.toFixed(4)}, {confInterval.upper.toFixed(4)}]
                    </span>
                  </div>
                  <div>Margin of Error (E): ±{confInterval.marginOfError.toFixed(4)}</div>
                  <div className="text-[11px] text-slate-500">
                    df = {hypoSample.length - 1} | t* = {confInterval.tCritical.toFixed(4)}
                  </div>
                </div>
              ) : (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-500 font-sans text-xs">
                  Requires at least 2 valid observations in column {hypoColumn}.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Probability Distributions */}
      {subTab === 'PROBABILITY' && (
        <div className="space-y-3 font-mono text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-sans font-bold text-slate-800">Probability Distributions</h3>
            <div className="flex bg-slate-200 p-0.5 rounded-lg border border-slate-300 text-xs">
              {(['NORMAL', 'BINOMIAL', 'POISSON'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setProbType(p)}
                  className={`px-2.5 py-0.5 rounded-md font-bold transition ${
                    probType === p ? 'bg-cyan-600 text-white' : 'text-slate-600 hover:bg-slate-300/60'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {probType === 'NORMAL' && (
            <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-3 tabular-nums">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="text-slate-500 font-sans block text-[11px] mb-0.5">Value (x)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={normXStr}
                    onChange={e => setNormXStr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                  />
                </div>
                <div>
                  <label className="text-slate-500 font-sans block text-[11px] mb-0.5">Mean (μ)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={normMeanStr}
                    onChange={e => setNormMeanStr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                  />
                </div>
                <div>
                  <label className="text-slate-500 font-sans block text-[11px] mb-0.5">Std Dev (σ &gt; 0)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={normSdStr}
                    onChange={e => setNormSdStr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                  />
                </div>
                <div>
                  <label className="text-slate-500 font-sans block text-[11px] mb-0.5">InvNorm Prob (p)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={normProbStr}
                    onChange={e => setNormProbStr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-amber-900 font-bold outline-hidden focus:border-amber-600"
                  />
                </div>
              </div>

              {!normValid ? (
                <div className="flex items-center gap-1.5 p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-sans text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Standard deviation σ must be strictly greater than 0, and x, μ must be finite numbers.</span>
                </div>
              ) : (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1 text-slate-800">
                  <div>PDF f(x): <span className="font-bold text-cyan-800">{normalPDF(normX, normMean, normSd).toFixed(6)}</span></div>
                  <div>CDF P(X ≤ x): <span className="font-bold text-cyan-800">{normalCDF(normX, normMean, normSd).toFixed(6)}</span></div>
                  <div>
                    InvNormal(p = {normProbStr}):{' '}
                    {invNormValid ? (
                      <span className="font-bold text-amber-800">{inverseNormalCDF(normProb, normMean, normSd).toFixed(6)}</span>
                    ) : (
                      <span className="text-rose-600 font-sans">Enter 0 &lt; p &lt; 1</span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {probType === 'BINOMIAL' && (
            <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-3 tabular-nums">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-slate-500 font-sans block text-[11px] mb-0.5">k (Successes)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={binomKStr}
                    onChange={e => setBinomKStr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                  />
                </div>
                <div>
                  <label className="text-slate-500 font-sans block text-[11px] mb-0.5">n (Trials)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={binomNStr}
                    onChange={e => setBinomNStr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                  />
                </div>
                <div>
                  <label className="text-slate-500 font-sans block text-[11px] mb-0.5">p (0 ≤ p ≤ 1)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={binomPStr}
                    onChange={e => setBinomPStr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                  />
                </div>
              </div>

              {!binomValid ? (
                <div className="flex items-center gap-1.5 p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-sans text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Requires integers 0 ≤ k ≤ n and probability 0 ≤ p ≤ 1.</span>
                </div>
              ) : (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1 text-slate-800">
                  <div>PMF P(X = k): <span className="font-bold text-cyan-800">{binomialPD(binomK, binomN, binomP).toFixed(6)}</span></div>
                  <div>CDF P(X ≤ k): <span className="font-bold text-cyan-800">{binomialCD(binomK, binomN, binomP).toFixed(6)}</span></div>
                </div>
              )}
            </div>
          )}

          {probType === 'POISSON' && (
            <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-3 tabular-nums">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-slate-500 font-sans block text-[11px] mb-0.5">x (Events, integer ≥ 0)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={poissXStr}
                    onChange={e => setPoissXStr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                  />
                </div>
                <div>
                  <label className="text-slate-500 font-sans block text-[11px] mb-0.5">Mean Rate (λ ≥ 0)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={poissLambdaStr}
                    onChange={e => setPoissLambdaStr(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
                  />
                </div>
              </div>

              {!poissValid ? (
                <div className="flex items-center gap-1.5 p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 font-sans text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Requires non-negative integer x ≥ 0 and rate λ ≥ 0.</span>
                </div>
              ) : (
                <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1 text-slate-800">
                  <div>PMF P(X = x): <span className="font-bold text-cyan-800">{poissonPD(poissX, poissLambda).toFixed(6)}</span></div>
                  <div>CDF P(X ≤ x): <span className="font-bold text-cyan-800">{poissonCD(poissX, poissLambda).toFixed(6)}</span></div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
