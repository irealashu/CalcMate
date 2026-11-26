import React, { useState } from 'react';
import { AngleUnit, MemoryRegisters } from '../../types/calculator';
import {
  LimitResult,
  NewtonStep,
  numericalDerivative,
  numericalSecondDerivative,
  numericalIntegral,
  numericalLimit,
  numericalProduct,
  numericalSummation,
  parseNumericOrInfinity,
  solveNewtonRaphson,
} from '../../utils/calculusEngine';
import { AlertCircle, Info } from 'lucide-react';

interface CalculusPanelProps {
  angleUnit: AngleUnit;
  registers: MemoryRegisters;
  onPushHistory: (expr: string, res: string) => void;
}

function formatCalcNum(val: number, digits = 8): string {
  if (isNaN(val)) return 'Undefined';
  if (val === Infinity) return '+∞';
  if (val === -Infinity) return '−∞';
  if (Math.abs(val) < 1e-12) return '0';
  if (Math.abs(val) >= 1e9 || Math.abs(val) < 1e-6) {
    return val.toExponential(6);
  }
  return Number(val.toFixed(digits)).toString();
}

export const CalculusPanel: React.FC<CalculusPanelProps> = ({
  angleUnit,
  registers,
  onPushHistory,
}) => {
  const [subTab, setSubTab] = useState<'DERIVATIVE' | 'INTEGRAL' | 'LIMIT' | 'SUM_PROD' | 'SOLVER'>('DERIVATIVE');

  // Derivative state
  const [derivExpr, setDerivExpr] = useState('x^3 - 2*x + 5');
  const [derivPoint, setDerivPoint] = useState('2');
  const [derivOrder, setDerivOrder] = useState<'1ST' | '2ND'>('1ST');
  const [derivResult, setDerivResult] = useState<string | null>(null);
  const [derivError, setDerivError] = useState<string | null>(null);

  // Integral state
  const [integExpr, setIntegExpr] = useState('sin(x)');
  const [integA, setIntegA] = useState('0');
  const [integB, setIntegB] = useState('pi');
  const [integResult, setIntegResult] = useState<string | null>(null);
  const [integError, setIntegError] = useState<string | null>(null);

  // Limit state
  const [limitExpr, setLimitExpr] = useState('sin(x)/x');
  const [limitPoint, setLimitPoint] = useState('0');
  const [limitResult, setLimitResult] = useState<LimitResult | null>(null);
  const [limitError, setLimitError] = useState<string | null>(null);

  // Sum & Prod state
  const [seqExpr, setSeqExpr] = useState('x^2');
  const [seqA, setSeqA] = useState('1');
  const [seqB, setSeqB] = useState('10');
  const [seqMode, setSeqMode] = useState<'SUM' | 'PROD'>('SUM');
  const [seqResult, setSeqResult] = useState<string | null>(null);
  const [seqError, setSeqError] = useState<string | null>(null);

  // Solver state
  const [solveLHS, setSolveLHS] = useState('x^3 - x - 2');
  const [solveRHS, setSolveRHS] = useState('0');
  const [solveX0, setSolveX0] = useState('1.5');
  const [solveResult, setSolveResult] = useState<{
    root: number;
    iterations: number;
    converged: boolean;
    steps: NewtonStep[];
  } | null>(null);
  const [solveError, setSolveError] = useState<string | null>(null);

  const handleComputeDeriv = () => {
    setDerivError(null);
    try {
      const a = parseNumericOrInfinity(derivPoint);
      const val =
        derivOrder === '1ST'
          ? numericalDerivative(derivExpr, a, angleUnit, registers)
          : numericalSecondDerivative(derivExpr, a, angleUnit, registers);
      const resStr = formatCalcNum(val, 8);
      setDerivResult(resStr);
      onPushHistory(
        `${derivOrder === '1ST' ? 'd/dx' : 'd²/dx²'} (${derivExpr}) |_{x=${derivPoint}}`,
        resStr
      );
    } catch (err: any) {
      setDerivResult(null);
      setDerivError(err?.message || 'Unable to evaluate derivative.');
    }
  };

  const handleComputeInteg = () => {
    setIntegError(null);
    try {
      const a = parseNumericOrInfinity(integA);
      const b = parseNumericOrInfinity(integB);
      const val = numericalIntegral(integExpr, a, b, angleUnit, registers);
      const resStr = formatCalcNum(val, 8);
      setIntegResult(resStr);
      onPushHistory(`∫_(${integA})^(${integB}) (${integExpr}) dx`, resStr);
    } catch (err: any) {
      setIntegResult(null);
      setIntegError(err?.message || 'Unable to evaluate integral.');
    }
  };

  const handleComputeLimit = () => {
    setLimitError(null);
    try {
      const a = parseNumericOrInfinity(limitPoint);
      const res = numericalLimit(limitExpr, a, angleUnit, registers);
      setLimitResult(res);
      onPushHistory(
        `lim_{x→${limitPoint}} (${limitExpr})`,
        res.exists && res.limit !== null ? formatCalcNum(res.limit, 6) : res.statusText || 'DNE'
      );
    } catch (err: any) {
      setLimitResult(null);
      setLimitError(err?.message || 'Unable to evaluate limit.');
    }
  };

  const handleComputeSeq = () => {
    setSeqError(null);
    try {
      const a = parseNumericOrInfinity(seqA);
      const b = parseNumericOrInfinity(seqB);
      const val =
        seqMode === 'SUM'
          ? numericalSummation(seqExpr, a, b, angleUnit, registers)
          : numericalProduct(seqExpr, a, b, angleUnit, registers);
      const resStr = formatCalcNum(val, 8);
      setSeqResult(resStr);
      onPushHistory(`${seqMode === 'SUM' ? '∑' : '∏'}_(${Math.ceil(a)})^(${Math.floor(b)}) (${seqExpr})`, resStr);
    } catch (err: any) {
      setSeqResult(null);
      setSeqError(err?.message || 'Unable to evaluate sequence.');
    }
  };

  const handleSolve = () => {
    setSolveError(null);
    try {
      const x0 = parseNumericOrInfinity(solveX0);
      const res = solveNewtonRaphson(solveLHS, solveRHS, x0, angleUnit, registers);
      setSolveResult(res);
      onPushHistory(`Newton SOLVE (${solveLHS} = ${solveRHS})`, formatCalcNum(res.root, 8));
    } catch (err: any) {
      setSolveResult(null);
      setSolveError(err?.message || 'Unable to run Newton-Raphson solver.');
    }
  };

  const tabBtnActive = 'bg-cyan-600 text-white font-bold shadow-xs';
  const tabBtnInactive = 'text-slate-600 hover:text-slate-900 hover:bg-slate-200';
  const inputClass =
    'w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900 outline-hidden focus:border-cyan-600';

  return (
    <div className="w-full space-y-3 bg-transparent text-slate-900">
      {/* Sub-Tabs & Angle Mode Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="flex flex-wrap items-center gap-1 text-xs font-semibold">
          <button onClick={() => setSubTab('DERIVATIVE')} className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${subTab === 'DERIVATIVE' ? tabBtnActive : tabBtnInactive}`}>Derivative</button>
          <button onClick={() => setSubTab('INTEGRAL')} className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${subTab === 'INTEGRAL' ? tabBtnActive : tabBtnInactive}`}>Integral</button>
          <button onClick={() => setSubTab('LIMIT')} className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${subTab === 'LIMIT' ? tabBtnActive : tabBtnInactive}`}>Limits</button>
          <button onClick={() => setSubTab('SUM_PROD')} className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${subTab === 'SUM_PROD' ? tabBtnActive : tabBtnInactive}`}>Sum &amp; Prod</button>
          <button onClick={() => setSubTab('SOLVER')} className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${subTab === 'SOLVER' ? tabBtnActive : tabBtnInactive}`}>Newton Solver</button>
        </div>

        <span className="text-[11px] font-mono text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded-md font-bold whitespace-nowrap">
          Trig Mode: {angleUnit}
        </span>
      </div>

      {/* Input Syntax Tip */}
      <div className="flex items-center gap-2 px-3 py-2 bg-cyan-50/80 border border-cyan-200 rounded-xl text-[11px] text-cyan-900">
        <Info className="w-3.5 h-3.5 text-cyan-700 shrink-0" />
        <span>
          Bounds support <strong className="font-mono">pi</strong>, <strong className="font-mono">e</strong>, expressions like <strong className="font-mono">pi/2</strong>, and <strong className="font-mono">inf</strong> / <strong className="font-mono">-inf</strong> / <strong className="font-mono">∞</strong> (for Integrals &amp; Limits).
        </span>
      </div>

      {/* Derivative Tab */}
      {subTab === 'DERIVATIVE' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-white border border-slate-200 text-[11px]">
            <span className="text-slate-500 font-bold uppercase mr-1">Presets:</span>
            <button onClick={() => { setDerivExpr('x^3 - 2*x + 5'); setDerivPoint('2'); setDerivOrder('1ST'); setDerivError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">d/dx(x³ − 2x + 5) @ 2</button>
            <button onClick={() => { setDerivExpr('sin(x)'); setDerivPoint('0'); setDerivOrder('1ST'); setDerivError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">d/dx(sin x) @ 0</button>
            <button onClick={() => { setDerivExpr('exp(-x^2)'); setDerivPoint('1'); setDerivOrder('2ND'); setDerivError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">d²/dx²(e⁻ˣ²) @ 1</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Function f(x)</label>
              <input type="text" value={derivExpr} onChange={e => setDerivExpr(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Evaluation Point (x = a)</label>
              <input type="text" value={derivPoint} onChange={e => setDerivPoint(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-bold">Order:</span>
              <button
                onClick={() => setDerivOrder('1ST')}
                className={`px-3 py-1.5 rounded-lg font-bold text-xs transition ${derivOrder === '1ST' ? 'bg-cyan-600 text-white shadow-xs' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}
              >
                1st (d/dx)
              </button>
              <button
                onClick={() => setDerivOrder('2ND')}
                className={`px-3 py-1.5 rounded-lg font-bold text-xs transition ${derivOrder === '2ND' ? 'bg-cyan-600 text-white shadow-xs' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}
              >
                2nd (d²/dx²)
              </button>
            </div>

            <button
              onClick={handleComputeDeriv}
              className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs"
            >
              Compute Derivative
            </button>
          </div>

          {derivError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2 font-sans text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{derivError}</span>
            </div>
          )}

          {derivResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="text-[10px] font-bold uppercase text-cyan-700">5-Point Stencil Numerical Result:</div>
              <div className="text-lg font-black">{derivOrder === '1ST' ? 'f′(a)' : 'f″(a)'} = {derivResult}</div>
            </div>
          )}
        </div>
      )}

      {/* Integral Tab */}
      {subTab === 'INTEGRAL' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-white border border-slate-200 text-[11px]">
            <span className="text-slate-500 font-bold uppercase mr-1">Presets:</span>
            <button onClick={() => { setIntegExpr('sin(x)'); setIntegA('0'); setIntegB('pi'); setIntegError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">∫ sin(x) dx [0, π]</button>
            <button onClick={() => { setIntegExpr('exp(-x)'); setIntegA('0'); setIntegB('inf'); setIntegError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">∫ e⁻ˣ dx [0, ∞]</button>
            <button onClick={() => { setIntegExpr('1/(1+x^2)'); setIntegA('-inf'); setIntegB('inf'); setIntegError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">∫ 1/(1+x²) dx [−∞, ∞]</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-3">
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Integrand f(x)</label>
              <input type="text" value={integExpr} onChange={e => setIntegExpr(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Lower Limit (a)</label>
              <input type="text" value={integA} onChange={e => setIntegA(e.target.value)} className={inputClass} placeholder="0 or -inf" />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Upper Limit (b)</label>
              <input type="text" value={integB} onChange={e => setIntegB(e.target.value)} className={inputClass} placeholder="pi or inf" />
            </div>
            <div className="flex items-end">
              <button
                onClick={handleComputeInteg}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs"
              >
                Evaluate Integral
              </button>
            </div>
          </div>

          {integError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2 font-sans text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{integError}</span>
            </div>
          )}

          {integResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="text-[10px] font-bold uppercase text-cyan-700">Composite Simpson Quadrature:</div>
              <div className="text-lg font-black">∫ f(x) dx = {integResult}</div>
            </div>
          )}
        </div>
      )}

      {/* Limit Tab */}
      {subTab === 'LIMIT' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-white border border-slate-200 text-[11px]">
            <span className="text-slate-500 font-bold uppercase mr-1">Presets:</span>
            <button onClick={() => { setLimitExpr('sin(x)/x'); setLimitPoint('0'); setLimitError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">lim x→0 sin(x)/x</button>
            <button onClick={() => { setLimitExpr('(1 + 1/x)^x'); setLimitPoint('inf'); setLimitError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">lim x→∞ (1 + 1/x)ˣ</button>
            <button onClick={() => { setLimitExpr('1/x'); setLimitPoint('0'); setLimitError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">lim x→0 1/x</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Expression f(x)</label>
              <input type="text" value={limitExpr} onChange={e => setLimitExpr(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Approaching Point (x → a)</label>
              <input type="text" value={limitPoint} onChange={e => setLimitPoint(e.target.value)} className={inputClass} placeholder="0, inf, -inf" />
            </div>
          </div>

          <button
            onClick={handleComputeLimit}
            className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs"
          >
            Compute Limit
          </button>

          {limitError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2 font-sans text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{limitError}</span>
            </div>
          )}

          {limitResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-3 font-mono tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-cyan-700">Limit Analysis:</span>
                <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${limitResult.exists ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                  {limitResult.statusText || (limitResult.exists ? 'Limit Exists' : 'Does Not Exist')}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2 bg-white rounded-lg border border-cyan-200">
                  <span className="text-[10px] text-slate-500 block font-bold">Left (x → a⁻)</span>
                  <span className="font-bold text-slate-900">{formatCalcNum(limitResult.leftLimit, 6)}</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-cyan-200">
                  <span className="text-[10px] text-slate-500 block font-bold">Right (x → a⁺)</span>
                  <span className="font-bold text-slate-900">{formatCalcNum(limitResult.rightLimit, 6)}</span>
                </div>
                <div className="p-2 bg-white rounded-lg border border-cyan-200">
                  <span className="text-[10px] text-slate-500 block font-bold">Limit</span>
                  <span className="font-black text-cyan-900">
                    {limitResult.limit !== null ? formatCalcNum(limitResult.limit, 6) : 'DNE'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Sum & Product Tab */}
      {subTab === 'SUM_PROD' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-white border border-slate-200 text-[11px]">
            <span className="text-slate-500 font-bold uppercase mr-1">Presets:</span>
            <button onClick={() => { setSeqExpr('x^2'); setSeqA('1'); setSeqB('10'); setSeqMode('SUM'); setSeqError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">∑ x² [1, 10]</button>
            <button onClick={() => { setSeqExpr('1/2^x'); setSeqA('1'); setSeqB('20'); setSeqMode('SUM'); setSeqError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">∑ 1/2ˣ [1, 20]</button>
            <button onClick={() => { setSeqExpr('x'); setSeqA('1'); setSeqB('5'); setSeqMode('PROD'); setSeqError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">∏ x [1, 5] (5!)</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="md:col-span-2">
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Sequence Expression f(x)</label>
              <input type="text" value={seqExpr} onChange={e => setSeqExpr(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Start Index (a)</label>
              <input type="text" value={seqA} onChange={e => setSeqA(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">End Index (b)</label>
              <input type="text" value={seqB} onChange={e => setSeqB(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-bold">Mode:</span>
              <button
                onClick={() => setSeqMode('SUM')}
                className={`px-3 py-1.5 rounded-lg font-bold text-xs transition ${seqMode === 'SUM' ? 'bg-cyan-600 text-white shadow-xs' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}
              >
                Summation (∑)
              </button>
              <button
                onClick={() => setSeqMode('PROD')}
                className={`px-3 py-1.5 rounded-lg font-bold text-xs transition ${seqMode === 'PROD' ? 'bg-cyan-600 text-white shadow-xs' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'}`}
              >
                Product (∏)
              </button>
            </div>

            <button
              onClick={handleComputeSeq}
              className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs"
            >
              Compute Sequence
            </button>
          </div>

          {seqError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2 font-sans text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{seqError}</span>
            </div>
          )}

          {seqResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="text-[10px] font-bold uppercase text-cyan-700">
                {seqMode === 'SUM' ? 'Summation Result:' : 'Product Result:'}
              </div>
              <div className="text-lg font-black">{seqResult}</div>
            </div>
          )}
        </div>
      )}

      {/* Newton Solver Tab */}
      {subTab === 'SOLVER' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-white border border-slate-200 text-[11px]">
            <span className="text-slate-500 font-bold uppercase mr-1">Presets:</span>
            <button onClick={() => { setSolveLHS('x^3 - x - 2'); setSolveRHS('0'); setSolveX0('1.5'); setSolveError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">x³ − x − 2 = 0</button>
            <button onClick={() => { setSolveLHS('cos(x)'); setSolveRHS('x'); setSolveX0('0.5'); setSolveError(null); }} className="px-2.5 py-1 bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">cos(x) = x</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">LHS Expression</label>
              <input type="text" value={solveLHS} onChange={e => setSolveLHS(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">RHS Expression</label>
              <input type="text" value={solveRHS} onChange={e => setSolveRHS(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Initial Guess (x₀)</label>
              <input type="text" value={solveX0} onChange={e => setSolveX0(e.target.value)} className={inputClass} />
            </div>
          </div>

          <button
            onClick={handleSolve}
            className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs"
          >
            Run Newton-Raphson Solver
          </button>

          {solveError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2 font-sans text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{solveError}</span>
            </div>
          )}

          {solveResult && (
            <div className="space-y-3">
              <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase text-cyan-700">
                    {solveResult.converged ? 'Root Found:' : 'Last Approximation:'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                      solveResult.converged ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {solveResult.converged
                      ? `Converged in ${solveResult.iterations} iterations`
                      : `Did not converge after ${solveResult.iterations} iterations`}
                  </span>
                </div>
                <div className="text-lg font-black">x = {formatCalcNum(solveResult.root, 8)}</div>
              </div>

              <div className="max-h-60 overflow-auto bg-white border border-slate-200 rounded-xl">
                <table className="w-full text-center border-collapse tabular-nums">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-slate-600 sticky top-0">
                      <th className="p-2 border-r border-slate-200">Iteration (n)</th>
                      <th className="p-2 border-r border-slate-200">Approximation (xₙ)</th>
                      <th className="p-2">Residual f(xₙ)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {solveResult.steps.map(step => (
                      <tr key={step.iteration} className="hover:bg-slate-50">
                        <td className="p-2 border-r border-slate-200 font-bold text-slate-500">{step.iteration}</td>
                        <td className="p-2 border-r border-slate-200 font-bold text-cyan-800">{step.x.toFixed(8)}</td>
                        <td className="p-2 font-bold text-slate-700">{step.fx.toExponential(4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
