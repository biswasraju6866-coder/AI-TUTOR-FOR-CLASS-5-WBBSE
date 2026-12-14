import React, { useState } from 'react';
import { Minus, Plus, RotateCcw, Shuffle, Volume2 } from 'lucide-react';

interface PlaceValueLabProps {
  onExplainNumber: (summaryPrompt: string) => void;
}

const ONES_WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const TEENS_WORDS = [
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS_WORDS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

function toBengaliDigits(num: number | string): string {
  return String(num).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)] ?? d);
}

function numberToEnglishWords(n: number): string {
  if (n === 0) return 'Zero';
  const parts: string[] = [];
  const th = Math.floor(n / 1000);
  const hu = Math.floor((n % 1000) / 100);
  const rem = n % 100;

  if (th > 0) parts.push(`${ONES_WORDS[th]} thousand`);
  if (hu > 0) parts.push(`${ONES_WORDS[hu]} hundred`);
  if (rem >= 10 && rem < 20) {
    parts.push(TEENS_WORDS[rem - 10].toLowerCase());
  } else {
    const te = Math.floor(rem / 10);
    const on = rem % 10;
    if (te > 0 && on > 0) {
      parts.push(`${TENS_WORDS[te].toLowerCase()}-${ONES_WORDS[on].toLowerCase()}`);
    } else if (te > 0) {
      parts.push(TENS_WORDS[te].toLowerCase());
    } else if (on > 0) {
      parts.push(ONES_WORDS[on].toLowerCase());
    }
  }
  const sentence = parts.join(' ');
  return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

export const PlaceValueLab: React.FC<PlaceValueLabProps> = ({ onExplainNumber }) => {
  const [thousands, setThousands] = useState(2);
  const [hundreds, setHundreds] = useState(4);
  const [tens, setTens] = useState(3);
  const [ones, setOnes] = useState(5);

  const total = thousands * 1000 + hundreds * 100 + tens * 10 + ones;
  const expandedTerms: string[] = [];
  if (thousands > 0) expandedTerms.push(String(thousands * 1000));
  if (hundreds > 0) expandedTerms.push(String(hundreds * 100));
  if (tens > 0) expandedTerms.push(String(tens * 10));
  if (ones > 0 || expandedTerms.length === 0) expandedTerms.push(String(ones));

  const houses = [
    {
      key: 'thousands',
      label: 'Thousands',
      bengali: 'হাজার',
      cardValue: 1000,
      count: thousands,
      setCount: setThousands,
      cardClass: 'bg-sky-500 text-white shadow-xs',
      headerClass: 'text-sky-800',
    },
    {
      key: 'hundreds',
      label: 'Hundreds',
      bengali: 'শতক',
      cardValue: 100,
      count: hundreds,
      setCount: setHundreds,
      cardClass: 'bg-emerald-500 text-white shadow-xs',
      headerClass: 'text-emerald-800',
    },
    {
      key: 'tens',
      label: 'Tens',
      bengali: 'দশক',
      cardValue: 10,
      count: tens,
      setCount: setTens,
      cardClass: 'bg-amber-400 text-amber-950 shadow-xs',
      headerClass: 'text-amber-800',
    },
    {
      key: 'ones',
      label: 'Ones',
      bengali: 'একক',
      cardValue: 1,
      count: ones,
      setCount: setOnes,
      cardClass: 'bg-rose-500 text-white shadow-xs',
      headerClass: 'text-rose-800',
    },
  ];

  const randomize = () => {
    setThousands(Math.floor(Math.random() * 9) + 1);
    setHundreds(Math.floor(Math.random() * 10));
    setTens(Math.floor(Math.random() * 10));
    setOnes(Math.floor(Math.random() * 10));
  };

  const reset = () => {
    setThousands(2);
    setHundreds(4);
    setTens(3);
    setOnes(5);
  };

  return (
    <section
      aria-label="Amar Ganit Interactive Place Value Card Lab"
      className="neu-card rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Interactive Amar Ganit Colored Card Lab
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Play with Blue (1000), Green (100), Yellow (10) & Red (1) cards to build 4-digit numbers!
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={randomize}
            className="neu-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Random
          </button>
          <button
            type="button"
            onClick={reset}
            className="neu-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-600 rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Four Place-Value Houses */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
        {houses.map((h) => (
          <div
            key={h.key}
            className="neu-inset rounded-2xl p-3 flex flex-col justify-between"
          >
            <div className="flex items-baseline justify-between gap-1">
              <span className={`text-xs font-bold ${h.headerClass}`}>{h.label}</span>
              <span className="text-xs font-medium text-slate-500">{h.bengali}</span>
            </div>

            <div className="min-h-[60px] py-2.5 flex flex-wrap content-start gap-1">
              {h.count === 0 ? (
                <span className="text-[11px] text-slate-400 self-center">No {h.cardValue} cards</span>
              ) : (
                Array.from({ length: h.count }).map((_, i) => (
                  <span
                    key={i}
                    className={`inline-flex items-center justify-center px-2 py-0.5 text-[11px] font-mono font-bold rounded-lg tabular-nums ${h.cardClass}`}
                  >
                    {h.cardValue}
                  </span>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between">
              <button
                type="button"
                onClick={() => h.setCount(Math.max(0, h.count - 1))}
                disabled={h.count === 0}
                aria-label={`Decrease ${h.label}`}
                className="neu-btn w-7 h-7 rounded-xl disabled:opacity-35 flex items-center justify-center text-slate-700 cursor-pointer disabled:cursor-not-allowed"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>

              <div className="text-center">
                <div className="text-base font-mono font-bold text-slate-900 tabular-nums leading-none">
                  {h.count}
                </div>
                <div className="text-[10px] font-mono text-slate-500 tabular-nums mt-0.5">
                  ={(h.count * h.cardValue).toLocaleString('en-IN')}
                </div>
              </div>

              <button
                type="button"
                onClick={() => h.setCount(Math.min(9, h.count + 1))}
                disabled={h.count === 9}
                aria-label={`Increase ${h.label}`}
                className="neu-btn w-7 h-7 rounded-xl disabled:opacity-35 flex items-center justify-center text-slate-700 cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Live Output Bar */}
      <div className="mt-5 pt-4 border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl sm:text-3xl font-mono font-bold text-slate-900 tabular-nums">
              {total.toLocaleString('en-IN')}
            </span>
            <span className="text-lg font-bold text-sky-700 tabular-nums">
              ({toBengaliDigits(total)})
            </span>
            <span className="text-xs sm:text-sm font-mono text-slate-500 tabular-nums">
              = {expandedTerms.join(' + ')}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            In words: <span className="text-slate-900 font-semibold">{numberToEnglishWords(total)}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onExplainNumber(
              `Please explain the 4-digit number ${total} (${thousands} Thousands, ${hundreds} Hundreds, ${tens} Tens, ${ones} Ones) step by step using Amar Ganit colored cards, expanded form (${expandedTerms.join(
                ' + '
              )}), and tell me how to say it in words.`
            )
          }
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-600 hover:to-indigo-700 rounded-2xl shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          Explain {total} Aloud
        </button>
      </div>
    </section>
  );
};
