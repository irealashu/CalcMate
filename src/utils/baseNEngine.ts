import { BaseNType, WordSize } from '../types/calculator';

export function getWordMask(bits: WordSize): bigint {
  switch (bits) {
    case 8: return 0xFFn;
    case 16: return 0xFFFFn;
    case 32: return 0xFFFFFFFFn;
    case 64: return 0xFFFFFFFFFFFFFFFFn;
  }
}

export function maskToWord(val: bigint, bits: WordSize): bigint {
  const mask = getWordMask(bits);
  return val & mask;
}

export function toSigned(val: bigint, bits: WordSize): bigint {
  const masked = maskToWord(val, bits);
  const signBit = 1n << BigInt(bits - 1);
  if ((masked & signBit) !== 0n) {
    return masked - (1n << BigInt(bits));
  }
  return masked;
}

export function formatBaseN(val: bigint, base: BaseNType, bits: WordSize, signed = false): string {
  const masked = maskToWord(val, bits);

  if (base === 'DEC') {
    if (signed) {
      return toSigned(masked, bits).toString();
    }
    return masked.toString();
  }

  if (base === 'HEX') {
    const hex = masked.toString(16).toUpperCase();
    const padLen = Math.ceil(bits / 4);
    return hex.padStart(padLen, '0');
  }

  if (base === 'OCT') {
    const oct = masked.toString(8);
    const padLen = Math.ceil(bits / 3);
    return oct.padStart(padLen, '0');
  }

  if (base === 'BIN') {
    const bin = masked.toString(2);
    return bin.padStart(bits, '0');
  }

  return masked.toString();
}

export function tryParseBaseNInput(
  input: string,
  base: BaseNType,
  bits: WordSize
): { value: bigint; valid: boolean } {
  const trimmed = input.trim().replace(/\s+/g, '');
  if (trimmed === '' || trimmed === '-') {
    return { value: 0n, valid: true };
  }

  try {
    let parsed = 0n;
    if (base === 'HEX') {
      const cleaned = trimmed.replace(/^0[xX]/, '');
      if (!/^[0-9a-fA-F]+$/.test(cleaned)) return { value: 0n, valid: false };
      parsed = BigInt('0x' + cleaned);
    } else if (base === 'OCT') {
      const cleaned = trimmed.replace(/^0[oO]/, '');
      if (!/^[0-7]+$/.test(cleaned)) return { value: 0n, valid: false };
      parsed = BigInt('0o' + cleaned);
    } else if (base === 'BIN') {
      const cleaned = trimmed.replace(/^0[bB]/, '');
      if (!/^[01]+$/.test(cleaned)) return { value: 0n, valid: false };
      parsed = BigInt('0b' + cleaned);
    } else {
      if (!/^-?[0-9]+$/.test(trimmed)) return { value: 0n, valid: false };
      parsed = BigInt(trimmed);
    }

    return { value: maskToWord(parsed, bits), valid: true };
  } catch {
    return { value: 0n, valid: false };
  }
}

export function parseBaseNInput(input: string, base: BaseNType, bits: WordSize): bigint {
  return tryParseBaseNInput(input, base, bits).value;
}

export type BitwiseOp =
  | 'ADD'
  | 'SUB'
  | 'MUL'
  | 'AND'
  | 'OR'
  | 'XOR'
  | 'XNOR'
  | 'NOT'
  | 'SHL'
  | 'SHR'
  | 'ASR'
  | 'ROL'
  | 'ROR';

export function executeBitwise(a: bigint, b: bigint, op: BitwiseOp, bits: WordSize): bigint {
  const mask = getWordMask(bits);
  const valA = maskToWord(a, bits);
  const valB = maskToWord(b, bits);
  const bitsBig = BigInt(bits);

  switch (op) {
    case 'ADD': return (valA + valB) & mask;
    case 'SUB': return (valA - valB) & mask;
    case 'MUL': return (valA * valB) & mask;
    case 'AND': return (valA & valB) & mask;
    case 'OR': return (valA | valB) & mask;
    case 'XOR': return (valA ^ valB) & mask;
    case 'XNOR': return (~(valA ^ valB)) & mask;
    case 'NOT': return (~valA) & mask;
    case 'SHL': {
      if (valB >= bitsBig) return 0n;
      return (valA << valB) & mask;
    }
    case 'SHR': {
      if (valB >= bitsBig) return 0n;
      return (valA >> valB) & mask;
    }
    case 'ASR': {
      const signedA = toSigned(valA, bits);
      if (valB >= bitsBig) return signedA < 0n ? mask : 0n;
      const shifted = signedA >> valB;
      return maskToWord(shifted, bits);
    }
    case 'ROL': {
      const bMod = valB % bitsBig;
      if (bMod === 0n) return valA;
      return ((valA << bMod) | (valA >> (bitsBig - bMod))) & mask;
    }
    case 'ROR': {
      const bMod = valB % bitsBig;
      if (bMod === 0n) return valA;
      return ((valA >> bMod) | (valA << (bitsBig - bMod))) & mask;
    }
  }
}

export function toggleBit(val: bigint, bitIndex: number, bits: WordSize): bigint {
  if (bitIndex < 0 || bitIndex >= bits) return val;
  const mask = 1n << BigInt(bitIndex);
  const toggled = val ^ mask;
  return maskToWord(toggled, bits);
}

export function textToHexASCII(text: string): string {
  return Array.from(text)
    .map(c => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

export function hexASCIIToText(hexStr: string): string {
  const clean = hexStr.replace(/[^0-9A-Fa-f]/g, '');
  let result = '';
  for (let i = 0; i < clean.length; i += 2) {
    const code = parseInt(clean.substring(i, i + 2), 16);
    if (!isNaN(code)) result += String.fromCharCode(code);
  }
  return result;
}
