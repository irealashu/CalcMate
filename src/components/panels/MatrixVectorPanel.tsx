import React, { useState } from 'react';
import { AngleUnit } from '../../types/calculator';
import { Shuffle } from 'lucide-react';
import {
  addMatrices,
  angleBetweenVectors,
  crossProduct,
  determinantMatrix,
  dotProduct,
  eigenvalues2x2,
  invertMatrix,
  Matrix,
  matrixPower,
  multiplyMatrices,
  subtractMatrices,
  transposeMatrix,
  Vector,
  vectorMagnitude,
  vectorProjection,
} from '../../utils/matrixVectorEngine';

interface MatrixVectorPanelProps {
  angleUnit: AngleUnit;
  onPushHistory: (expr: string, res: string) => void;
}

function formatCell(val: number): string {
  if (Math.abs(val) < 1e-10) return '0';
  return Number(val.toFixed(6)).toString();
}

function resizeMatrixStrings(prev: string[][], rows: number, cols: number): string[][] {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => (prev[r]?.[c] !== undefined ? prev[r][c] : '0'))
  );
}

export const MatrixVectorPanel: React.FC<MatrixVectorPanelProps> = ({ angleUnit, onPushHistory }) => {
  const [subTab, setSubTab] = useState<'MATRIX' | 'VECTOR'>('MATRIX');

  // Matrix State (stored as strings for clean decimal input)
  const [matARows, setMatARows] = useState(2);
  const [matACols, setMatACols] = useState(2);
  const [matrixA, setMatrixA] = useState<string[][]>([
    ['1', '2'],
    ['3', '4'],
  ]);

  const [matBRows, setMatBRows] = useState(2);
  const [matBCols, setMatBCols] = useState(2);
  const [matrixB, setMatrixB] = useState<string[][]>([
    ['5', '6'],
    ['7', '8'],
  ]);

  const [matrixResult, setMatrixResult] = useState<Matrix | null>(null);
  const [matrixResultLabel, setMatrixResultLabel] = useState<string>('Result Matrix');
  const [matError, setMatError] = useState<string | null>(null);
  const [eigenResultText, setEigenResultText] = useState<string | null>(null);

  // Vector State
  const [vecU, setVecU] = useState<string[]>(['1', '2', '3']);
  const [vecV, setVecV] = useState<string[]>(['4', '5', '6']);
  const [vecResultText, setVecResultText] = useState<string | null>(null);
  const [vecError, setVecError] = useState<string | null>(null);

  const cleanNum = (v: string): number => {
    const p = parseFloat(v.trim());
    return isNaN(p) ? 0 : p;
  };

  const cleanMat = (m: string[][]): Matrix => m.map(row => row.map(cleanNum));
  const cleanVec = (v: string[]): Vector => v.map(cleanNum);

  const handleUpdateMatA = (r: number, c: number, strVal: string) => {
    setMatrixA(prev => {
      const clone = prev.map(row => [...row]);
      clone[r][c] = strVal;
      return clone;
    });
  };

  const handleUpdateMatB = (r: number, c: number, strVal: string) => {
    setMatrixB(prev => {
      const clone = prev.map(row => [...row]);
      clone[r][c] = strVal;
      return clone;
    });
  };

  const handleResizeMatrixA = (r: number, c: number) => {
    setMatARows(r);
    setMatACols(c);
    setMatrixA(prev => resizeMatrixStrings(prev, r, c));
    setMatrixResult(null);
    setEigenResultText(null);
    setMatError(null);
  };

  const handleResizeMatrixB = (r: number, c: number) => {
    setMatBRows(r);
    setMatBCols(c);
    setMatrixB(prev => resizeMatrixStrings(prev, r, c));
    setMatrixResult(null);
    setMatError(null);
  };

  const handleSwapAB = () => {
    const tempA = matrixA;
    const tempAR = matARows;
    const tempAC = matACols;

    setMatrixA(matrixB);
    setMatARows(matBRows);
    setMatACols(matBCols);

    setMatrixB(tempA);
    setMatBRows(tempAR);
    setMatBCols(tempAC);

    setMatrixResult(null);
    setMatError(null);
    setEigenResultText(null);
  };

  const loadMatrixPreset = (target: 'A' | 'B', type: 'IDENTITY' | 'ZERO' | 'RANDOM') => {
    const rows = target === 'A' ? matARows : matBRows;
    const cols = target === 'A' ? matACols : matBCols;
    const newMat: string[][] = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        if (type === 'IDENTITY') return r === c ? '1' : '0';
        if (type === 'RANDOM') return String(Math.floor(Math.random() * 10) - 4);
        return '0';
      })
    );

    if (target === 'A') setMatrixA(newMat);
    else setMatrixB(newMat);
    setMatrixResult(null);
    setMatError(null);
    setEigenResultText(null);
  };

  const loadVectorPreset = (target: 'U' | 'V', type: 'I' | 'J' | 'K' | 'RANDOM') => {
    const next =
      type === 'I'
        ? ['1', '0', '0']
        : type === 'J'
        ? ['0', '1', '0']
        : type === 'K'
        ? ['0', '0', '1']
        : [
            String(Math.floor(Math.random() * 12) - 5),
            String(Math.floor(Math.random() * 12) - 5),
            String(Math.floor(Math.random() * 12) - 5),
          ];
    if (target === 'U') setVecU(next);
    else setVecV(next);
    setVecResultText(null);
    setVecError(null);
  };

  const executeMatOp = (opName: string, fn: (mA: Matrix, mB: Matrix) => Matrix | number) => {
    setMatError(null);
    setEigenResultText(null);
    try {
      const mA = cleanMat(matrixA);
      const mB = cleanMat(matrixB);
      const res = fn(mA, mB);
      setMatrixResultLabel(opName);
      if (typeof res === 'number') {
        setMatrixResult([[res]]);
        onPushHistory(opName, formatCell(res));
      } else {
        setMatrixResult(res);
        onPushHistory(opName, JSON.stringify(res.map(row => row.map(v => Number(v.toFixed(4))))));
      }
    } catch (err: any) {
      setMatError(err.message);
      setMatrixResult(null);
    }
  };

  const executeSingleMatAOp = (opName: string, fn: (mA: Matrix) => Matrix | number) => {
    setMatError(null);
    setEigenResultText(null);
    try {
      const mA = cleanMat(matrixA);
      const res = fn(mA);
      setMatrixResultLabel(opName);
      if (typeof res === 'number') {
        setMatrixResult([[res]]);
        onPushHistory(opName, formatCell(res));
      } else {
        setMatrixResult(res);
        onPushHistory(opName, JSON.stringify(res.map(row => row.map(v => Number(v.toFixed(4))))));
      }
    } catch (err: any) {
      setMatError(err.message);
      setMatrixResult(null);
    }
  };

  const handleEigenA = () => {
    setMatError(null);
    setMatrixResult(null);
    try {
      const mA = cleanMat(matrixA);
      const res = eigenvalues2x2(mA);
      const fmtEigen = (c: { re: number; im: number }) => {
        const re = formatCell(c.re);
        const imAbs = formatCell(Math.abs(c.im));
        if (Math.abs(c.im) < 1e-10) return re;
        const sign = c.im > 0 ? ' + ' : ' − ';
        return `${re}${sign}${imAbs === '1' ? '' : imAbs}i`;
      };
      const l1Str = fmtEigen(res.lambda1);
      const l2Str = fmtEigen(res.lambda2);
      setEigenResultText(`λ₁ = ${l1Str},   λ₂ = ${l2Str}`);
      onPushHistory('Eigen(A)', `λ₁=${l1Str}, λ₂=${l2Str}`);
    } catch (err: any) {
      setMatError(err.message);
    }
  };

  // Vector ops
  const handleDotProduct = () => {
    setVecError(null);
    const res = dotProduct(cleanVec(vecU), cleanVec(vecV));
    setVecResultText(`Dot Product (u · v) = ${formatCell(res)}`);
    onPushHistory('u · v', formatCell(res));
  };

  const handleCrossProduct = () => {
    setVecError(null);
    try {
      const res = crossProduct(cleanVec(vecU), cleanVec(vecV));
      const str = `[${res.map(formatCell).join(', ')}]`;
      setVecResultText(`Cross Product (u × v) = ${str}`);
      onPushHistory('u × v', str);
    } catch (err: any) {
      setVecResultText(null);
      setVecError(err.message);
    }
  };

  const handleMagnitude = (target: 'U' | 'V') => {
    setVecError(null);
    const vec = target === 'U' ? cleanVec(vecU) : cleanVec(vecV);
    const res = vectorMagnitude(vec);
    const label = target === 'U' ? '|u|' : '|v|';
    setVecResultText(`${label} = ${formatCell(res)}`);
    onPushHistory(label, formatCell(res));
  };

  const handleAngle = () => {
    setVecError(null);
    try {
      const res = angleBetweenVectors(cleanVec(vecU), cleanVec(vecV), angleUnit);
      const unitLbl = angleUnit === 'DEG' ? '°' : angleUnit === 'RAD' ? ' rad' : ' grad';
      setVecResultText(`Angle ∠(u, v) = ${Number(res.toFixed(4))}${unitLbl}`);
      onPushHistory('∠(u, v)', `${Number(res.toFixed(4))}${unitLbl}`);
    } catch (err: any) {
      setVecResultText(null);
      setVecError(err.message);
    }
  };

  const handleProjection = () => {
    setVecError(null);
    try {
      const res = vectorProjection(cleanVec(vecU), cleanVec(vecV));
      const str = `[${res.map(formatCell).join(', ')}]`;
      setVecResultText(`Projᵥ(u) = ${str}`);
      onPushHistory('Projᵥ(u)', str);
    } catch (err: any) {
      setVecResultText(null);
      setVecError(err.message);
    }
  };

  return (
    <div className="w-full space-y-3 bg-transparent text-slate-900">
      {/* Sub tabs */}
      <div className="flex items-center gap-1 border-b border-slate-200 pb-2 text-xs font-semibold">
        <button
          onClick={() => setSubTab('MATRIX')}
          className={`px-3 py-1.5 rounded-lg transition ${
            subTab === 'MATRIX' ? 'bg-cyan-600 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
          }`}
        >
          Matrix Operations
        </button>
        <button
          onClick={() => setSubTab('VECTOR')}
          className={`px-3 py-1.5 rounded-lg transition ${
            subTab === 'VECTOR' ? 'bg-cyan-600 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200'
          }`}
        >
          3D Vectors
        </button>
      </div>

      {subTab === 'MATRIX' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Matrix A */}
            <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-cyan-800 uppercase tracking-wider">Matrix A</span>
                <select
                  value={`${matARows}x${matACols}`}
                  onChange={e => {
                    const [r, c] = e.target.value.split('x').map(Number);
                    handleResizeMatrixA(r, c);
                  }}
                  className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-[11px] font-mono font-bold text-slate-800 outline-hidden"
                >
                  <option value="2x2">2 × 2</option>
                  <option value="2x3">2 × 3</option>
                  <option value="3x2">3 × 2</option>
                  <option value="3x3">3 × 3</option>
                  <option value="4x4">4 × 4</option>
                </select>
              </div>

              <div className="flex items-center gap-1 pb-2 border-b border-slate-100 text-[10px]">
                <span className="text-slate-400 font-bold uppercase mr-1">Presets:</span>
                <button onClick={() => loadMatrixPreset('A', 'IDENTITY')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 hover:text-cyan-800 border border-slate-200 rounded font-medium">Identity</button>
                <button onClick={() => loadMatrixPreset('A', 'ZERO')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 hover:text-cyan-800 border border-slate-200 rounded font-medium">Zero</button>
                <button onClick={() => loadMatrixPreset('A', 'RANDOM')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 hover:text-cyan-800 border border-slate-200 rounded font-medium">Random</button>
              </div>

              <div className="grid gap-1.5 font-mono text-center">
                {matrixA.map((row, r) => (
                  <div key={r} className="flex gap-1.5 justify-center">
                    {row.map((val, c) => (
                      <input
                        key={c}
                        type="text"
                        value={val}
                        onChange={e => handleUpdateMatA(r, c, e.target.value)}
                        className="w-14 bg-slate-50 border border-slate-300 rounded-lg py-1.5 text-center font-mono text-xs text-slate-900 outline-hidden focus:border-cyan-600 focus:bg-white font-bold"
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>

            {/* Matrix B */}
            <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Matrix B</span>
                <select
                  value={`${matBRows}x${matBCols}`}
                  onChange={e => {
                    const [r, c] = e.target.value.split('x').map(Number);
                    handleResizeMatrixB(r, c);
                  }}
                  className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-[11px] font-mono font-bold text-slate-800 outline-hidden"
                >
                  <option value="2x2">2 × 2</option>
                  <option value="2x3">2 × 3</option>
                  <option value="3x2">3 × 2</option>
                  <option value="3x3">3 × 3</option>
                  <option value="4x4">4 × 4</option>
                </select>
              </div>

              <div className="flex items-center gap-1 pb-2 border-b border-slate-100 text-[10px]">
                <span className="text-slate-400 font-bold uppercase mr-1">Presets:</span>
                <button onClick={() => loadMatrixPreset('B', 'IDENTITY')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 hover:text-cyan-800 border border-slate-200 rounded font-medium">Identity</button>
                <button onClick={() => loadMatrixPreset('B', 'ZERO')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 hover:text-cyan-800 border border-slate-200 rounded font-medium">Zero</button>
                <button onClick={() => loadMatrixPreset('B', 'RANDOM')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 hover:text-cyan-800 border border-slate-200 rounded font-medium">Random</button>
              </div>

              <div className="grid gap-1.5 font-mono text-center">
                {matrixB.map((row, r) => (
                  <div key={r} className="flex gap-1.5 justify-center">
                    {row.map((val, c) => (
                      <input
                        key={c}
                        type="text"
                        value={val}
                        onChange={e => handleUpdateMatB(r, c, e.target.value)}
                        className="w-14 bg-slate-50 border border-slate-300 rounded-lg py-1.5 text-center font-mono text-xs text-slate-900 outline-hidden focus:border-cyan-600 focus:bg-white font-bold"
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-200/60 rounded-xl">
            <button
              onClick={handleSwapAB}
              className="px-2.5 py-1.5 text-[11px] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-slate-800 font-bold flex items-center gap-1 transition shadow-2xs"
              title="Swap Matrix A and B"
            >
              <Shuffle className="w-3 h-3 text-cyan-600" />
              <span>Swap A ↔ B</span>
            </button>

            <span className="w-px h-4 bg-slate-300 mx-0.5" />

            <button onClick={() => executeMatOp('A + B', addMatrices)} className="px-2.5 py-1.5 text-[11px] bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-bold transition shadow-2xs">A + B</button>
            <button onClick={() => executeMatOp('A − B', subtractMatrices)} className="px-2.5 py-1.5 text-[11px] bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-bold transition shadow-2xs">A − B</button>
            <button onClick={() => executeMatOp('A × B', multiplyMatrices)} className="px-2.5 py-1.5 text-[11px] bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg font-bold transition shadow-2xs">A × B</button>
            <button onClick={() => executeSingleMatAOp('det(A)', determinantMatrix)} className="px-2.5 py-1.5 text-[11px] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-slate-800 font-bold transition shadow-2xs">det(A)</button>
            <button onClick={() => executeSingleMatAOp('A⁻¹', invertMatrix)} className="px-2.5 py-1.5 text-[11px] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-slate-800 font-bold transition shadow-2xs">A⁻¹</button>
            <button onClick={() => executeSingleMatAOp('Aᵀ', transposeMatrix)} className="px-2.5 py-1.5 text-[11px] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-slate-800 font-bold transition shadow-2xs">Aᵀ</button>
            <button onClick={() => executeSingleMatAOp('A²', m => matrixPower(m, 2))} className="px-2.5 py-1.5 text-[11px] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-slate-800 font-bold transition shadow-2xs">A²</button>
            <button onClick={() => executeSingleMatAOp('A³', m => matrixPower(m, 3))} className="px-2.5 py-1.5 text-[11px] bg-white border border-slate-300 hover:bg-slate-100 rounded-lg text-slate-800 font-bold transition shadow-2xs">A³</button>
            {matARows === 2 && matACols === 2 && (
              <button onClick={handleEigenA} className="px-2.5 py-1.5 text-[11px] bg-cyan-50 hover:bg-cyan-100 border border-cyan-300 text-cyan-800 rounded-lg font-bold transition shadow-2xs">
                Eigen(A)
              </button>
            )}
          </div>

          {matrixResult && (
            <div className="p-3.5 bg-cyan-50 border border-cyan-200 rounded-xl font-mono tabular-nums text-xs space-y-1.5">
              <div className="text-[10px] uppercase font-bold text-cyan-800">{matrixResultLabel}:</div>
              <div className="flex flex-col gap-1 items-center py-2 bg-white rounded-lg border border-cyan-100 overflow-x-auto">
                {matrixResult.map((row, idx) => (
                  <div key={idx} className="flex gap-4 font-bold text-slate-900 text-sm">
                    {row.map((val, cIdx) => (
                      <span key={cIdx} className="min-w-14 text-center">
                        {formatCell(val)}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {eigenResultText && (
            <div className="p-3.5 bg-cyan-50 border border-cyan-200 rounded-xl font-mono tabular-nums text-xs">
              <div className="text-[10px] uppercase font-bold text-cyan-800">2×2 Eigenvalues of A:</div>
              <div className="font-bold text-cyan-950 text-sm pt-1">{eigenResultText}</div>
            </div>
          )}

          {matError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl font-mono text-xs text-rose-800">
              {matError}
            </div>
          )}
        </div>
      )}

      {subTab === 'VECTOR' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Vector u */}
            <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
              <span className="text-xs font-bold text-cyan-800 uppercase tracking-wider block">Vector u</span>

              <div className="flex gap-1 pb-2 border-b border-slate-100 text-[10px]">
                <span className="text-slate-400 font-bold uppercase mr-1">Presets:</span>
                <button onClick={() => loadVectorPreset('U', 'I')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 border border-slate-200 rounded font-medium">î</button>
                <button onClick={() => loadVectorPreset('U', 'J')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 border border-slate-200 rounded font-medium">ĵ</button>
                <button onClick={() => loadVectorPreset('U', 'K')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 border border-slate-200 rounded font-medium">k̂</button>
                <button onClick={() => loadVectorPreset('U', 'RANDOM')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 border border-slate-200 rounded font-medium">Random</button>
              </div>

              <div className="flex gap-2 font-mono items-center">
                {vecU.map((val, idx) => (
                  <div key={idx} className="flex flex-col items-center flex-1">
                    <span className="text-[10px] text-slate-500 mb-0.5">{['î (x)', 'ĵ (y)', 'k̂ (z)'][idx]}</span>
                    <input
                      type="text"
                      value={val}
                      onChange={e => {
                        const str = e.target.value;
                        setVecU(prev => {
                          const clone = [...prev];
                          clone[idx] = str;
                          return clone;
                        });
                      }}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg py-1.5 text-center text-xs text-slate-900 outline-hidden focus:border-cyan-600 focus:bg-white font-bold"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Vector v */}
            <div className="p-3 bg-white border border-slate-200 rounded-xl space-y-2">
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block">Vector v</span>

              <div className="flex gap-1 pb-2 border-b border-slate-100 text-[10px]">
                <span className="text-slate-400 font-bold uppercase mr-1">Presets:</span>
                <button onClick={() => loadVectorPreset('V', 'I')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 border border-slate-200 rounded font-medium">î</button>
                <button onClick={() => loadVectorPreset('V', 'J')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 border border-slate-200 rounded font-medium">ĵ</button>
                <button onClick={() => loadVectorPreset('V', 'K')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 border border-slate-200 rounded font-medium">k̂</button>
                <button onClick={() => loadVectorPreset('V', 'RANDOM')} className="px-2 py-0.5 bg-slate-50 hover:bg-cyan-50 text-slate-600 border border-slate-200 rounded font-medium">Random</button>
              </div>

              <div className="flex gap-2 font-mono items-center">
                {vecV.map((val, idx) => (
                  <div key={idx} className="flex flex-col items-center flex-1">
                    <span className="text-[10px] text-slate-500 mb-0.5">{['î (x)', 'ĵ (y)', 'k̂ (z)'][idx]}</span>
                    <input
                      type="text"
                      value={val}
                      onChange={e => {
                        const str = e.target.value;
                        setVecV(prev => {
                          const clone = [...prev];
                          clone[idx] = str;
                          return clone;
                        });
                      }}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg py-1.5 text-center text-xs text-slate-900 outline-hidden focus:border-cyan-600 focus:bg-white font-bold"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-200/60 rounded-xl text-xs">
            <button onClick={handleDotProduct} className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-bold transition shadow-2xs">Dot (u · v)</button>
            <button onClick={handleCrossProduct} className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-bold transition shadow-2xs">Cross (u × v)</button>
            <button onClick={() => handleMagnitude('U')} className="px-3 py-1.5 bg-white border border-slate-300 text-slate-800 rounded-lg font-bold hover:bg-slate-50 transition shadow-2xs">|u|</button>
            <button onClick={() => handleMagnitude('V')} className="px-3 py-1.5 bg-white border border-slate-300 text-slate-800 rounded-lg font-bold hover:bg-slate-50 transition shadow-2xs">|v|</button>
            <button onClick={handleAngle} className="px-3 py-1.5 bg-white border border-slate-300 text-slate-800 rounded-lg font-bold hover:bg-slate-50 transition shadow-2xs">Angle ({angleUnit})</button>
            <button onClick={handleProjection} className="px-3 py-1.5 bg-white border border-slate-300 text-slate-800 rounded-lg font-bold hover:bg-slate-50 transition shadow-2xs">Projᵥ(u)</button>
          </div>

          {vecError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl font-mono text-xs text-rose-800">
              {vecError}
            </div>
          )}

          {vecResultText && (
            <div className="p-3.5 bg-cyan-50 border border-cyan-200 rounded-xl font-mono tabular-nums text-sm font-bold text-cyan-950">
              {vecResultText}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
