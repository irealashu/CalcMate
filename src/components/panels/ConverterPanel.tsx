import React, { useState } from 'react';
import { AlertCircle, ArrowRightLeft, Check, Copy } from 'lucide-react';
import { UNIT_CATEGORIES } from '../../utils/constantsAndUnits';

interface ConverterPanelProps {
  onInsertConstant: (val: number) => void;
}

export const ConverterPanel: React.FC<ConverterPanelProps> = ({ onInsertConstant }) => {
  const [categoryIndex, setCategoryIndex] = useState(0);
  const [fromUnitIndex, setFromUnitIndex] = useState(0);
  const [toUnitIndex, setToUnitIndex] = useState(1);
  const [inputValue, setInputValue] = useState<string>('1');
  const [precision, setPrecision] = useState<number>(6);
  const [converterCopied, setConverterCopied] = useState<boolean>(false);

  const currentCategory = UNIT_CATEGORIES[categoryIndex];
  const fromUnit = currentCategory.units[fromUnitIndex] || currentCategory.units[0];
  const toUnit = currentCategory.units[toUnitIndex] || currentCategory.units[1] || currentCategory.units[0];

  const parsedInputVal = parseFloat(inputValue);
  const hasValidInput = inputValue.trim() !== '' && Number.isFinite(parsedInputVal);
  const baseValue = hasValidInput ? fromUnit.toBase(parsedInputVal) : NaN;
  const convertedValue = hasValidInput ? toUnit.fromBase(baseValue) : NaN;

  const isBelowAbsoluteZero = currentCategory.name === 'Temperature' && hasValidInput && baseValue < 0;

  // Reference factor: 1 fromUnit in toUnit
  const unitFactor = toUnit.fromBase(fromUnit.toBase(1));

  const formatOutput = (val: number) => {
    if (!Number.isFinite(val)) return '—';
    if (Math.abs(val) === 0) return '0';
    if (Math.abs(val) < 1e-4 || Math.abs(val) >= 1e7) {
      return val.toExponential(precision);
    }
    return val.toFixed(precision).replace(/\.?0+$/, '');
  };

  const swapUnits = () => {
    const temp = fromUnitIndex;
    setFromUnitIndex(toUnitIndex);
    setToUnitIndex(temp);
  };

  const handleCopyConverted = () => {
    if (!Number.isFinite(convertedValue)) return;
    try {
      navigator.clipboard.writeText(formatOutput(convertedValue));
      setConverterCopied(true);
      setTimeout(() => setConverterCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const PRESET_VALUES = [1, 5, 10, 50, 100, 1000];
  const PRECISION_OPTIONS = [2, 4, 6, 8, 10, 12];

  return (
    <div className="w-full space-y-4 bg-transparent text-slate-900">
      {/* Category Selector Bar */}
      <div className="flex bg-slate-200 p-1 rounded-2xl border border-slate-300 text-xs overflow-x-auto gap-1 shadow-2xs scrollbar-none">
        {UNIT_CATEGORIES.map((cat, idx) => (
          <button
            key={cat.name}
            onClick={() => {
              setCategoryIndex(idx);
              setFromUnitIndex(0);
              setToUnitIndex(cat.units.length > 1 ? 1 : 0);
            }}
            className={`flex-1 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap text-center transition-all duration-150 ${
              categoryIndex === idx
                ? 'bg-cyan-600 text-white shadow-sm'
                : 'text-slate-700 hover:text-slate-950 hover:bg-slate-300/60'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Core Converter Card */}
      <div className="p-4 sm:p-6 bg-white border border-slate-200 rounded-2xl space-y-5 shadow-xs relative">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          {/* FROM Unit Block */}
          <div className="flex-1 w-full space-y-2">
            <label className="text-xs text-slate-500 font-bold uppercase tracking-wider block">
              From (Source Quantity):
            </label>
            <div className="flex gap-2.5">
              <input
                type="text"
                inputMode="decimal"
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder="Enter value"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm md:text-base font-mono text-cyan-900 font-bold outline-hidden focus:border-cyan-600 focus:bg-white transition-all shadow-2xs"
              />
              <select
                value={fromUnitIndex}
                onChange={e => setFromUnitIndex(Number(e.target.value))}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-3 text-xs md:text-sm font-bold text-slate-800 outline-hidden focus:border-cyan-600 shadow-2xs shrink-0 max-w-[165px]"
              >
                {currentCategory.units.map((u, idx) => (
                  <option key={u.name} value={idx}>
                    {u.name} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Swap Button */}
          <button
            onClick={swapUnits}
            className="p-3 rounded-2xl bg-cyan-50 hover:bg-cyan-100 border border-cyan-300 text-cyan-800 transition active:scale-95 shadow-2xs shrink-0 self-center lg:self-end mb-0.5"
            title="Swap Units"
          >
            <ArrowRightLeft className="w-5 h-5" />
          </button>

          {/* TO Unit Block */}
          <div className="flex-1 w-full space-y-2">
            <label className="text-xs text-slate-500 font-bold uppercase tracking-wider block">
              To (Converted Output):
            </label>
            <div className="flex gap-2.5">
              <div className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-sm md:text-base font-mono text-emerald-800 font-bold flex items-center justify-between gap-2 shadow-2xs select-all tabular-nums">
                <span className="truncate">{formatOutput(convertedValue)}</span>
                <button
                  onClick={handleCopyConverted}
                  disabled={!hasValidInput}
                  className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-600 transition disabled:opacity-40 shrink-0"
                  title="Copy Result"
                >
                  {converterCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <select
                value={toUnitIndex}
                onChange={e => setToUnitIndex(Number(e.target.value))}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-3 text-xs md:text-sm font-bold text-slate-800 outline-hidden focus:border-cyan-600 shadow-2xs shrink-0 max-w-[165px]"
              >
                {currentCategory.units.map((u, idx) => (
                  <option key={u.name} value={idx}>
                    {u.name} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Reference formula / physics warning */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2">
          <span>
            1 {fromUnit.symbol} = <strong className="text-slate-800">{formatOutput(unitFactor)}</strong> {toUnit.symbol}
          </span>
          {isBelowAbsoluteZero && (
            <span className="flex items-center gap-1 text-amber-700 font-sans font-semibold">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              Below absolute zero (0 K)
            </span>
          )}
        </div>

        {/* Quick Presets Bar */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Quick Preset Values:</span>
          <div className="flex flex-wrap gap-2">
            {PRESET_VALUES.map(val => (
              <button
                key={val}
                onClick={() => setInputValue(String(val))}
                className={`px-3 py-1.5 rounded-xl border font-mono text-xs font-bold transition ${
                  hasValidInput && parsedInputVal === val
                    ? 'bg-cyan-600 text-white border-cyan-600 shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-300 text-slate-700'
                }`}
              >
                {val}
              </button>
            ))}
          </div>
        </div>

        {/* Precision Selector & Insert Action */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Decimals:</span>
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-300">
              {PRECISION_OPTIONS.map(p => (
                <button
                  key={p}
                  onClick={() => setPrecision(p)}
                  className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition ${
                    precision === p ? 'bg-cyan-600 text-white shadow-2xs' : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  {p}d
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => hasValidInput && onInsertConstant(convertedValue)}
            disabled={!hasValidInput}
            className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-45 text-white text-xs font-bold shadow-xs transition active:scale-95"
          >
            Insert Result into Calculator
          </button>
        </div>
      </div>
    </div>
  );
};
