import React, { useState } from 'react';
import { X, Search, Trash2, Download, Copy, Check, ArrowUpRight, Variable } from 'lucide-react';
import { HistoryItem, MemoryRegisterKey, MemoryRegisters } from '../types/calculator';

interface MemoryAndHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: 'MEMORY' | 'HISTORY';
  setActiveTab: (tab: 'MEMORY' | 'HISTORY') => void;
  registers: MemoryRegisters;
  setRegisters: React.Dispatch<React.SetStateAction<MemoryRegisters>>;
  history: HistoryItem[];
  onClearHistory: () => void;
  onInsertVariable: (varKey: MemoryRegisterKey) => void;
  onRecallExpression: (expr: string) => void;
  onRecallResult: (res: string) => void;
}

export const MemoryAndHistoryDrawer: React.FC<MemoryAndHistoryDrawerProps> = ({
  isOpen,
  onClose,
  activeTab,
  setActiveTab,
  registers,
  setRegisters,
  history,
  onClearHistory,
  onInsertVariable,
  onRecallExpression,
  onRecallResult,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState<MemoryRegisterKey | null>(null);
  const [editValueStr, setEditValueStr] = useState('');

  if (!isOpen) return null;

  const handleCopy = (text: string, key: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleSaveRegister = (key: MemoryRegisterKey) => {
    const parsed = parseFloat(editValueStr);
    if (!isNaN(parsed) && isFinite(parsed)) {
      setRegisters(prev => ({ ...prev, [key]: parsed }));
    }
    setEditingKey(null);
  };

  const handleExportCSV = () => {
    if (history.length === 0) return;
    const header = 'Timestamp,Mode,Expression,Result\n';
    const rows = history
      .map(
        h =>
          `"${new Date(h.timestamp).toLocaleString()}","${h.mode}","${h.expression.replace(/"/g, '""')}","${h.result.replace(/"/g, '""')}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calcmate_history_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredHistory = history.filter(
    item =>
      item.expression.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.result.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const regKeys: MemoryRegisterKey[] = ['A', 'B', 'C', 'D', 'E', 'F', 'M', 'X', 'Y', 'Ans'];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="w-full max-w-md flex flex-col h-full shadow-2xl animate-slide-left bg-white border-l border-slate-200 text-slate-900"
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-1 p-1 rounded-lg border border-slate-200 bg-slate-100 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('MEMORY')}
              className={`px-3 py-1.5 rounded-md transition ${
                activeTab === 'MEMORY' ? 'bg-cyan-600 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Registers ({regKeys.length})
            </button>
            <button
              onClick={() => setActiveTab('HISTORY')}
              className={`px-3 py-1.5 rounded-md transition ${
                activeTab === 'HISTORY' ? 'bg-cyan-600 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              History ({history.length})
            </button>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Body */}
        {activeTab === 'MEMORY' ? (
          <div className="p-4 flex-1 overflow-y-auto space-y-3">
            <div className="flex items-center justify-between text-xs mb-2 text-slate-500">
              <span>Tap a register value to insert variable into formula</span>
              <button
                onClick={() =>
                  setRegisters({ A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, M: 0, X: 0, Y: 0, Ans: 0 })
                }
                className="text-rose-600 font-bold hover:underline shrink-0"
              >
                Clear All
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {regKeys.map(key => {
                const val = registers[key];
                const isEditing = editingKey === key;

                return (
                  <div
                    key={key}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:border-slate-300 flex flex-col justify-between transition"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-bold text-cyan-700 text-sm flex items-center gap-1">
                        <Variable className="w-3.5 h-3.5" />
                        {key}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleCopy(val.toString(), key)}
                          className="p-1 text-slate-400 hover:text-slate-700"
                          title="Copy Value"
                        >
                          {copiedKey === key ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => {
                            setEditingKey(key);
                            setEditValueStr(val.toString());
                          }}
                          className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold"
                        >
                          Edit
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-1 mt-1">
                        <input
                          type="text"
                          value={editValueStr}
                          onChange={e => setEditValueStr(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') handleSaveRegister(key);
                            if (e.key === 'Escape') setEditingKey(null);
                          }}
                          className="w-full border border-slate-300 rounded px-1.5 py-0.5 text-xs font-mono outline-hidden bg-white text-slate-900 focus:border-cyan-600"
                          autoFocus
                        />
                        <button
                          onClick={() => handleSaveRegister(key)}
                          className="px-2 py-0.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-[11px] font-bold"
                        >
                          OK
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => onInsertVariable(key)}
                        className="text-left font-mono tabular-nums text-sm truncate font-bold text-slate-900 hover:text-cyan-700 transition"
                        title={`Insert ${key} into expression`}
                      >
                        {val}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex flex-col flex-1 h-full overflow-hidden">
            {/* Search and export actions */}
            <div className="p-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2" />
                <input
                  type="text"
                  placeholder="Search history..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs outline-hidden bg-slate-100 text-slate-800 focus:border-cyan-600 focus:bg-white"
                />
              </div>

              <button
                onClick={handleExportCSV}
                disabled={history.length === 0}
                className="p-2 rounded-lg text-xs font-semibold flex items-center gap-1 transition bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40"
                title="Export History to CSV"
              >
                <Download className="w-4 h-4" />
              </button>

              <button
                onClick={onClearHistory}
                disabled={history.length === 0}
                className="p-2 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-1 border border-rose-200 transition disabled:opacity-40"
                title="Clear History"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* History List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {filteredHistory.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs font-mono">
                  {history.length === 0 ? 'No calculation history recorded yet.' : 'No matching history entries.'}
                </div>
              ) : (
                filteredHistory.map(item => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 hover:border-slate-300 transition flex flex-col gap-1.5"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="px-1.5 py-0.5 rounded font-mono bg-slate-200 text-slate-700 font-bold">
                        {item.mode}
                      </span>
                      <span>{new Date(item.timestamp).toLocaleTimeString()}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs truncate text-slate-700" title={item.expression}>
                        {item.expression}
                      </span>
                      <button
                        onClick={() => onRecallExpression(item.expression)}
                        className="text-cyan-700 hover:underline text-xs flex items-center gap-0.5 shrink-0 font-bold"
                        title="Recall expression into calculator"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>Use</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-1">
                      <span className="font-mono tabular-nums text-sm font-bold text-cyan-800 truncate" title={item.result}>
                        = {item.result}
                      </span>
                      <button
                        onClick={() => onRecallResult(item.result)}
                        className="text-emerald-700 font-bold hover:underline text-xs shrink-0"
                        title="Use result as Ans"
                      >
                        Ans
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
