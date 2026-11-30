import React, { useState } from 'react';
import { STAGES } from '../game/stages';
import { GameSettings, GameState, MindRule, RelicDef, RunStats, SaveData } from '../types/game';

interface RelicDraftModalProps {
  choices: RelicDef[];
  stageClearedTitle: string;
  onPickRelic: (relic: RelicDef) => void;
}

export const RelicDraftModal: React.FC<RelicDraftModalProps> = ({
  choices,
  stageClearedTitle,
  onPickRelic,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0D0F]/85 p-4">
      <div className="w-full max-w-3xl border border-[#2E333B] bg-[#121519] p-6 md:p-8">
        <p className="font-mono-ascii text-xs text-[#C8A96E]">
          {stageClearedTitle} 정복 완료 · 체력 30% 회복
        </p>
        <h2 className="font-display mt-1 text-2xl font-bold text-[#F3EFE6]">
          수학의 돌을 선택하세요
        </h2>
        <p className="mt-1 text-sm text-[#A8A195]">
          선택한 기호의 돌은 이번 모험이 끝날 때까지 영구적인 효과를 부여합니다.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {choices.map((relic) => (
            <button
              key={relic.id}
              type="button"
              onClick={() => onPickRelic(relic)}
              className="flex flex-col items-start justify-between border border-[#2C3036] bg-[#171B20] p-5 text-left transition-colors duration-150 hover:border-[#C8A96E] hover:bg-[#1E2228] focus-visible:outline-2 focus-visible:outline-[#C8A96E]"
            >
              <div>
                <div className="font-mono-ascii text-3xl font-bold text-[#C8A96E]">
                  {relic.symbol}
                </div>
                <h3 className="mt-3 text-base font-bold text-[#F3EFE6]">{relic.name}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#B9B2A5]">
                  {relic.description}
                </p>
              </div>
              <span className="mt-5 font-mono-ascii text-xs font-bold text-[#C8A96E]">
                선택하기 →
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface MindStoneModalProps {
  rules: MindRule[];
  onToggleRule: (id: string) => void;
  onClose: () => void;
}

export const MindStoneModal: React.FC<MindStoneModalProps> = ({
  rules,
  onToggleRule,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0D0F]/85 p-4">
      <div className="w-full max-w-lg border border-[#2E333B] bg-[#121519] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono-ascii text-xs text-[#C8A96E]">MIND STONE · 조건부 자동 술식</p>
            <h2 className="mt-1 text-xl font-bold text-[#F3EFE6]">마음의 돌 설정</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] border border-[#2C3036] px-3 py-1.5 text-xs font-medium text-[#D6D0C4] hover:border-[#C8A96E]"
          >
            닫기
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-[#A8A195]">
          전투 중 조건이 충족되면 영웅이 자동으로 보조 행동을 수행합니다.
        </p>

        <div className="mt-5 flex flex-col gap-3">
          {rules.map((rule) => (
            <button
              key={rule.id}
              type="button"
              onClick={() => onToggleRule(rule.id)}
              className={`flex items-center justify-between gap-4 border p-4 text-left transition-colors duration-150 ${
                rule.enabled
                  ? 'border-[#C8A96E] bg-[#1E1B14]'
                  : 'border-[#262A30] bg-[#16191E] hover:border-[#4A505A]'
              }`}
            >
              <div>
                <div className="text-sm font-bold text-[#F3EFE6]">{rule.label}</div>
                <div className="mt-1 font-mono-ascii text-xs text-[#9E978B]">
                  IF {rule.conditionText} → {rule.actionText}
                </div>
              </div>
              <span
                className={`font-mono-ascii text-xs font-bold whitespace-nowrap ${
                  rule.enabled ? 'text-[#7FB685]' : 'text-[#7A7469]'
                }`}
              >
                {rule.enabled ? '활성' : '비활성'}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface LoadSaveModalProps {
  savedGame: SaveData | null;
  onLoad: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export const LoadSaveModal: React.FC<LoadSaveModalProps> = ({
  savedGame,
  onLoad,
  onDelete,
  onClose,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const stageInfo = savedGame
    ? STAGES[Math.min(savedGame.stageIndex, STAGES.length - 1)]
    : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0D0F]/85 p-4">
      <div className="w-full max-w-md border border-[#2E333B] bg-[#121519] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono-ascii text-xs text-[#C8A96E]">LOAD CHRONICLE</p>
            <h2 className="font-display mt-1 text-xl font-bold text-[#F3EFE6]">
              저장된 여정 불러오기
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] border border-[#2C3036] px-3 py-1.5 text-xs font-medium text-[#D6D0C4] hover:border-[#C8A96E]"
          >
            닫기
          </button>
        </div>

        {!savedGame || !stageInfo ? (
          <div className="mt-6 border border-[#262A30] bg-[#16191E] p-6 text-center">
            <p className="text-sm text-[#A8A195]">저장된 모험 기록이 없습니다.</p>
            <p className="mt-1 text-xs text-[#7A7469]">
              게임을 시작하면 웨이브 진행 및 일시정지 저장 시 자동으로 기록됩니다.
            </p>
          </div>
        ) : (
          <div className="mt-5 border border-[#2C3036] bg-[#16191E] p-5">
            <div className="flex items-center justify-between text-xs text-[#9E978B]">
              <span className="font-mono-ascii text-[#C8A96E]">
                {savedGame.mode === 'ENDLESS' ? '무한 심연' : '모험 모드'}
              </span>
              <span className="font-mono-ascii">{savedGame.savedAt}</span>
            </div>

            <div className="mt-2 text-base font-bold text-[#F3EFE6]">
              {savedGame.inVillage
                ? `${stageInfo.title} (마을)`
                : `${stageInfo.title} · 웨이브 ${savedGame.waveIndex + 1}`}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#262A30] pt-3 font-mono-ascii text-xs text-[#B9B2A5] tabular-nums">
              <div>레벨: Lv.{savedGame.level ?? 1}</div>
              <div>체력: {Math.ceil(savedGame.hp)}/{savedGame.maxHp}</div>
              <div>점수: {savedGame.stats.score.toLocaleString()}</div>
              <div>유물: {savedGame.relics.length}개</div>
            </div>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onLoad}
                className="min-h-[44px] flex-1 bg-[#E6E1D6] px-4 py-2 text-sm font-bold text-[#0B0D0F] whitespace-nowrap hover:bg-[#F5EFE2]"
              >
                이어하기
              </button>
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[44px] border border-[#3B2A2A] px-3.5 py-2 text-xs font-medium text-[#D97B73] whitespace-nowrap hover:border-[#D9534F]"
                >
                  삭제
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onDelete();
                    setConfirmDelete(false);
                  }}
                  className="min-h-[44px] bg-[#D9534F] px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap"
                >
                  삭제 확인
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onResetSaveData: () => void;
  hasSavedGame: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onResetSaveData,
  hasSavedGame,
  onClose,
}) => {
  const [clearedMsg, setClearedMsg] = useState(false);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0D0F]/85 p-4">
      <div className="w-full max-w-md border border-[#2E333B] bg-[#121519] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono-ascii text-xs text-[#8FB8C9]">PREFERENCES</p>
            <h2 className="font-display mt-1 text-xl font-bold text-[#F3EFE6]">환경 설정</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] border border-[#2C3036] px-3 py-1.5 text-xs font-medium text-[#D6D0C4] hover:border-[#C8A96E]"
          >
            닫기
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-4">
          {/* Mute toggle */}
          <div className="flex items-center justify-between border-b border-[#262A30] pb-3">
            <div>
              <div className="text-sm font-medium text-[#F3EFE6]">효과음</div>
              <div className="text-xs text-[#8E887C]">무기 제련 및 타격 신스 사운드</div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
              className={`min-h-[38px] min-w-[76px] border px-3 py-1 text-xs font-bold ${
                !settings.muted
                  ? 'border-[#7FB685] bg-[#18221A] text-[#7FB685]'
                  : 'border-[#2C3036] bg-[#16191E] text-[#8E887C]'
              }`}
            >
              {settings.muted ? '꺼짐' : '켜짐'}
            </button>
          </div>

          {/* Volume slider */}
          <div className="flex flex-col gap-2 border-b border-[#262A30] pb-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-[#F3EFE6]">음량</span>
              <span className="font-mono-ascii text-xs text-[#C8A96E] tabular-nums">
                {Math.round(settings.volume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.volume * 100)}
              onChange={(e) =>
                onUpdateSettings({ ...settings, volume: Number(e.target.value) / 100 })
              }
              className="w-full accent-[#C8A96E]"
            />
          </div>

          {/* Screen Shake */}
          <div className="flex items-center justify-between border-b border-[#262A30] pb-3">
            <div>
              <div className="text-sm font-medium text-[#F3EFE6]">화면 흔들림</div>
              <div className="text-xs text-[#8E887C]">치명타 및 피격 시 카메라 진동</div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ ...settings, screenShake: !settings.screenShake })
              }
              className={`min-h-[38px] min-w-[76px] border px-3 py-1 text-xs font-bold ${
                settings.screenShake
                  ? 'border-[#C8A96E] bg-[#211C13] text-[#F2D08A]'
                  : 'border-[#2C3036] bg-[#16191E] text-[#8E887C]'
              }`}
            >
              {settings.screenShake ? '켜짐' : '꺼짐'}
            </button>
          </div>

          {/* Auto attack default */}
          <div className="flex items-center justify-between border-b border-[#262A30] pb-3">
            <div>
              <div className="text-sm font-medium text-[#F3EFE6]">자동 공격 기본값</div>
              <div className="text-xs text-[#8E887C]">새 게임 시작 시 사거리 내 자동 공격 활성</div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({
                  ...settings,
                  autoAttackDefault: !settings.autoAttackDefault,
                })
              }
              className={`min-h-[38px] min-w-[76px] border px-3 py-1 text-xs font-bold ${
                settings.autoAttackDefault
                  ? 'border-[#C8A96E] bg-[#211C13] text-[#F2D08A]'
                  : 'border-[#2C3036] bg-[#16191E] text-[#8E887C]'
              }`}
            >
              {settings.autoAttackDefault ? '켜짐' : '꺼짐'}
            </button>
          </div>

          {/* Clear save */}
          <div className="flex items-center justify-between pt-1">
            <div className="text-xs text-[#8E887C]">
              {clearedMsg ? '저장 데이터가 삭제되었습니다.' : '로컬 저장 슬롯 초기화'}
            </div>
            <button
              type="button"
              disabled={!hasSavedGame}
              onClick={() => {
                onResetSaveData();
                setClearedMsg(true);
              }}
              className={`min-h-[38px] border px-3 py-1 text-xs font-medium ${
                hasSavedGame
                  ? 'border-[#3B2A2A] text-[#D97B73] hover:border-[#D9534F]'
                  : 'border-[#23272D] text-[#5C5850] cursor-not-allowed'
              }`}
            >
              기록 초기화
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface EndOrPauseModalProps {
  gameState: Extract<GameState, 'PAUSED' | 'VICTORY' | 'GAME_OVER'>;
  inVillage: boolean;
  stats: RunStats;
  onResume: () => void;
  onSaveProgress?: () => void;
  onReturnToVillage?: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
}

export const EndOrPauseModal: React.FC<EndOrPauseModalProps> = ({
  gameState,
  inVillage,
  stats,
  onResume,
  onSaveProgress,
  onReturnToVillage,
  onRestart,
  onQuitToTitle,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);
  const isPause = gameState === 'PAUSED';
  const isVictory = gameState === 'VICTORY';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B0D0F]/85 p-4">
      <div className="w-full max-w-md border border-[#2E333B] bg-[#121519] p-6 md:p-8">
        <p className="font-mono-ascii text-xs text-[#C8A96E]">
          {isPause ? 'PAUSED' : isVictory ? 'CHRONICLE COMPLETE' : 'FALLEN IN BATTLE'}
        </p>
        <h2 className="font-display mt-1 text-2xl font-bold text-[#F3EFE6]">
          {isPause ? '일시정지' : isVictory ? '여정의 결실' : '여정이 멈췄습니다'}
        </h2>
        <p className="mt-2 text-sm text-[#A8A195]">
          {isPause
            ? '현재 여정을 저장하거나 마을로 돌아갈 수 있습니다.'
            : isVictory
            ? '당신의 증명이 아스키 세계에 새로운 빛을 되돌렸습니다.'
            : '쉼표의 마을에서 정비한 뒤 다시 도전해 보세요.'}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 border-y border-[#262A30] py-4 text-xs">
          <div>
            <div className="text-[#8E887C]">최종 점수</div>
            <div className="mt-0.5 font-mono-ascii text-lg font-bold text-[#F2D08A] tabular-nums">
              {stats.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[#8E887C]">도달 장</div>
            <div className="mt-0.5 font-mono-ascii text-lg font-bold text-[#E6E1D6] tabular-nums">
              제{stats.stageReached}장
            </div>
          </div>
          <div>
            <div className="text-[#8E887C]">제련 무기 · 약점 치명타</div>
            <div className="mt-0.5 font-mono-ascii text-base font-bold text-[#7FB685] tabular-nums">
              {stats.weaponsForged} · {stats.exactCrits}
            </div>
          </div>
          <div>
            <div className="text-[#8E887C]">처치한 적 · 회피</div>
            <div className="mt-0.5 font-mono-ascii text-base font-bold text-[#E6E1D6] tabular-nums">
              {stats.enemiesSlain} · {stats.dodges}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          {isPause ? (
            <button
              type="button"
              onClick={onResume}
              className="min-h-[44px] flex-1 bg-[#E6E1D6] px-5 py-2.5 text-sm font-bold text-[#0B0D0F] whitespace-nowrap hover:bg-[#F5EFE2]"
            >
              계속하기
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestart}
              className="min-h-[44px] flex-1 bg-[#E6E1D6] px-5 py-2.5 text-sm font-bold text-[#0B0D0F] whitespace-nowrap hover:bg-[#F5EFE2]"
            >
              새 여정
            </button>
          )}

          {isPause && onSaveProgress && (
            <button
              type="button"
              onClick={() => {
                onSaveProgress();
                setSavedNotice(true);
              }}
              className="min-h-[44px] border border-[#C8A96E] px-4 py-2.5 text-sm font-medium text-[#F2D08A] whitespace-nowrap hover:bg-[#241F16]"
            >
              {savedNotice ? '저장됨!' : '저장'}
            </button>
          )}

          {onReturnToVillage && !inVillage && (
            <button
              type="button"
              onClick={onReturnToVillage}
              className="min-h-[44px] border border-[#386058] px-4 py-2.5 text-sm font-medium text-[#6FD1B8] whitespace-nowrap hover:bg-[#101B19]"
            >
              마을로 귀환
            </button>
          )}

          <button
            type="button"
            onClick={onQuitToTitle}
            className="min-h-[44px] border border-[#2C3036] px-4 py-2.5 text-sm font-medium text-[#A8A195] whitespace-nowrap hover:border-[#C8A96E] hover:text-[#F3EFE6]"
          >
            로비로
          </button>
        </div>
      </div>
    </div>
  );
};
