import React from 'react';
import {
  getVillageUpgradeCosts,
  getWorldQuestStats,
  isWorldRegionReachable,
  QUESTS,
  RELICS,
  STAGES,
  WORLD_VILLAGES,
} from '../game/stages';
import { QuestStateMap, RelicId, VillageNpc, VillageUpgrades } from '../types/game';
import { AsciiWorldMap } from './AsciiWorldMap';

interface VillageNpcModalProps {
  npc: VillageNpc;
  villageStageIndex: number;
  shards: number;
  clearedChapters: number;
  upgrades: VillageUpgrades;
  ownedRelics: RelicId[];
  questState: QuestStateMap;
  onAcceptQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
  onUpgradeAtk: () => void;
  onUpgradeDurability: () => void;
  onBuyMaxHp: () => void;
  onBuyShield: () => void;
  onBuyRelic: () => void;
  onUnlockGraphWorld: () => void;
  onRestCampfire: () => void;
  onEnterWorld: (stageIndex: number) => void;
  onTravelVillage: (stageIndex: number) => void;
  onClose: () => void;
}

export const VillageNpcModal: React.FC<VillageNpcModalProps> = ({
  npc,
  villageStageIndex,
  shards,
  clearedChapters,
  upgrades,
  ownedRelics,
  questState,
  onAcceptQuest,
  onClaimQuest,
  onUpgradeAtk,
  onUpgradeDurability,
  onBuyMaxHp,
  onBuyShield,
  onBuyRelic,
  onUnlockGraphWorld,
  onRestCampfire,
  onEnterWorld,
  onTravelVillage,
  onClose,
}) => {
  const village = WORLD_VILLAGES[villageStageIndex] || WORLD_VILLAGES[0];
  const costs = getVillageUpgradeCosts(villageStageIndex, upgrades);
  const { atkCost, durCost, hpCost, shieldCost, relicCost, graphKeyCost } = costs;

  const canBuyRelic = ownedRelics.length < RELICS.length;
  const graphAvailable = upgrades.graphUnlocked || clearedChapters >= 5;

  const loreEntries = [
    {
      chapter: 0,
      title: '제1장 · 사칙 세상과 문지기 π',
      body: '원래 숲의 정원을 재던 측량사였으나, 부서진 등식 이후 끝나지 않는 소수점(3.141592...)의 저주에 갇혀 폭주했습니다.',
    },
    {
      chapter: 1,
      title: '제2장 · 지수 세상과 군주 2ⁿ',
      body: '어둠을 밝히던 작은 불씨가 스텝마다 두 배씩 증식하는 힘에 취해 동굴 전체를 수정 가시로 뒤덮었습니다.',
    },
    {
      chapter: 2,
      title: '제3장 · 미적분 월드와 군주 ∫',
      body: '세상의 모든 상처를 끌어모아 복원하려던 현자가, 누적된 시련의 무게에 삼켜져 협곡의 폭풍이 되었습니다.',
    },
    {
      chapter: 3,
      title: '제4장 · 행렬의 성채와 군주 λ',
      body: '어떤 변환에도 꺾이지 않는 질서만을 고집하며, 새로운 공식을 벼리는 방랑자를 이단으로 규정했습니다.',
    },
    {
      chapter: 4,
      title: '제5장 · 무한의 공허와 종결의 공리 Ω',
      body: '모순과 고통을 없애기 위해 세상 전체를 0과 공집합(∅)으로 닫아버리려 하는 공허의 심판자입니다.',
    },
    {
      chapter: 5,
      title: '비밀 기록 · 좌표계 너머의 그래프 월드',
      body: '공허의 틈새 너머에는 숫자가 (x, y) 좌표와 함수 곡선으로 흐르는 데카르트의 성역이 숨겨져 있습니다. 제5장을 완주하거나 상인 모듈로에게서 평면의 나침반을 얻으면 열립니다.',
    },
  ];

  const npcQuests = (npc.questIds || [])
    .map((id) => QUESTS.find((q) => q.id === id))
    .filter((q): q is NonNullable<typeof q> => Boolean(q))
    .sort((a, b) => (a.category === b.category ? 0 : a.category === 'MAIN' ? -1 : 1));

  const currentWorldQuestStats = getWorldQuestStats(
    villageStageIndex,
    questState,
    clearedChapters
  );

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0D0F]/85 p-4">
      <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto border border-[#2E333B] bg-[#121519] p-6">
        <div className="flex items-start justify-between gap-4 border-b border-[#262A30] pb-4">
          <div className="flex items-center gap-4">
            <div
              className="font-mono-ascii flex h-14 min-w-[64px] items-center justify-center border border-[#2C3036] bg-[#0D1014] px-2 text-lg font-bold"
              style={{ color: village.accentColor }}
            >
              {npc.face}
            </div>
            <div>
              <p className="font-mono-ascii text-xs" style={{ color: village.accentColor }}>
                {village.name} {village.symbol} · 보유 파편 ◆ {shards.toLocaleString()}
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#F3EFE6]">
                {npc.name} <span className="font-mono-ascii text-sm text-[#9E978B]">{npc.face}</span>
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] border border-[#2C3036] px-3.5 py-1.5 text-xs font-medium text-[#D6D0C4] hover:border-[#C8A96E]"
          >
            닫기
          </button>
        </div>

        {/* QUEST SECTION (Shown for any NPC carrying questIds) */}
        {npcQuests.length > 0 && (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-[#B9B2A5]">{npc.greeting}</p>
            {npcQuests.map((q) => {
              const entry = questState[q.id];
              const progress = entry?.progress ?? 0;
              const isCompleted = entry?.status === 'COMPLETED';
              const isActive = entry?.status === 'ACTIVE';
              const isReady = isActive && progress >= q.requiredCount;

              const isMain = q.category === 'MAIN';

              return (
                <div
                  key={q.id}
                  className={`border p-4 ${
                    isMain
                      ? 'border-[#8B7344] bg-[#1C1810]'
                      : 'border-[#2C3036] bg-[#16191E]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`font-mono-ascii px-1.5 py-0.5 text-[11px] font-bold ${
                          isMain
                            ? 'bg-[#332814] text-[#FFE39C] border border-[#6E5931]'
                            : 'bg-[#1B222A] text-[#8FB8C9] border border-[#2F3E4D]'
                        }`}
                      >
                        {isMain ? '★ 메인' : '서브'}
                      </span>
                      <span className="text-base font-bold text-[#F3EFE6]">{q.title}</span>
                    </div>
                    <span className="font-mono-ascii text-xs font-bold text-[#C8A96E] tabular-nums">
                      보상: EXP +{q.rewardExp} · ◆ +{q.rewardShards}
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-[#D6D0C4]">
                    {isReady || isCompleted ? q.completionDialogue : q.dialogue}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#262A30] pt-3">
                    <div className="font-mono-ascii text-xs text-[#9E978B] tabular-nums">
                      목표: {q.objectiveLabel} ({Math.min(progress, q.requiredCount)}/{q.requiredCount})
                    </div>

                    {isCompleted ? (
                      <span className="font-mono-ascii text-xs font-bold text-[#7FB685]">
                        완료됨 ✓
                      </span>
                    ) : isReady ? (
                      <button
                        type="button"
                        onClick={() => onClaimQuest(q.id)}
                        className="min-h-[40px] bg-[#7FB685] px-4 py-1.5 text-xs font-bold text-[#0B0D0F] hover:bg-[#93C799]"
                      >
                        보상 수령 (EXP +{q.rewardExp})
                      </button>
                    ) : isActive ? (
                      <span className="font-mono-ascii text-xs font-bold text-[#8FB8C9]">
                        진행 중 ({progress}/{q.requiredCount})
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onAcceptQuest(q.id)}
                        className="min-h-[40px] bg-[#C8A96E] px-4 py-1.5 text-xs font-bold text-[#0B0D0F] hover:bg-[#D9BC84]"
                      >
                        퀘스트 수락
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* SMITH */}
        {npc.kind === 'SMITH' && (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-[#B9B2A5]">{npc.greeting}</p>
            {costs.isRichSquared && (
              <div className="border border-[#47606D] bg-[#101820] px-3.5 py-2.5 text-xs text-[#8FB8C9]">
                💎 부자들의 나라 제곱 물가(<span className="font-mono-ascii font-bold">n²</span>) 적용 중! 제1장 마을로 돌아가면 기본 가격으로 이용할 수 있습니다.
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="border border-[#2C3036] bg-[#16191E] p-4">
                <div className="text-sm font-bold text-[#F3EFE6]">
                  무기 공격력 연마 (현재 +{upgrades.atkBonus})
                </div>
                <p className="mt-1 text-xs text-[#8E887C]">
                  제련하는 모든 수식 무기의 기본 공격력이 +3 증가합니다.
                </p>
                <button
                  type="button"
                  disabled={shards < atkCost}
                  onClick={onUpgradeAtk}
                  className={`mt-4 min-h-[42px] w-full text-xs font-bold ${
                    shards >= atkCost
                      ? 'bg-[#C8A96E] text-[#0B0D0F] hover:bg-[#D9BC84]'
                      : 'bg-[#1D2127] text-[#5C5850] cursor-not-allowed'
                  }`}
                >
                  강화 (◆ {costs.atkFormula})
                </button>
              </div>

              <div className="border border-[#2C3036] bg-[#16191E] p-4">
                <div className="text-sm font-bold text-[#F3EFE6]">
                  무기 내구도 보강 (현재 +{upgrades.durabilityBonus})
                </div>
                <p className="mt-1 text-xs text-[#8E887C]">
                  제련한 무기의 사용 가능 횟수가 +1회 늘어납니다.
                </p>
                <button
                  type="button"
                  disabled={shards < durCost}
                  onClick={onUpgradeDurability}
                  className={`mt-4 min-h-[42px] w-full text-xs font-bold ${
                    shards >= durCost
                      ? 'bg-[#C8A96E] text-[#0B0D0F] hover:bg-[#D9BC84]'
                      : 'bg-[#1D2127] text-[#5C5850] cursor-not-allowed'
                  }`}
                >
                  강화 (◆ {costs.durFormula})
                </button>
              </div>
            </div>
          </div>
        )}

        {/* LORE */}
        {npc.kind === 'LORE' && (
          <div className="mt-4 max-h-[55vh] space-y-3 overflow-y-auto pr-1">
            {npcQuests.length === 0 && <p className="text-sm text-[#B9B2A5]">{npc.greeting}</p>}
            {loreEntries.map((entry) => {
              const unlocked = entry.chapter <= clearedChapters || (entry.chapter === 5 && graphAvailable);
              return (
                <div
                  key={entry.chapter}
                  className={`border p-3.5 ${
                    unlocked
                      ? 'border-[#2C3036] bg-[#16191E]'
                      : 'border-[#1E2228] bg-[#111418] opacity-65'
                  }`}
                >
                  <div className="font-mono-ascii text-xs font-bold text-[#C8A96E]">
                    {unlocked ? entry.title : `미해금 기록 (제${entry.chapter}장 진행 필요)`}
                  </div>
                  {unlocked && (
                    <p className="mt-1.5 text-xs leading-relaxed text-[#D6D0C4]">{entry.body}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* REST */}
        {npc.kind === 'REST' && (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-[#E6E1D6]">{npc.greeting}</p>
            <button
              type="button"
              onClick={() => {
                onRestCampfire();
                onClose();
              }}
              className="min-h-[44px] bg-[#7FB685] px-5 py-2.5 text-sm font-bold text-[#0B0D0F] hover:bg-[#93C799]"
            >
              모닥불에서 체력 전부 회복하기
            </button>
          </div>
        )}

        {/* EXTRA TOWNSPERSON */}
        {npc.kind === 'EXTRA' && npcQuests.length === 0 && (
          <div className="mt-4 space-y-4">
            <p className="text-sm leading-relaxed text-[#E6E1D6]">{npc.greeting}</p>
            <div className="text-xs text-[#8E887C]">{npc.roleLabel}</div>
          </div>
        )}

        {/* SHOP */}
        {npc.kind === 'SHOP' && (
          <div className="mt-4 space-y-4">
            {npcQuests.length === 0 && <p className="text-sm text-[#B9B2A5]">{npc.greeting}</p>}
            {costs.isRichSquared && (
              <div className="border border-[#47606D] bg-[#101820] px-3.5 py-2.5 text-xs text-[#8FB8C9]">
                💎 부자들의 나라 제곱 물가(<span className="font-mono-ascii font-bold">n²</span>) 적용 중! 제1장 마을 상점에서는 기본 가격으로 구매할 수 있습니다.
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="border border-[#2C3036] bg-[#16191E] p-4">
                <div className="text-sm font-bold text-[#F3EFE6]">
                  최대 체력 +15 (현재 +{upgrades.maxHpBonus})
                </div>
                <button
                  type="button"
                  disabled={shards < hpCost}
                  onClick={onBuyMaxHp}
                  className={`mt-3 min-h-[40px] w-full text-xs font-bold ${
                    shards >= hpCost
                      ? 'bg-[#E6E1D6] text-[#0B0D0F] hover:bg-[#F5EFE2]'
                      : 'bg-[#1D2127] text-[#5C5850] cursor-not-allowed'
                  }`}
                >
                  구매 (◆ {costs.hpFormula})
                </button>
              </div>

              <div className="border border-[#2C3036] bg-[#16191E] p-4">
                <div className="text-sm font-bold text-[#F3EFE6]">
                  출정 시작 방어막 +10 (현재 +{upgrades.startShieldBonus})
                </div>
                <button
                  type="button"
                  disabled={shards < shieldCost}
                  onClick={onBuyShield}
                  className={`mt-3 min-h-[40px] w-full text-xs font-bold ${
                    shards >= shieldCost
                      ? 'bg-[#E6E1D6] text-[#0B0D0F] hover:bg-[#F5EFE2]'
                      : 'bg-[#1D2127] text-[#5C5850] cursor-not-allowed'
                  }`}
                >
                  구매 (◆ {costs.shieldFormula})
                </button>
              </div>

              <div className="border border-[#2C3036] bg-[#16191E] p-4">
                <div className="text-sm font-bold text-[#F3EFE6]">미보유 수학의 돌 획득</div>
                <p className="mt-1 text-xs text-[#8E887C]">
                  보유 {ownedRelics.length}/{RELICS.length}
                </p>
                <button
                  type="button"
                  disabled={!canBuyRelic || shards < relicCost}
                  onClick={onBuyRelic}
                  className={`mt-3 min-h-[40px] w-full text-xs font-bold ${
                    canBuyRelic && shards >= relicCost
                      ? 'bg-[#C8A96E] text-[#0B0D0F] hover:bg-[#D9BC84]'
                      : 'bg-[#1D2127] text-[#5C5850] cursor-not-allowed'
                  }`}
                >
                  {canBuyRelic ? `구매 (◆ ${costs.relicFormula})` : '모두 보유 중'}
                </button>
              </div>

              <div className="border border-[#364F4A] bg-[#121C1B] p-4">
                <div className="text-sm font-bold text-[#6FD1B8]">평면의 나침반 (x, y)</div>
                <p className="mt-1 text-xs text-[#9E978B]">
                  히든 스테이지 「그래프 월드」 입구 개방 (제2장 클리어 이후)
                </p>
                <button
                  type="button"
                  disabled={graphAvailable || clearedChapters < 2 || shards < graphKeyCost}
                  onClick={onUnlockGraphWorld}
                  className={`mt-3 min-h-[40px] w-full text-xs font-bold ${
                    graphAvailable
                      ? 'bg-[#1D2B28] text-[#6FD1B8] cursor-default'
                      : clearedChapters >= 2 && shards >= graphKeyCost
                      ? 'bg-[#6FD1B8] text-[#0B0D0F] hover:bg-[#89E0CA]'
                      : 'bg-[#1D2127] text-[#5C5850] cursor-not-allowed'
                  }`}
                >
                  {graphAvailable
                    ? '해금 완료'
                    : clearedChapters < 2
                    ? '제2장 클리어 필요'
                    : `구매 (◆ ${costs.graphFormula})`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GATE (BATTLE & VILLAGE TRAVEL) */}
        {npc.kind === 'GATE' && (
          <div className="mt-4 space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            <div
              className={`border p-4 flex flex-wrap items-center justify-between gap-3 ${
                currentWorldQuestStats.battleUnlocked
                  ? 'border-[#C8A96E] bg-[#1A1610]'
                  : 'border-[#543734] bg-[#191212]'
              }`}
            >
              <div>
                <div className="font-mono-ascii text-xs font-bold text-[#C8A96E]">
                  현재 월드의 전장 · 메인 {currentWorldQuestStats.mainCompleted}/{currentWorldQuestStats.mainTotal} · 서브 {currentWorldQuestStats.subCompleted}/{currentWorldQuestStats.subTotal}
                </div>
                <div className="mt-0.5 text-base font-bold text-[#F3EFE6]">
                  {STAGES[villageStageIndex].title}
                </div>
                <div className="text-xs text-[#A8A195]">
                  {currentWorldQuestStats.battleUnlocked
                    ? STAGES[villageStageIndex].subtitle
                    : '이 월드의 ★ 메인 퀘스트를 수락해야 전장이 열립니다.'}
                </div>
              </div>
              <button
                type="button"
                disabled={!currentWorldQuestStats.battleUnlocked}
                onClick={() => onEnterWorld(villageStageIndex)}
                className={`min-h-[44px] px-5 py-2 text-sm font-bold whitespace-nowrap ${
                  currentWorldQuestStats.battleUnlocked
                    ? 'bg-[#E6E1D6] text-[#0B0D0F] hover:bg-[#F5EFE2]'
                    : 'bg-[#1D2127] text-[#6B655B] cursor-not-allowed'
                }`}
              >
                {currentWorldQuestStats.battleUnlocked ? '전투 출정 →' : '★ 메인 퀘스트 필요'}
              </button>
            </div>

            <p className="pt-1 text-xs text-[#8E887C]">
              해금된 다른 월드의 마을로 이동해 퀘스트나 상점을 이용할 수도 있습니다.
            </p>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {STAGES.map((stage) => {
                const v = WORLD_VILLAGES[stage.index];
                const unlocked = isWorldRegionReachable(
                  stage.index,
                  clearedChapters,
                  upgrades.graphUnlocked,
                  questState,
                  Boolean(upgrades.hasInfinityEye)
                );
                const isCurrent = stage.index === villageStageIndex;

                return (
                  <button
                    key={stage.index}
                    type="button"
                    disabled={!unlocked || isCurrent}
                    onClick={() => onTravelVillage(stage.index)}
                    className={`flex items-center justify-between gap-3 border p-3 text-left transition-colors ${
                      isCurrent
                        ? 'border-[#C8A96E] bg-[#1D1912] cursor-default'
                        : !unlocked
                        ? 'border-[#1E2228] bg-[#101317] text-[#5C5850] cursor-not-allowed'
                        : 'border-[#2C3036] bg-[#16191E] hover:border-[#C8A96E]'
                    }`}
                  >
                    <div>
                      <div
                        className="font-mono-ascii text-xs font-bold"
                        style={{ color: unlocked ? v.accentColor : '#5C5850' }}
                      >
                        {v.name} {v.symbol}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#9E978B]">
                        {stage.title.split(' · ')[1]}
                      </div>
                    </div>
                    <span className="font-mono-ascii text-[11px] font-bold text-[#D6D0C4]">
                      {isCurrent ? '현재 마을' : unlocked ? '이동' : '잠김'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface WorldSelectModalProps {
  currentVillageIndex: number;
  clearedChapters: number;
  graphUnlocked: boolean;
  hasInfinityEye?: boolean;
  questState: QuestStateMap;
  onEnterBattle: (stageIndex: number) => void;
  onVisitVillage: (stageIndex: number) => void;
  onClose: () => void;
}

export const WorldSelectModal: React.FC<WorldSelectModalProps> = (props) => {
  return <AsciiWorldMap {...props} />;
};

interface StructureLoreModalProps {
  title: string;
  body: string;
  accentColor: string;
  onClose: () => void;
}

export const StructureLoreModal: React.FC<StructureLoreModalProps> = ({
  title,
  body,
  accentColor,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0D0F]/75 p-4">
      <div className="w-full max-w-md border border-[#2E333B] bg-[#121519] p-6">
        <p className="font-mono-ascii text-xs font-bold" style={{ color: accentColor }}>
          구조물 조사
        </p>
        <h3 className="mt-1 text-lg font-bold text-[#F3EFE6]">{title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-[#D6D0C4]">{body}</p>
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] bg-[#E6E1D6] px-5 py-1.5 text-xs font-bold text-[#0B0D0F] hover:bg-[#F5EFE2]"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};

interface StorySubtitleBarProps {
  speaker: string;
  speakerFace: string;
  accentColor: string;
  text: string;
  beatIndex: number;
  totalBeats: number;
  onAdvance: () => void;
  onSkip: () => void;
}

export const StorySubtitleBar: React.FC<StorySubtitleBarProps> = ({
  speaker,
  speakerFace,
  accentColor,
  text,
  beatIndex,
  totalBeats,
  onAdvance,
  onSkip,
}) => {
  return (
    <div className="pointer-events-auto fixed right-0 bottom-5 left-0 z-30 mx-auto w-[min(92vw,760px)] border border-[#2E333B] bg-[#0E1115]/92 px-5 py-4 shadow-2xl">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className="font-mono-ascii border border-[#2C3036] bg-[#14181E] px-2.5 py-1 text-sm font-bold whitespace-nowrap"
            style={{ color: accentColor }}
          >
            {speakerFace}
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold" style={{ color: accentColor }}>
                {speaker}
              </span>
              <span className="font-mono-ascii text-[11px] text-[#7A7469] tabular-nums">
                {beatIndex + 1}/{totalBeats}
              </span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-[#F3EFE6]">{text}</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-1.5 sm:flex-row">
          <button
            type="button"
            onClick={onAdvance}
            className="min-h-[36px] bg-[#E6E1D6] px-3.5 py-1 text-xs font-bold text-[#0B0D0F] whitespace-nowrap hover:bg-[#F5EFE2]"
          >
            {beatIndex + 1 < totalBeats ? '다음 ▸' : '계속 ▸'}
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="min-h-[36px] border border-[#2C3036] px-3 py-1 text-xs text-[#9E978B] whitespace-nowrap hover:border-[#C8A96E] hover:text-[#F3EFE6]"
          >
            건너뛰기
          </button>
        </div>
      </div>
    </div>
  );
};
