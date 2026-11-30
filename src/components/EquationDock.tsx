import React from 'react';
import { RefreshCw, Sword, Wind } from 'lucide-react';
import { WEAPON_GLYPHS } from '../game/asciiArt';
import { EvalResult } from '../game/mathEngine';
import { OPERATOR_META } from '../game/stages';
import { ForgedWeapon, NumberRune, Operator } from '../types/game';

const ALL_OPERATORS: Operator[] = [
  '+',
  '-',
  '*',
  '/',
  'pow2',
  'sqrt',
  'deriv',
  'integ',
  'matrix',
  'fact',
  'graph',
];

interface EquationDockProps {
  hand: NumberRune[];
  unlockedOperators: Operator[];
  slotAIndex: number | null;
  selectedOp: Operator | null;
  slotBIndex: number | null;
  evalPreview: EvalResult;
  enemyTargets: number[];
  approxTolerance: number;
  weapon: ForgedWeapon;
  dashCooldown: number;
  rerollCooldown: number;
  statusMessage: string | null;
  onSelectNumber: (index: number) => void;
  onSelectOperator: (op: Operator) => void;
  onClearSlots: () => void;
  onForgeWeapon: () => void;
  onAttack: () => void;
  onDash: () => void;
  onReroll: () => void;
}

export const EquationDock: React.FC<EquationDockProps> = ({
  hand,
  unlockedOperators,
  slotAIndex,
  selectedOp,
  slotBIndex,
  evalPreview,
  enemyTargets,
  approxTolerance,
  weapon,
  dashCooldown,
  rerollCooldown,
  statusMessage,
  onSelectNumber,
  onSelectOperator,
  onClearSlots,
  onForgeWeapon,
  onAttack,
  onDash,
  onReroll,
}) => {
  const opMeta = selectedOp ? OPERATOR_META[selectedOp] : null;
  const isUnary = opMeta ? opMeta.unary : false;
  const isReady =
    evalPreview.valid &&
    slotAIndex !== null &&
    selectedOp !== null &&
    (isUnary || slotBIndex !== null);

  const isExactMatch =
    isReady &&
    evalPreview.value !== null &&
    enemyTargets.some((t) => Math.abs(evalPreview.value! - t) <= approxTolerance);

  const valA = slotAIndex !== null && hand[slotAIndex] ? hand[slotAIndex].value : null;
  const valB = slotBIndex !== null && hand[slotBIndex] ? hand[slotBIndex].value : null;

  return (
    <section
      aria-label="수식 무기 제련 및 전투 패널"
      className="fixed right-0 bottom-0 left-0 z-20 border-t border-[#262A30] bg-[#0E1114]/95 px-3 py-2 md:px-6 md:py-2.5"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 border border-[#2C3036] bg-[#14181D] px-3 py-1.5">
            <span className="font-mono-ascii text-base font-bold text-[#C8A96E]">
              {WEAPON_GLYPHS[weapon.op].right}
            </span>
            <div className="flex flex-col">
              <div className="flex items-center gap-2 text-xs font-bold text-[#F3EFE6]">
                <span className="whitespace-nowrap">{weapon.name}</span>
                <span className="font-mono-ascii text-[#9E978B] tabular-nums">
                  DMG {weapon.damage}{weapon.hitCount > 1 ? `×${weapon.hitCount}` : ''}
                </span>
              </div>
              <div className="font-mono-ascii text-[11px] text-[#8E887C] tabular-nums">
                {weapon.op === 'BASIC'
                  ? '수식을 조합해 무기를 제련하세요'
                  : `${weapon.formulaText} · 내구도 ${weapon.durability}/${weapon.maxDurability}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClearSlots}
              title="제련 슬롯 초기화 (Backspace)"
              className="flex min-h-[40px] items-center gap-2 border border-[#2C3036] bg-[#14181D] px-3 py-1 font-mono-ascii text-sm transition-colors hover:border-[#4A505A]"
            >
              {selectedOp && isUnary ? (
                <span className="font-bold text-[#F3EFE6]">{evalPreview.expressionText}</span>
              ) : selectedOp === 'matrix' ? (
                <span className="font-bold text-[#F3EFE6]">2({valA ?? '?'}) + {valB ?? '?'}</span>
              ) : selectedOp === 'graph' ? (
                <span className="font-bold text-[#F3EFE6]">{valA ?? '?'}² − {valB ?? '?'}</span>
              ) : (
                <>
                  <span className={`min-w-[20px] text-center font-bold ${valA !== null ? 'text-[#F3EFE6]' : 'text-[#5A564E]'}`}>
                    {valA ?? '?'}
                  </span>
                  <span className={`min-w-[16px] text-center font-bold ${opMeta ? 'text-[#C8A96E]' : 'text-[#5A564E]'}`}>
                    {opMeta ? opMeta.symbol : '□'}
                  </span>
                  <span className={`min-w-[20px] text-center font-bold ${valB !== null ? 'text-[#F3EFE6]' : 'text-[#5A564E]'}`}>
                    {valB ?? '?'}
                  </span>
                </>
              )}
              <span className="text-[#6F6A61]">=</span>
              <span
                className={`min-w-[26px] text-center font-bold tabular-nums ${
                  isExactMatch
                    ? 'text-[#F2D08A]'
                    : evalPreview.valid
                    ? 'text-[#E6E1D6]'
                    : evalPreview.reason
                    ? 'text-[#D9534F]'
                    : 'text-[#5A564E]'
                }`}
              >
                {evalPreview.value !== null ? evalPreview.value : '?'}
              </span>
            </button>

            {statusMessage ? (
              <span className="text-xs font-medium text-[#D97B73]">{statusMessage}</span>
            ) : evalPreview.reason ? (
              <span className="text-xs font-medium text-[#D97B73]">{evalPreview.reason}</span>
            ) : isExactMatch ? (
              <span className="font-mono-ascii text-xs font-bold text-[#F2D08A]">
                약점 공명 무기!
              </span>
            ) : opMeta ? (
              <span className="hidden sm:inline font-mono-ascii text-xs text-[#9E978B]">
                {opMeta.formulaHint}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            {isReady && (
              <button
                type="button"
                onClick={onForgeWeapon}
                className="min-h-[40px] bg-[#C8A96E] px-3 py-1.5 text-xs font-bold text-[#0B0D0F] whitespace-nowrap hover:bg-[#D9BC84]"
              >
                무기 제련
              </button>
            )}

            <button
              type="button"
              onClick={onAttack}
              className="flex min-h-[40px] items-center gap-1.5 bg-[#E6E1D6] px-3 py-1.5 text-xs font-bold text-[#0B0D0F] whitespace-nowrap transition-transform duration-150 hover:bg-[#F5EFE2] active:scale-[0.97]"
            >
              <Sword className="h-3.5 w-3.5" />
              <span>공격</span>
              <span className="font-mono-ascii text-[10px] opacity-70">Space</span>
            </button>

            <button
              type="button"
              onClick={onDash}
              disabled={dashCooldown > 0}
              className={`flex min-h-[40px] items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                dashCooldown > 0
                  ? 'border-[#23272D] bg-[#121519] text-[#5C5850] cursor-not-allowed'
                  : 'border-[#39444E] bg-[#161B20] text-[#B8D2DE] hover:border-[#8FB8C9]'
              }`}
            >
              <Wind className="h-3.5 w-3.5" />
              <span>{dashCooldown > 0 ? `${dashCooldown.toFixed(1)}s` : '대시'}</span>
              <span className="font-mono-ascii text-[10px] opacity-70">Shift</span>
            </button>

            <button
              type="button"
              onClick={onReroll}
              disabled={rerollCooldown > 0}
              className={`flex min-h-[40px] items-center gap-1.5 border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                rerollCooldown > 0
                  ? 'border-[#23272D] bg-[#121519] text-[#5C5850] cursor-not-allowed'
                  : 'border-[#2C3036] bg-[#14181D] text-[#C7C1B5] hover:border-[#C8A96E] hover:text-[#F3EFE6]'
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{rerollCooldown > 0 ? `${rerollCooldown.toFixed(1)}s` : '교체'}</span>
              <span className="font-mono-ascii text-[10px] opacity-70">C</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-12">
          <div className="grid grid-cols-4 gap-1.5 md:col-span-4">
            {hand.map((rune, idx) => {
              const isA = slotAIndex === idx;
              const isB = slotBIndex === idx;
              const selected = isA || isB;
              return (
                <button
                  key={rune.id}
                  type="button"
                  onClick={() => onSelectNumber(idx)}
                  className={`relative flex min-h-[54px] flex-col items-center justify-center border font-mono-ascii transition-transform duration-150 active:scale-[0.97] ${
                    selected
                      ? 'border-[#C8A96E] bg-[#241F16] text-[#F2D08A]'
                      : 'border-[#2E333B] bg-[#15191E] text-[#F3EFE6] hover:border-[#8C8374]'
                  }`}
                >
                  <span className="absolute top-1 left-1.5 text-[10px] text-[#7A7469]">
                    {idx + 1}
                  </span>
                  {selected && (
                    <span className="absolute top-1 right-1.5 text-[10px] font-bold text-[#C8A96E]">
                      {isA ? 'A' : 'B'}
                    </span>
                  )}
                  <span className="text-xl font-bold tabular-nums">{rune.value}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 md:col-span-8">
            {ALL_OPERATORS.map((op) => {
              const unlocked = unlockedOperators.includes(op);
              const meta = OPERATOR_META[op];
              const isSelected = selectedOp === op;
              return (
                <button
                  key={op}
                  type="button"
                  onClick={() => unlocked && onSelectOperator(op)}
                  disabled={!unlocked}
                  title={`${meta.weaponName} (${meta.formulaHint}) · ${meta.shortEffect}`}
                  className={`relative flex min-h-[44px] items-center justify-center gap-1 border px-1.5 py-1 transition-transform duration-150 active:scale-[0.97] ${
                    !unlocked
                      ? 'border-[#1B1E23] bg-[#0F1215] text-[#3F434A] cursor-not-allowed'
                      : isSelected
                      ? 'border-[#C8A96E] bg-[#241F16] text-[#F2D08A]'
                      : op === 'graph'
                      ? 'border-[#386058] bg-[#101B19] text-[#6FD1B8] hover:border-[#6FD1B8]'
                      : 'border-[#2E333B] bg-[#15191E] text-[#E6E1D6] hover:border-[#C8A96E]/70'
                  }`}
                >
                  <span className="absolute top-0.5 left-1 font-mono-ascii text-[9px] text-[#7A7469]">
                    {meta.hotkey}
                  </span>
                  <span className="font-mono-ascii text-sm font-bold leading-none">
                    {meta.symbol}
                  </span>
                  <span className="hidden sm:inline text-[10px] leading-none text-[#9E978B] whitespace-nowrap">
                    {unlocked ? meta.shortEffect : '잠김'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
