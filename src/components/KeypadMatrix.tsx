import React from 'react';
import { Delete, RotateCcw } from 'lucide-react';
import { MemoryRegisterKey, MemoryRegisters } from '../types/calculator';

interface KeypadMatrixProps {
  onKeyPress: (key: string) => void;
  onClear: () => void;
  onDelete: () => void;
  onEvaluate: () => void;
  shiftActive: boolean;
  setShiftActive: (val: boolean | ((prev: boolean) => boolean)) => void;
  alphaActive: boolean;
  setAlphaActive: (val: boolean | ((prev: boolean) => boolean)) => void;
  onStoreVariable: (regKey: MemoryRegisterKey) => void;
  registers: MemoryRegisters;
}

function triggerHaptic() {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(10);
    } catch {
      // Ignore
    }
  }
}

export const KeypadMatrix: React.FC<KeypadMatrixProps> = ({
  onKeyPress,
  onClear,
  onDelete,
  onEvaluate,
  shiftActive,
  setShiftActive,
  alphaActive,
  setAlphaActive,
  onStoreVariable,
}) => {
  const handleBtnClick = (action: () => void) => {
    triggerHaptic();
    action();
  };

  const shiftSubClass = shiftActive
    ? 'text-amber-300 font-extrabold drop-shadow-[0_0_4px_rgba(251,191,36,0.65)]'
    : 'text-amber-300/75 font-semibold';

  const alphaSubClass = alphaActive
    ? 'text-rose-300 font-extrabold drop-shadow-[0_0_4px_rgba(251,113,133,0.65)]'
    : 'text-rose-300/70 font-semibold';

  const shiftSubLightClass = shiftActive
    ? 'text-amber-700 font-extrabold'
    : 'text-amber-700/70 font-semibold';

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-2 gap-2 sm:gap-3 select-none">
      {/* LEFT DECK (Desktop) / TOP DECK (Mobile): 5x4 Scientific & Modifier Matrix */}
      <div className="key-tray rounded-2xl p-1.5 sm:p-2.5 flex-1 min-h-0 grid grid-cols-5 grid-rows-4 gap-1.5 sm:gap-2">
        {/* Row 1: SHIFT, ALPHA, (, ), ÷R */}
        <button
          type="button"
          onClick={() => handleBtnClick(() => setShiftActive(prev => !prev))}
          className={`keycap flex-col rounded-xl text-[11px] sm:text-xs font-extrabold tracking-wider ${
            shiftActive ? 'keycap-shift-active' : 'keycap-shift'
          }`}
        >
          <span
            className={`w-4 h-1 rounded-full mb-1 transition-colors ${
              shiftActive ? 'bg-amber-200 shadow-[0_0_6px_#fef08a]' : 'bg-amber-900/25'
            }`}
          />
          <span>SHIFT</span>
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => setAlphaActive(prev => !prev))}
          className={`keycap flex-col rounded-xl text-[11px] sm:text-xs font-extrabold tracking-wider ${
            alphaActive ? 'keycap-alpha-active' : 'keycap-alpha'
          }`}
        >
          <span
            className={`w-4 h-1 rounded-full mb-1 transition-colors ${
              alphaActive ? 'bg-rose-200 shadow-[0_0_6px_#fecdd3]' : 'bg-rose-950/25'
            }`}
          />
          <span>ALPHA</span>
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(shiftActive ? '%' : '('))}
          className="keycap keycap-sci rounded-xl text-sm sm:text-base font-mono font-bold"
          title="Open Parenthesis ( | SHIFT: %"
        >
          <span className={`text-[9px] sm:text-[10px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            %
          </span>
          <span className="mt-1.5">(</span>
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(shiftActive ? ',' : ')'))}
          className="keycap keycap-sci rounded-xl text-sm sm:text-base font-mono font-bold"
          title="Close Parenthesis ) | SHIFT: Comma ,"
        >
          <span className={`text-[9px] sm:text-[10px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            ,
          </span>
          <span className="mt-1.5">)</span>
        </button>

        <button
          type="button"
          onClick={() =>
            handleBtnClick(() => {
              if (shiftActive) {
                onStoreVariable('M');
                setShiftActive(false);
              } else if (alphaActive) {
                onKeyPress('M');
              } else {
                onKeyPress('÷R');
              }
            })
          }
          className="keycap keycap-sci rounded-xl text-xs sm:text-sm font-mono font-bold"
          title="Remainder Division | SHIFT: Store to M | ALPHA: M"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            M+
          </span>
          <span className={`text-[9px] font-mono absolute top-1 right-1.5 leading-none ${alphaSubClass}`}>
            M
          </span>
          <span className="mt-1.5 text-amber-200">÷R</span>
        </button>

        {/* Row 2: Trig & Log Functions */}
        <button
          type="button"
          onClick={() =>
            handleBtnClick(() =>
              onKeyPress(shiftActive && alphaActive ? 'asinh(' : shiftActive ? 'asin(' : alphaActive ? 'sinh(' : 'sin(')
            )
          }
          className="keycap keycap-trig rounded-xl text-xs sm:text-sm font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            sin⁻¹
          </span>
          <span className={`text-[9px] font-mono absolute top-1 right-1.5 leading-none ${alphaSubClass}`}>
            sinh
          </span>
          <span className="mt-2">sin</span>
        </button>

        <button
          type="button"
          onClick={() =>
            handleBtnClick(() =>
              onKeyPress(shiftActive && alphaActive ? 'acosh(' : shiftActive ? 'acos(' : alphaActive ? 'cosh(' : 'cos(')
            )
          }
          className="keycap keycap-trig rounded-xl text-xs sm:text-sm font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            cos⁻¹
          </span>
          <span className={`text-[9px] font-mono absolute top-1 right-1.5 leading-none ${alphaSubClass}`}>
            cosh
          </span>
          <span className="mt-2">cos</span>
        </button>

        <button
          type="button"
          onClick={() =>
            handleBtnClick(() =>
              onKeyPress(shiftActive && alphaActive ? 'atanh(' : shiftActive ? 'atan(' : alphaActive ? 'tanh(' : 'tan(')
            )
          }
          className="keycap keycap-trig rounded-xl text-xs sm:text-sm font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            tan⁻¹
          </span>
          <span className={`text-[9px] font-mono absolute top-1 right-1.5 leading-none ${alphaSubClass}`}>
            tanh
          </span>
          <span className="mt-2">tan</span>
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(shiftActive ? '10^(' : 'log('))}
          className="keycap keycap-trig rounded-xl text-xs sm:text-sm font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            10ˣ
          </span>
          <span className="mt-2">log</span>
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(shiftActive ? 'e^(' : 'ln('))}
          className="keycap keycap-trig rounded-xl text-xs sm:text-sm font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            eˣ
          </span>
          <span className="mt-2">ln</span>
        </button>

        {/* Row 3: Powers, Roots & Factorials */}
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('^2'))}
          className="keycap keycap-sci rounded-xl text-xs sm:text-sm font-mono font-bold"
        >
          x²
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('^3'))}
          className="keycap keycap-sci rounded-xl text-xs sm:text-sm font-mono font-bold"
        >
          x³
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('^'))}
          className="keycap keycap-sci rounded-xl text-xs sm:text-sm font-mono font-bold"
        >
          xʸ
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(shiftActive ? 'cbrt(' : 'sqrt('))}
          className="keycap keycap-sci rounded-xl text-xs sm:text-sm font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            ∛x
          </span>
          <span className="mt-2">√x</span>
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(shiftActive ? '!' : '^(-1)'))}
          className="keycap keycap-sci rounded-xl text-xs sm:text-sm font-mono font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            n!
          </span>
          <span className="mt-2">x⁻¹</span>
        </button>

        {/* Row 4: Combinatorics, Number Theory & Constants */}
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(shiftActive ? 'gcd(' : alphaActive ? 'A' : 'nCr('))}
          className="keycap keycap-sci rounded-xl text-xs sm:text-sm font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            gcd
          </span>
          <span className={`text-[9px] font-mono absolute top-1 right-1.5 leading-none ${alphaSubClass}`}>
            A
          </span>
          <span className="mt-2">nCr</span>
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(shiftActive ? 'lcm(' : alphaActive ? 'B' : 'nPr('))}
          className="keycap keycap-sci rounded-xl text-xs sm:text-sm font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubClass}`}>
            lcm
          </span>
          <span className={`text-[9px] font-mono absolute top-1 right-1.5 leading-none ${alphaSubClass}`}>
            B
          </span>
          <span className="mt-2">nPr</span>
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(alphaActive ? 'C' : 'abs('))}
          className="keycap keycap-sci rounded-xl text-xs sm:text-sm font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 right-1.5 leading-none ${alphaSubClass}`}>
            C
          </span>
          <span className="mt-2">|x|</span>
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(alphaActive ? 'D' : 'pi'))}
          className="keycap keycap-sci rounded-xl text-sm sm:text-base font-mono font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 right-1.5 leading-none ${alphaSubClass}`}>
            D
          </span>
          <span className="mt-2">π</span>
        </button>

        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(alphaActive ? 'E' : 'e'))}
          className="keycap keycap-sci rounded-xl text-sm sm:text-base font-mono font-bold"
        >
          <span className={`text-[9px] font-mono absolute top-1 right-1.5 leading-none ${alphaSubClass}`}>
            E
          </span>
          <span className="mt-2">e</span>
        </button>
      </div>

      {/* RIGHT DECK (Desktop) / BOTTOM DECK (Mobile): 5x4 Numpad & Arithmetic Matrix */}
      <div className="key-tray rounded-2xl p-1.5 sm:p-2.5 flex-1 min-h-0 grid grid-cols-5 grid-rows-4 gap-1.5 sm:gap-2">
        {/* Row 1: 7, 8, 9, DEL, AC */}
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('7'))}
          className="keycap keycap-num rounded-xl font-lcd text-lg sm:text-2xl font-bold tabular-nums"
        >
          7
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('8'))}
          className="keycap keycap-num rounded-xl font-lcd text-lg sm:text-2xl font-bold tabular-nums"
        >
          8
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('9'))}
          className="keycap keycap-num rounded-xl font-lcd text-lg sm:text-2xl font-bold tabular-nums"
        >
          9
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onDelete())}
          className="keycap keycap-del rounded-xl font-bold text-xs sm:text-sm gap-1"
        >
          <Delete className="w-4 h-4 shrink-0" />
          <span>DEL</span>
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onClear())}
          className="keycap keycap-ac rounded-xl font-bold text-xs sm:text-sm gap-1"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>AC</span>
        </button>

        {/* Row 2: 4, 5, 6, ×, ÷ */}
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('4'))}
          className="keycap keycap-num rounded-xl font-lcd text-lg sm:text-2xl font-bold tabular-nums"
        >
          4
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('5'))}
          className="keycap keycap-num rounded-xl font-lcd text-lg sm:text-2xl font-bold tabular-nums"
        >
          5
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('6'))}
          className="keycap keycap-num rounded-xl font-lcd text-lg sm:text-2xl font-bold tabular-nums"
        >
          6
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('×'))}
          className="keycap keycap-op rounded-xl font-lcd text-xl sm:text-2xl font-black"
        >
          ×
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('÷'))}
          className="keycap keycap-op rounded-xl font-lcd text-xl sm:text-2xl font-black"
        >
          ÷
        </button>

        {/* Row 3: 1, 2, 3, +, − */}
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('1'))}
          className="keycap keycap-num rounded-xl font-lcd text-lg sm:text-2xl font-bold tabular-nums"
        >
          1
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('2'))}
          className="keycap keycap-num rounded-xl font-lcd text-lg sm:text-2xl font-bold tabular-nums"
        >
          2
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('3'))}
          className="keycap keycap-num rounded-xl font-lcd text-lg sm:text-2xl font-bold tabular-nums"
        >
          3
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('+'))}
          className="keycap keycap-op rounded-xl font-lcd text-xl sm:text-2xl font-black"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('-'))}
          className="keycap keycap-op rounded-xl font-lcd text-xl sm:text-2xl font-black"
        >
          −
        </button>

        {/* Row 4: 0, ., ×10ˣ / Ans, = (col-span-2) */}
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('0'))}
          className="keycap keycap-num rounded-xl font-lcd text-lg sm:text-2xl font-bold tabular-nums"
        >
          0
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress('.'))}
          className="keycap keycap-num rounded-xl font-lcd text-xl sm:text-2xl font-black"
        >
          .
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onKeyPress(shiftActive ? 'Ans' : '*10^'))}
          className="keycap keycap-num rounded-xl font-mono text-xs sm:text-sm font-extrabold"
          title="Scientific Notation ×10ˣ | SHIFT: Ans"
        >
          <span className={`text-[9px] font-mono absolute top-1 left-1.5 leading-none ${shiftSubLightClass}`}>
            Ans
          </span>
          <span className="mt-2">×10ˣ</span>
        </button>
        <button
          type="button"
          onClick={() => handleBtnClick(() => onEvaluate())}
          className="col-span-2 keycap keycap-equals rounded-xl font-lcd text-2xl sm:text-3xl font-black"
          title="Evaluate (=)"
        >
          =
        </button>
      </div>
    </div>
  );
};
