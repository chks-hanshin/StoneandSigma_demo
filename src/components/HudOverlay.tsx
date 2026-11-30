import React from 'react';
import { Cpu, Pause, Volume2, VolumeX } from 'lucide-react';
import { QUESTS, RELICS, STAGES, WORLD_VILLAGES } from '../game/stages';
import { GameMode, GameState, QuestStateMap, RelicId } from '../types/game';

interface HudOverlayProps {
  gameState: GameState;
  level: number;
  exp: number;
  nextLevelExp: number;
  hp: number;
  maxHp: number;
  shield: number;
  combo: number;
  score: number;
  shards: number;
  stageIndex: number;
  villageStageIndex: number;
  waveIndex: number;
  totalWaves: number;
  mode: GameMode;
  endlessLoop: number;
  relics: RelicId[];
  hasConvergenceSeal?: boolean;
  hasInfinityEye?: boolean;
  questState: QuestStateMap;
  muted: boolean;
  onToggleMute: () => void;
  onOpenMindStone: () => void;
  onPause: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  gameState,
  level,
  exp,
  nextLevelExp,
  hp,
  maxHp,
  shield,
  combo,
  score,
  shards,
  stageIndex,
  villageStageIndex,
  waveIndex,
  totalWaves,
  mode,
  endlessLoop,
  relics,
  hasConvergenceSeal = false,
  hasInfinityEye = false,
  questState,
  muted,
  onToggleMute,
  onOpenMindStone,
  onPause,
}) => {
  const stage = STAGES[Math.min(stageIndex, STAGES.length - 1)];
  const village = WORLD_VILLAGES[villageStageIndex] || WORLD_VILLAGES[0];
  const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  const expPct = Math.max(0, Math.min(100, (exp / Math.max(1, nextLevelExp)) * 100));
  const isVillage = gameState === 'VILLAGE';

  const steps = totalWaves + 1;
  const asciiTrack = Array.from({ length: steps }, (_, idx) => {
    if (idx < waveIndex) return '=';
    if (idx === waveIndex) return 'o';
    if (idx === steps - 1) return 'Ω';
    return '·';
  }).join('');

  const activeQuests = QUESTS.filter((q) => questState[q.id]?.status === 'ACTIVE').sort((a, b) =>
    a.category === b.category ? 0 : a.category === 'MAIN' ? -1 : 1
  );

  return (
    <header className="pointer-events-none fixed top-0 right-0 left-0 z-20 flex flex-wrap items-start justify-between gap-4 px-4 py-3 md:px-6 md:py-4">
      {/* Left: Hero Vitals + Level/EXP + Compact Active Quest Tracker */}
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-col gap-1.5 bg-[#0B0D0F]/80 px-3 py-2 border border-[#262A30]">
          <div className="flex items-center gap-2.5 text-xs">
            <span className="font-mono-ascii font-bold text-[#F2D08A] tabular-nums">
              Lv.{level}
            </span>
            <span className="font-mono-ascii font-bold text-[#E6E1D6] tabular-nums">
              HP {Math.max(0, Math.ceil(hp))}/{maxHp}
            </span>
            {shield > 0 && (
              <span className="font-mono-ascii text-[#8FB8C9] tabular-nums">
                · 방어막 {Math.ceil(shield)}
              </span>
            )}
            <span className="font-mono-ascii font-bold text-[#C8A96E] tabular-nums">
              · ◆ {shards.toLocaleString()}
            </span>
            {!isVillage && combo > 0 && (
              <span className="font-mono-ascii font-bold text-[#F2D08A] tabular-nums">
                · {combo}연쇄
              </span>
            )}
          </div>
          <div className="h-2 w-56 bg-[#1E2228] overflow-hidden">
            <div
              className="h-full bg-[#7FB685] transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${hpPct / 100})` }}
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-1 flex-1 bg-[#1A1D22] overflow-hidden">
              <div
                className="h-full bg-[#C8A96E] transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${expPct / 100})` }}
              />
            </div>
            <span className="font-mono-ascii text-[10px] text-[#9E978B] tabular-nums">
              EXP {exp}/{nextLevelExp}
            </span>
          </div>
        </div>

        {activeQuests.length > 0 && (
          <div className="bg-[#0B0D0F]/75 px-3 py-1.5 border border-[#262A30] max-w-[295px]">
            {activeQuests.slice(0, 3).map((q) => {
              const prog = questState[q.id]?.progress ?? 0;
              const done = prog >= q.requiredCount;
              const isMain = q.category === 'MAIN';
              return (
                <div
                  key={q.id}
                  className="flex items-center justify-between gap-2.5 text-[11px] leading-snug"
                >
                  <span className={done ? 'font-bold text-[#7FB685]' : 'text-[#C7C1B5]'}>
                    <span
                      className={`font-mono-ascii mr-1 font-bold ${
                        isMain ? 'text-[#F2D08A]' : 'text-[#8FB8C9]'
                      }`}
                    >
                      [{isMain ? '메인' : '서브'}]
                    </span>
                    {done ? '✓ ' : ''}
                    {q.objectiveLabel}
                  </span>
                  <span className="font-mono-ascii shrink-0 text-[#C8A96E] tabular-nums">
                    {Math.min(prog, q.requiredCount)}/{q.requiredCount}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Center: Current World's Village or Stage Progress */}
      <div className="hidden sm:flex flex-col items-center gap-1 bg-[#0B0D0F]/75 px-4 py-2 border border-[#262A30]">
        {isVillage ? (
          <>
            <span className="text-xs font-bold" style={{ color: village.accentColor }}>
              제{village.stageIndex + 1}장 마을 · {village.name} {village.symbol}
            </span>
            <span className="font-mono-ascii text-[11px] text-[#9E978B]">
              A/D로 마을 탐험 · NPC/구조물 앞 Space/클릭 · 오른쪽 끝 도달 시 세계 선택
            </span>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-xs text-[#D6D0C4]">
              <span className="font-medium">
                {mode === 'ENDLESS' && endlessLoop > 0
                  ? `심연 ${endlessLoop + 1}회차 · ${stage.title}`
                  : stage.title}
              </span>
              <span className="text-[#7A7469]" aria-hidden="true">·</span>
              <span className="font-mono-ascii text-[#C8A96E] tabular-nums">
                {waveIndex + 1}/{steps}
              </span>
            </div>
            <div className="font-mono-ascii text-xs tracking-[0.2em] text-[#9E978B]">
              [{asciiTrack}]
            </div>
          </>
        )}
      </div>

      {/* Right: Score, Owned Stones, Controls */}
      <div className="flex items-center gap-3">
        {(relics.length > 0 || hasConvergenceSeal || hasInfinityEye) && (
          <div className="hidden lg:flex items-center gap-2 bg-[#0B0D0F]/75 px-3 py-2 border border-[#262A30]">
            {hasConvergenceSeal && (
              <span
                title="절대 수렴의 인장 (∫=const): 제3장 보스 유품 — 제4장 고차원의 정신 붕괴로부터 의식을 지켜줍니다."
                className="pointer-events-auto cursor-help font-mono-ascii text-xs font-bold text-[#D49A6A] border border-[#4A3727] bg-[#1A140F] px-1.5 py-0.5"
              >
                ∫=c
              </span>
            )}
            {hasInfinityEye && (
              <span
                title="무한을 직시하는 눈 (∞): 제4장 클리어 각성 — 제5장 무한과 공리의 공허에 진입할 수 있습니다."
                className="pointer-events-auto cursor-help font-mono-ascii text-xs font-bold text-[#FFE39C] border border-[#5A4D2A] bg-[#1B180F] px-1.5 py-0.5"
              >
                (∞)
              </span>
            )}
            {relics.map((id) => {
              const def = RELICS.find((r) => r.id === id);
              if (!def) return null;
              return (
                <span
                  key={id}
                  title={`${def.name}: ${def.description}`}
                  className="pointer-events-auto cursor-help font-mono-ascii text-sm font-bold text-[#C8A96E]"
                >
                  {def.symbol}
                </span>
              );
            })}
          </div>
        )}

        <div className="bg-[#0B0D0F]/75 px-3 py-2 border border-[#262A30] font-mono-ascii text-xs text-[#E6E1D6] tabular-nums">
          점수 {score.toLocaleString()}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenMindStone}
            title="마음의 돌 (자동 논리 설정 · M)"
            className="flex min-h-[40px] items-center gap-1.5 border border-[#2C3036] bg-[#121519]/90 px-3 py-1.5 text-xs font-medium text-[#D6D0C4] whitespace-nowrap transition-colors duration-150 hover:border-[#C8A96E] hover:text-[#F5EFE2]"
          >
            <Cpu className="h-3.5 w-3.5 text-[#C8A96E]" />
            <span className="hidden md:inline">마음의 돌</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? '소리 켜기' : '음소거'}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center border border-[#2C3036] bg-[#121519]/90 text-[#D6D0C4] transition-colors duration-150 hover:border-[#C8A96E] hover:text-[#F5EFE2]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="일시정지"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center border border-[#2C3036] bg-[#121519]/90 text-[#D6D0C4] transition-colors duration-150 hover:border-[#C8A96E] hover:text-[#F5EFE2]"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
