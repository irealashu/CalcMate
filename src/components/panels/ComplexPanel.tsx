import React, { useState } from 'react';
import { AngleUnit } from '../../types/calculator';
import { AlertCircle, Shuffle } from 'lucide-react';
import {
  Complex,
  complexAdd,
  complexArgument,
  complexConjugate,
  complexDiv,
  complexFromPolar,
  complexModulus,
  complexMul,
  complexNthRoots,
  complexPower,
  complexSub,
  complexToPolar,
  formatComplexString,
} from '../../utils/complexEngine';

interface ComplexPanelProps {
  angleUnit: AngleUnit;
  onPushHistory: (expr: string, res: string) => void;
}

export const ComplexPanel: React.FC<ComplexPanelProps> = ({ angleUnit, onPushHistory }) => {
  const [z1Re, setZ1Re] = useState<string>('3');
  const [z1Im, setZ1Im] = useState<string>('4');

  const [z2Re, setZ2Re] = useState<string>('1');
  const [z2Im, setZ2Im] = useState<string>('-2');

  const [polarR, setPolarR] = useState<string>('5');
  const [polarTheta, setPolarTheta] = useState<string>('53.13');

  const [rootN, setRootN] = useState<string>('3');
  const [rootsList, setRootsList] = useState<string[] | null>(null);

  const [resultText, setResultText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const unitSuffix = angleUnit === 'DEG' ? '°' : angleUnit === 'RAD' ? ' rad' : ' grad';

  const parseVal = (v: string): number => {
    const p = parseFloat(v.trim());
    return isNaN(p) ? 0 : p;
  };

  const z1: Complex = { re: parseVal(z1Re), im: parseVal(z1Im) };
  const z2: Complex = { re: parseVal(z2Re), im: parseVal(z2Im) };

  const runOp = (label: string, fn: () => Complex | number) => {
    setRootsList(null);
    setErrorText(null);
    try {
      const res = fn();
      let str = '';
      if (typeof res === 'number') {
        str = Number(res.toFixed(6)).toString();
      } else {
        const cart = formatComplexString(res);
        const pol = complexToPolar(res, angleUnit);
        str = `${cart}   (${pol.r.toFixed(4)} ∠ ${pol.theta.toFixed(2)}${unitSuffix})`;
      }
      setResultText(str);
      onPushHistory(label, str);
    } catch (err: any) {
      setResultText(null);
      setErrorText(err?.message || 'Complex operation failed.');
    }
  };

  const handlePolarToCart = () => {
    setRootsList(null);
    setErrorText(null);
    const r = parseVal(polarR);
    const theta = parseVal(polarTheta);
    const c = complexFromPolar(r, theta, angleUnit);
    const cartStr = formatComplexString(c);
    setResultText(`${r} ∠ ${theta}${unitSuffix}  =  ${cartStr}`);
    onPushHistory(`Polar (${r} ∠ ${theta}${unitSuffix})`, cartStr);
  };

  const handleComputeRoots = () => {
    setResultText(null);
    setErrorText(null);
    try {
      const n = Math.round(parseVal(rootN));
      if (n < 1 || n > 36) {
        throw new Error('Root degree n must be an integer between 1 and 36.');
      }
      const roots = complexNthRoots(z1, n);
      const formatted = roots.map((r, idx) => {
        const cart = formatComplexString(r);
        const pol = complexToPolar(r, angleUnit);
        return `w${idx} = ${cart}   (r = ${pol.r.toFixed(4)}, θ = ${pol.theta.toFixed(2)}${unitSuffix})`;
      });
      setRootsList(formatted);
      onPushHistory(`${n}-th Roots of z₁`, `${roots.length} roots computed`);
    } catch (err: any) {
      setRootsList(null);
      setErrorText(err?.message || 'Unable to compute roots.');
    }
  };

  const handleSwapComplex = () => {
    const tempRe = z1Re;
    const tempIm = z1Im;
    setZ1Re(z2Re);
    setZ1Im(z2Im);
    setZ2Re(tempRe);
    setZ2Im(tempIm);
    setResultText(null);
    setRootsList(null);
    setErrorText(null);
  };

  const loadComplexPreset = (preset: 'CONJUGATE' | 'IMAGINARY' | 'GOLDEN_ROOTS') => {
    setRootsList(null);
    setResultText(null);
    setErrorText(null);
    if (preset === 'CONJUGATE') {
      setZ1Re('3');
      setZ1Im('4');
      setZ2Re('3');
      setZ2Im('-4');
    } else if (preset === 'IMAGINARY') {
      setZ1Re('0');
      setZ1Im('1');
      setZ2Re('0');
      setZ2Im('-1');
    } else if (preset === 'GOLDEN_ROOTS') {
      setZ1Re('0.5');
      setZ1Im('0.866025');
      setZ2Re('0.5');
      setZ2Im('-0.866025');
    }
  };

  return (
    <div className="w-full space-y-3 bg-transparent text-slate-900">
      {/* Presets & Swap Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-slate-200">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Presets:</span>
          <button onClick={() => loadComplexPreset('CONJUGATE')} className="px-2 py-1 text-[11px] bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:text-cyan-800 transition">Conjugates (3 ± 4i)</button>
          <button onClick={() => loadComplexPreset('IMAGINARY')} className="px-2 py-1 text-[11px] bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:text-cyan-800 transition">Imaginary (±i)</button>
          <button onClick={() => loadComplexPreset('GOLDEN_ROOTS')} className="px-2 py-1 text-[11px] bg-slate-50 hover:bg-cyan-50 border border-slate-200 rounded-lg font-semibold text-slate-700 hover:text-cyan-800 transition">Unit Circle (0.5 ± 0.866i)</button>
        </div>

        <button
          onClick={handleSwapComplex}
          className="px-2.5 py-1 text-[11px] bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 rounded-lg font-bold flex items-center gap-1 transition"
          title="Swap z₁ and z₂"
        >
          <Shuffle className="w-3 h-3 text-cyan-600" />
          <span>Swap z₁ ↔ z₂</span>
        </button>
      </div>

      {/* z1 & z2 Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-cyan-700">
            <span>z₁ = a + bi</span>
            <span className="font-mono tabular-nums text-[11px] text-slate-500">
              |z₁| = {complexModulus(z1).toFixed(3)}, arg = {complexArgument(z1, angleUnit).toFixed(2)}{unitSuffix}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={z1Re}
              onChange={e => setZ1Re(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs text-slate-900 font-bold outline-hidden focus:border-cyan-600 focus:bg-white"
              placeholder="Real a"
            />
            <span className="text-xs text-slate-400">+</span>
            <input
              type="text"
              value={z1Im}
              onChange={e => setZ1Im(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs text-slate-900 font-bold outline-hidden focus:border-cyan-600 focus:bg-white"
              placeholder="Imag b"
            />
            <span className="text-xs font-bold text-cyan-700">i</span>
          </div>
        </div>

        <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-amber-700">
            <span>z₂ = c + di</span>
            <span className="font-mono tabular-nums text-[11px] text-slate-500">
              |z₂| = {complexModulus(z2).toFixed(3)}, arg = {complexArgument(z2, angleUnit).toFixed(2)}{unitSuffix}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={z2Re}
              onChange={e => setZ2Re(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs text-slate-900 font-bold outline-hidden focus:border-cyan-600 focus:bg-white"
              placeholder="Real c"
            />
            <span className="text-xs text-slate-400">+</span>
            <input
              type="text"
              value={z2Im}
              onChange={e => setZ2Im(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs text-slate-900 font-bold outline-hidden focus:border-cyan-600 focus:bg-white"
              placeholder="Imag d"
            />
            <span className="text-xs font-bold text-amber-700">i</span>
          </div>
        </div>
      </div>

      {/* Operations Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-bold font-mono">
        <button onClick={() => runOp('z₁ + z₂', () => complexAdd(z1, z2))} className="p-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300 transition">z₁ + z₂</button>
        <button onClick={() => runOp('z₁ − z₂', () => complexSub(z1, z2))} className="p-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300 transition">z₁ − z₂</button>
        <button onClick={() => runOp('z₁ × z₂', () => complexMul(z1, z2))} className="p-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300 transition">z₁ × z₂</button>
        <button onClick={() => runOp('z₁ ÷ z₂', () => complexDiv(z1, z2))} className="p-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 border border-slate-300 transition">z₁ ÷ z₂</button>
        <button onClick={() => runOp('Conjugate z₁*', () => complexConjugate(z1))} className="p-2 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border border-cyan-300 transition">z₁* Conjugate</button>
        <button onClick={() => runOp('Modulus |z₁|', () => complexModulus(z1))} className="p-2 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border border-cyan-300 transition">|z₁| Modulus</button>
        <button onClick={() => runOp('z₁²', () => complexPower(z1, 2))} className="p-2 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border border-cyan-300 transition">z₁²</button>
        <button onClick={() => runOp('z₁³', () => complexPower(z1, 3))} className="p-2 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border border-cyan-300 transition">z₁³</button>
      </div>

      {errorText && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2 text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorText}</span>
        </div>
      )}

      {resultText && (
        <div className="p-3.5 bg-cyan-50 border border-cyan-200 rounded-xl space-y-1 font-mono tabular-nums text-xs">
          <div className="text-[10px] uppercase font-bold text-cyan-800">Result Value:</div>
          <div className="font-bold text-cyan-950 text-sm">{resultText}</div>
        </div>
      )}

      {/* Polar Converter & De Moivre Roots */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2.5">
          <span className="text-xs font-bold text-slate-700 block uppercase">Polar to Rectangular (r ∠ θ)</span>
          <div className="flex items-center gap-2 font-mono">
            <input
              type="text"
              value={polarR}
              onChange={e => setPolarR(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center text-xs text-slate-900 font-bold outline-hidden focus:border-cyan-600"
              placeholder="r"
            />
            <span className="text-sm font-bold text-slate-400">∠</span>
            <input
              type="text"
              value={polarTheta}
              onChange={e => setPolarTheta(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center text-xs text-slate-900 font-bold outline-hidden focus:border-cyan-600"
              placeholder="θ"
            />
            <span className="text-xs font-bold text-slate-500 whitespace-nowrap">{angleUnit}</span>
          </div>
          <button
            onClick={handlePolarToCart}
            className="w-full py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition"
          >
            Convert to Rectangular
          </button>
        </div>

        <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2.5">
          <span className="text-xs font-bold text-slate-700 block uppercase">De Moivre n-th Roots of z₁</span>
          <div className="flex items-center gap-2 font-mono">
            <span className="text-xs text-slate-500 whitespace-nowrap">Index n =</span>
            <input
              type="text"
              value={rootN}
              onChange={e => setRootN(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1.5 text-center text-xs text-slate-900 font-bold outline-hidden focus:border-cyan-600"
              placeholder="n (1–36)"
            />
          </div>
          <button
            onClick={handleComputeRoots}
            className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-xs font-bold transition"
          >
            Calculate Roots of z₁
          </button>
        </div>
      </div>

      {rootsList && (
        <div className="p-3.5 bg-white border border-slate-200 rounded-xl space-y-1.5 font-mono tabular-nums text-xs">
          <div className="text-[10px] uppercase font-bold text-slate-500">De Moivre Roots:</div>
          <div className="space-y-1">
            {rootsList.map((r, idx) => (
              <div key={idx} className="text-slate-800 font-medium">
                {r}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
