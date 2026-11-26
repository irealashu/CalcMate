export interface ComplexNumber {
  re: number;
  im: number;
}

export function formatComplex(c: ComplexNumber, precision = 4): string {
  const reFix = Math.abs(c.re) < 1e-10 ? 0 : Number(c.re.toFixed(precision));
  const imFix = Math.abs(c.im) < 1e-10 ? 0 : Number(c.im.toFixed(precision));

  if (imFix === 0) {
    return `${reFix}`;
  }
  if (reFix === 0) {
    if (imFix === 1) return 'i';
    if (imFix === -1) return '-i';
    return `${imFix}i`;
  }
  const sign = imFix > 0 ? ' + ' : ' - ';
  const absIm = Math.abs(imFix);
  const imStr = absIm === 1 ? 'i' : `${absIm}i`;
  return `${reFix}${sign}${imStr}`;
}

/**
 * Solve System of Linear Equations (Ax = B) for 2x2, 3x3, or 4x4
 * Gauss-Jordan elimination with partial pivoting.
 */
export function solveLinearSystem(A: number[][], B: number[]): { solution: number[] | null; message?: string } {
  const n = A.length;
  const M: number[][] = A.map((row, i) => [...row, B[i]]);

  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(M[k][i]) > Math.abs(M[maxRow][i])) {
        maxRow = k;
      }
    }

    const temp = M[i];
    M[i] = M[maxRow];
    M[maxRow] = temp;

    if (Math.abs(M[i][i]) < 1e-12) {
      return { solution: null, message: 'System has no unique solution (singular matrix — infinite or no solutions).' };
    }

    const pivot = M[i][i];
    for (let j = i; j <= n; j++) {
      M[i][j] /= pivot;
    }

    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = M[k][i];
        for (let j = i; j <= n; j++) {
          M[k][j] -= factor * M[i][j];
        }
      }
    }
  }

  const solution = M.map(row => (Math.abs(row[n]) < 1e-12 ? 0 : row[n]));
  return { solution };
}

/**
 * Solve Quadratic Equation: ax^2 + bx + c = 0
 */
export function solveQuadratic(a: number, b: number, c: number): ComplexNumber[] {
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) return [];
    return [{ re: -c / b, im: 0 }];
  }

  const disc = b * b - 4 * a * c;
  if (disc >= 0) {
    const rootDisc = Math.sqrt(disc);
    return [
      { re: (-b + rootDisc) / (2 * a), im: 0 },
      { re: (-b - rootDisc) / (2 * a), im: 0 },
    ];
  } else {
    const rootDisc = Math.sqrt(-disc);
    return [
      { re: -b / (2 * a), im: rootDisc / (2 * a) },
      { re: -b / (2 * a), im: -rootDisc / (2 * a) },
    ];
  }
}

/**
 * Solve Cubic Equation: ax^3 + bx^2 + cx + d = 0 using Cardano's Method
 */
export function solveCubic(a: number, b: number, c: number, d: number): ComplexNumber[] {
  if (Math.abs(a) < 1e-12) {
    return solveQuadratic(b, c, d);
  }

  // Depress to t^3 + pt + q = 0 via x = t - b/(3a)
  const p = (3 * a * c - b * b) / (3 * a * a);
  const q = (2 * b * b * b - 9 * a * b * c + 27 * a * a * d) / (27 * a * a * a);
  const shift = -b / (3 * a);

  const delta = (q * q) / 4 + (p * p * p) / 27;

  if (Math.abs(delta) < 1e-12) {
    if (Math.abs(q) < 1e-12) {
      return [
        { re: shift, im: 0 },
        { re: shift, im: 0 },
        { re: shift, im: 0 },
      ];
    }
    const u = Math.cbrt(-q / 2);
    return [
      { re: 2 * u + shift, im: 0 },
      { re: -u + shift, im: 0 },
      { re: -u + shift, im: 0 },
    ];
  } else if (delta > 0) {
    const u = Math.cbrt(-q / 2 + Math.sqrt(delta));
    const v = Math.cbrt(-q / 2 - Math.sqrt(delta));

    return [
      { re: u + v + shift, im: 0 },
      { re: -0.5 * (u + v) + shift, im: (Math.sqrt(3) / 2) * (u - v) },
      { re: -0.5 * (u + v) + shift, im: -(Math.sqrt(3) / 2) * (u - v) },
    ];
  } else {
    // 3 distinct real roots (casus irreducibilis)
    const r = Math.sqrt((-p * p * p) / 27);
    const cosArg = Math.max(-1, Math.min(1, -q / (2 * r)));
    const phi = Math.acos(cosArg);
    const m = 2 * Math.cbrt(r);

    return [
      { re: m * Math.cos(phi / 3) + shift, im: 0 },
      { re: m * Math.cos((phi + 2 * Math.PI) / 3) + shift, im: 0 },
      { re: m * Math.cos((phi + 4 * Math.PI) / 3) + shift, im: 0 },
    ];
  }
}

/**
 * Solve Quartic Equation: ax^4 + bx^3 + cx^2 + dx + e = 0 via Ferrari / Descartes Factorization
 * Exact for all real and complex root combinations.
 */
export function solveQuartic(a: number, b: number, c: number, d: number, e: number): ComplexNumber[] {
  if (Math.abs(a) < 1e-12) {
    return solveCubic(b, c, d, e);
  }

  // Depress to u^4 + p*u^2 + q*u + r = 0 via x = u - b/(4a)
  const shift = -b / (4 * a);
  const p = c / a - (3 * b * b) / (8 * a * a);
  const q = d / a - (b * c) / (2 * a * a) + (b * b * b) / (8 * a * a * a);
  const r =
    e / a -
    (b * d) / (4 * a * a) +
    (b * b * c) / (16 * a * a * a) -
    (3 * b * b * b * b) / (256 * a * a * a * a);

  // Biquadratic case: q == 0 => u^4 + p*u^2 + r = 0
  if (Math.abs(q) < 1e-10) {
    const quadRoots = solveQuadratic(1, p, r);
    const roots: ComplexNumber[] = [];
    for (const qr of quadRoots) {
      const mod = Math.hypot(qr.re, qr.im);
      const arg = Math.atan2(qr.im, qr.re);
      const sqrtMod = Math.sqrt(mod);

      roots.push({
        re: sqrtMod * Math.cos(arg / 2) + shift,
        im: sqrtMod * Math.sin(arg / 2),
      });
      roots.push({
        re: -sqrtMod * Math.cos(arg / 2) + shift,
        im: -sqrtMod * Math.sin(arg / 2),
      });
    }
    return roots;
  }

  // Factor u^4 + p*u^2 + q*u + r = (u^2 + s*u + t1)(u^2 - s*u + t2)
  // Resolvent cubic for z = s^2: z^3 + 2p*z^2 + (p^2 - 4r)*z - q^2 = 0
  // Since -q^2 < 0, there is always at least one strictly positive real root z > 0.
  const resolventRoots = solveCubic(1, 2 * p, p * p - 4 * r, -q * q);
  const realPositiveRoots = resolventRoots
    .filter(rt => Math.abs(rt.im) < 1e-7 && rt.re > 1e-12)
    .map(rt => rt.re)
    .sort((x, y) => y - x);

  const z = realPositiveRoots.length > 0 ? realPositiveRoots[0] : Math.max(1e-12, Math.abs(resolventRoots[0].re));
  const s = Math.sqrt(z);

  const t1 = (p + z - q / s) / 2;
  const t2 = (p + z + q / s) / 2;

  const q1 = solveQuadratic(1, s, t1).map(rt => ({ re: rt.re + shift, im: rt.im }));
  const q2 = solveQuadratic(1, -s, t2).map(rt => ({ re: rt.re + shift, im: rt.im }));

  return [...q1, ...q2];
}

export type InequalityOperator = '>' | '>=' | '<' | '<=';

/**
 * Solve Polynomial Inequality: P(x) [op] 0 for degree 2 to 4
 */
export function solveInequality(coeffs: number[], op: InequalityOperator): string {
  let roots: ComplexNumber[] = [];
  if (coeffs.length === 3) {
    roots = solveQuadratic(coeffs[0], coeffs[1], coeffs[2]);
  } else if (coeffs.length === 4) {
    roots = solveCubic(coeffs[0], coeffs[1], coeffs[2], coeffs[3]);
  } else if (coeffs.length === 5) {
    roots = solveQuartic(coeffs[0], coeffs[1], coeffs[2], coeffs[3], coeffs[4]);
  } else {
    return 'Unsupported degree (Only 2, 3, 4 supported)';
  }

  const realRoots = roots
    .filter(r => Math.abs(r.im) < 1e-6)
    .map(r => (Math.abs(r.re) < 1e-10 ? 0 : Number(r.re.toFixed(6))))
    .sort((a, b) => a - b);

  const uniqueRoots: number[] = [];
  for (const r of realRoots) {
    if (uniqueRoots.length === 0 || Math.abs(r - uniqueRoots[uniqueRoots.length - 1]) > 1e-5) {
      uniqueRoots.push(r);
    }
  }

  const evalP = (x: number) => {
    let res = 0;
    const n = coeffs.length;
    for (let i = 0; i < n; i++) {
      res += coeffs[i] * Math.pow(x, n - 1 - i);
    }
    return res;
  };

  const isInclusive = op === '>=' || op === '<=';
  const checkStrict = (val: number) => {
    if (op === '>' || op === '>=') return val > 1e-9;
    return val < -1e-9;
  };

  // Handle constant polynomial (all coefficients except constant are 0)
  if (uniqueRoots.length === 0) {
    const val = evalP(0);
    const holds =
      (op === '>' && val > 1e-9) ||
      (op === '>=' && val >= -1e-9) ||
      (op === '<' && val < -1e-9) ||
      (op === '<=' && val <= 1e-9);
    return holds ? 'x ∈ ℝ (All Real Numbers)' : 'No real solutions (∅)';
  }

  // Test open intervals separated by uniqueRoots
  const intervalValid: boolean[] = [];
  const testPoints: number[] = [uniqueRoots[0] - 1];
  for (let i = 0; i < uniqueRoots.length - 1; i++) {
    testPoints.push((uniqueRoots[i] + uniqueRoots[i + 1]) / 2);
  }
  testPoints.push(uniqueRoots[uniqueRoots.length - 1] + 1);

  for (const tp of testPoints) {
    intervalValid.push(checkStrict(evalP(tp)));
  }

  // Merge adjacent intervals if inclusive (e.g. (-inf, 0] U [0, inf) -> (-inf, inf))
  interface IntervalSeg {
    left: number | '-∞';
    right: number | '∞';
    leftClosed: boolean;
    rightClosed: boolean;
  }

  const segments: IntervalSeg[] = [];
  for (let i = 0; i < intervalValid.length; i++) {
    if (!intervalValid[i]) continue;
    const left: number | '-∞' = i === 0 ? '-∞' : uniqueRoots[i - 1];
    const right: number | '∞' = i === intervalValid.length - 1 ? '∞' : uniqueRoots[i];
    const leftClosed = left !== '-∞' && isInclusive;
    const rightClosed = right !== '∞' && isInclusive;

    const prev = segments[segments.length - 1];
    if (prev && prev.right === left && prev.rightClosed && leftClosed) {
      prev.right = right;
      prev.rightClosed = rightClosed;
    } else {
      segments.push({ left, right, leftClosed, rightClosed });
    }
  }

  // Also include isolated roots when op is >= or <= (e.g. x^2 <= 0 => {0})
  const isolatedRoots: number[] = [];
  if (isInclusive) {
    for (let i = 0; i < uniqueRoots.length; i++) {
      if (!intervalValid[i] && !intervalValid[i + 1]) {
        isolatedRoots.push(uniqueRoots[i]);
      }
    }
  }

  if (segments.length === 1 && segments[0].left === '-∞' && segments[0].right === '∞') {
    return 'x ∈ ℝ (All Real Numbers)';
  }

  const parts: string[] = segments.map(
    s => `${s.leftClosed ? '[' : '('}${s.left}, ${s.right}${s.rightClosed ? ']' : ')'}`
  );

  if (isolatedRoots.length > 0) {
    parts.push(`{${isolatedRoots.join(', ')}}`);
  }

  if (parts.length === 0) {
    return 'No real solutions (∅)';
  }

  return `x ∈ ${parts.join(' ∪ ')}`;
}
