import React from 'react';
import { Calculator, Cpu, History, Menu, X } from 'lucide-react';
import { AngleUnit, CalculatorMode } from '../types/calculator';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  mode: CalculatorMode;
  angleUnit: AngleUnit;
  setAngleUnit: (unit: AngleUnit) => void;
  onOpenMemory: () => void;
  onOpenHistory: () => void;
  onToggleSidebar: () => void;
  isSidebarOpen: boolean;
}

const MODE_LABELS: Record<CalculatorMode, { label: string; short: string }> = {
  SCIENTIFIC: { label: 'Scientific', short: 'Sci' },
  CALCULUS: { label: 'Calculus', short: 'Calc' },
  GRAPH_PLOTTER: { label: '2D Graph Plotter', short: 'Graph' },
  EQUATIONS: { label: 'Equation Solvers', short: 'Eq' },
  MATRIX_VECTOR: { label: 'Matrices & Vectors', short: 'Matrix' },
  COMPLEX: { label: 'Complex Numbers', short: 'Complex' },
  STATISTICS: { label: 'Statistics & Regress', short: 'Stats' },
  BASE_N: { label: 'Base-N Programmer', short: 'Base-N' },
  CONSTANTS: { label: 'Physical Constants', short: 'Const' },
  CONVERTER: { label: 'Unit Converter', short: 'Convert' },
  QUANTUM: { label: 'Quantum Mechanics', short: 'Quantum' },
};

export const Navbar: React.FC<NavbarProps> = ({
  mode,
  angleUnit,
  setAngleUnit,
  onOpenMemory,
  onOpenHistory,
  onToggleSidebar,
  isSidebarOpen,
}) => {
  const currentMode = MODE_LABELS[mode] || MODE_LABELS.SCIENTIFIC;

  const cycleAngleUnit = () => {
    if (angleUnit === 'DEG') setAngleUnit('RAD');
    else if (angleUnit === 'RAD') setAngleUnit('GRAD');
    else setAngleUnit('DEG');
  };

  return (
    <header className="sticky top-0 z-40 shrink-0 h-11 border-b border-slate-300/80 bg-gradient-to-b from-white to-slate-100/95 backdrop-blur-md text-slate-900 shadow-[0_2px_8px_rgba(15,23,42,0.06)]">
      <div className="max-w-6xl mx-auto h-full px-2.5 sm:px-4 flex items-center justify-between gap-2">
        {/* Brand & Active Mode Breadcrumb */}
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex w-7 h-7 rounded-lg bg-gradient-to-b from-cyan-500 to-blue-600 text-white items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_2px_4px_rgba(2,132,199,0.3)] shrink-0">
            <Calculator className="w-3.5 h-3.5" />
          </div>

          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-sans font-extrabold tracking-tight text-sm text-slate-900 whitespace-nowrap">
              CalcMate
            </span>
            <span className="text-slate-300 select-none font-light">/</span>
            <span className="text-xs font-bold text-cyan-700 truncate sm:hidden">
              {currentMode.short}
            </span>
            <span className="hidden sm:inline text-xs font-bold text-cyan-700 truncate">
              {currentMode.label}
            </span>
          </div>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Angle Unit Switcher (Mobile: Single Cyclic Button) */}
          <button
            onClick={cycleAngleUnit}
            className="tactile-btn flex sm:hidden items-center justify-center px-2 py-1 rounded-md text-[10px] font-mono font-black text-cyan-700 whitespace-nowrap"
            title="Tap to cycle angle unit (DEG / RAD / GRAD)"
          >
            {angleUnit}
          </button>

          {/* Angle Unit Switcher (Desktop: Inset 3-Segment Track) */}
          <div className="hidden sm:flex items-center rounded-lg p-0.5 border border-slate-300/80 bg-slate-200/80 shadow-[inset_0_1px_2px_rgba(15,23,42,0.12)] text-[10px] font-mono font-bold">
            {(['DEG', 'RAD', 'GRAD'] as AngleUnit[]).map(unit => (
              <button
                key={unit}
                onClick={() => setAngleUnit(unit)}
                className={`px-2 py-0.5 rounded-md text-[10px] transition whitespace-nowrap ${
                  angleUnit === unit
                    ? 'bg-gradient-to-b from-cyan-500 to-cyan-600 text-white shadow-[0_1px_2px_rgba(8,145,178,0.4),inset_0_1px_0_rgba(255,255,255,0.35)] font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {unit}
              </button>
            ))}
          </div>

          {/* Memory Drawer Trigger */}
          <button
            onClick={onOpenMemory}
            className="tactile-btn px-2 py-1 rounded-lg text-slate-700 flex items-center gap-1 whitespace-nowrap"
            title="Memory Registers"
          >
            <Cpu className="w-3.5 h-3.5 text-cyan-600" />
            <span className="text-[10px] font-bold tracking-wider text-slate-700 uppercase select-none hidden sm:inline">Mem</span>
          </button>

          {/* History Drawer Trigger */}
          <button
            onClick={onOpenHistory}
            className="tactile-btn p-1.5 rounded-lg text-slate-700"
            title="Calculation History"
            aria-label="Calculation History"
          >
            <History className="w-3.5 h-3.5 text-amber-600" />
          </button>

          <PWAInstallButton />

          {/* Menu Toggle Button */}
          <button
            onClick={onToggleSidebar}
            className={`p-1.5 rounded-lg shrink-0 transition ${
              isSidebarOpen
                ? 'bg-slate-800 text-white border border-slate-700 shadow-inner'
                : 'tactile-btn text-slate-700 hover:text-slate-900'
            }`}
            title={isSidebarOpen ? 'Hide Workstation Menu' : 'Show Workstation Menu'}
            aria-label={isSidebarOpen ? 'Hide Workstation Menu' : 'Show Workstation Menu'}
          >
            {isSidebarOpen ? (
              <X className="w-4 h-4 text-cyan-300" />
            ) : (
              <Menu className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
