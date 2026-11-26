import { create, all } from 'mathjs';
import { AngleUnit, MemoryRegisters } from '../types/calculator';
import { convertAngleFromRad, convertAngleToRad } from './mathCore';

const math = create(all, {});

export function parseNumericOrInfinity(input: string): number {
  if (!input || input.trim() === '') {
    throw new Error('Numeric input cannot be empty.');
  }
  const clean = input.trim().toLowerCase().replace(/−/g, '-');
  if (clean === 'inf' || clean === 'infinity' || clean === '∞' || clean === '+inf' || clean === '+infinity' || clean === '+∞') {
    return Infinity;
  }
  if (clean === '-inf' || clean === '-infinity' || clean === '-∞') {
    return -Infinity;
  }
  if (clean === 'pi' || clean === 'π') return Math.PI;
  if (clean === '-pi' || clean === '-π') return -Math.PI;
  if (clean === 'e') return Math.E;
  if (clean === '-e') return -Math.E;

  // Evaluate expressions such as "2*pi", "pi/2", "1e-3"
  try {
    const sanitized = clean.replace(/π/g, 'pi').replace(/×/g, '*').replace(/÷/g, '/');
    const res = math.evaluate(sanitized, { pi: Math.PI, e: Math.E });
    if (typeof res === 'number' && !isNaN(res)) {
      return res;
    }
  } catch {
    // Fall through to error
  }

  throw new Error(`Invalid numeric value: "${input}"`);
}

function createFunctionEvaluator(expr: string, angleUnit: AngleUnit, registers: MemoryRegisters) {
  if (!expr || expr.trim() === '') {
    throw new Error('Expression cannot be empty.');
  }

  const sanitized = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√\(([^)]+)\)/g, 'sqrt($1)')
    .replace(/√([0-9a-zA-Z._]+)/g, 'sqrt($1)');

  const compiled = math.compile(sanitized);

  return (xVal: number): number => {
    const scope: Record<string, any> = {
      x: xVal,
      X: xVal,
      A: registers.A,
      B: registers.B,
      C: registers.C,
      D: registers.D,
      E: registers.E,
      F: registers.F,
      M: registers.M,
      Y: registers.Y,
      Ans: registers.Ans,
      pi: Math.PI,
      e: Math.E,
      sin: (v: number) => Math.sin(convertAngleToRad(v, angleUnit)),
      cos: (v: number) => Math.cos(convertAngleToRad(v, angleUnit)),
      tan: (v: number) => Math.tan(convertAngleToRad(v, angleUnit)),
      asin: (v: number) => convertAngleFromRad(Math.asin(v), angleUnit),
      acos: (v: number) => convertAngleFromRad(Math.acos(v), angleUnit),
      atan: (v: number) => convertAngleFromRad(Math.atan(v), angleUnit),
      sinh: (v: number) => Math.sinh(v),
      cosh: (v: number) => Math.cosh(v),
      tanh: (v: number) => Math.tanh(v),
      asinh: (v: number) => Math.asinh(v),
      acosh: (v: number) => Math.acosh(v),
      atanh: (v: number) => Math.atanh(v),
      ln: (v: number) => Math.log(v),
      log: (v: number, base?: number) =>
        base !== undefined ? Math.log(v) / Math.log(base) : Math.log10(v),
    };
    const evaluated = compiled.evaluate(scope);
    if (typeof evaluated === 'number') return evaluated;
    if (typeof evaluated === 'object' && evaluated !== null && 're' in evaluated && 'im' in evaluated) {
      return Math.abs(evaluated.im) < 1e-12 ? Number(evaluated.re) : NaN;
    }
    return Number(evaluated);
  };
}

/**
 * First Derivative at point x = a using 5-point stencil
 */
export function numericalDerivative(
  expr: string,
  a: number,
  angleUnit: AngleUnit,
  registers: MemoryRegisters
): number {
  if (!isFinite(a)) {
    throw new Error('Derivative evaluation point x = a must be finite.');
  }
  const f = createFunctionEvaluator(expr, angleUnit, registers);
  const h = Math.max(1e-5, Math.abs(a) * 1e-5);

  const f_m2 = f(a - 2 * h);
  const f_m1 = f(a - h);
  const f_p1 = f(a + h);
  const f_p2 = f(a + 2 * h);

  const df = (-f_p2 + 8 * f_p1 - 8 * f_m1 + f_m2) / (12 * h);
  if (isNaN(df) || !isFinite(df)) {
    throw new Error('Derivative is undefined or divergent at this point.');
  }
  return Math.abs(df) < 1e-12 ? 0 : df;
}

/**
 * Second Derivative f''(a) using 5-point stencil
 */
export function numericalSecondDerivative(
  expr: string,
  a: number,
  angleUnit: AngleUnit,
  registers: MemoryRegisters
): number {
  if (!isFinite(a)) {
    throw new Error('Derivative evaluation point x = a must be finite.');
  }
  const f = createFunctionEvaluator(expr, angleUnit, registers);
  const h = Math.max(1e-4, Math.abs(a) * 1e-4);

  const f_m2 = f(a - 2 * h);
  const f_m1 = f(a - h);
  const f_0 = f(a);
  const f_p1 = f(a + h);
  const f_p2 = f(a + 2 * h);

  const d2f = (-f_p2 + 16 * f_p1 - 30 * f_0 + 16 * f_m1 - f_m2) / (12 * h * h);
  if (isNaN(d2f) || !isFinite(d2f)) {
    throw new Error('Second derivative is undefined or divergent at this point.');
  }
  return Math.abs(d2f) < 1e-12 ? 0 : d2f;
}

/**
 * Composite Simpson's Rule on open/closed interval (a, b)
 */
function simpsonIntegrate(fn: (t: number) => number, a: number, b: number, n: number, openEnds = false): number {
  const steps = n % 2 === 0 ? n : n + 1;
  const eps = openEnds ? 1e-7 : 0;
  const lo = a + eps;
  const hi = b - eps;
  const h = (hi - lo) / steps;

  let sum = 0;
  const fa = fn(lo);
  const fb = fn(hi);
  if (isFinite(fa)) sum += fa;
  if (isFinite(fb)) sum += fb;

  for (let i = 1; i < steps; i++) {
    const t = lo + i * h;
    const val = fn(t);
    if (!isFinite(val)) {
      throw new Error('Integrand is undefined or diverges on the interval.');
    }
    sum += (i % 2 === 0 ? 2 : 4) * val;
  }

  return (h / 3) * sum;
}

/**
 * Definite Integral from a to b using Composite Simpson's Rule with exact substitutions for ±Infinity
 */
export function numericalIntegral(
  expr: string,
  a: number,
  b: number,
  angleUnit: AngleUnit,
  registers: MemoryRegisters,
  intervals = 2000
): number {
  if (isNaN(a) || isNaN(b)) {
    throw new Error('Invalid integration bounds.');
  }
  if (a === b) return 0;

  // Handle reversed bounds (including +inf to a, or b to -inf)
  if (a > b) {
    return -numericalIntegral(expr, b, a, angleUnit, registers, intervals);
  }

  const f = createFunctionEvaluator(expr, angleUnit, registers);

  // Improper integral: (-inf, +inf) -> split into (-inf, 0] + [0, +inf)
  if (a === -Infinity && b === Infinity) {
    const left = simpsonIntegrate(
      t => {
        const denom = 1 - t;
        const x = -t / denom;
        const val = f(x);
        if (!isFinite(val)) return 0;
        return val / (denom * denom);
      },
      0,
      1,
      intervals,
      true
    );
    const right = simpsonIntegrate(
      t => {
        const denom = 1 - t;
        const x = t / denom;
        const val = f(x);
        if (!isFinite(val)) return 0;
        return val / (denom * denom);
      },
      0,
      1,
      intervals,
      true
    );
    const total = left + right;
    if (!isFinite(total)) throw new Error('Improper integral diverges.');
    return total;
  }

  // Improper integral: [a, +inf) via x = a + t / (1 - t), dx = dt / (1 - t)^2
  if (isFinite(a) && b === Infinity) {
    const result = simpsonIntegrate(
      t => {
        const denom = 1 - t;
        const x = a + t / denom;
        const val = f(x);
        if (!isFinite(val)) return 0;
        return val / (denom * denom);
      },
      0,
      1,
      intervals,
      true
    );
    if (!isFinite(result)) throw new Error('Improper integral diverges.');
    return result;
  }

  // Improper integral: (-inf, b] via x = b - t / (1 - t), dx = dt / (1 - t)^2
  if (a === -Infinity && isFinite(b)) {
    const result = simpsonIntegrate(
      t => {
        const denom = 1 - t;
        const x = b - t / denom;
        const val = f(x);
        if (!isFinite(val)) return 0;
        return val / (denom * denom);
      },
      0,
      1,
      intervals,
      true
    );
    if (!isFinite(result)) throw new Error('Improper integral diverges.');
    return result;
  }

  // Standard finite definite integral
  const result = simpsonIntegrate(f, a, b, intervals, false);
  if (isNaN(result) || !isFinite(result)) {
    throw new Error('Integral is undefined or diverges on this interval.');
  }
  return Math.abs(result) < 1e-12 ? 0 : result;
}

export interface LimitResult {
  leftLimit: number;
  rightLimit: number;
  limit: number | null;
  exists: boolean;
  statusText?: string;
}

/**
 * Numerical Limit: lim_{x -> a} f(x) supporting a = Infinity or -Infinity
 */
export function numericalLimit(
  expr: string,
  a: number,
  angleUnit: AngleUnit,
  registers: MemoryRegisters
): LimitResult {
  const f = createFunctionEvaluator(expr, angleUnit, registers);

  if (a === Infinity || a === -Infinity) {
    const sign = a === Infinity ? 1 : -1;
    const v1 = f(sign * 1e4);
    const v2 = f(sign * 1e6);
    const v3 = f(sign * 1e8);

    if (!isFinite(v3) || (Math.abs(v3) > 1e8 && Math.abs(v3) > Math.abs(v2) * 10)) {
      const divSign = v3 >= 0 ? Infinity : -Infinity;
      return {
        leftLimit: divSign,
        rightLimit: divSign,
        limit: null,
        exists: false,
        statusText: divSign > 0 ? 'Diverges to +∞' : 'Diverges to -∞',
      };
    }

    const tol = Math.max(1e-3, Math.abs(v3) * 1e-4);
    const exists = !isNaN(v3) && isFinite(v3) && Math.abs(v3 - v2) < tol && Math.abs(v2 - v1) < tol * 100;
    const cleanVal = Math.abs(v3) < 1e-10 ? 0 : v3;
    return {
      leftLimit: cleanVal,
      rightLimit: cleanVal,
      limit: exists ? cleanVal : null,
      exists,
      statusText: exists ? 'Convergent Limit' : 'Oscillates / Does Not Exist',
    };
  }

  const l1 = f(a - 1e-5);
  const l2 = f(a - 1e-7);
  const r1 = f(a + 1e-5);
  const r2 = f(a + 1e-7);

  const leftDiverges = !isFinite(l2) || (Math.abs(l2) > 1e6 && Math.abs(l2) > Math.abs(l1) * 10);
  const rightDiverges = !isFinite(r2) || (Math.abs(r2) > 1e6 && Math.abs(r2) > Math.abs(r1) * 10);

  const leftVal = leftDiverges ? (l2 >= 0 ? Infinity : -Infinity) : Math.abs(l2) < 1e-10 ? 0 : l2;
  const rightVal = rightDiverges ? (r2 >= 0 ? Infinity : -Infinity) : Math.abs(r2) < 1e-10 ? 0 : r2;

  if (leftDiverges || rightDiverges) {
    return {
      leftLimit: leftVal,
      rightLimit: rightVal,
      limit: null,
      exists: false,
      statusText:
        leftVal === rightVal && !isFinite(leftVal)
          ? leftVal > 0
            ? 'Diverges to +∞'
            : 'Diverges to -∞'
          : 'Asymptotic Discontinuity (DNE)',
    };
  }

  const diff = Math.abs(leftVal - rightVal);
  const tol = Math.max(1e-4, Math.max(Math.abs(leftVal), Math.abs(rightVal)) * 1e-4);
  const exists = !isNaN(leftVal) && !isNaN(rightVal) && diff < tol;

  return {
    leftLimit: leftVal,
    rightLimit: rightVal,
    limit: exists ? (leftVal + rightVal) / 2 : null,
    exists,
    statusText: exists ? 'Limit Exists' : 'Jump Discontinuity (DNE)',
  };
}

/**
 * Finite Summation
 */
export function numericalSummation(
  expr: string,
  a: number,
  b: number,
  angleUnit: AngleUnit,
  registers: MemoryRegisters
): number {
  if (!isFinite(a) || !isFinite(b)) {
    throw new Error('Summation requires finite integer bounds (a and b).');
  }
  const start = Math.ceil(a);
  const end = Math.floor(b);
  if (start > end) {
    throw new Error('Start index (a) must be less than or equal to End index (b).');
  }
  if (end - start > 100000) {
    throw new Error('Range too large (maximum 100,000 terms supported).');
  }
  const f = createFunctionEvaluator(expr, angleUnit, registers);
  let sum = 0;
  for (let x = start; x <= end; x++) {
    const val = f(x);
    if (isNaN(val) || !isFinite(val)) {
      throw new Error(`Term is undefined at x = ${x}.`);
    }
    sum += val;
  }
  return sum;
}

/**
 * Finite Product
 */
export function numericalProduct(
  expr: string,
  a: number,
  b: number,
  angleUnit: AngleUnit,
  registers: MemoryRegisters
): number {
  if (!isFinite(a) || !isFinite(b)) {
    throw new Error('Product requires finite integer bounds (a and b).');
  }
  const start = Math.ceil(a);
  const end = Math.floor(b);
  if (start > end) {
    throw new Error('Start index (a) must be less than or equal to End index (b).');
  }
  if (end - start > 100000) {
    throw new Error('Range too large (maximum 100,000 terms supported).');
  }
  const f = createFunctionEvaluator(expr, angleUnit, registers);
  let prod = 1;
  for (let x = start; x <= end; x++) {
    const val = f(x);
    if (isNaN(val) || !isFinite(val)) {
      throw new Error(`Term is undefined at x = ${x}.`);
    }
    prod *= val;
    if (!isFinite(prod)) {
      throw new Error('Product overflowed floating-point limits.');
    }
  }
  return prod;
}

export interface NewtonStep {
  iteration: number;
  x: number;
  fx: number;
}

/**
 * Newton-Raphson Solver with step iteration logs
 */
export function solveNewtonRaphson(
  lhsExpr: string,
  rhsExpr: string,
  x0: number,
  angleUnit: AngleUnit,
  registers: MemoryRegisters,
  maxIter = 50,
  tol = 1e-9
): { root: number; iterations: number; converged: boolean; steps: NewtonStep[] } {
  if (!isFinite(x0)) {
    throw new Error('Initial guess (x₀) must be a finite number.');
  }

  const fLHS = createFunctionEvaluator(lhsExpr, angleUnit, registers);
  const fRHS = rhsExpr && rhsExpr.trim() !== '' ? createFunctionEvaluator(rhsExpr, angleUnit, registers) : () => 0;

  const F = (x: number) => fLHS(x) - fRHS(x);

  const steps: NewtonStep[] = [];
  let x = x0;
  for (let i = 0; i < maxIter; i++) {
    const fx = F(x);
    if (isNaN(fx) || !isFinite(fx)) {
      throw new Error(`Function became undefined at x = ${x.toPrecision(6)}. Try a different initial guess.`);
    }
    steps.push({ iteration: i + 1, x, fx });
    if (Math.abs(fx) < tol) {
      return { root: x, iterations: i + 1, converged: true, steps };
    }

    const h = Math.max(1e-5, Math.abs(x) * 1e-5);
    const dfx = (F(x + h) - F(x - h)) / (2 * h);

    if (isNaN(dfx) || !isFinite(dfx) || Math.abs(dfx) < 1e-14) {
      x += 0.05;
      continue;
    }

    const nextX = x - fx / dfx;
    if (isNaN(nextX) || !isFinite(nextX)) {
      throw new Error('Solver diverged. Try a different initial guess.');
    }

    const nextFx = F(nextX);
    if (Math.abs(nextX - x) < tol && Math.abs(nextFx) < 1e-5) {
      steps.push({ iteration: i + 2, x: nextX, fx: nextFx });
      return { root: nextX, iterations: i + 2, converged: true, steps };
    }

    x = nextX;
  }

  return { root: x, iterations: maxIter, converged: false, steps };
}
