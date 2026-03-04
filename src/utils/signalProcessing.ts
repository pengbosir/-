import * as math from 'mathjs';

export interface SignalStats {
  mean: number;
  std: number;
  peak: number;
  rms: number;
}

export function calculateStats(data: number[]): SignalStats {
  if (data.length === 0) return { mean: 0, std: 0, peak: 0, rms: 0 };
  
  const mean = data.reduce((a, b) => a + b, 0) / data.length;
  const sqDiffs = data.map(v => Math.pow(v - mean, 2));
  const std = Math.sqrt(sqDiffs.reduce((a, b) => a + b, 0) / data.length);
  
  // Avoid Math.max(...largeArray) which causes stack overflow
  let peak = 0;
  for (let i = 0; i < data.length; i++) {
    const absVal = Math.abs(data[i]);
    if (absVal > peak) peak = absVal;
  }
  
  const rms = Math.sqrt(data.reduce((a, b) => a + b * b, 0) / data.length);
  
  return { mean, std, peak, rms };
}

/**
 * Iterative Radix-2 FFT implementation
 */
export function fft(input: number[]): { freq: number[], amp: number[] } {
  const n = input.length;
  const nextPow2 = Math.pow(2, Math.ceil(Math.log2(n)));
  const complexData = new Array(nextPow2);
  
  for (let i = 0; i < nextPow2; i++) {
    complexData[i] = i < n ? { re: input[i], im: 0 } : { re: 0, im: 0 };
  }

  // Bit-reversal permutation
  let j = 0;
  for (let i = 0; i < nextPow2; i++) {
    if (i < j) {
      const temp = complexData[i];
      complexData[i] = complexData[j];
      complexData[j] = temp;
    }
    let m = nextPow2 >> 1;
    while (m >= 1 && j >= m) {
      j -= m;
      m >>= 1;
    }
    j += m;
  }

  // Iterative butterfly computation
  for (let len = 2; len <= nextPow2; len <<= 1) {
    const angle = -2 * Math.PI / len;
    const wlen = { re: Math.cos(angle), im: Math.sin(angle) };
    for (let i = 0; i < nextPow2; i += len) {
      let w = { re: 1, im: 0 };
      for (let k = 0; k < len / 2; k++) {
        const u = complexData[i + k];
        const v = {
          re: complexData[i + k + len / 2].re * w.re - complexData[i + k + len / 2].im * w.im,
          im: complexData[i + k + len / 2].re * w.im + complexData[i + k + len / 2].im * w.re
        };
        complexData[i + k] = { re: u.re + v.re, im: u.im + v.im };
        complexData[i + k + len / 2] = { re: u.re - v.re, im: u.im - v.im };
        
        const nextW = {
          re: w.re * wlen.re - w.im * wlen.im,
          im: w.re * wlen.im + w.im * wlen.re
        };
        w = nextW;
      }
    }
  }

  const half = nextPow2 / 2;
  const amp = new Array(half);
  for (let i = 0; i < half; i++) {
    const { re, im } = complexData[i];
    amp[i] = Math.sqrt(re * re + im * im) * 2 / n;
  }

  return {
    freq: Array.from({ length: half }, (_, i) => i),
    amp
  };
}

/**
 * Short-Time Fourier Transform
 */
export function stft(
  data: number[],
  fs: number,
  windowSize: number = 256,
  overlap: number = 128
): { time: number[], freq: number[], magnitude: number[][] } {
  const step = windowSize - overlap;
  const numSteps = Math.floor((data.length - windowSize) / step);
  
  const hanning = (i: number, n: number) => 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1)));
  
  const magnitude: number[][] = [];
  const time: number[] = [];
  
  for (let i = 0; i < numSteps; i++) {
    const start = i * step;
    const segment = data.slice(start, start + windowSize).map((v, idx) => v * hanning(idx, windowSize));
    const { amp } = fft(segment);
    magnitude.push(amp);
    time.push(start / fs);
  }
  
  const freq = Array.from({ length: magnitude[0]?.length || 0 }, (_, i) => (i * fs) / windowSize);
  
  return { time, freq, magnitude };
}
