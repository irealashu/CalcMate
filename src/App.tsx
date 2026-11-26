import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Atom,
  BarChart3,
  Binary,
  Calculator,
  Compass,
  Equal,
  Grid3X3,
  LineChart,
  Orbit,
  Sigma,
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { DisplayLCD } from './components/DisplayLCD';
import { KeypadMatrix } from './components/KeypadMatrix';
import { MemoryAndHistoryDrawer } from './components/MemoryAndHistoryDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';

import { CalculusPanel } from './components/panels/CalculusPanel';
import { EquationsPanel } from './components/panels/EquationsPanel';
import { MatrixVectorPanel } from './components/panels/MatrixVectorPanel';
import { ComplexPanel } from './components/panels/ComplexPanel';
import { StatisticsPanel } from './components/panels/StatisticsPanel';
import { BaseNPanel } from './components/panels/BaseNPanel';
import { ConstantsPanel } from './components/panels/ConstantsPanel';
import { ConverterPanel } from './components/panels/ConverterPanel';
import { GraphPlotterPanel } from './components/panels/GraphPlotterPanel';
import { QuantumMechanicsPanel } from './components/panels/QuantumMechanicsPanel';

import {
  AngleUnit,
  CalculatorMode,
  DisplayFormat,
  HistoryItem,
  MemoryRegisterKey,
  MemoryRegisters,
} from './types/calculator';
import { evaluateExpression } from './utils/scientificEngine';

const STORAGE_KEY_REGS = 'calc_memory_registers_v1';
const STORAGE_KEY_HIST = 'calc_history_items_v1';

const SIDEBAR_MODES: {
  id: CalculatorMode;
  label: string;
  desc: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'SCIENTIFIC', label: 'Scientific Keypad', desc: 'Natural textbook syntax math', Icon: Calculator },
  { id: 'CALCULUS', label: 'Calculus Solvers', desc: 'Derivatives, integrals, limits, Newton', Icon: Sigma },
  { id: 'GRAPH_PLOTTER', label: '2D Graph Plotter', desc: 'Interactive coordinate graphing canvas', Icon: LineChart },
  { id: 'EQUATIONS', label: 'Equation Solvers', desc: 'Linear systems, polynomial roots', Icon: Equal },
  { id: 'MATRIX_VECTOR', label: 'Matrices & Vectors', desc: 'Inverses, eigenvalues, dot & cross', Icon: Grid3X3 },
  { id: 'COMPLEX', label: 'Complex Numbers', desc: 'Cartesian & polar arithmetic', Icon: Orbit },
  { id: 'STATISTICS', label: 'Statistics & Regress', desc: 'Scatter plots, regressions, t-tests', Icon: BarChart3 },
  { id: 'BASE_N', label: 'Base-N Programmer', desc: 'HEX/DEC/OCT/BIN bitwise & ASCII', Icon: Binary },
  { id: 'CONSTANTS', label: 'Physical Constants', desc: 'Universal scientific constants catalog', Icon: Compass },
  { id: 'CONVERTER', label: 'Unit Converter', desc: 'Physical units conversion utility', Icon: ArrowLeftRight },
  { id: 'QUANTUM', label: 'Quantum Mechanics', desc: 'Photons, de Broglie, box, spectra', Icon: Atom },
];

export default function App() {
  const [mode, setMode] = useState<CalculatorMode>('SCIENTIFIC');
  const [angleUnit, setAngleUnit] = useState<AngleUnit>('DEG');
  const [displayFormat, setDisplayFormat] = useState<DisplayFormat>('DECIMAL');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);

  // Expression Buffer & Cursor Position
  const [expression, setExpression] = useState<string>('');
  const [cursorPos, setCursorPos] = useState<number>(0);

  // Key Modifiers
  const [shiftActive, setShiftActive] = useState<boolean>(false);
  const [alphaActive, setAlphaActive] = useState<boolean>(false);

  // Drawers
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [drawerTab, setDrawerTab] = useState<'MEMORY' | 'HISTORY'>('MEMORY');

  // Registers & History with localStorage persistence
  const [registers, setRegisters] = useState<MemoryRegisters>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_REGS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, M: 0, X: 0, Y: 0, Ans: 0 };
  });

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_HIST);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_REGS, JSON.stringify(registers));
    } catch {}
  }, [registers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_HIST, JSON.stringify(history));
    } catch {}
  }, [history]);

  // Live evaluation
  const evalResult = evaluateExpression(expression, angleUnit, registers);

  const pushHistory = useCallback(
    (expr: string, res: string, numericVal?: number) => {
      if (!expr || expr.trim() === '') return;
      const newItem: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        expression: expr,
        result: res,
        numericValue: numericVal,
        mode,
        timestamp: Date.now(),
      };
      setHistory(prev => [newItem, ...prev].slice(0, 100));
    },
    [mode]
  );

  const handleKeyPress = useCallback(
    (key: string) => {
      setExpression(prev => {
        const clamped = Math.min(Math.max(0, cursorPos), prev.length);
        return prev.slice(0, clamped) + key + prev.slice(clamped);
      });
      setCursorPos(prev => prev + key.length);

      setShiftActive(false);
      setAlphaActive(false);
    },
    [cursorPos]
  );

  const handleClear = useCallback(() => {
    setExpression('');
    setCursorPos(0);
    setShiftActive(false);
    setAlphaActive(false);
  }, []);

  const handleDelete = useCallback(() => {
    setExpression(prev => {
      if (prev.length === 0 || cursorPos === 0) return prev;
      const clamped = Math.min(cursorPos, prev.length);
      return prev.slice(0, clamped - 1) + prev.slice(clamped);
    });
    setCursorPos(prev => Math.max(0, prev - 1));
  }, [cursorPos]);

  const handleEvaluate = useCallback(() => {
    if (!expression || expression.trim() === '') return;
    if (evalResult.error) return;

    const val = evalResult.value;
    const strRes = evalResult.remainder
      ? `${evalResult.remainder.quotient} R ${evalResult.remainder.rem}`
      : val.toString();

    setRegisters(prev => ({ ...prev, Ans: val }));
    pushHistory(expression, strRes, val);
  }, [expression, evalResult, pushHistory]);

  // Single centralized global keyboard handler (no duplicate listeners)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isSidebarOpen) {
          e.preventDefault();
          setIsSidebarOpen(false);
          return;
        }
        if (isDrawerOpen) {
          e.preventDefault();
          setIsDrawerOpen(false);
          return;
        }
      }

      if (mode !== 'SCIENTIFIC' || isSidebarOpen || isDrawerOpen) {
        return;
      }

      const targetTag = (e.target as HTMLElement)?.tagName;
      if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') {
        if (e.key === 'Enter') {
          e.preventDefault();
          handleEvaluate();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleDelete();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCursorPos(prev => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCursorPos(prev => Math.min(expression.length, prev + 1));
      } else if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleKeyPress(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleKeyPress('.');
      } else if (e.key === '+') {
        e.preventDefault();
        handleKeyPress('+');
      } else if (e.key === '-') {
        e.preventDefault();
        handleKeyPress('-');
      } else if (e.key === '*') {
        e.preventDefault();
        handleKeyPress('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleKeyPress('÷');
      } else if (e.key === '^' || e.key === '(' || e.key === ')' || e.key === ',' || e.key === '!' || e.key === '%') {
        e.preventDefault();
        handleKeyPress(e.key);
      } else if (e.key === 's') {
        e.preventDefault();
        handleKeyPress('sin(');
      } else if (e.key === 'S') {
        e.preventDefault();
        handleKeyPress('asin(');
      } else if (e.key === 'c') {
        e.preventDefault();
        handleKeyPress('cos(');
      } else if (e.key === 'C') {
        e.preventDefault();
        handleKeyPress('acos(');
      } else if (e.key === 't') {
        e.preventDefault();
        handleKeyPress('tan(');
      } else if (e.key === 'T') {
        e.preventDefault();
        handleKeyPress('atan(');
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        handleKeyPress('log(');
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        handleKeyPress('ln(');
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        handleKeyPress('pi');
      } else if (e.key === 'q' || e.key === 'Q') {
        e.preventDefault();
        handleKeyPress('sqrt(');
      } else if (e.key === 'e') {
        e.preventDefault();
        handleKeyPress('e');
      } else if (e.key === 'E') {
        e.preventDefault();
        handleKeyPress('*10^');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, isSidebarOpen, isDrawerOpen, expression.length, handleEvaluate, handleDelete, handleClear, handleKeyPress]);

  const toggleDisplayFormat = () => {
    const formats: DisplayFormat[] = [
      'DECIMAL',
      'EXACT_FRACTION',
      'MIXED_FRACTION',
      'ENGINEERING',
      'SCIENTIFIC',
    ];
    const currIdx = formats.indexOf(displayFormat);
    const nextIdx = (currIdx + 1) % formats.length;
    setDisplayFormat(formats[nextIdx]);
  };

  const handleStoreVariable = (regKey: MemoryRegisterKey) => {
    if (!evalResult.error && !isNaN(evalResult.value) && isFinite(evalResult.value)) {
      setRegisters(prev => ({ ...prev, [regKey]: evalResult.value }));
    }
  };

  const isScientific = mode === 'SCIENTIFIC';

  return (
    <div
      className={`${
        isScientific ? 'h-dvh overflow-hidden' : 'min-h-screen'
      } flex flex-col font-sans antialiased workbench-bg text-slate-900 selection:bg-cyan-500/30 selection:text-cyan-900`}
    >
      {/* Header with Mode Breadcrumb & Menu Toggle */}
      <Navbar
        mode={mode}
        angleUnit={angleUnit}
        setAngleUnit={setAngleUnit}
        onOpenMemory={() => {
          setDrawerTab('MEMORY');
          setIsDrawerOpen(true);
        }}
        onOpenHistory={() => {
          setDrawerTab('HISTORY');
          setIsDrawerOpen(true);
        }}
        onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        isSidebarOpen={isSidebarOpen}
      />

      {/* Right-Aligned Workstation Menu Dropdown */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 flex justify-end items-start pt-12 pr-2 sm:pr-4">
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-slate-950/25 backdrop-blur-xs"
          />

          <aside className="relative flex flex-col w-64 max-w-[85vw] bg-white border border-slate-300/80 rounded-2xl p-1.5 shadow-[0_20px_50px_-12px_rgba(15,23,42,0.28)] animate-fade-in-up overflow-y-auto max-h-[82vh] overscroll-contain z-10 text-slate-800">
            <nav className="space-y-0.5">
              {SIDEBAR_MODES.map(m => {
                const isSelected = mode === m.id;
                const IconComp = m.Icon;
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      setMode(m.id);
                      setIsSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition duration-150 group border ${
                      isSelected
                        ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white border-cyan-600 shadow-xs font-bold'
                        : 'bg-white hover:bg-slate-50 text-slate-700 border-transparent hover:border-slate-200'
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition shrink-0 ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600 group-hover:bg-cyan-50 group-hover:text-cyan-700'
                      }`}
                    >
                      <IconComp className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate leading-tight">{m.label}</div>
                      <div
                        className={`text-[10px] truncate leading-tight mt-0.5 ${
                          isSelected ? 'text-cyan-100' : 'text-slate-400'
                        }`}
                      >
                        {m.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      {isScientific ? (
        <main className="flex-1 min-h-0 w-full max-w-6xl mx-auto p-2 sm:p-3 lg:p-4 flex items-center justify-center">
          <div className="w-full h-full max-h-[660px] hardware-chassis rounded-3xl p-2.5 sm:p-3.5 lg:p-4 flex flex-col gap-2.5 sm:gap-3.5">
            <DisplayLCD
              expression={expression}
              setExpression={setExpression}
              resultValue={evalResult.value}
              resultError={evalResult.error}
              remainder={evalResult.remainder}
              angleUnit={angleUnit}
              displayFormat={displayFormat}
              toggleDisplayFormat={toggleDisplayFormat}
              shiftActive={shiftActive}
              alphaActive={alphaActive}
              memoryM={registers.M}
              cursorPos={cursorPos}
              setCursorPos={setCursorPos}
            />

            <KeypadMatrix
              onKeyPress={handleKeyPress}
              onClear={handleClear}
              onDelete={handleDelete}
              onEvaluate={handleEvaluate}
              shiftActive={shiftActive}
              setShiftActive={setShiftActive}
              alphaActive={alphaActive}
              setAlphaActive={setAlphaActive}
              onStoreVariable={handleStoreVariable}
              registers={registers}
            />
          </div>
        </main>
      ) : (
        <div className="flex-1 w-full max-w-6xl mx-auto px-2.5 sm:px-4 py-3 sm:py-4 flex flex-col">
          <main className="flex-1 min-w-0 workbench-frame rounded-3xl p-3 sm:p-5">
            <div key={mode} className="animate-fade-in-up">
              {mode === 'CALCULUS' && (
                <CalculusPanel
                  angleUnit={angleUnit}
                  registers={registers}
                  onPushHistory={pushHistory}
                />
              )}

              {mode === 'EQUATIONS' && (
                <EquationsPanel onPushHistory={pushHistory} />
              )}

              {mode === 'MATRIX_VECTOR' && (
                <MatrixVectorPanel
                  angleUnit={angleUnit}
                  onPushHistory={pushHistory}
                />
              )}

              {mode === 'COMPLEX' && (
                <ComplexPanel
                  angleUnit={angleUnit}
                  onPushHistory={pushHistory}
                />
              )}

              {mode === 'STATISTICS' && (
                <StatisticsPanel onPushHistory={pushHistory} />
              )}

              {mode === 'BASE_N' && (
                <BaseNPanel onPushHistory={pushHistory} />
              )}

              {mode === 'GRAPH_PLOTTER' && (
                <GraphPlotterPanel
                  angleUnit={angleUnit}
                  registers={registers}
                />
              )}

              {mode === 'CONSTANTS' && (
                <ConstantsPanel
                  onInsertConstant={val => {
                    handleKeyPress(val.toString());
                    setMode('SCIENTIFIC');
                  }}
                />
              )}

              {mode === 'CONVERTER' && (
                <ConverterPanel
                  onInsertConstant={val => {
                    handleKeyPress(val.toString());
                    setMode('SCIENTIFIC');
                  }}
                />
              )}

              {mode === 'QUANTUM' && (
                <QuantumMechanicsPanel
                  angleUnit={angleUnit}
                  registers={registers}
                  onPushHistory={pushHistory}
                />
              )}
            </div>
          </main>
        </div>
      )}

      {/* Memory Registers & History Drawer */}
      <MemoryAndHistoryDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeTab={drawerTab}
        setActiveTab={setDrawerTab}
        registers={registers}
        setRegisters={setRegisters}
        history={history}
        onClearHistory={() => setHistory([])}
        onInsertVariable={varKey => {
          handleKeyPress(varKey);
          setMode('SCIENTIFIC');
          setIsDrawerOpen(false);
        }}
        onRecallExpression={expr => {
          setExpression(expr);
          setCursorPos(expr.length);
          setMode('SCIENTIFIC');
          setIsDrawerOpen(false);
        }}
        onRecallResult={resStr => {
          const num = parseFloat(resStr);
          if (!isNaN(num)) {
            setRegisters(prev => ({ ...prev, Ans: num }));
            handleKeyPress('Ans');
          } else {
            handleKeyPress(resStr);
          }
          setMode('SCIENTIFIC');
          setIsDrawerOpen(false);
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
