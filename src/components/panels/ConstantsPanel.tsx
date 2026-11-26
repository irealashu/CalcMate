import React, { useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import { PHYSICAL_CONSTANTS } from '../../utils/constantsAndUnits';

interface ConstantsPanelProps {
  onInsertConstant: (val: number) => void;
}

const formatConstantValue = (val: number): string => {
  const abs = Math.abs(val);
  if (abs === 0) return '0';
  if (abs >= 1e-3 && abs < 1e9 && Number.isFinite(val)) {
    return String(val);
  }
  return val.toExponential(6);
};

export const ConstantsPanel: React.FC<ConstantsPanelProps> = ({ onInsertConstant }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [copiedName, setCopiedName] = useState<string | null>(null);

  const filteredConstants = PHYSICAL_CONSTANTS.filter(c => {
    const matchesCat = selectedCategory === 'ALL' || c.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.symbol.toLowerCase().includes(q) ||
      c.unit.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const handleCopy = (e: React.MouseEvent, name: string, val: number) => {
    e.stopPropagation();
    try {
      navigator.clipboard.writeText(String(val));
      setCopiedName(name);
      setTimeout(() => setCopiedName(null), 1500);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="w-full space-y-4 bg-transparent text-slate-900">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            placeholder="Search constants (e.g. Speed of Light, h, Planck, eV)..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 font-semibold outline-hidden focus:border-cyan-600 focus:ring-1 focus:ring-cyan-600/30 shadow-2xs"
          />
        </div>

        {/* Select Category Dropdown */}
        <select
          value={selectedCategory}
          onChange={e => setSelectedCategory(e.target.value)}
          className="bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-sm text-slate-800 font-semibold outline-hidden focus:border-cyan-600 shadow-2xs"
        >
          <option value="ALL">All Categories ({PHYSICAL_CONSTANTS.length})</option>
          <option value="Universal">Universal Constants</option>
          <option value="Electromagnetic">Electromagnetic Constants</option>
          <option value="Physico-Chemical">Physico-Chemical Constants</option>
          <option value="Atomic">Atomic &amp; Nuclear Constants</option>
          <option value="Astro">Astro &amp; Gravity Constants</option>
        </select>
      </div>

      {/* Constants Grid Container */}
      <div className="max-h-[30rem] overflow-y-auto grid grid-cols-1 lg:grid-cols-2 gap-3 p-0.5">
        {filteredConstants.length > 0 ? (
          filteredConstants.map(c => (
            <div
              key={c.name}
              onClick={() => onInsertConstant(c.value)}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onInsertConstant(c.value);
                }
              }}
              className="p-3.5 bg-white border border-slate-200 hover:border-cyan-500 rounded-2xl shadow-2xs hover:shadow-md transition cursor-pointer flex items-center justify-between gap-2 group"
            >
              <div className="space-y-0.5 min-w-0 pr-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-black text-sm text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded-lg border border-cyan-200 shrink-0">
                    {c.symbol}
                  </span>
                  <span className="font-bold text-xs text-slate-800 truncate">{c.name}</span>
                </div>
                <div className="text-[11px] text-slate-500 font-medium truncate">{c.category}</div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="font-mono font-bold text-xs text-slate-700 bg-slate-100 px-2.5 py-1 rounded-xl tabular-nums">
                  {formatConstantValue(c.value)} {c.unit}
                </span>
                <button
                  type="button"
                  onClick={e => handleCopy(e, c.name, c.value)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition"
                  title="Copy exact value"
                >
                  {copiedName === c.name ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <span className="text-[10px] font-bold text-cyan-600 opacity-0 group-hover:opacity-100 transition hidden sm:inline">
                  Insert →
                </span>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-2 text-center py-10 text-slate-400 text-xs font-bold">
            No matching physical constants found.
          </div>
        )}
      </div>
    </div>
  );
};
