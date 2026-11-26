import React, { useEffect, useRef, useState } from 'react';
import katex from 'katex';
import { AngleUnit, DisplayFormat } from '../types/calculator';
import { formatResult, primeFactors } from '../utils/mathCore';

interface DisplayLCDProps {
  expression: string;
  setExpression: (val: string | ((prev: string) => string)) => void;
  resultValue: number;
  resultError?: string;
  remainder?: { quotient: number; rem: number };
  angleUnit: AngleUnit;
  displayFormat: DisplayFormat;
  toggleDisplayFormat: () => void;
  shiftActive: boolean;
  alphaActive: boolean;
  memoryM: number;
  cursorPos: number;
  setCursorPos: (pos: number) => void;
}

export const DisplayLCD: React.FC<DisplayLCDProps> = ({
  expression,
  setExpression,
  resultValue,
  resultError,
  remainder,
  angleUnit,
  displayFormat,
  toggleDisplayFormat,
  shiftActive,
  alphaActive,
  memoryM,
  cursorPos,
  setCursorPos,
}) => {
  const [copied, setCopied] = useState(false);
  const [useKaTeX, setUseKaTeX] = useState(true);
  const [factoredText, setFactoredText] = useState<string | null>(null);
  const katexRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Convert raw expression to KaTeX math format
  useEffect(() => {
    if (!useKaTeX || !katexRef.current) return;

    if (!expression) {
      katexRef.current.innerHTML = '<span class="opacity-40 font-mono text-slate-900">0</span>';
      return;
    }

    try {
      const latex = expression
        .replace(/÷R/g, ' \\div_R ')
        .replace(/×/g, ' \\times ')
        .replace(/÷/g, ' \\div ')
        .replace(/−/g, ' - ')
        .replace(/\*/g, ' \\times ')
        .replace(/\//g, ' \\div ')
        .replace(/cbrt\(([^)]+)\)/g, '\\sqrt[3]{$1}')
        .replace(/cbrt\(/g, '\\sqrt[3]{')
        .replace(/sqrt\(([^)]+)\)/g, '\\sqrt{$1}')
        .replace(/sqrt\(/g, '\\sqrt{')
        .replace(/\bpi\b/g, '\\pi ')
        .replace(/π/g, '\\pi ')
        .replace(/\^([0-9]+)/g, '^{$1}')
        .replace(/\^\((-?[0-9]+)\)/g, '^{$1}')
        .replace(/asinh\(/g, '\\sinh^{-1}(')
        .replace(/acosh\(/g, '\\cosh^{-1}(')
        .replace(/atanh\(/g, '\\tanh^{-1}(')
        .replace(/asin\(/g, '\\sin^{-1}(')
        .replace(/acos\(/g, '\\cos^{-1}(')
        .replace(/atan\(/g, '\\tan^{-1}(')
        .replace(/sinh\(/g, '\\sinh(')
        .replace(/cosh\(/g, '\\cosh(')
        .replace(/tanh\(/g, '\\tanh(')
        .replace(/sin\(/g, '\\sin(')
        .replace(/cos\(/g, '\\cos(')
        .replace(/tan\(/g, '\\tan(')
        .replace(/log\(/g, '\\log(')
        .replace(/ln\(/g, '\\ln(');

      katex.render(latex, katexRef.current, {
        throwOnError: false,
        displayMode: false,
      });
    } catch {
      if (katexRef.current) {
        katexRef.current.innerText = expression;
      }
    }
  }, [expression, useKaTeX]);

  // Clear prime factorization display whenever expression changes
  useEffect(() => {
    setFactoredText(null);
  }, [expression]);

  const formattedResultStr = resultError
    ? resultError
    : remainder
    ? `${remainder.quotient} R ${remainder.rem}`
    : formatResult(resultValue, displayFormat);

  const canFactorize =
    !resultError &&
    !remainder &&
    !isNaN(resultValue) &&
    isFinite(resultValue) &&
    Number.isInteger(resultValue) &&
    resultValue > 1 &&
    resultValue <= 1e12;

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(formattedResultStr).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handlePrimeFactorize = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canFactorize) return;
    const factors = primeFactors(resultValue);
    if (factors.length === 1 && factors[0].power === 1) {
      setFactoredText(`${resultValue} is Prime`);
    } else {
      const str = factors.map(f => (f.power > 1 ? `${f.prime}^${f.power}` : `${f.prime}`)).join(' × ');
      setFactoredText(`${resultValue} = ${str}`);
    }
    setTimeout(() => setFactoredText(null), 5000);
  };

  const formatBadgeText =
    displayFormat === 'EXACT_FRACTION'
      ? 'a/b'
      : displayFormat === 'MIXED_FRACTION'
      ? 'd a/b'
      : displayFormat === 'ENGINEERING'
      ? 'ENG'
      : displayFormat === 'SCIENTIFIC'
      ? 'SCI'
      : 'DEC';

  return (
    <div className="lcd-bezel rounded-2xl p-1.5 sm:p-2 shrink-0">
      <div className="rounded-xl px-3 py-2 sm:px-4 sm:py-2.5 font-mono lcd-screen-light overflow-hidden">
        {/* Top Status Indicators Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2 text-[10px] tracking-wider pb-1.5 mb-1 border-b border-emerald-950/15 select-none">
          <div className="flex items-center gap-1.5 font-bold flex-wrap">
            <span className="px-1.5 py-0.5 rounded bg-emerald-950/10 text-emerald-950 font-black">
              {angleUnit}
            </span>
            {shiftActive && (
              <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-black shadow-2xs">
                SHIFT
              </span>
            )}
            {alphaActive && (
              <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-black shadow-2xs">
                ALPHA
              </span>
            )}
            {memoryM !== 0 && (
              <span className="px-1.5 py-0.5 rounded font-black border bg-emerald-900/15 text-emerald-950 border-emerald-900/30">
                M
              </span>
            )}
            <button
              type="button"
              onClick={toggleDisplayFormat}
              className="px-1.5 py-0.5 rounded uppercase bg-emerald-950/10 hover:bg-emerald-950/20 text-emerald-950 font-bold transition cursor-pointer"
              title="Cycle result format (DEC / Fraction / ENG / SCI)"
            >
              {formatBadgeText}
            </button>
            {canFactorize && (
              <button
                type="button"
                onClick={handlePrimeFactorize}
                className="px-1.5 py-0.5 rounded uppercase bg-amber-800/15 hover:bg-amber-800/25 text-amber-950 border border-amber-950/20 font-black transition cursor-pointer"
                title="Prime Factorization"
              >
                FACT
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline text-[9px] text-emerald-950/55 font-semibold">
              Click result: S↔D · Double-click: Copy
            </span>
            <button
              type="button"
              onClick={() => setUseKaTeX(prev => !prev)}
              className="px-2 py-0.5 text-[9px] font-bold uppercase rounded border border-emerald-950/20 bg-emerald-950/10 hover:bg-emerald-950/20 text-emerald-950 transition select-none whitespace-nowrap cursor-pointer"
              title="Switch between Natural Math display and editable Raw Expression"
            >
              {useKaTeX ? 'Natural Math' : 'Raw Input'}
            </button>
          </div>
        </div>

        {/* Formula Input + Result Readout */}
        <div className="relative z-10 flex flex-col gap-1">
          <div className="min-h-[28px] sm:min-h-[32px] flex items-center overflow-x-auto scrollbar-none">
            {useKaTeX ? (
              <div
                ref={katexRef}
                onClick={() => setUseKaTeX(false)}
                title="Click to edit expression directly"
                className="w-full text-sm sm:text-base tracking-wide font-mono overflow-x-auto whitespace-nowrap cursor-text text-emerald-950"
              />
            ) : (
              <input
                ref={inputRef}
                type="text"
                value={expression}
                onChange={e => {
                  setExpression(e.target.value);
                  setCursorPos(e.target.selectionStart ?? e.target.value.length);
                }}
                onClick={e => setCursorPos((e.target as HTMLInputElement).selectionStart ?? 0)}
                onKeyUp={e => setCursorPos((e.target as HTMLInputElement).selectionStart ?? cursorPos)}
                className="w-full bg-transparent text-sm sm:text-base font-mono outline-hidden tracking-wider text-emerald-950 font-semibold"
                placeholder="0"
                autoFocus
              />
            )}
          </div>

          <div className="pt-1 border-t border-emerald-950/12 flex items-center justify-end">
            <div
              onClick={toggleDisplayFormat}
              onDoubleClick={handleCopy}
              className="w-full cursor-pointer select-all"
              title="Click to cycle format (S-D) | Double-click to copy"
            >
              {copied ? (
                <div className="text-sm sm:text-base font-black text-emerald-900 font-mono text-right py-0.5">
                  Copied to Clipboard
                </div>
              ) : factoredText ? (
                <div className="text-sm sm:text-base font-bold animate-fade-in font-mono text-amber-950 text-right tabular-nums py-0.5">
                  {factoredText}
                </div>
              ) : (
                <div
                  className={`text-xl sm:text-2xl md:text-3xl font-bold leading-tight tracking-tight font-lcd tabular-nums overflow-x-auto scrollbar-none whitespace-nowrap text-right ${
                    resultError ? 'text-rose-900 text-sm sm:text-base' : 'text-emerald-950'
                  }`}
                >
                  {formattedResultStr}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
