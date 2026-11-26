import { create, all } from 'mathjs';
import { AngleUnit, MemoryRegisters } from '../types/calculator';
import { convertAngleToRad, convertAngleFromRad } from './mathCore';

const math = create(all, {});

export interface EvaluationResult {
  value: number;
  error?: string;
  remainder?: { quotient: number; rem: number };
}

function snapZero(val: number): number {
  return Math.abs(val) < 1e-15 ? 0 : val;
}

export function evaluateExpression(
  expr: string,
  angleUnit: AngleUnit,
  registers: MemoryRegisters
): EvaluationResult {
  if (!expr || expr.trim() === '') {
    return { value: 0 };
  }

  try {
    // 1. Check for remainder division notation: "a ÷R b" or "a divR b"
    if (expr.includes('÷R') || expr.includes('divR')) {
      const parts = expr.split(/÷R|divR/);
      if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) {
        return { value: NaN, error: 'Syntax Error' };
      }
      const aRes = evaluateExpression(parts[0], angleUnit, registers);
      if (aRes.error || isNaN(aRes.value)) {
        return { value: NaN, error: aRes.error || 'Syntax Error' };
      }
      const bRes = evaluateExpression(parts[1], angleUnit, registers);
      if (bRes.error || isNaN(bRes.value)) {
        return { value: NaN, error: bRes.error || 'Syntax Error' };
      }
      if (bRes.value === 0) {
        return { value: NaN, error: 'Math Error: Division by 0' };
      }
      const quotient = Math.trunc(aRes.value / bRes.value);
      const rem = aRes.value - quotient * bRes.value;
      return { value: quotient, remainder: { quotient, rem: Number(rem.toPrecision(12)) } };
    }

    // Sanitize user formula
    const sanitized = expr
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/−/g, '-')
      .replace(/π/g, 'pi')
      .replace(/√\(([^)]+)\)/g, 'sqrt($1)')
      .replace(/√([0-9a-zA-Z._]+)/g, 'sqrt($1)');

    // Build MathScope with memory registers (Ans is kept as a scope variable so Ans^2 works when Ans < 0)
    const scope: Record<string, number | Function> = {
      A: registers.A,
      B: registers.B,
      C: registers.C,
      D: registers.D,
      E: registers.E,
      F: registers.F,
      M: registers.M,
      X: registers.X,
      Y: registers.Y,
      Ans: registers.Ans,
      pi: Math.PI,
      e: Math.E,
    };

    // Override trig functions to respect AngleUnit (DEG, RAD, GRAD) and snap exact zeros/asymptotes
    scope.sin = (x: number) => snapZero(Math.sin(convertAngleToRad(x, angleUnit)));
    scope.cos = (x: number) => snapZero(Math.cos(convertAngleToRad(x, angleUnit)));
    scope.tan = (x: number) => {
      const rad = convertAngleToRad(x, angleUnit);
      const c = Math.cos(rad);
      if (Math.abs(c) < 1e-15) {
        throw new Error('Math Error: tan undefined');
      }
      return snapZero(Math.sin(rad) / c);
    };

    scope.asin = (x: number) => {
      if (x < -1 || x > 1) throw new Error('Math Error: Domain [-1, 1]');
      return convertAngleFromRad(Math.asin(x), angleUnit);
    };
    scope.acos = (x: number) => {
      if (x < -1 || x > 1) throw new Error('Math Error: Domain [-1, 1]');
      return convertAngleFromRad(Math.acos(x), angleUnit);
    };
    scope.atan = (x: number) => convertAngleFromRad(Math.atan(x), angleUnit);

    scope.sinh = (x: number) => Math.sinh(x);
    scope.cosh = (x: number) => Math.cosh(x);
    scope.tanh = (x: number) => Math.tanh(x);

    scope.asinh = (x: number) => Math.asinh(x);
    scope.acosh = (x: number) => {
      if (x < 1) throw new Error('Math Error: Domain [1, ∞)');
      return Math.acosh(x);
    };
    scope.atanh = (x: number) => {
      if (x <= -1 || x >= 1) throw new Error('Math Error: Domain (-1, 1)');
      return Math.atanh(x);
    };

    // Standard scientific calculator logarithms: log() = base-10, ln() = natural log
    scope.ln = (x: number) => {
      if (x <= 0) throw new Error('Math Error: Domain (0, ∞)');
      return Math.log(x);
    };
    scope.log = (x: number, base?: number) => {
      if (x <= 0) throw new Error('Math Error: Domain (0, ∞)');
      if (base !== undefined) {
        if (base <= 0 || base === 1) throw new Error('Math Error: Invalid log base');
        return Math.log(x) / Math.log(base);
      }
      return Math.log10(x);
    };
    scope.logBase = (base: number, val: number) => {
      if (val <= 0 || base <= 0 || base === 1) throw new Error('Math Error: Invalid log domain');
      return Math.log(val) / Math.log(base);
    };

    // nCr and nPr
    scope.nCr = (n: number, r: number) => {
      if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) {
        throw new Error('Math Error: n, r must be non-negative integers');
      }
      if (r > n) return 0;
      const k = Math.min(r, n - r);
      let res = 1;
      for (let i = 1; i <= k; i++) {
        res = (res * (n - k + i)) / i;
      }
      return Math.round(res);
    };

    scope.nPr = (n: number, r: number) => {
      if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) {
        throw new Error('Math Error: n, r must be non-negative integers');
      }
      if (r > n) return 0;
      let res = 1;
      for (let i = n - r + 1; i <= n; i++) {
        res *= i;
      }
      return Math.round(res);
    };

    const evaluated = math.evaluate(sanitized, scope);

    if (typeof evaluated === 'number') {
      if (isNaN(evaluated)) return { value: NaN, error: 'Math Error' };
      return { value: evaluated };
    } else if (typeof evaluated === 'object' && evaluated !== null) {
      if ('re' in evaluated && 'im' in evaluated) {
        if (Math.abs(evaluated.im) < 1e-12) {
          return { value: Number(evaluated.re) };
        }
        return { value: NaN, error: 'Complex Result (Use Complex Mode)' };
      }
      if ('entries' in evaluated && Array.isArray(evaluated.entries) && evaluated.entries.length > 0) {
        const last = evaluated.entries[evaluated.entries.length - 1];
        const num = typeof last === 'number' ? last : Number(last);
        if (isNaN(num)) return { value: NaN, error: 'Math Error' };
        return { value: num };
      }
      const num = Number(evaluated);
      if (isNaN(num)) return { value: NaN, error: 'Math Error' };
      return { value: num };
    }

    const num = Number(evaluated);
    if (isNaN(num)) return { value: NaN, error: 'Syntax Error' };
    return { value: num };
  } catch (err: any) {
    return { value: NaN, error: err?.message || 'Syntax Error' };
  }
}
