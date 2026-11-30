import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { HERO_FRAMES } from '../game/asciiArt';
import { getWorldQuestStats, isWorldRegionReachable, STAGES, WORLD_VILLAGES } from '../game/stages';
import { QuestStateMap } from '../types/game';

interface AsciiWorldMapProps {
  currentVillageIndex: number;
  clearedChapters: number;
  graphUnlocked: boolean;
  hasInfinityEye?: boolean;
  questState: QuestStateMap;
  onEnterBattle: (stageIndex: number) => void;
  onVisitVillage: (stageIndex: number) => void;
  onClose: () => void;
}

interface MapNodePos {
  stageIndex: number;
  x: number;
  y: number;
  boxW: number;
  boxH: number;
  regionName: string;
  shortTitle: string;
}

const MAP_W = 1200;
const MAP_H = 560;

const MAP_NODES: MapNodePos[] = [
  {
    stageIndex: 0,
    x: 165,
    y: 422,
    boxW: 192,
    boxH: 52,
    regionName: '서남 해안 숲',
    shortTitle: '1장 · 사칙 세상',
  },
  {
    stageIndex: 1,
    x: 385,
    y: 365,
    boxW: 192,
    boxH: 52,
    regionName: '수정 산맥 석굴',
    shortTitle: '2장 · 지수 세상',
  },
  {
    stageIndex: 2,
    x: 605,
    y: 305,
    boxW: 196,
    boxH: 52,
    regionName: '폭포 벼랑 고지',
    shortTitle: '3장 · 미적분 월드',
  },
  {
    stageIndex: 3,
    x: 825,
    y: 215,
    boxW: 192,
    boxH: 52,
    regionName: '흑요석 격자 요새',
    shortTitle: '4장 · 행렬 성채',
  },
  {
    stageIndex: 4,
    x: 530,
    y: 95,
    boxW: 204,
    boxH: 52,
    regionName: '최북단 공허 첨탑',
    shortTitle: '5장 · 무한의 공허',
  },
  {
    stageIndex: 5,
    x: 1025,
    y: 365,
    boxW: 206,
    boxH: 52,
    regionName: '동쪽 차원 부유섬',
    shortTitle: '히든 · 그래프 월드',
  },
];

const MAP_EDGES: Array<{ from: number; to: number; dashed?: boolean }> = [
  { from: 0, to: 1 },
  { from: 1, to: 2 },
  { from: 2, to: 3 },
  { from: 3, to: 4 },
  { from: 2, to: 5, dashed: true },
  { from: 3, to: 5, dashed: true },
];

export const AsciiWorldMap: React.FC<AsciiWorldMapProps> = ({
  currentVillageIndex,
  clearedChapters,
  graphUnlocked,
  hasInfinityEye = false,
  questState,
  onEnterBattle,
  onVisitVillage,
  onClose,
}) => {
  const [selectedStage, setSelectedStage] = useState<number>(currentVillageIndex);
  const [hoveredStage, setHoveredStage] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const selectedRef = useRef(selectedStage);
  selectedRef.current = selectedStage;
  const hoveredRef = useRef(hoveredStage);
  hoveredRef.current = hoveredStage;
  const questStateRef = useRef(questState);
  questStateRef.current = questState;

  const graphAvailable = graphUnlocked || clearedChapters >= 5;

  const isRegionReachable = (stageIdx: number): boolean =>
    isWorldRegionReachable(stageIdx, clearedChapters, graphAvailable, questState, hasInfinityEye);

  const isBattleUnlocked = (stageIdx: number): boolean =>
    isRegionReachable(stageIdx) &&
    getWorldQuestStats(stageIdx, questState, clearedChapters).battleUnlocked;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowright' || k === 'd' || k === 'arrowup' || k === 'w') {
        e.preventDefault();
        soundEngine.clickRune();
        setSelectedStage((prev) => (prev + 1) % STAGES.length);
      } else if (k === 'arrowleft' || k === 'a' || k === 'arrowdown' || k === 's') {
        e.preventDefault();
        soundEngine.clickRune();
        setSelectedStage((prev) => (prev - 1 + STAGES.length) % STAGES.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const cur = selectedRef.current;
        const reach = isWorldRegionReachable(
          cur,
          clearedChapters,
          graphAvailable,
          questStateRef.current,
          hasInfinityEye
        );
        const battleOpen =
          reach &&
          getWorldQuestStats(cur, questStateRef.current, clearedChapters).battleUnlocked;
        if (battleOpen) {
          soundEngine.selectOperator();
          onEnterBattle(cur);
        } else {
          soundEngine.invalidFormula();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [clearedChapters, graphAvailable, hasInfinityEye, onEnterBattle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startMs = performance.now();
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let viewW = canvas.clientWidth || window.innerWidth;
    let viewH = canvas.clientHeight || window.innerHeight;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = canvas.clientWidth || window.innerWidth;
      viewH = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawAsciiBlock = (
      lines: string[],
      cx: number,
      bottomY: number,
      lineHeight: number,
      color: string,
      fontSize: number,
      align: CanvasTextAlign = 'center',
      bold = false
    ) => {
      ctx.font = `${bold ? '700' : '500'} ${fontSize}px "JetBrains Mono", monospace`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'bottom';
      for (let i = 0; i < lines.length; i++) {
        const y = bottomY - (lines.length - 1 - i) * lineHeight;
        ctx.fillText(lines[i], cx, y);
      }
    };

    const render = (now: number) => {
      const t = now / 1000;
      const revealP = Math.min(1, (now - startMs) / 520);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#06080B';
      ctx.fillRect(0, 0, viewW, viewH);

      const scale = Math.min(viewW / MAP_W, viewH / MAP_H);
      const offsetX = (viewW - MAP_W * scale) / 2;
      const offsetY = (viewH - MAP_H * scale) / 2;

      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // 1. Parchment Void Radial Backdrop
      const bgGrad = ctx.createRadialGradient(MAP_W * 0.5, MAP_H * 0.45, 80, MAP_W * 0.5, MAP_H * 0.5, 680);
      bgGrad.addColorStop(0, '#10151C');
      bgGrad.addColorStop(0.6, '#0A0D12');
      bgGrad.addColorStop(1, '#06080B');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, MAP_W, MAP_H);

      // Faint latitude/longitude cartographic lines
      ctx.strokeStyle = 'rgba(200, 169, 110, 0.055)';
      ctx.lineWidth = 1;
      for (let gx = 120; gx < MAP_W; gx += 120) {
        ctx.beginPath();
        ctx.moveTo(gx, 18);
        ctx.lineTo(gx, MAP_H - 18);
        ctx.stroke();
      }
      for (let gy = 90; gy < MAP_H; gy += 90) {
        ctx.beginPath();
        ctx.moveTo(18, gy);
        ctx.lineTo(MAP_W - 18, gy);
        ctx.stroke();
      }

      // 2. Cosmic Stars (North) & Ocean Waves (South & East Sea)
      const starGlyphs = ['·', '*', '∞', '∅', '+'];
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 42; i++) {
        const sx = 40 + ((i * 197) % (MAP_W - 80));
        const sy = 28 + ((i * 83) % 210);
        const a = 0.12 + 0.16 * Math.sin(t * 1.4 + i);
        ctx.fillStyle = `rgba(230, 225, 214, ${a.toFixed(2)})`;
        ctx.fillText(starGlyphs[i % starGlyphs.length], sx, sy);
      }

      // Ocean ASCII Waves along lower coast & eastern sea
      ctx.font = '500 13px "JetBrains Mono", monospace';
      for (let row = 0; row < 4; row++) {
        const wy = 492 + row * 14;
        const shift = Math.sin(t * 1.3 + row) * 10;
        ctx.fillStyle = `rgba(111, 168, 201, ${(0.22 - row * 0.04).toFixed(2)})`;
        for (let wx = 55; wx < MAP_W - 55; wx += 145) {
          if (wx > 250 && wx < 920 && row === 0) continue;
          ctx.fillText(row % 2 === 0 ? '~ ≈ ~ ∼ ~' : '≈ ~ ∼ ≈ ~', wx + shift, wy);
        }
      }

      // Continental Coastline & Ridge Silhouettes in ASCII
      ctx.font = '400 13px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(158, 151, 139, 0.22)';
      ctx.textAlign = 'left';
      ctx.fillText('╭───────────────────────────────────────────────────────────────────────────────────╮', 78, 488);
      ctx.fillText('╰──────╮              ╭───────────────────────────────╮              ╭──────────────╯', 78, 502);

      // Decorative Pine Woods around Chapter 1
      const treePositions = [
        [62, 412],
        [92, 434],
        [242, 405],
        [274, 386],
        [106, 360],
      ];
      treePositions.forEach(([tx, ty], idx) => {
        const sway = (Math.floor(t * 2) + idx) % 2 === 0;
        drawAsciiBlock(
          sway ? ['  ^  ', ' / \\ ', '///\\\\'] : [' ~^  ', ' / \\ ', '///\\\\'],
          tx,
          ty,
          12,
          'rgba(127, 182, 133, 0.34)',
          12
        );
      });

      // Cliff drop symbol far west of Ch.1 (Origin Story Landmark)
      drawAsciiBlock(
        ['│\\  시련의 절벽', '│ \\ [Ω 추락지]', '│__\\_________'],
        62,
        355,
        13,
        'rgba(217, 123, 115, 0.45)',
        11,
        'left'
      );

      // Decorative Jagged Mountains around Chapter 2
      drawAsciiBlock(
        [
          '      /\\        /\\     ',
          '     /  \\  /\\  /  \\    ',
          '    /    \\/  \\/    \\   ',
        ],
        385,
        292,
        14,
        'rgba(143, 184, 201, 0.28)',
        13
      );

      // Decorative Gorge Waterfall & Canyon around Chapter 3
      const dropChar = Math.floor(t * 6) % 2 === 0 ? '│ : │' : ': │ :';
      drawAsciiBlock(
        ['  ╭═폭포═╮', `  ${dropChar} `, `  ${dropChar} `, '  ~~~~~~~ '],
        696,
        292,
        13,
        'rgba(212, 154, 106, 0.36)',
        12
      );

      // Decorative Matrix Grid Pillars around Chapter 4
      const binRain = Math.floor(t * 4) % 2 === 0 ? '0 1 λ' : '1 0 ∑';
      drawAsciiBlock(
        [`[ ${binRain} ]`, '│ 1  0 │', '│ 0  1 │'],
        928,
        180,
        13,
        'rgba(158, 179, 194, 0.3)',
        12
      );

      // Decorative Void Abyssal Ring around Chapter 5
      const abyssSymbols = ['∞', '∅', '∀', 'Ω', '≠'];
      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      abyssSymbols.forEach((sym, i) => {
        const ang = t * 0.55 + (i * Math.PI * 2) / abyssSymbols.length;
        const ax = 530 + Math.cos(ang) * 145;
        const ay = 74 + Math.sin(ang) * 30;
        ctx.fillStyle = 'rgba(217, 123, 115, 0.42)';
        ctx.fillText(sym, ax, ay);
      });

      // Decorative Cartesian Floating Island Rift around Chapter 6 (Graph World)
      drawAsciiBlock(
        [' . · ╭──────────╮ · .', '     │ (x, y)   │    ', ' · . ╰──────────╯ . ·'],
        1025,
        282,
        13,
        'rgba(111, 209, 184, 0.26)',
        11
      );

      // 3. Connecting ASCII Trails Between Worlds
      const qState = questStateRef.current;
      for (const edge of MAP_EDGES) {
        const nA = MAP_NODES[edge.from];
        const nB = MAP_NODES[edge.to];
        const unlocked =
          isWorldRegionReachable(nA.stageIndex, clearedChapters, graphAvailable, qState, hasInfinityEye) &&
          isWorldRegionReachable(nB.stageIndex, clearedChapters, graphAvailable, qState, hasInfinityEye);

        const steps = 16;
        const dx = nB.x - nA.x;
        const dy = nB.y - nA.y;
        const angle = Math.atan2(dy, dx);

        for (let s = 2; s <= steps - 2; s++) {
          const frac = s / steps;
          const arcLift = Math.sin(frac * Math.PI) * (edge.dashed ? -18 : -12);
          const px = nA.x + dx * frac;
          const py = nA.y - 24 + dy * frac + arcLift;

          if (unlocked) {
            const pulse = Math.floor(t * 7) % (steps - 3) === s - 2;
            ctx.font = pulse ? '700 14px "JetBrains Mono", monospace' : '700 12px "JetBrains Mono", monospace';
            ctx.fillStyle = edge.dashed
              ? pulse
                ? '#FFE39C'
                : 'rgba(111, 209, 184, 0.72)'
              : pulse
              ? '#FFE39C'
              : 'rgba(200, 169, 110, 0.62)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const glyph = pulse
              ? '◈'
              : edge.dashed
              ? '·'
              : Math.abs(Math.cos(angle)) > 0.7
              ? '═'
              : '╱';
            ctx.fillText(glyph, px, py);
          } else {
            ctx.font = '500 11px "JetBrains Mono", monospace';
            ctx.fillStyle = 'rgba(120, 115, 105, 0.34)';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(s % 2 === 0 ? '░' : '·', px, py);
          }
        }
      }

      // 4. Landmark ASCII Art + Interactive Region Plates
      const curSel = selectedRef.current;
      const curHover = hoveredRef.current;

      for (const node of MAP_NODES) {
        const village = WORLD_VILLAGES[node.stageIndex];
        const reachable = isWorldRegionReachable(
          node.stageIndex,
          clearedChapters,
          graphAvailable,
          qState,
          hasInfinityEye
        );
        const qStats = getWorldQuestStats(node.stageIndex, qState, clearedChapters);
        const battleOpen = reachable && qStats.battleUnlocked;
        const isCleared = node.stageIndex < clearedChapters;
        const isCurrentVillage = node.stageIndex === currentVillageIndex;
        const isSelected = node.stageIndex === curSel;
        const isHovered = node.stageIndex === curHover;

        const artBottomY = node.y - 8;
        const accent = reachable ? village.accentColor : '#5D5850';

        // Landmark ASCII Miniature Art
        let landmarkLines: string[] = [];
        if (node.stageIndex === 0) {
          const fire = Math.floor(t * 5) % 2 === 0 ? '(*)' : '(✦)';
          landmarkLines = [
            '  [ + − × ÷ ]  ',
            ` _/\\_  ${fire}  _/\\_`,
            '│ 천막 │ 솥 │ 노점 │',
          ];
        } else if (node.stageIndex === 1) {
          const spark = Math.floor(t * 4) % 2 === 0 ? '<◊ 2ⁿ ◊>' : '<♦ 4ⁿ ♦>';
          landmarkLines = [
            `   ${spark}   `,
            ' ╔══[x²]══╗ ',
            '═╬═광산레일═╬═',
          ];
        } else if (node.stageIndex === 2) {
          const wheel = Math.floor(t * 4) % 2 === 0 ? '(○)' : '(┼)';
          landmarkLines = [
            '  ╭─[∂/t]─╮  ',
            ` ${wheel} ║시계탑║ ~∫~`,
            '═╤══벼랑다리══╤═',
          ];
        } else if (node.stageIndex === 3) {
          const pulse = Math.floor(t * 3) % 2 === 0 ? '[λ]' : '[⊗]';
          landmarkLines = [
            ` ╔╦╦═${pulse}═╦╦╗ `,
            ' ║  1   0  ║ ',
            ' ╚══[ I₂ ]═╝ ',
          ];
        } else if (node.stageIndex === 4) {
          const crown = Math.floor(t * 3) % 2 === 0 ? '★ Ω ★' : '◈ Ω ◈';
          landmarkLines = [
            `  ╔══[${crown}]══╗  `,
            '  ║  종결의 옥좌 ║  ',
            ' ═╩═════════════╩═ ',
          ];
        } else {
          const dot = Math.floor(t * 4) % 2 === 0 ? '*   │   *' : ' *  │  * ';
          landmarkLines = [
            '    ▲ y=f(x)    ',
            `  ${dot}  `,
            ' ───┼───► x [Θ] ',
          ];
        }

        drawAsciiBlock(
          landmarkLines,
          node.x,
          artBottomY,
          14,
          isSelected ? '#FFE39C' : accent,
          12,
          'center',
          true
        );

        // Selection / Hover Glow Box Below Landmark
        const bx = node.x - node.boxW / 2;
        const by = node.y;

        ctx.fillStyle = isSelected
          ? 'rgba(28, 24, 16, 0.96)'
          : reachable
          ? 'rgba(15, 19, 24, 0.92)'
          : 'rgba(13, 15, 19, 0.85)';
        ctx.fillRect(bx, by, node.boxW, node.boxH);

        ctx.strokeStyle = isSelected
          ? '#F2D08A'
          : isHovered
          ? '#C8A96E'
          : isCurrentVillage
          ? village.accentColor
          : reachable
          ? '#39404A'
          : '#23272E';
        ctx.lineWidth = isSelected ? 2 : 1.25;
        ctx.strokeRect(bx, by, node.boxW, node.boxH);

        // Animated Corner Brackets on Selected Node
        if (isSelected) {
          const bob = Math.sin(t * 5) * 2;
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.fillStyle = '#FFE39C';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('╔', bx - 5 - bob, by - 4);
          ctx.fillText('╗', bx + node.boxW + 5 + bob, by - 4);
          ctx.fillText('╚', bx - 5 - bob, by + node.boxH + 4);
          ctx.fillText('╝', bx + node.boxW + 5 + bob, by + node.boxH + 4);
        }

        // Region Text Inside Plate
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = '700 12px "Noto Sans KR", sans-serif';
        ctx.fillStyle = isSelected ? '#FFE39C' : reachable ? village.accentColor : '#6E685E';
        ctx.fillText(`${node.shortTitle} ${village.symbol}`, node.x, by + 6);

        ctx.font = '500 11px "Noto Sans KR", sans-serif';
        ctx.fillStyle = reachable ? '#D6D0C4' : '#656056';
        ctx.fillText(
          `${village.name} · 메${qStats.mainCompleted}/${qStats.mainTotal} 서${qStats.subCompleted}/${qStats.subTotal}`,
          node.x,
          by + 22
        );

        // Status Tag
        const statusLabel = !reachable
          ? '[잠김]'
          : !battleOpen
          ? '★ 메인 퀘스트 필요'
          : isCleared
          ? '✓ 정복 · ⚔ 개방'
          : isCurrentVillage
          ? '★ 출정 개방됨'
          : '⚔ 전장 개방됨';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.fillStyle = !reachable
          ? '#656056'
          : !battleOpen
          ? '#E09F5A'
          : isCleared
          ? '#7FB685'
          : '#8FB8C9';
        ctx.fillText(statusLabel, node.x, by + 37);

        // Animated Hero Sprite standing at the currently selected region!
        if (isSelected) {
          const heroFrame = HERO_FRAMES.idle[Math.floor(t * 3.5) % HERO_FRAMES.idle.length];
          const hx = node.x - node.boxW / 2 - 26;
          const hy = node.y + 34;
          drawAsciiBlock(heroFrame, hx, hy, 14, '#FFE39C', 13, 'center', true);
          ctx.font = '700 10px "JetBrains Mono", monospace';
          ctx.fillStyle = '#FFE39C';
          ctx.textAlign = 'center';
          ctx.fillText('나 (?)', hx, hy + 12);
        }
      }

      // 5. Top-Left Cartographic Compass Rose
      drawAsciiBlock(
        [
          '      N (∞)     ',
          '        ▲       ',
          'W ◄─────┼─────► E',
          '        ▼       ',
          '      S (=)     ',
        ],
        86,
        118,
        14,
        'rgba(200, 169, 110, 0.72)',
        12,
        'center',
        true
      );

      // 6. Top-Right Atlas Title Plate
      drawAsciiBlock(
        [
          '╔══════════════════════════════╗',
          '║   대륙 지도 · MATHEMATICA   ║',
          '╚══════════════════════════════╝',
        ],
        MAP_W - 155,
        82,
        15,
        'rgba(200, 169, 110, 0.8)',
        12,
        'center',
        true
      );

      // 7. Bottom-Left Map Legend Box
      drawAsciiBlock(
        [
          '┌─ 지도 범례 ─────────────────────────┐',
          '│ [?] 현재 선택   [✓] 정복 완료       │',
          '│ [⚔] 출정 가능   [░] 미해금 지역     │',
          '└─────────────────────────────────────┘',
        ],
        28,
        MAP_H - 18,
        14,
        'rgba(185, 178, 165, 0.78)',
        11,
        'left',
        false
      );

      // 8. Outer Ornamental Double Border
      ctx.strokeStyle = 'rgba(200, 169, 110, 0.38)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(14, 14, MAP_W - 28, MAP_H - 28);
      ctx.strokeStyle = 'rgba(200, 169, 110, 0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(20, 20, MAP_W - 40, MAP_H - 40);

      // 9. Screen Transition Curtain Wipe on Open (0.52s)
      if (revealP < 1) {
        const clearBand = revealP * MAP_H;
        ctx.fillStyle = 'rgba(6, 8, 11, 0.92)';
        ctx.fillRect(0, clearBand, MAP_W, MAP_H - clearBand);

        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.fillStyle = '#F2D08A';
        ctx.textAlign = 'center';
        ctx.fillText(
          '═══════════════◈ 세계 지도 전개 중 ◈═══════════════',
          MAP_W / 2,
          clearBand
        );
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [clearedChapters, currentVillageIndex, graphAvailable, hasInfinityEye]);

  const toMapCoords = (e: React.MouseEvent<HTMLCanvasElement>): { mx: number; my: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / MAP_W, rect.height / MAP_H);
    const offsetX = (rect.width - MAP_W * scale) / 2;
    const offsetY = (rect.height - MAP_H * scale) / 2;
    const mx = (e.clientX - rect.left - offsetX) / scale;
    const my = (e.clientY - rect.top - offsetY) / scale;
    return { mx, my };
  };

  const hitTestNode = (mx: number, my: number): number | null => {
    for (const node of MAP_NODES) {
      const withinX = mx >= node.x - node.boxW / 2 - 20 && mx <= node.x + node.boxW / 2 + 20;
      const withinY = my >= node.y - 68 && my <= node.y + node.boxH + 10;
      if (withinX && withinY) return node.stageIndex;
    }
    return null;
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = toMapCoords(e);
    if (!pt) return;
    setHoveredStage(hitTestNode(pt.mx, pt.my));
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = toMapCoords(e);
    if (!pt) return;
    const hit = hitTestNode(pt.mx, pt.my);
    if (hit === null) return;
    if (hit !== selectedStage) {
      soundEngine.clickRune();
      setSelectedStage(hit);
    } else if (isBattleUnlocked(hit)) {
      soundEngine.selectOperator();
      onEnterBattle(hit);
    } else {
      soundEngine.invalidFormula();
    }
  };

  const activeStage = STAGES[selectedStage] || STAGES[0];
  const activeVillage = WORLD_VILLAGES[selectedStage] || WORLD_VILLAGES[0];
  const activeReachable = isRegionReachable(selectedStage);
  const activeQuestStats = getWorldQuestStats(selectedStage, questState, clearedChapters);
  const activeBattleUnlocked = activeReachable && activeQuestStats.battleUnlocked;
  const activeCleared = selectedStage < clearedChapters;
  const activeIsCurrentVillage = selectedStage === currentVillageIndex;
  const currentVillage = WORLD_VILLAGES[currentVillageIndex] || WORLD_VILLAGES[0];

  const completedCount = useMemo(() => {
    let count = Math.min(clearedChapters, 5);
    if (clearedChapters >= 6) count = 6;
    return count;
  }, [clearedChapters]);

  return (
    <div className="fixed inset-0 z-40 bg-[#06080B] animate-atlas-reveal">
      <div className="flex h-full w-full flex-col justify-between bg-[#06080B] text-[#E6E1D6]">
        {/* Top ASCII Frame Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252A33] bg-[#0B0E13] px-4 py-2.5 md:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono-ascii text-xs font-bold tracking-wider text-[#C8A96E]">
              ╔═ WORLD ATLAS · 수학 대륙 전도 ═╗
            </span>
            <span className="font-mono-ascii text-xs text-[#9E978B]">
              현재 위치:{' '}
              <strong style={{ color: currentVillage.accentColor }}>
                {currentVillage.name} {currentVillage.symbol}
              </strong>
            </span>
            <span className="font-mono-ascii text-xs text-[#7FB685] tabular-nums">
              정복 {completedCount}/6
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden font-mono-ascii text-[11px] text-[#8E887C] lg:inline">
              [WASD / 방향키 / 클릭] 지역 선택 · [Enter / 재클릭] 전장 출정 (★ 메인 퀘스트 수락 시 개방)
            </span>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] border border-[#323842] bg-[#12161C] px-3.5 py-1 font-mono-ascii text-xs font-medium text-[#D6D0C4] hover:border-[#C8A96E] hover:text-[#FFE39C]"
            >
              ← 마을로 돌아가기 (Esc)
            </button>
          </div>
        </header>

        {/* Center Giant Interactive ASCII World Map Canvas */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <canvas
            ref={canvasRef}
            onMouseMove={handleCanvasMove}
            onMouseLeave={() => setHoveredStage(null)}
            onClick={handleCanvasClick}
            className={`block h-full w-full ${hoveredStage !== null ? 'cursor-pointer' : 'cursor-default'}`}
          />
        </div>

        {/* Bottom Selected Region Command Deck */}
        <footer className="border-t border-[#252A33] bg-[#0B0E13] px-4 py-3 md:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className="font-mono-ascii border border-[#2E343E] bg-[#12161D] px-2.5 py-0.5 text-sm font-bold"
                  style={{ color: activeReachable ? activeVillage.accentColor : '#6B655B' }}
                >
                  {activeVillage.symbol}
                </span>
                <h2 className="font-display text-lg font-bold text-[#F3EFE6] md:text-xl">
                  {activeStage.title}
                </h2>
                <span
                  className={`font-mono-ascii text-xs font-bold ${
                    !activeReachable
                      ? 'text-[#7A7469]'
                      : !activeBattleUnlocked
                      ? 'text-[#E09F5A]'
                      : activeCleared
                      ? 'text-[#7FB685]'
                      : 'text-[#8FB8C9]'
                  }`}
                >
                  {!activeReachable
                    ? '· 잠김'
                    : !activeBattleUnlocked
                    ? '· ★ 메인 퀘스트 필요'
                    : activeCleared
                    ? '· 정복 완료 ✓'
                    : '· 전장 개방됨 ⚔'}
                </span>
                <span className="font-mono-ascii text-xs text-[#C8A96E] tabular-nums">
                  · 메인 {activeQuestStats.mainCompleted}/{activeQuestStats.mainTotal} · 서브{' '}
                  {activeQuestStats.subCompleted}/{activeQuestStats.subTotal}
                </span>
              </div>

              <p className="mt-1 text-xs text-[#B9B2A5]">
                {!activeReachable
                  ? activeStage.isHidden
                    ? '해금 조건: 제2장 클리어 후 상점에서 평면의 나침반 구매 또는 제5장 완주'
                    : activeStage.index === 4
                    ? '해금 조건: 제4장 완주 후 「무한을 직시하는 눈(∞)」 획득'
                    : `해금 조건: 제${activeStage.index}장 보스 처치 또는 제${activeStage.index}장 퀘스트 5개 모두 완료`
                  : !activeBattleUnlocked
                  ? `${activeVillage.name}의 NPC에게 ★ 메인 퀘스트를 수락하면 이 월드의 전장이 열립니다.`
                  : `${activeStage.subtitle} — 거점 마을: ${activeVillage.name} · 보스: ${activeStage.bossName}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={!activeReachable || activeIsCurrentVillage}
                onClick={() => {
                  soundEngine.selectOperator();
                  onVisitVillage(selectedStage);
                }}
                className={`min-h-[42px] border px-4 py-2 text-xs font-bold whitespace-nowrap ${
                  activeIsCurrentVillage
                    ? 'border-[#C8A96E] bg-[#1A1610] text-[#F2D08A] cursor-default'
                    : activeReachable
                    ? 'border-[#3A414D] bg-[#14181F] text-[#E6E1D6] hover:border-[#C8A96E]'
                    : 'border-[#1F2329] bg-[#101216] text-[#5C5850] cursor-not-allowed'
                }`}
              >
                {activeIsCurrentVillage ? '★ 현재 머무는 마을' : '⌂ 이 마을로 이동'}
              </button>

              <button
                type="button"
                disabled={!activeBattleUnlocked}
                onClick={() => {
                  soundEngine.selectOperator();
                  onEnterBattle(selectedStage);
                }}
                className={`min-h-[42px] px-5 py-2 text-xs font-bold whitespace-nowrap ${
                  activeBattleUnlocked
                    ? 'bg-[#E6E1D6] text-[#0B0D0F] hover:bg-[#FFE39C]'
                    : 'bg-[#1D2127] text-[#5C5850] cursor-not-allowed'
                }`}
              >
                {!activeReachable
                  ? '잠긴 월드'
                  : !activeBattleUnlocked
                  ? '★ 메인 퀘스트 필요'
                  : '⚔ 전장 출정 (Enter)'}
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
