import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { AngleUnit, MemoryRegisters } from '../../types/calculator';

interface QuantumMechanicsPanelProps {
  angleUnit: AngleUnit;
  registers: MemoryRegisters;
  onPushHistory: (expr: string, res: string) => void;
}

// Exact CODATA 2018 / SI 2019 Physical Constants
const H = 6.62607015e-34; // Planck constant (J·s)
const HBAR = H / (2 * Math.PI); // Reduced Planck constant (J·s)
const C_LIGHT = 299792458; // Speed of light (m/s)
const E_CHARGE = 1.602176634e-19; // Elementary charge (C)
const HC_EV_NM = ((H * C_LIGHT) / E_CHARGE) * 1e9; // ~1239.84198433 eV·nm
const RYDBERG = 1.097373156816e7; // Rydberg constant R∞ (m⁻¹)
const M_ELECTRON = 9.1093837015e-31; // Electron mass (kg)
const COMPTON_WAVELENGTH = H / (M_ELECTRON * C_LIGHT); // ~2.42631023867e-12 m

type QuantumTab =
  | 'PHOTON'
  | 'DE_BROGLIE'
  | 'HEISENBERG'
  | 'BOX'
  | 'RYDBERG'
  | 'HARMONIC'
  | 'PHOTOELECTRIC'
  | 'COMPTON'
  | 'TUNNELING';

function parsePositive(str: string, label: string): number {
  const val = parseFloat(str.trim());
  if (isNaN(val) || !isFinite(val) || val <= 0) {
    throw new Error(`${label} must be a positive number.`);
  }
  return val;
}

function parseNonNegative(str: string, label: string): number {
  const val = parseFloat(str.trim());
  if (isNaN(val) || !isFinite(val) || val < 0) {
    throw new Error(`${label} must be a non-negative number.`);
  }
  return val;
}

function parsePositiveInt(str: string, label: string): number {
  const val = Number(str.trim());
  if (!Number.isInteger(val) || val < 1) {
    throw new Error(`${label} must be a positive integer (n ≥ 1).`);
  }
  return val;
}

function getRydbergSeries(n1: number): string {
  switch (n1) {
    case 1: return 'Lyman (UV)';
    case 2: return 'Balmer (Visible)';
    case 3: return 'Paschen (IR)';
    case 4: return 'Brackett (IR)';
    case 5: return 'Pfund (IR)';
    case 6: return 'Humphreys (IR)';
    default: return `n₁ = ${n1} Series`;
  }
}

export const QuantumMechanicsPanel: React.FC<QuantumMechanicsPanelProps> = ({
  onPushHistory,
}) => {
  const [subTab, setSubTab] = useState<QuantumTab>('PHOTON');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 1. Photon Energy state
  const [photonMode, setPhotonMode] = useState<'WAVELENGTH' | 'FREQUENCY'>('WAVELENGTH');
  const [photonWavelength, setPhotonWavelength] = useState('500');
  const [photonFreq, setPhotonFreq] = useState('5e14');
  const [photonResult, setPhotonResult] = useState<{ energyJ: number; energyEv: number; freqHz: number; lambdaNm: number } | null>(null);

  // 2. De Broglie state
  const [deBroglieMass, setDeBroglieMass] = useState('9.1093837e-31');
  const [deBroglieVelocity, setDeBroglieVelocity] = useState('2e6');
  const [deBroglieResult, setDeBroglieResult] = useState<{ lambdaM: number; wavelengthNm: number; momentum: number } | null>(null);

  // 3. Heisenberg Uncertainty state
  const [heisDeltaX, setHeisDeltaX] = useState('1e-10');
  const [heisMass, setHeisMass] = useState('9.1093837e-31');
  const [heisResult, setHeisResult] = useState<{ deltaP: number; deltaV: number } | null>(null);

  // 4. Particle in a Box state
  const [boxL, setBoxL] = useState('1e-9');
  const [boxMass, setBoxMass] = useState('9.1093837e-31');
  const [boxN, setBoxN] = useState('1');
  const [boxResult, setBoxResult] = useState<{ energyJ: number; energyEv: number; n: number } | null>(null);

  // 5. Rydberg Formula state
  const [rydbergN1, setRydbergN1] = useState('2');
  const [rydbergN2, setRydbergN2] = useState('3');
  const [rydbergResult, setRydbergResult] = useState<{
    invLambda: number;
    lambdaM: number;
    lambdaNm: number;
    energyEv: number;
    series: string;
  } | null>(null);

  // 6. Harmonic Oscillator state
  const [harmOmega, setHarmOmega] = useState('1e14');
  const [harmN, setHarmN] = useState('0');
  const [harmResult, setHarmResult] = useState<{ energyJ: number; energyEv: number; freqHz: number; n: number } | null>(null);

  // 7. Photoelectric Effect state
  const [photoWavelength, setPhotoWavelength] = useState('250');
  const [photoWorkFunction, setPhotoWorkFunction] = useState('2.3');
  const [photoResult, setPhotoResult] = useState<{
    photonEnergyEv: number;
    kMaxEv: number;
    stoppingPotentialV: number;
    thresholdNm: number;
    emits: boolean;
  } | null>(null);

  // 8. Compton Scattering state
  const [comptonAngleDeg, setComptonAngleDeg] = useState('90');
  const [comptonLambdaInitNm, setComptonLambdaInitNm] = useState('0.1');
  const [comptonResult, setComptonResult] = useState<{
    deltaLambdaM: number;
    deltaLambdaPm: number;
    lambdaFinalNm: number;
    lambdaFinalPm: number;
  } | null>(null);

  // 9. Quantum Tunneling state
  const [tunnelV0, setTunnelV0] = useState('10');
  const [tunnelE, setTunnelE] = useState('4');
  const [tunnelWidthNm, setTunnelWidthNm] = useState('0.5');
  const [tunnelMass, setTunnelMass] = useState('9.1093837e-31');
  const [tunnelResult, setTunnelResult] = useState<{
    kappaNmInv: number;
    penetrationDepthNm: number;
    transmissionExact: number;
    transmissionWKB: number;
  } | null>(null);

  const switchTab = (tab: QuantumTab) => {
    setSubTab(tab);
    setErrorMsg(null);
  };

  // Handlers
  const handleComputePhoton = () => {
    setErrorMsg(null);
    try {
      if (photonMode === 'WAVELENGTH') {
        const lambdaNm = parsePositive(photonWavelength, 'Wavelength λ');
        const energyEv = HC_EV_NM / lambdaNm;
        const energyJ = energyEv * E_CHARGE;
        const freqHz = C_LIGHT / (lambdaNm * 1e-9);
        setPhotonResult({ energyJ, energyEv, freqHz, lambdaNm });
        onPushHistory(`Photon Energy (λ = ${lambdaNm} nm)`, `${energyEv.toFixed(4)} eV`);
      } else {
        const nu = parsePositive(photonFreq, 'Frequency ν');
        const energyJ = H * nu;
        const energyEv = energyJ / E_CHARGE;
        const lambdaNm = (C_LIGHT / nu) * 1e9;
        setPhotonResult({ energyJ, energyEv, freqHz: nu, lambdaNm });
        onPushHistory(`Photon Energy (ν = ${nu} Hz)`, `${energyEv.toFixed(4)} eV`);
      }
    } catch (err: any) {
      setPhotonResult(null);
      setErrorMsg(err?.message || 'Invalid input.');
    }
  };

  const handleComputeDeBroglie = () => {
    setErrorMsg(null);
    try {
      const m = parsePositive(deBroglieMass, 'Mass m');
      const v = parsePositive(deBroglieVelocity, 'Velocity v');
      const p = m * v;
      const lambdaM = H / p;
      const wavelengthNm = lambdaM * 1e9;
      setDeBroglieResult({ lambdaM, wavelengthNm, momentum: p });
      onPushHistory(`De Broglie λ (m=${m} kg, v=${v} m/s)`, `${lambdaM.toExponential(4)} m`);
    } catch (err: any) {
      setDeBroglieResult(null);
      setErrorMsg(err?.message || 'Invalid input.');
    }
  };

  const handleComputeHeisenberg = () => {
    setErrorMsg(null);
    try {
      const dx = parsePositive(heisDeltaX, 'Position Uncertainty Δx');
      const m = parsePositive(heisMass, 'Mass m');
      const deltaP = HBAR / (2 * dx);
      const deltaV = deltaP / m;
      setHeisResult({ deltaP, deltaV });
      onPushHistory(`Heisenberg Δx·Δp (Δx=${dx} m)`, `Δv ≥ ${deltaV.toExponential(4)} m/s`);
    } catch (err: any) {
      setHeisResult(null);
      setErrorMsg(err?.message || 'Invalid input.');
    }
  };

  const handleComputeBox = () => {
    setErrorMsg(null);
    try {
      const L = parsePositive(boxL, 'Box Length L');
      const m = parsePositive(boxMass, 'Particle Mass m');
      const n = parsePositiveInt(boxN, 'Quantum Level n');
      const energyJ = (n * n * H * H) / (8 * m * L * L);
      const energyEv = energyJ / E_CHARGE;
      setBoxResult({ energyJ, energyEv, n });
      onPushHistory(`Particle in Box E(${n}) (L=${L} m)`, `${energyEv.toFixed(4)} eV`);
    } catch (err: any) {
      setBoxResult(null);
      setErrorMsg(err?.message || 'Invalid input.');
    }
  };

  const handleComputeRydberg = () => {
    setErrorMsg(null);
    try {
      const n1 = parsePositiveInt(rydbergN1, 'Lower Level n₁');
      const n2 = parsePositiveInt(rydbergN2, 'Upper Level n₂');
      if (n2 <= n1) {
        throw new Error('Upper level n₂ must be strictly greater than lower level n₁ (n₂ > n₁).');
      }
      const invLambda = RYDBERG * (1 / (n1 * n1) - 1 / (n2 * n2));
      const lambdaM = 1 / invLambda;
      const lambdaNm = lambdaM * 1e9;
      const energyEv = HC_EV_NM / lambdaNm;
      setRydbergResult({ invLambda, lambdaM, lambdaNm, energyEv, series: getRydbergSeries(n1) });
      onPushHistory(`Rydberg Emission (n₂=${n2} → n₁=${n1})`, `${lambdaNm.toFixed(2)} nm`);
    } catch (err: any) {
      setRydbergResult(null);
      setErrorMsg(err?.message || 'Invalid input.');
    }
  };

  const handleComputeHarmonic = () => {
    setErrorMsg(null);
    try {
      const omega = parsePositive(harmOmega, 'Angular Frequency ω');
      const nVal = Number(harmN.trim());
      if (!Number.isInteger(nVal) || nVal < 0) {
        throw new Error('Quantum number n must be a non-negative integer (n ≥ 0).');
      }
      const energyJ = (nVal + 0.5) * HBAR * omega;
      const energyEv = energyJ / E_CHARGE;
      const freqHz = omega / (2 * Math.PI);
      setHarmResult({ energyJ, energyEv, freqHz, n: nVal });
      onPushHistory(`Harmonic Oscillator E(${nVal}) (ω=${omega} rad/s)`, `${energyEv.toFixed(4)} eV`);
    } catch (err: any) {
      setHarmResult(null);
      setErrorMsg(err?.message || 'Invalid input.');
    }
  };

  const handleComputePhotoelectric = () => {
    setErrorMsg(null);
    try {
      const lamNm = parsePositive(photoWavelength, 'Incident Wavelength λ');
      const phi = parsePositive(photoWorkFunction, 'Work Function Φ');
      const photonEv = HC_EV_NM / lamNm;
      const kMax = Math.max(0, photonEv - phi);
      const thresholdNm = HC_EV_NM / phi;
      setPhotoResult({
        photonEnergyEv: photonEv,
        kMaxEv: kMax,
        stoppingPotentialV: kMax,
        thresholdNm,
        emits: photonEv >= phi,
      });
      onPushHistory(`Photoelectric (λ=${lamNm} nm, Φ=${phi} eV)`, `Kₘₐₓ = ${kMax.toFixed(4)} eV`);
    } catch (err: any) {
      setPhotoResult(null);
      setErrorMsg(err?.message || 'Invalid input.');
    }
  };

  const handleComputeCompton = () => {
    setErrorMsg(null);
    try {
      const thetaDeg = parseFloat(comptonAngleDeg.trim());
      if (isNaN(thetaDeg) || !isFinite(thetaDeg)) {
        throw new Error('Scattering angle θ must be a valid number in degrees.');
      }
      const lambdaInitNm = parsePositive(comptonLambdaInitNm, 'Initial Wavelength λ');
      const thetaRad = (thetaDeg * Math.PI) / 180;
      const deltaLambdaM = COMPTON_WAVELENGTH * (1 - Math.cos(thetaRad));
      const deltaLambdaPm = deltaLambdaM * 1e12;
      const lambdaFinalM = lambdaInitNm * 1e-9 + deltaLambdaM;
      setComptonResult({
        deltaLambdaM,
        deltaLambdaPm,
        lambdaFinalNm: lambdaFinalM * 1e9,
        lambdaFinalPm: lambdaFinalM * 1e12,
      });
      onPushHistory(`Compton Shift (θ=${thetaDeg}°)`, `Δλ = ${deltaLambdaPm.toFixed(3)} pm`);
    } catch (err: any) {
      setComptonResult(null);
      setErrorMsg(err?.message || 'Invalid input.');
    }
  };

  const handleComputeTunneling = () => {
    setErrorMsg(null);
    try {
      const V0 = parsePositive(tunnelV0, 'Barrier Height V₀');
      const E = parseNonNegative(tunnelE, 'Particle Energy E');
      const widthNm = parsePositive(tunnelWidthNm, 'Barrier Width w');
      const m = parsePositive(tunnelMass, 'Particle Mass m');

      if (E >= V0) {
        throw new Error('For sub-barrier tunneling, Particle Energy E must be strictly less than Barrier Height V₀ (E < V₀).');
      }

      const V0_J = V0 * E_CHARGE;
      const E_J = E * E_CHARGE;
      const kappa = Math.sqrt(2 * m * (V0_J - E_J)) / HBAR; // m⁻¹
      const penetrationDepthM = 1 / kappa;
      const widthM = widthNm * 1e-9;
      const kw = kappa * widthM;
      const transmissionWKB = Math.exp(-2 * kw);

      let transmissionExact = transmissionWKB;
      if (E > 0) {
        if (kw > 350) {
          transmissionExact = ((16 * E * (V0 - E)) / (V0 * V0)) * Math.exp(-2 * kw);
        } else {
          const sinhVal = Math.sinh(kw);
          transmissionExact = 1 / (1 + ((V0 * V0 * sinhVal * sinhVal) / (4 * E * (V0 - E))));
        }
      } else {
        transmissionExact = 0;
      }

      setTunnelResult({
        kappaNmInv: kappa * 1e-9,
        penetrationDepthNm: penetrationDepthM * 1e9,
        transmissionExact,
        transmissionWKB,
      });
      onPushHistory(`Quantum Tunneling (V₀=${V0} eV, E=${E} eV)`, `T = ${transmissionExact.toExponential(3)}`);
    } catch (err: any) {
      setTunnelResult(null);
      setErrorMsg(err?.message || 'Invalid input.');
    }
  };

  const tabBtnActive = 'bg-cyan-600 text-white font-bold shadow-xs';
  const tabBtnInactive = 'text-slate-600 hover:text-slate-900 hover:bg-slate-200';
  const inputClass =
    'w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold text-slate-900 outline-hidden focus:border-cyan-600';

  const TABS: { id: QuantumTab; label: string }[] = [
    { id: 'PHOTON', label: 'Photon' },
    { id: 'DE_BROGLIE', label: 'De Broglie' },
    { id: 'HEISENBERG', label: 'Uncertainty' },
    { id: 'BOX', label: 'Particle in Box' },
    { id: 'RYDBERG', label: 'Rydberg Spectra' },
    { id: 'HARMONIC', label: 'Harmonic Osc' },
    { id: 'PHOTOELECTRIC', label: 'Photoelectric' },
    { id: 'COMPTON', label: 'Compton Shift' },
    { id: 'TUNNELING', label: 'Tunneling' },
  ];

  return (
    <div className="w-full space-y-3 bg-transparent text-slate-900">
      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 pb-2 text-xs font-semibold">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => switchTab(t.id)}
            className={`px-2.5 py-1.5 rounded-lg transition whitespace-nowrap ${
              subTab === t.id ? tabBtnActive : tabBtnInactive
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Inline Validation Error */}
      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 flex items-center gap-2 text-xs font-medium">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 1. Energy of a Photon */}
      {subTab === 'PHOTON' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-600 font-bold">Formula: E = hν = hc / λ (hc ≈ 1239.842 eV·nm)</span>
            <div className="flex gap-1">
              <button
                onClick={() => { setPhotonMode('WAVELENGTH'); setErrorMsg(null); }}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${photonMode === 'WAVELENGTH' ? 'bg-cyan-600 text-white' : 'bg-slate-200 text-slate-700'}`}
              >
                By Wavelength (λ)
              </button>
              <button
                onClick={() => { setPhotonMode('FREQUENCY'); setErrorMsg(null); }}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${photonMode === 'FREQUENCY' ? 'bg-cyan-600 text-white' : 'bg-slate-200 text-slate-700'}`}
              >
                By Frequency (ν)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="text-slate-500 font-bold uppercase self-center mr-1">Presets:</span>
            <button onClick={() => { setPhotonMode('WAVELENGTH'); setPhotonWavelength('500'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Green Light (500 nm)</button>
            <button onClick={() => { setPhotonMode('WAVELENGTH'); setPhotonWavelength('400'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Violet / UV (400 nm)</button>
            <button onClick={() => { setPhotonMode('WAVELENGTH'); setPhotonWavelength('121.6'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Lyman-α (121.6 nm)</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {photonMode === 'WAVELENGTH' ? (
              <div>
                <label className="text-[11px] text-slate-500 font-bold block mb-1">Wavelength λ (nm)</label>
                <input type="text" value={photonWavelength} onChange={e => setPhotonWavelength(e.target.value)} className={inputClass} />
              </div>
            ) : (
              <div>
                <label className="text-[11px] text-slate-500 font-bold block mb-1">Frequency ν (Hz)</label>
                <input type="text" value={photonFreq} onChange={e => setPhotonFreq(e.target.value)} className={inputClass} />
              </div>
            )}
            <div className="flex items-end">
              <button onClick={handleComputePhoton} className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs">
                Calculate Photon Energy
              </button>
            </div>
          </div>

          {photonResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="text-[10px] font-bold uppercase text-cyan-700">Photon Energy Result:</div>
              <div className="text-lg font-black">E = {photonResult.energyEv.toFixed(4)} eV</div>
              <div className="text-xs font-bold text-slate-700">
                E = {photonResult.energyJ.toExponential(4)} J · λ = {photonResult.lambdaNm.toFixed(3)} nm · ν = {photonResult.freqHz.toExponential(4)} Hz
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. De Broglie Wavelength */}
      {subTab === 'DE_BROGLIE' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-600 font-bold">Formula: λ = h / p = h / (mv) (h = 6.62607 × 10⁻³⁴ J·s)</span>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="text-slate-500 font-bold uppercase self-center mr-1">Presets:</span>
            <button onClick={() => { setDeBroglieMass('9.1093837e-31'); setDeBroglieVelocity('2e6'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Electron (2 × 10⁶ m/s)</button>
            <button onClick={() => { setDeBroglieMass('1.6726219e-27'); setDeBroglieVelocity('1000'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Proton (1,000 m/s)</button>
            <button onClick={() => { setDeBroglieMass('0.145'); setDeBroglieVelocity('40'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Baseball (40 m/s)</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Mass m (kg)</label>
              <input type="text" value={deBroglieMass} onChange={e => setDeBroglieMass(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Velocity v (m/s)</label>
              <input type="text" value={deBroglieVelocity} onChange={e => setDeBroglieVelocity(e.target.value)} className={inputClass} />
            </div>
            <div className="flex items-end">
              <button onClick={handleComputeDeBroglie} className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs">
                Calculate Wavelength
              </button>
            </div>
          </div>

          {deBroglieResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="text-[10px] font-bold uppercase text-cyan-700">De Broglie Wavelength &amp; Momentum:</div>
              <div className="text-lg font-black">
                λ = {deBroglieResult.lambdaM.toExponential(4)} m ({deBroglieResult.wavelengthNm >= 1e-4 ? `${deBroglieResult.wavelengthNm.toFixed(4)} nm` : `${deBroglieResult.wavelengthNm.toExponential(3)} nm`})
              </div>
              <div className="text-xs font-bold text-slate-700">Momentum p = {deBroglieResult.momentum.toExponential(4)} kg·m/s</div>
            </div>
          )}
        </div>
      )}

      {/* 3. Heisenberg Uncertainty Principle */}
      {subTab === 'HEISENBERG' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-600 font-bold">Formula: Δx · Δp ≥ ħ/2 ⟹ Δv ≥ ħ / (2m·Δx) (ħ = 1.05457 × 10⁻³⁴ J·s)</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Position Uncertainty Δx (m)</label>
              <input type="text" value={heisDeltaX} onChange={e => setHeisDeltaX(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Mass m (kg)</label>
              <input type="text" value={heisMass} onChange={e => setHeisMass(e.target.value)} className={inputClass} />
            </div>
            <div className="flex items-end">
              <button onClick={handleComputeHeisenberg} className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs">
                Calculate Minimum Δv
              </button>
            </div>
          </div>

          {heisResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="text-[10px] font-bold uppercase text-cyan-700">Heisenberg Uncertainty Bounds:</div>
              <div className="text-lg font-black">Δp ≥ {heisResult.deltaP.toExponential(4)} kg·m/s</div>
              <div className="text-xs font-bold text-slate-700">Δv ≥ {heisResult.deltaV.toExponential(4)} m/s</div>
            </div>
          )}
        </div>
      )}

      {/* 4. Particle in a Box */}
      {subTab === 'BOX' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-600 font-bold">Formula: Eₙ = (n² h²) / (8 m L²)</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Box Length L (m)</label>
              <input type="text" value={boxL} onChange={e => setBoxL(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Particle Mass m (kg)</label>
              <input type="text" value={boxMass} onChange={e => setBoxMass(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Quantum Level n</label>
              <input type="text" value={boxN} onChange={e => setBoxN(e.target.value)} className={inputClass} />
            </div>
            <div className="flex items-end">
              <button onClick={handleComputeBox} className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs">
                Calculate Energy
              </button>
            </div>
          </div>

          {boxResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="text-[10px] font-bold uppercase text-cyan-700">1D Infinite Square Well Energy (n = {boxResult.n}):</div>
              <div className="text-lg font-black">E = {boxResult.energyEv.toFixed(4)} eV</div>
              <div className="text-xs font-bold text-slate-700">E = {boxResult.energyJ.toExponential(4)} J</div>
            </div>
          )}
        </div>
      )}

      {/* 5. Rydberg Emission */}
      {subTab === 'RYDBERG' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-600 font-bold">Formula: 1/λ = R∞ (1/n₁² − 1/n₂²) (R∞ = 1.09737 × 10⁷ m⁻¹)</span>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="text-slate-500 font-bold uppercase self-center mr-1">Presets:</span>
            <button onClick={() => { setRydbergN1('2'); setRydbergN2('3'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Balmer H-α (3 → 2)</button>
            <button onClick={() => { setRydbergN1('2'); setRydbergN2('4'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Balmer H-β (4 → 2)</button>
            <button onClick={() => { setRydbergN1('1'); setRydbergN2('2'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Lyman-α (2 → 1)</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Lower Level n₁</label>
              <input type="text" value={rydbergN1} onChange={e => setRydbergN1(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Upper Level n₂</label>
              <input type="text" value={rydbergN2} onChange={e => setRydbergN2(e.target.value)} className={inputClass} />
            </div>
            <div className="flex items-end">
              <button onClick={handleComputeRydberg} className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs">
                Calculate Emission
              </button>
            </div>
          </div>

          {rydbergResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-cyan-700">Hydrogen Spectral Transition:</span>
                <span className="px-2 py-0.5 rounded bg-cyan-100 text-cyan-900 font-bold text-[10px]">{rydbergResult.series}</span>
              </div>
              <div className="text-lg font-black">λ = {rydbergResult.lambdaNm.toFixed(3)} nm</div>
              <div className="text-xs font-bold text-slate-700">
                Photon Energy E = {rydbergResult.energyEv.toFixed(4)} eV · Wavenumber = {rydbergResult.invLambda.toExponential(4)} m⁻¹
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. Harmonic Oscillator */}
      {subTab === 'HARMONIC' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-600 font-bold">Formula: Eₙ = (n + ½) ħω (n = 0 gives Zero-Point Energy E₀ = ½ ħω)</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Angular Frequency ω (rad/s)</label>
              <input type="text" value={harmOmega} onChange={e => setHarmOmega(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Quantum Number n (≥ 0)</label>
              <input type="text" value={harmN} onChange={e => setHarmN(e.target.value)} className={inputClass} />
            </div>
            <div className="flex items-end">
              <button onClick={handleComputeHarmonic} className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs">
                Calculate Energy Level
              </button>
            </div>
          </div>

          {harmResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="text-[10px] font-bold uppercase text-cyan-700">
                {harmResult.n === 0 ? 'Zero-Point Energy (n = 0):' : `Harmonic Oscillator Energy (n = ${harmResult.n}):`}
              </div>
              <div className="text-lg font-black">
                E = {harmResult.energyEv.toFixed(4)} eV (f = {(harmResult.freqHz / 1e12).toFixed(3)} THz)
              </div>
              <div className="text-xs font-bold text-slate-700">E = {harmResult.energyJ.toExponential(4)} J</div>
            </div>
          )}
        </div>
      )}

      {/* 7. Photoelectric Effect */}
      {subTab === 'PHOTOELECTRIC' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-600 font-bold">Formula: Kₘₐₓ = hν − Φ = (hc / λ) − Φ</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Incident Wavelength λ (nm)</label>
              <input type="text" value={photoWavelength} onChange={e => setPhotoWavelength(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Work Function Φ (eV)</label>
              <input type="text" value={photoWorkFunction} onChange={e => setPhotoWorkFunction(e.target.value)} className={inputClass} />
            </div>
            <div className="flex items-end">
              <button onClick={handleComputePhotoelectric} className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs">
                Calculate Kₘₐₓ
              </button>
            </div>
          </div>

          {photoResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-cyan-700">Photoelectric Effect:</span>
                <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${photoResult.emits ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                  {photoResult.emits ? 'Electrons Emitted' : 'No Emission (λ > λ₀)'}
                </span>
              </div>
              <div className="text-lg font-black">Kₘₐₓ = {photoResult.kMaxEv.toFixed(4)} eV (Vₛ = {photoResult.stoppingPotentialV.toFixed(4)} V)</div>
              <div className="text-xs font-bold text-slate-700">
                Photon Energy = {photoResult.photonEnergyEv.toFixed(4)} eV · Threshold λ₀ = {photoResult.thresholdNm.toFixed(2)} nm
              </div>
            </div>
          )}
        </div>
      )}

      {/* 8. Compton Scattering */}
      {subTab === 'COMPTON' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-600 font-bold">Formula: Δλ = (h / mₑc)(1 − cos θ) (λ_C ≈ 2.4263 pm)</span>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="text-slate-500 font-bold uppercase self-center mr-1">Presets:</span>
            <button onClick={() => { setComptonAngleDeg('90'); setComptonLambdaInitNm('0.1'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">90° X-Ray (0.1 nm)</button>
            <button onClick={() => { setComptonAngleDeg('180'); setComptonLambdaInitNm('0.05'); }} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">180° Backscatter (0.05 nm)</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Scattering Angle θ (degrees)</label>
              <input type="text" value={comptonAngleDeg} onChange={e => setComptonAngleDeg(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Initial Wavelength λ (nm)</label>
              <input type="text" value={comptonLambdaInitNm} onChange={e => setComptonLambdaInitNm(e.target.value)} className={inputClass} />
            </div>
            <div className="flex items-end">
              <button onClick={handleComputeCompton} className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs">
                Calculate Shift
              </button>
            </div>
          </div>

          {comptonResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="text-[10px] font-bold uppercase text-cyan-700">Compton Scattering Shift:</div>
              <div className="text-lg font-black">
                Δλ = {comptonResult.deltaLambdaPm.toFixed(4)} pm ({comptonResult.deltaLambdaM.toExponential(4)} m)
              </div>
              <div className="text-xs font-bold text-slate-700">
                Final Wavelength λ′ = {comptonResult.lambdaFinalNm.toFixed(6)} nm ({comptonResult.lambdaFinalPm.toFixed(3)} pm)
              </div>
            </div>
          )}
        </div>
      )}

      {/* 9. Quantum Tunneling */}
      {subTab === 'TUNNELING' && (
        <div className="space-y-3 text-xs font-mono">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200">
            <span className="text-[11px] text-slate-600 font-bold">
              Formula: κ = √(2m(V₀ − E)) / ħ · Exact T = [1 + V₀² sinh²(κw) / (4E(V₀ − E))]⁻¹
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="text-slate-500 font-bold uppercase self-center mr-1">Particle Mass:</span>
            <button onClick={() => setTunnelMass('9.1093837e-31')} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Electron (9.109 × 10⁻³¹ kg)</button>
            <button onClick={() => setTunnelMass('1.6726219e-27')} className="px-2.5 py-1 bg-white hover:bg-cyan-50 border border-slate-200 rounded-lg text-slate-700 font-bold">Proton (1.673 × 10⁻²⁷ kg)</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Barrier V₀ (eV)</label>
              <input type="text" value={tunnelV0} onChange={e => setTunnelV0(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Energy E (eV)</label>
              <input type="text" value={tunnelE} onChange={e => setTunnelE(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Width w (nm)</label>
              <input type="text" value={tunnelWidthNm} onChange={e => setTunnelWidthNm(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-500 font-bold block mb-1">Mass m (kg)</label>
              <input type="text" value={tunnelMass} onChange={e => setTunnelMass(e.target.value)} className={inputClass} />
            </div>
            <div className="flex items-end">
              <button onClick={handleComputeTunneling} className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold transition shadow-xs">
                Calculate T
              </button>
            </div>
          </div>

          {tunnelResult && (
            <div className="p-4 bg-cyan-50 border border-cyan-200 text-cyan-950 rounded-xl space-y-1 font-mono tabular-nums">
              <div className="text-[10px] font-bold uppercase text-cyan-700">1D Rectangular Barrier Tunneling:</div>
              <div className="text-lg font-black">
                Exact Transmission T = {tunnelResult.transmissionExact.toExponential(4)}
              </div>
              <div className="text-xs font-bold text-slate-700">
                WKB Approx e⁻²ᵏʷ = {tunnelResult.transmissionWKB.toExponential(4)} · Penetration Depth δ = {tunnelResult.penetrationDepthNm.toFixed(4)} nm (κ = {tunnelResult.kappaNmInv.toFixed(3)} nm⁻¹)
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
