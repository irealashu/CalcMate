import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { BaseNType, WordSize } from '../../types/calculator';
import {
  BitwiseOp,
  executeBitwise,
  formatBaseN,
  getWordMask,
  hexASCIIToText,
  maskToWord,
  textToHexASCII,
  toggleBit,
  tryParseBaseNInput,
} from '../../utils/baseNEngine';

interface BaseNPanelProps {
  onPushHistory: (expr: string, res: string) => void;
}

export const BaseNPanel: React.FC<BaseNPanelProps> = ({ onPushHistory }) => {
  const [activeBase, setActiveBase] = useState<BaseNType>('DEC');
  const [wordBits, setWordBits] = useState<WordSize>(32);
  const [isSigned, setIsSigned] = useState(false);

  const [valueBig, setValueBig] = useState<bigint>(255n);
  const [rawInputStr, setRawInputStr] = useState('255');
  const [inputValid, setInputValid] = useState(true);

  const [operandBig, setOperandBig] = useState<bigint>(15n);
  const [operandInputStr, setOperandInputStr] = useState('15');
  const [operandValid, setOperandValid] = useState(true);

  // ASCII Inspector State
  const [asciiText, setAsciiText] = useState('CALC');
  const [asciiHex, setAsciiHex] = useState('43 41 4C 43');

  const handleInputChange = (str: string) => {
    setRawInputStr(str);
    const parsed = tryParseBaseNInput(str, activeBase, wordBits);
    setInputValid(parsed.valid);
    if (parsed.valid) {
      setValueBig(parsed.value);
    }
  };

  const handleOperandChange = (str: string) => {
    setOperandInputStr(str);
    const parsed = tryParseBaseNInput(str, activeBase, wordBits);
    setOperandValid(parsed.valid);
    if (parsed.valid) {
      setOperandBig(parsed.value);
    }
  };

  const handleBaseChange = (base: BaseNType) => {
    setActiveBase(base);
    setRawInputStr(formatBaseN(valueBig, base, wordBits, isSigned));
    setOperandInputStr(formatBaseN(operandBig, base, wordBits, isSigned));
    setInputValid(true);
    setOperandValid(true);
  };

  const handleWordBitsChange = (b: WordSize) => {
    const maskedVal = maskToWord(valueBig, b);
    const maskedOp = maskToWord(operandBig, b);
    setWordBits(b);
    setValueBig(maskedVal);
    setOperandBig(maskedOp);
    setRawInputStr(formatBaseN(maskedVal, activeBase, b, isSigned));
    setOperandInputStr(formatBaseN(maskedOp, activeBase, b, isSigned));
    setInputValid(true);
    setOperandValid(true);
  };

  const handleSignedToggle = () => {
    const nextSigned = !isSigned;
    setIsSigned(nextSigned);
    setRawInputStr(formatBaseN(valueBig, activeBase, wordBits, nextSigned));
    setOperandInputStr(formatBaseN(operandBig, activeBase, wordBits, nextSigned));
    setInputValid(true);
    setOperandValid(true);
  };

  const handleBitToggle = (bitIdx: number) => {
    const updated = toggleBit(valueBig, bitIdx, wordBits);
    setValueBig(updated);
    setRawInputStr(formatBaseN(updated, activeBase, wordBits, isSigned));
    setInputValid(true);
  };

  const handleSetConstantBits = (nextVal: bigint) => {
    const masked = maskToWord(nextVal, wordBits);
    setValueBig(masked);
    setRawInputStr(formatBaseN(masked, activeBase, wordBits, isSigned));
    setInputValid(true);
  };

  const handleOp = (op: BitwiseOp) => {
    const prevStr = formatBaseN(valueBig, activeBase, wordBits, isSigned);
    const opBStr = formatBaseN(operandBig, activeBase, wordBits, isSigned);
    const res = executeBitwise(valueBig, operandBig, op, wordBits);
    const resStr = formatBaseN(res, activeBase, wordBits, isSigned);
    setValueBig(res);
    setRawInputStr(resStr);
    setInputValid(true);
    const expr = op === 'NOT' ? `NOT ${prevStr} (${activeBase}, ${wordBits}b)` : `${prevStr} ${op} ${opBStr} (${activeBase}, ${wordBits}b)`;
    onPushHistory(expr, resStr);
  };

  const hexVal = formatBaseN(valueBig, 'HEX', wordBits, isSigned);
  const decVal = formatBaseN(valueBig, 'DEC', wordBits, isSigned);
  const octVal = formatBaseN(valueBig, 'OCT', wordBits, isSigned);
  const binVal = formatBaseN(valueBig, 'BIN', wordBits, isSigned);

  const bitsArray = Array.from({ length: wordBits }, (_, i) => wordBits - 1 - i);

  const validCharsHint: Record<BaseNType, string> = {
    HEX: '0-9, A-F (optional 0x prefix)',
    DEC: 'Digits 0-9 (optional leading -)',
    OCT: 'Digits 0-7 (optional 0o prefix)',
    BIN: 'Bits 0-1 (optional 0b prefix)',
  };

  return (
    <div className="w-full space-y-3 bg-transparent text-slate-900">
      {/* Settings Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Word Size */}
          <div className="flex items-center gap-1 bg-slate-200 p-0.5 rounded-lg border border-slate-300 text-xs">
            {([8, 16, 32, 64] as WordSize[]).map(b => (
              <button
                key={b}
                onClick={() => handleWordBitsChange(b)}
                className={`px-2 py-0.5 rounded-md font-mono transition ${
                  wordBits === b ? 'bg-cyan-600 text-white font-bold' : 'text-slate-700 hover:bg-slate-300/60'
                }`}
              >
                {b}-Bit
              </button>
            ))}
          </div>

          {/* Signed / Unsigned Toggle */}
          <button
            onClick={handleSignedToggle}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition ${
              isSigned ? 'bg-amber-100 text-amber-900 border-amber-300 font-bold' : 'bg-slate-200 text-slate-700 border-slate-300 hover:bg-slate-300/70'
            }`}
          >
            {isSigned ? "Signed (Two's Comp)" : 'Unsigned'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          <button
            onClick={() => handleSetConstantBits(0n)}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-semibold transition"
          >
            Zero (0)
          </button>
          <button
            onClick={() => handleSetConstantBits(getWordMask(wordBits))}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-semibold transition"
          >
            All 1s
          </button>
        </div>
      </div>

      {/* Synchronized Base Representations Box */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono tabular-nums">
        {(
          [
            { base: 'HEX' as BaseNType, val: hexVal, small: false },
            { base: 'DEC' as BaseNType, val: decVal, small: false },
            { base: 'OCT' as BaseNType, val: octVal, small: false },
            { base: 'BIN' as BaseNType, val: binVal, small: true },
          ] as const
        ).map(item => (
          <button
            key={item.base}
            type="button"
            onClick={() => handleBaseChange(item.base)}
            className={`p-3 rounded-xl border transition cursor-pointer flex flex-col gap-1.5 text-left ${
              activeBase === item.base
                ? 'bg-cyan-50 border-cyan-400 shadow-2xs'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between w-full text-[10px] uppercase font-bold text-slate-500">
              <span>{item.base}</span>
              {activeBase === item.base && (
                <span className="text-[9px] text-cyan-700 bg-cyan-100 px-1.5 py-0.5 rounded font-bold">Active</span>
              )}
            </div>
            <div
              className={`font-mono font-bold tracking-wider select-all break-all text-slate-800 leading-relaxed ${
                item.small ? 'text-[11px] md:text-xs font-semibold' : 'text-xs md:text-sm'
              }`}
            >
              {item.val}
            </div>
          </button>
        ))}
      </div>

      {/* Input box */}
      <div className="space-y-1">
        <label className="text-xs text-slate-600 block font-semibold">
          Active Input ({activeBase}):
        </label>
        <input
          type="text"
          value={rawInputStr}
          onChange={e => handleInputChange(e.target.value)}
          className={`w-full bg-white border rounded-lg px-3 py-2 font-mono text-base text-slate-900 font-bold outline-hidden tracking-wider transition ${
            inputValid ? 'border-slate-300 focus:border-cyan-600' : 'border-rose-400 bg-rose-50/40 focus:border-rose-600'
          }`}
        />
        {!inputValid && (
          <div className="flex items-center gap-1.5 text-[11px] text-rose-600 font-medium">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            <span>Invalid {activeBase} literal. Allowed: {validCharsHint[activeBase]}.</span>
          </div>
        )}
      </div>

      {/* Interactive Bit Toggle Grid */}
      <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-600 font-medium">
          <span>Interactive Bit Toggle Grid ({wordBits} Bits)</span>
          <span className="text-slate-400">Click any bit to flip 0 ↔ 1</span>
        </div>

        <div className="grid grid-cols-8 gap-1.5 font-mono text-center text-xs">
          {bitsArray.map(bitIdx => {
            const isSet = (valueBig & (1n << BigInt(bitIdx))) !== 0n;
            return (
              <button
                key={bitIdx}
                onClick={() => handleBitToggle(bitIdx)}
                className={`py-1.5 rounded-md border flex flex-col items-center justify-center transition ${
                  isSet
                    ? 'bg-cyan-600 text-white border-cyan-600 font-bold shadow-2xs'
                    : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                }`}
              >
                <span className="text-[9px] opacity-75">{bitIdx}</span>
                <span className="text-sm font-bold">{isSet ? '1' : '0'}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bitwise & Base-N Arithmetic Operations */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-600 font-semibold">Second Operand B ({activeBase}):</span>
          <input
            type="text"
            value={operandInputStr}
            onChange={e => handleOperandChange(e.target.value)}
            className={`w-44 bg-white border rounded-lg px-2.5 py-1 text-xs font-mono text-slate-900 font-bold outline-hidden transition ${
              operandValid ? 'border-slate-300 focus:border-cyan-600' : 'border-rose-400 bg-rose-50/40'
            }`}
          />
          {!operandValid && (
            <span className="text-[11px] text-rose-600 font-medium">Invalid {activeBase} operand</span>
          )}
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 text-xs font-bold font-mono">
          {(['ADD', 'SUB', 'MUL', 'AND', 'OR', 'XOR', 'XNOR', 'NOT', 'SHL', 'SHR', 'ASR', 'ROL', 'ROR'] as BitwiseOp[]).map(op => (
            <button
              key={op}
              onClick={() => handleOp(op)}
              className="py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg border border-slate-300 transition"
            >
              {op}
            </button>
          ))}
        </div>
      </div>

      {/* ASCII String Inspector */}
      <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
        <div className="text-xs font-bold text-slate-700">ASCII / Hex Text Inspector</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs font-mono">
          <div>
            <label className="text-[11px] font-sans text-slate-500 block mb-0.5">Text String:</label>
            <input
              type="text"
              value={asciiText}
              onChange={e => {
                const val = e.target.value;
                setAsciiText(val);
                setAsciiHex(textToHexASCII(val));
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
            />
          </div>
          <div>
            <label className="text-[11px] font-sans text-slate-500 block mb-0.5">ASCII Hex Bytes:</label>
            <input
              type="text"
              value={asciiHex}
              onChange={e => {
                const val = e.target.value;
                setAsciiHex(val);
                setAsciiText(hexASCIIToText(val));
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-slate-900 font-bold outline-hidden focus:border-cyan-600"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
