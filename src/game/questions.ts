export type Difficulty = 1 | 2 | 3 | 4 | 5;

export interface Question {
  prompt: string;
  answer: number;
  decimals: 0 | 2;
  hint: string;
}

const int = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const choose = <T,>(items: readonly T[]): T => items[int(0, items.length - 1)];
const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

function beginner(): Question {
  const type = int(0, 3);
  if (type === 0) {
    const a = int(1, 9);
    const b = int(1, 9);
    return { prompt: `${a} + ${b}`, answer: a + b, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 1) {
    const a = int(1, 9);
    const b = int(1, a);
    return { prompt: `${a} − ${b}`, answer: a - b, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 2) {
    const a = int(2, 12);
    const b = int(2, 12);
    return { prompt: `${a} × ${b}`, answer: a * b, decimals: 0, hint: 'Enter a whole number' };
  }
  const divisor = int(2, 12);
  const quotient = int(2, 12);
  return { prompt: `${divisor * quotient} ÷ ${divisor}`, answer: quotient, decimals: 0, hint: 'Enter a whole number' };
}

function intermediate(): Question {
  const type = int(0, 3);
  if (type === 0) {
    const a = int(12, 99);
    const b = int(12, 99);
    return { prompt: `${a} + ${b}`, answer: a + b, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 1) {
    const a = int(20, 99);
    const b = int(10, a);
    return { prompt: `${a} − ${b}`, answer: a - b, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 2) {
    const a = int(12, 29);
    const b = int(11, 19);
    return { prompt: `${a} × ${b}`, answer: a * b, decimals: 0, hint: 'Enter a whole number' };
  }
  if (Math.random() < 0.5) {
    const divisor = int(4, 24);
    const quotient = int(12, 40);
    return { prompt: `${divisor * quotient} ÷ ${divisor}`, answer: quotient, decimals: 0, hint: 'Enter a whole number' };
  }
  const a = int(2, 12);
  const b = int(2, 9);
  const c = int(2, 8);
  return { prompt: `${a} + ${b} × ${c}`, answer: a + b * c, decimals: 0, hint: 'Order of operations applies' };
}

function advanced(): Question {
  const type = int(0, 8);
  if (type === 0) {
    const a = int(120, 999);
    const b = int(100, 850);
    return { prompt: `${a} + ${b}`, answer: a + b, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 1) {
    const a = int(300, 1200);
    const b = int(100, a);
    return { prompt: `${a} − ${b}`, answer: a - b, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 2) {
    const a = int(14, 36);
    const b = int(12, 28);
    return { prompt: `${a} × ${b}`, answer: a * b, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 3) {
    const percent = choose([12.5, 15, 20, 25, 35, 40, 62.5]);
    const value = int(12, 90) * 8;
    const answer = round2((percent * value) / 100);
    return { prompt: `${percent}% of ${value}`, answer, decimals: answer % 1 ? 2 : 0, hint: 'Round to 2 decimal places if needed' };
  }
  if (type === 4) {
    const square = int(8, 32);
    return { prompt: `√${square * square}`, answer: square, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 5) {
    const base = int(2, 10);
    return { prompt: `${base}³`, answer: base ** 3, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 6) {
    const denominator = choose([2, 4, 5, 8]);
    const numerator = int(1, denominator - 1);
    const whole = int(8, 40) * denominator;
    return { prompt: `${numerator}/${denominator} of ${whole}`, answer: (numerator * whole) / denominator, decimals: 0, hint: 'Find the fraction of the whole' };
  }
  if (type === 7) {
    const a = choose([1.2, 2.4, 3.6, 4.8, 6.4, 7.5]);
    const b = choose([1.5, 2.5, 3.2, 4.5, 6.25]);
    const answer = round2(a * b);
    return { prompt: `${a} × ${b}`, answer, decimals: answer % 1 ? 2 : 0, hint: 'Round to 2 decimal places if needed' };
  }
  const a = int(5, 22);
  const b = int(2, 15);
  const percent = choose([10, 15, 20, 25, 30, 40]);
  const total = a * b + (percent * 200) / 100;
  return { prompt: `${a} × ${b} + ${percent}% of 200`, answer: total, decimals: 0, hint: 'Order of operations applies' };
}

function expert(): Question {
  const type = int(0, 9);
  if (type === 0) {
    const divisor = choose([2, 3, 4, 6, 8, 9, 12]);
    const square = divisor * int(Math.ceil(18 / divisor), Math.floor(72 / divisor));
    return { prompt: `(${square}² ÷ ${divisor})`, answer: (square * square) / divisor, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 1) {
    const a = int(40, 180);
    const b = int(30, 160);
    return { prompt: `${a} − ${b}`, answer: a - b, decimals: 0, hint: 'Negative answers are allowed' };
  }
  if (type === 2) {
    const pct = choose([12.5, 20, 25, 35, 40]);
    const value = int(10, 80) * 8;
    const base = int(5, 18) * 6;
    const answer = round2(base + (pct * value) / 100);
    return { prompt: `${base} + ${pct}% of ${value}`, answer, decimals: answer % 1 ? 2 : 0, hint: 'Round to 2 decimal places if needed' };
  }
  if (type === 3) {
    const x = int(8, 40);
    const a = int(2, 9);
    const b = int(3, 20);
    return { prompt: `Solve for x: ${a}x + ${b} = ${a * x + b}`, answer: x, decimals: 0, hint: 'Enter the value of x' };
  }
  if (type === 4) {
    const a = int(1, 5);
    const b = int(2, 6);
    const total = (a + b) * int(6, 40);
    return { prompt: `Split ${total} in the ratio ${a}:${b}. Larger share?`, answer: (total * Math.max(a, b)) / (a + b), decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 5) {
    const pct = choose([15, 20, 25, 35, 40]);
    const value = int(30, 300);
    const answer = round2((pct * value) / 100);
    return { prompt: `${pct}% of ${value}`, answer, decimals: answer % 1 ? 2 : 0, hint: 'Round to 2 decimal places if needed' };
  }
  const primes = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43];
  if (type === 6) {
    const prime = choose(primes);
    return { prompt: `Next prime after ${prime}`, answer: ({ 11: 13, 13: 17, 17: 19, 19: 23, 23: 29, 29: 31, 31: 37, 37: 41, 41: 43, 43: 47 } as Record<number, number>)[prime], decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 7) {
    if (Math.random() < 0.5) {
      const a = int(24, 97);
      const b = int(18, 96);
      return { prompt: `${a} × ${b}`, answer: a * b, decimals: 0, hint: 'Enter a whole number' };
    }
    const divisor = int(12, 90);
    const quotient = int(40, 240);
    return { prompt: `${(divisor * quotient).toLocaleString()} ÷ ${divisor}`, answer: quotient, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 8) {
    const divisor = choose([2, 3, 4, 6, 8, 12, 16]);
    const square = divisor * int(Math.ceil(24 / divisor), Math.floor(72 / divisor));
    const percent = choose([10, 20, 25, 35, 40]);
    const value = int(12, 40) * 20;
    const answer = square * square / divisor + percent * value / 100;
    return { prompt: `(${square}² ÷ ${divisor}) + ${percent}% of ${value}`, answer, decimals: 0, hint: 'Combine the power, division and percentage' };
  }
  const denominator = choose([3, 4, 5, 8]);
  const numerator = int(1, denominator - 1);
  const whole = int(12, 40) * denominator;
  return { prompt: `${numerator}/${denominator} of ${whole}`, answer: (numerator * whole) / denominator, decimals: 0, hint: 'Find the fraction of the whole' };
}

function quant(): Question {
  const type = int(0, 16);
  if (type === 0) {
    const a = int(12, 99);
    const b = choose([25, 50, 125, 250]);
    return { prompt: `${a} × ${b}`, answer: a * b, decimals: 0, hint: 'Use a mental multiplication shortcut' };
  }
  if (type === 1) {
    const pct = choose([12.5, 17.5, 22.5, 37.5, 62.5, 87.5]);
    const value = int(12, 120) * 40;
    const answer = round2((pct * value) / 100);
    return { prompt: `${pct}% of ${value}`, answer, decimals: answer % 1 ? 2 : 0, hint: 'Round to 2 decimal places if needed' };
  }
  if (type === 2) {
    const a = int(990, 999);
    const b = int(990, 999);
    return { prompt: `${a} × ${b}`, answer: a * b, decimals: 0, hint: 'How close are both numbers to 1,000?' };
  }
  if (type === 3) {
    const a = int(30, 99);
    const b = int(10, 29);
    return { prompt: `${a}² − ${b}²`, answer: a * a - b * b, decimals: 0, hint: 'Use the difference of two squares' };
  }
  if (type === 4) {
    return { prompt: '1/7 as a percentage (2 d.p.)', answer: 14.29, decimals: 2, hint: 'Enter a percentage to 2 decimal places' };
  }
  if (type === 5) {
    return { prompt: 'Up 20%, then down 20%: overall change (%)', answer: -4, decimals: 0, hint: 'Use 100 as the starting value' };
  }
  if (type === 6) {
    return { prompt: '37.5% of 1,280', answer: 480, decimals: 0, hint: 'Think 3/8' };
  }
  if (type === 7) {
    const divisor = choose([0.08, 0.16, 0.2, 0.25, 0.4]);
    const quotient = int(12, 150) * 100;
    return { prompt: `${Math.round(divisor * quotient).toLocaleString()} ÷ ${divisor}`, answer: Math.round(divisor * quotient) / divisor, decimals: 0, hint: 'Scale both numbers to simplify' };
  }
  if (type === 8) {
    const a = int(8, 36);
    const change = choose([10, 12.5, 20, 25, 40]);
    const answer = round2(a * (1 + change / 100));
    return { prompt: `${a} increased by ${change}%`, answer, decimals: answer % 1 ? 2 : 0, hint: 'Round to 2 decimal places if needed' };
  }
  if (type === 9) {
    const base = int(50, 400);
    const p1 = choose([10, 20, 25]);
    const p2 = choose([10, 20, 25]);
    const answer = round2(base * (1 + p1 / 100) * (1 - p2 / 100));
    return { prompt: `${base} up ${p1}%, then down ${p2}% (final value)`, answer, decimals: answer % 1 ? 2 : 0, hint: 'Apply each change to the new value' };
  }
  if (type === 10) {
    const n = int(2, 24);
    const a = int(2, 9);
    return { prompt: `What is ${a}/${n * a} as a decimal?`, answer: round2(1 / n), decimals: 2, hint: 'Round to 2 decimal places' };
  }
  if (type === 11) {
    const cube = int(3, 16);
    return { prompt: `∛${cube ** 3}`, answer: cube, decimals: 0, hint: 'Enter a whole number' };
  }
  if (type === 12) {
    const sequence = int(3, 18);
    const step = int(4, 22);
    return { prompt: `${sequence}, ${sequence + step}, ${sequence + step * 2}, ${sequence + step * 3}, ?`, answer: sequence + step * 4, decimals: 0, hint: 'Find the common difference' };
  }
  if (type === 13) {
    const prize = int(2, 20) * 10;
    const favorable = choose([1, 2, 3, 4]);
    const total = 5;
    return { prompt: `Expected value: ${favorable}/${total} chance to win ${prize}, else $0`, answer: (favorable * prize) / total, decimals: 0, hint: 'Probability × payoff' };
  }
  if (type === 14) {
    const each = int(3, 18);
    const from = int(2, 12);
    const to = int(2, 12);
    return { prompt: `${from} items cost ${from * each}. What do ${to} items cost?`, answer: to * each, decimals: 0, hint: 'Keep the unit price constant' };
  }
  if (type === 15) {
    const a = int(20, 99);
    const b = int(11, 39);
    const exact = a * b;
    return { prompt: `Estimate ${a} × ${b} to the nearest 100`, answer: Math.round(exact / 100) * 100, decimals: 0, hint: 'An approximation is expected' };
  }
  const root = int(12, 90);
  return { prompt: `√${root * root}`, answer: root, decimals: 0, hint: 'Enter a whole number' };
}

const generators: Record<Difficulty, () => Question> = {
  1: beginner,
  2: intermediate,
  3: advanced,
  4: expert,
  5: quant
};

export function generateQuestion(difficulty: Difficulty): Question {
  return generators[difficulty]();
}

export function isCorrectAnswer(question: Question, rawAnswer: string): boolean {
  const normalized = rawAnswer.trim();
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(normalized)) return false;
  const answer = Number(normalized.replace(/,/g, ''));
  if (!Number.isFinite(answer)) return false;
  return question.decimals === 2
    ? Math.abs(answer - question.answer) < 0.005
    : Number.isInteger(answer) && answer === question.answer;
}
