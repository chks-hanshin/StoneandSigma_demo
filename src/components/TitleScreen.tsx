import React from 'react';
import { FolderOpen, Play, Settings } from 'lucide-react';
import { STAGES } from '../game/stages';
import { GameMode, SaveData } from '../types/game';

interface TitleScreenProps {
  mode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onStart: () => void;
  onOpenLoad: () => void;
  onOpenSettings: () => void;
  savedGame: SaveData | null;
  bestScore: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  mode,
  onSelectMode,
  onStart,
  onOpenLoad,
  onOpenSettings,
  savedGame,
  bestScore,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#0B0D0F]/92 via-[#0B0D0F]/60 to-transparent p-6 md:p-12">
      {/* Top quiet header line */}
      <div className="flex items-center justify-between text-xs text-[#9E978B]">
        <span className="font-mono-ascii tracking-wider">STONE &amp; SIGMA</span>
        {bestScore > 0 && (
          <span className="font-mono-ascii tabular-nums">
            최고 기록 {bestScore.toLocaleString()}
          </span>
        )}
      </div>

      {/* Main Lobby Lockup & Menu Options */}
      <div className="pointer-events-auto max-w-xl">
        <svg
          viewBox="0 0 460 112"
          className="mb-3 w-full max-w-[440px]"
          role="img"
          aria-label="Stone & Sigma"
        >
          <line x1="2" y1="14" x2="120" y2="14" stroke="#C8A96E" strokeWidth="1.5" strokeOpacity="0.6" />
          <text x="132" y="18" fill="#C8A96E" fontSize="11" fontFamily="JetBrains Mono, monospace" letterSpacing="3">
            5-WORLD MATH ACTION RPG
          </text>
          <text
            x="0"
            y="64"
            fill="#F3EFE6"
            fontSize="44"
            fontWeight="700"
            fontFamily="Cinzel, serif"
            letterSpacing="2"
          >
            STONE &amp; SIGMA
          </text>
          <text
            x="2"
            y="94"
            fill="#A8A195"
            fontSize="15"
            fontFamily="Noto Sans KR, sans-serif"
            fontWeight="500"
          >
            사칙·지수·미적분·행렬·공허의 5대 월드를 돌파하라
          </text>
        </svg>

        {/* Mode Selector */}
        <div className="mb-5 inline-flex border border-[#2C3036] bg-[#121519]/90 p-1">
          <button
            type="button"
            onClick={() => onSelectMode('ADVENTURE')}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
              mode === 'ADVENTURE'
                ? 'bg-[#C8A96E] text-[#0B0D0F]'
                : 'text-[#B9B2A5] hover:text-[#F3EFE6]'
            }`}
          >
            모험 모드 (1~5장)
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('ENDLESS')}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-150 ${
              mode === 'ENDLESS'
                ? 'bg-[#C8A96E] text-[#0B0D0F]'
                : 'text-[#B9B2A5] hover:text-[#F3EFE6]'
            }`}
          >
            무한 심연
          </button>
        </div>

        {/* Lobby Menu Buttons: 시작 / 불러오기 / 설정 */}
        <div className="flex flex-col gap-2.5 sm:max-w-xs">
          <button
            type="button"
            onClick={onStart}
            className="flex min-h-[48px] items-center justify-between bg-[#E6E1D6] px-6 py-3 text-base font-bold text-[#0B0D0F] whitespace-nowrap transition-transform duration-150 hover:bg-[#F5EFE2] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8A96E]"
          >
            <span className="flex items-center gap-2.5">
              <Play className="h-4 w-4 fill-current" />
              <span>새 게임 시작</span>
            </span>
            <span className="font-mono-ascii text-xs font-medium opacity-75">Enter</span>
          </button>

          <button
            type="button"
            onClick={onOpenLoad}
            className="flex min-h-[46px] items-center justify-between border border-[#2E333B] bg-[#14181D]/95 px-6 py-2.5 text-sm font-semibold text-[#E6E1D6] whitespace-nowrap transition-colors duration-150 hover:border-[#C8A96E] hover:bg-[#1B2026]"
          >
            <span className="flex items-center gap-2.5">
              <FolderOpen className="h-4 w-4 text-[#C8A96E]" />
              <span>불러오기</span>
            </span>
            <span className="font-mono-ascii text-xs text-[#9E978B]">
              {savedGame ? `제${savedGame.stageIndex + 1}장 저장됨` : '기록 없음'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex min-h-[46px] items-center justify-between border border-[#2E333B] bg-[#14181D]/95 px-6 py-2.5 text-sm font-semibold text-[#D6D0C4] whitespace-nowrap transition-colors duration-150 hover:border-[#C8A96E] hover:bg-[#1B2026]"
          >
            <span className="flex items-center gap-2.5">
              <Settings className="h-4 w-4 text-[#8FB8C9]" />
              <span>설정</span>
            </span>
            <span className="font-mono-ascii text-xs text-[#8E887C]">소리 · 화면</span>
          </button>
        </div>

        {/* 5 Worlds Compact Overview */}
        <div className="mt-6 border-t border-[#262A30] pt-4">
          <div className="grid grid-cols-1 gap-1.5 text-xs text-[#A8A195] sm:grid-cols-2">
            {STAGES.filter((s) => !s.isHidden).map((st) => (
              <div key={st.index} className="flex items-center gap-2">
                <span className="font-mono-ascii font-bold" style={{ color: st.accentColor }}>
                  0{st.index + 1}
                </span>
                <span className="truncate text-[#D6D0C4]">{st.title.split(' · ')[1]}</span>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <span className="font-mono-ascii font-bold text-[#6FD1B8]">??</span>
              <span className="truncate text-[#8E887C]">숨겨진 그래프 월드</span>
            </div>
          </div>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1E2228] pt-3 text-xs text-[#8E887C]">
        <span className="font-mono-ascii">
          WASD 이동 · Space/클릭 공격 · Shift 대시 · 1-4 &amp; 연산 기호 무기 제련 · C 룬 교체
        </span>
      </div>
    </div>
  );
};
