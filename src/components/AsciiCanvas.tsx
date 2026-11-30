import React, { useEffect, useRef } from 'react';
import {
  CAMPFIRE_FRAMES,
  ENEMY_SPRITES,
  HERO_FRAMES,
  HERO_STORY_SPRITES,
  OBELISK_ART,
  WEAPON_GLYPHS,
} from '../game/asciiArt';
import { QUESTS, STAGES, WORLD_VILLAGES } from '../game/stages';
import { Enemy, SimulationRefState, VillageNpc, VillageStructure } from '../types/game';

interface AsciiCanvasProps {
  simRef: React.MutableRefObject<SimulationRefState>;
  onSimTick: (dt: number) => void;
  onCanvasAttack?: (worldX: number, worldY: number) => void;
  approxTolerance: number;
}

export const VIRTUAL_W = 1000;
export const VIRTUAL_H = 520;
export const HORIZON_Y = 278;

export const AsciiCanvas: React.FC<AsciiCanvasProps> = ({
  simRef,
  onSimTick,
  onCanvasAttack,
  approxTolerance,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onTickRef = useRef(onSimTick);
  onTickRef.current = onSimTick;
  const approxRef = useRef(approxTolerance);
  approxRef.current = approxTolerance;
  const onCanvasAttackRef = useRef(onCanvasAttack);
  onCanvasAttackRef.current = onCanvasAttack;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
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

    const drawAsciiLines = (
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

    const drawAsciiSpeechBubble = (
      anchorX: number,
      anchorY: number,
      speaker: string,
      speakerFace: string,
      text: string,
      accentColor: string,
      revealProgress: number,
      timeSec: number,
      subTag?: string
    ) => {
      const chars = Array.from(text);
      const visibleCount = Math.max(1, Math.floor(chars.length * Math.min(1, Math.max(0, revealProgress))));
      const shownText = chars.slice(0, visibleCount).join('');
      const isDone = visibleCount >= chars.length;

      const bodyFont = '500 13px "Noto Sans KR", "JetBrains Mono", monospace';
      const headFont = '700 12px "JetBrains Mono", "Noto Sans KR", monospace';
      const maxTextW = 340;

      // Wrap full text first so bubble dimensions don't jitter while typing!
      ctx.font = bodyFont;
      const wrapText = (raw: string): string[] => {
        const result: string[] = [];
        let cur = '';
        for (const ch of Array.from(raw)) {
          if (ch === '\n') {
            result.push(cur);
            cur = '';
            continue;
          }
          const test = cur + ch;
          if (ctx.measureText(test).width > maxTextW && cur.length > 0) {
            // Avoid breaking right after leading space
            result.push(cur.trimEnd());
            cur = ch === ' ' ? '' : ch;
          } else {
            cur = test;
          }
        }
        if (cur.length > 0 || result.length === 0) result.push(cur);
        return result;
      };

      const fullLines = wrapText(text);
      let contentW = 0;
      for (const line of fullLines) {
        contentW = Math.max(contentW, ctx.measureText(line).width);
      }

      const headerLeft = speakerFace ? `${speakerFace} ${speaker}` : speaker;
      ctx.font = headFont;
      const headW = ctx.measureText(headerLeft + (subTag ? `  ${subTag}` : '')).width;
      contentW = Math.max(contentW, headW, 170);

      const padX = 16;
      const padTop = 12;
      const lineH = 20;
      const headerH = 20;
      const boxW = Math.min(410, Math.ceil(contentW + padX * 2));
      const boxH = padTop + headerH + fullLines.length * lineH + 12;

      const boxX = Math.max(18, Math.min(VIRTUAL_W - boxW - 18, anchorX - boxW / 2));
      const boxY = Math.max(14, Math.min(VIRTUAL_H - boxH - 36, anchorY - boxH));
      const pointerX = Math.max(boxX + 20, Math.min(boxX + boxW - 20, anchorX));

      ctx.save();
      // Subtle backdrop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fillRect(boxX + 3, boxY + 4, boxW, boxH);

      // Bubble body
      ctx.fillStyle = 'rgba(11, 14, 19, 0.94)';
      ctx.fillRect(boxX, boxY, boxW, boxH);

      // Border
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(boxX, boxY, boxW, boxH);

      // ASCII Corner Ornaments
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillStyle = accentColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('╭', boxX, boxY);
      ctx.fillText('╮', boxX + boxW, boxY);
      ctx.fillText('╰', boxX, boxY + boxH);
      ctx.fillText('╯', boxX + boxW, boxY + boxH);

      // Header separator
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(boxX + 10, boxY + padTop + headerH - 3);
      ctx.lineTo(boxX + boxW - 10, boxY + padTop + headerH - 3);
      ctx.stroke();

      // Header text
      ctx.font = headFont;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = accentColor;
      ctx.fillText(headerLeft, boxX + padX, boxY + padTop - 2);

      if (subTag) {
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = '#8E887C';
        ctx.fillText(subTag, boxX + boxW - padX, boxY + padTop);
      }

      // Revealed lines sliced cleanly against fullLines
      ctx.font = bodyFont;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#F3EFE6';

      let remaining = Array.from(shownText).length;
      for (let i = 0; i < fullLines.length; i++) {
        if (remaining <= 0) break;
        const lineChars = Array.from(fullLines[i]);
        const take = Math.min(remaining, lineChars.length);
        let seg = lineChars.slice(0, take).join('');
        remaining -= take;
        // Skip wrapped spaces if consumed
        const isLastVisible = remaining <= 0 || i === fullLines.length - 1;
        if (isLastVisible) {
          const cursor = isDone
            ? Math.floor(timeSec * 3.2) % 2 === 0
              ? ' ▾'
              : ''
            : ' ▌';
          seg += cursor;
        }
        ctx.fillText(seg, boxX + padX, boxY + padTop + headerH + 3 + i * lineH);
      }

      // Bottom ASCII speech pointer aiming at speaker
      ctx.fillStyle = '#0B0E13';
      ctx.fillRect(pointerX - 8, boxY + boxH - 2, 16, 4);
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = accentColor;
      ctx.fillText('▼', pointerX, boxY + boxH - 1);
      ctx.restore();
    };

    const drawBiomeBackground = (sim: SimulationRefState, timeSec: number) => {
      const isVillage = sim.gameState === 'VILLAGE';
      const scroll = isVillage
        ? sim.villageCameraX
        : sim.gameState === 'PLAYING' || (sim.gameState === 'CUTSCENE' && sim.storySequence?.kind === 'BOSS_INTRO')
        ? sim.battleCameraX
        : sim.scrollX;
      const biome = sim.biome;

      // ── 1. Multi-Stop Atmospheric Sky Gradient ──
      const skyGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
      if (biome === 'WOODS') {
        skyGrad.addColorStop(0, '#050807');
        skyGrad.addColorStop(0.55, '#0D1712');
        skyGrad.addColorStop(1, '#16241C');
      } else if (biome === 'CAVERNS') {
        skyGrad.addColorStop(0, '#04070D');
        skyGrad.addColorStop(0.55, '#0A1320');
        skyGrad.addColorStop(1, '#132032');
      } else if (biome === 'GORGE') {
        skyGrad.addColorStop(0, '#0C0706');
        skyGrad.addColorStop(0.55, '#1D110C');
        skyGrad.addColorStop(1, '#2C1911');
      } else if (biome === 'MATRIX') {
        skyGrad.addColorStop(0, '#05090E');
        skyGrad.addColorStop(0.55, '#0B1622');
        skyGrad.addColorStop(1, '#112232');
      } else if (biome === 'GRAPH') {
        skyGrad.addColorStop(0, '#040A0E');
        skyGrad.addColorStop(0.55, '#081820');
        skyGrad.addColorStop(1, '#0E242E');
      } else {
        skyGrad.addColorStop(0, '#060407');
        skyGrad.addColorStop(0.55, '#150A11');
        skyGrad.addColorStop(1, '#231018');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, VIRTUAL_W, HORIZON_Y);

      // ── 2. Celestial Anchor & Biome Sky Phenomena ──
      const celestialX = (((780 - scroll * 0.04) % (VIRTUAL_W + 240)) + (VIRTUAL_W + 240)) % (VIRTUAL_W + 240) - 120;
      if (biome === 'WOODS') {
        // Pale Crescent Moon & Glow
        const moonGlow = ctx.createRadialGradient(celestialX, 74, 8, celestialX, 74, 96);
        moonGlow.addColorStop(0, 'rgba(242, 208, 138, 0.14)');
        moonGlow.addColorStop(1, 'rgba(242, 208, 138, 0)');
        ctx.fillStyle = moonGlow;
        ctx.beginPath();
        ctx.arc(celestialX, 74, 96, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(242, 224, 178, 0.72)';
        ctx.beginPath();
        ctx.arc(celestialX, 74, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#09110D';
        ctx.beginPath();
        ctx.arc(celestialX + 9, 69, 20, 0, Math.PI * 2);
        ctx.fill();
      } else if (biome === 'CAVERNS') {
        // Cavern Ceiling Vault & Hanging Crystal Clusters
        ctx.fillStyle = '#05080F';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let x = 0; x <= VIRTUAL_W + 80; x += 48) {
          const depth = 26 + Math.abs(Math.sin((x + scroll * 0.12) * 0.018)) * 42;
          ctx.lineTo(x, depth);
        }
        ctx.lineTo(VIRTUAL_W + 80, 0);
        ctx.closePath();
        ctx.fill();

        const stalPeriod = 150;
        const stOff = -(((scroll * 0.18) % stalPeriod + stalPeriod) % stalPeriod);
        for (let x = stOff - stalPeriod; x < VIRTUAL_W + stalPeriod; x += stalPeriod) {
          drawAsciiLines([' \\  / ', '  \\/  ', '  ◊   '], x + 55, 68, 14, 'rgba(143, 184, 201, 0.34)', 13);
        }
      } else if (biome === 'GORGE') {
        // Large Dusk Sun Behind Canyon Ridges
        const sunGrad = ctx.createRadialGradient(celestialX, HORIZON_Y - 56, 12, celestialX, HORIZON_Y - 56, 125);
        sunGrad.addColorStop(0, 'rgba(242, 180, 110, 0.32)');
        sunGrad.addColorStop(0.5, 'rgba(212, 130, 82, 0.1)');
        sunGrad.addColorStop(1, 'rgba(212, 130, 82, 0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(celestialX, HORIZON_Y - 56, 125, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(242, 198, 132, 0.42)';
        ctx.beginPath();
        ctx.arc(celestialX, HORIZON_Y - 56, 34, 0, Math.PI * 2);
        ctx.fill();
      } else if (biome === 'VOID') {
        // Abyssal Eclipse Ring + Orbiting Axioms
        const voidGlow = ctx.createRadialGradient(VIRTUAL_W * 0.5, 92, 16, VIRTUAL_W * 0.5, 92, 150);
        voidGlow.addColorStop(0, 'rgba(217, 123, 115, 0.18)');
        voidGlow.addColorStop(1, 'rgba(217, 123, 115, 0)');
        ctx.fillStyle = voidGlow;
        ctx.beginPath();
        ctx.arc(VIRTUAL_W * 0.5, 92, 150, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(217, 123, 115, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(VIRTUAL_W * 0.5, 92, 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(255, 227, 156, 0.55)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Ω', VIRTUAL_W * 0.5, 92);

        const orbitSyms = ['∞', '∅', '∀', '≠'];
        ctx.font = '700 13px "JetBrains Mono", monospace';
        orbitSyms.forEach((sym, i) => {
          const ang = timeSec * 0.45 + (i * Math.PI) / 2;
          const ox = VIRTUAL_W * 0.5 + Math.cos(ang) * 74;
          const oy = 92 + Math.sin(ang) * 24;
          ctx.fillStyle = 'rgba(217, 123, 115, 0.5)';
          ctx.fillText(sym, ox, oy);
        });
      } else if (biome === 'MATRIX') {
        // Cybernetic Perspective Horizon Grid + Data Streams
        ctx.strokeStyle = 'rgba(110, 165, 200, 0.12)';
        ctx.lineWidth = 1;
        for (let gx = -200; gx <= VIRTUAL_W + 200; gx += 110) {
          ctx.beginPath();
          ctx.moveTo(VIRTUAL_W * 0.5 + (gx - VIRTUAL_W * 0.5) * 0.45, 0);
          ctx.lineTo(gx - ((scroll * 0.15) % 110), HORIZON_Y);
          ctx.stroke();
        }
        const rainChars = ['0', '1', 'λ', '∑', '│'];
        ctx.font = '500 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        for (let col = 0; col < 18; col++) {
          const rx = 36 + col * 56;
          const ry = (timeSec * (44 + (col % 4) * 16) + col * 53) % (HORIZON_Y - 26);
          ctx.fillStyle = 'rgba(143, 184, 201, 0.24)';
          ctx.fillText(rainChars[(col + Math.floor(timeSec * 4)) % rainChars.length], rx, ry);
        }
      } else if (biome === 'GRAPH') {
        // Coordinate Grid & Live Animated Sine Curve
        ctx.strokeStyle = 'rgba(111, 209, 184, 0.13)';
        ctx.lineWidth = 1;
        for (let gx = 100; gx < VIRTUAL_W; gx += 100) {
          ctx.beginPath();
          ctx.moveTo(gx, 16);
          ctx.lineTo(gx, VIRTUAL_H - 16);
          ctx.stroke();
        }
        for (let gy = 55; gy < VIRTUAL_H; gy += 55) {
          ctx.beginPath();
          ctx.moveTo(16, gy);
          ctx.lineTo(VIRTUAL_W - 16, gy);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(111, 209, 184, 0.34)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(VIRTUAL_W / 2, 20);
        ctx.lineTo(VIRTUAL_W / 2, HORIZON_Y - 6);
        ctx.stroke();

        ctx.font = '600 12px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(111, 209, 184, 0.65)';
        ctx.textAlign = 'center';
        ctx.fillText('▲ y = f(x)', VIRTUAL_W / 2, 18);

        ctx.strokeStyle = 'rgba(111, 209, 184, 0.36)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let sx = 30; sx <= VIRTUAL_W - 30; sx += 12) {
          const sy = 140 + Math.sin(sx * 0.017 - timeSec * 2.0) * 42;
          if (sx === 30) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        const tracerX = 60 + ((timeSec * 130) % (VIRTUAL_W - 120));
        const tracerY = 140 + Math.sin(tracerX * 0.017 - timeSec * 2.0) * 42;
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.fillStyle = '#FFE39C';
        ctx.fillText('*(x,y)', tracerX, tracerY - 10);
      }

      // ── 3. Sky Stars / Floating Motes ──
      ctx.font = '400 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const skyGlyphs =
        biome === 'VOID'
          ? ['∞', '∅', '∀', '·', '*']
          : biome === 'MATRIX'
          ? ['0', '1', 'λ', '·']
          : biome === 'GRAPH'
          ? ['+', '·', '*']
          : ['·', '*', '˙', '.'];
      for (let i = 0; i < 34; i++) {
        const seedX = (i * 179.3) % VIRTUAL_W;
        const driftX = biome === 'WOODS' ? Math.sin(timeSec * 0.85 + i) * 12 : 0;
        const driftY = biome === 'WOODS' ? Math.cos(timeSec * 1.05 + i) * 6 : 0;
        const sx = (((seedX + driftX - scroll * 0.04) % VIRTUAL_W) + VIRTUAL_W) % VIRTUAL_W;
        const sy = 24 + ((i * 67.3) % (HORIZON_Y - 95)) + driftY;
        const pulse = 0.18 + 0.3 * Math.sin(timeSec * 1.7 + i * 1.5);
        ctx.fillStyle =
          biome === 'WOODS'
            ? `rgba(242, 208, 138, ${pulse.toFixed(2)})`
            : `rgba(230, 225, 214, ${pulse.toFixed(2)})`;
        ctx.fillText(skyGlyphs[i % skyGlyphs.length], sx, sy);
      }

      // ── 4. Layer 1 Filled Parallax Ridge Silhouettes (0.14x speed) ──
      ctx.fillStyle =
        biome === 'WOODS'
          ? 'rgba(13, 24, 19, 0.92)'
          : biome === 'CAVERNS'
          ? 'rgba(9, 16, 28, 0.92)'
          : biome === 'GORGE'
          ? 'rgba(24, 14, 10, 0.92)'
          : biome === 'MATRIX'
          ? 'rgba(10, 18, 28, 0.92)'
          : biome === 'GRAPH'
          ? 'rgba(8, 22, 28, 0.92)'
          : 'rgba(18, 9, 14, 0.92)';

      const farPeriod = 220;
      const farOff = -(((scroll * 0.14) % farPeriod + farPeriod) % farPeriod);
      ctx.beginPath();
      ctx.moveTo(0, HORIZON_Y);
      for (let x = farOff - farPeriod; x <= VIRTUAL_W + farPeriod; x += farPeriod) {
        if (biome === 'MATRIX') {
          // Distant Cyber Fortress Skyline Blocks
          ctx.lineTo(x + 15, HORIZON_Y - 58);
          ctx.lineTo(x + 60, HORIZON_Y - 58);
          ctx.lineTo(x + 60, HORIZON_Y - 96);
          ctx.lineTo(x + 118, HORIZON_Y - 96);
          ctx.lineTo(x + 118, HORIZON_Y - 42);
          ctx.lineTo(x + 175, HORIZON_Y - 76);
          ctx.lineTo(x + 210, HORIZON_Y - 76);
          ctx.lineTo(x + farPeriod, HORIZON_Y - 30);
        } else if (biome === 'GORGE') {
          // Flat-Topped Canyon Mesas
          ctx.lineTo(x + 28, HORIZON_Y - 92);
          ctx.lineTo(x + 92, HORIZON_Y - 92);
          ctx.lineTo(x + 124, HORIZON_Y - 38);
          ctx.lineTo(x + 156, HORIZON_Y - 72);
          ctx.lineTo(x + 205, HORIZON_Y - 72);
          ctx.lineTo(x + farPeriod, HORIZON_Y - 26);
        } else {
          // Layered Mountain Peaks
          ctx.lineTo(x + 48, HORIZON_Y - 76);
          ctx.lineTo(x + 98, HORIZON_Y - 44);
          ctx.lineTo(x + 154, HORIZON_Y - 98);
          ctx.lineTo(x + farPeriod, HORIZON_Y - 34);
        }
      }
      ctx.lineTo(VIRTUAL_W, HORIZON_Y);
      ctx.closePath();
      ctx.fill();

      // Subtle rim highlight along far silhouette horizon
      if (biome === 'GORGE') {
        // Distant Cascading Waterfalls between canyon mesas
        const wfPeriod = 220;
        const wfOff = -(((scroll * 0.14) % wfPeriod + wfPeriod) % wfPeriod);
        const dropChar = Math.floor(timeSec * 6) % 2 === 0 ? '│ : │' : ': │ :';
        for (let x = wfOff - wfPeriod; x < VIRTUAL_W + wfPeriod; x += wfPeriod) {
          drawAsciiLines(
            [` ${dropChar} `, ` ${dropChar} `, ' ~~~~~ '],
            x + 124,
            HORIZON_Y - 2,
            13,
            'rgba(212, 165, 118, 0.28)',
            12
          );
        }
      }

      // ── 5. Layer 2 Midground Filled Silhouettes & Atmospheric ASCII Landmarks (0.36x speed) ──
      const midColor =
        biome === 'WOODS'
          ? 'rgba(18, 34, 26, 0.94)'
          : biome === 'CAVERNS'
          ? 'rgba(14, 24, 38, 0.94)'
          : biome === 'GORGE'
          ? 'rgba(34, 20, 14, 0.94)'
          : biome === 'MATRIX'
          ? 'rgba(14, 26, 38, 0.94)'
          : biome === 'GRAPH'
          ? 'rgba(11, 29, 36, 0.94)'
          : 'rgba(26, 13, 19, 0.94)';
      ctx.fillStyle = midColor;
      const midHillPeriod = 180;
      const midOff = -(((scroll * 0.34) % midHillPeriod + midHillPeriod) % midHillPeriod);
      ctx.beginPath();
      ctx.moveTo(0, HORIZON_Y);
      for (let x = midOff - midHillPeriod; x <= VIRTUAL_W + midHillPeriod; x += midHillPeriod) {
        ctx.quadraticCurveTo(x + 45, HORIZON_Y - 46, x + 95, HORIZON_Y - 18);
        ctx.quadraticCurveTo(x + 140, HORIZON_Y - 52, x + midHillPeriod, HORIZON_Y - 14);
      }
      ctx.lineTo(VIRTUAL_W, HORIZON_Y);
      ctx.closePath();
      ctx.fill();

      // Atmospheric Horizon Mist Band
      const mistGrad = ctx.createLinearGradient(0, HORIZON_Y - 38, 0, HORIZON_Y + 6);
      const mistTint =
        biome === 'WOODS'
          ? 'rgba(127, 182, 133, 0.08)'
          : biome === 'CAVERNS'
          ? 'rgba(143, 184, 201, 0.09)'
          : biome === 'GORGE'
          ? 'rgba(212, 154, 106, 0.09)'
          : biome === 'MATRIX'
          ? 'rgba(158, 179, 194, 0.08)'
          : biome === 'GRAPH'
          ? 'rgba(111, 209, 184, 0.09)'
          : 'rgba(217, 123, 115, 0.09)';
      mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
      mistGrad.addColorStop(1, mistTint);
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, HORIZON_Y - 38, VIRTUAL_W, 44);

      // Detailed ASCII Midground Props (0.48x speed)
      const propPeriod = 175;
      const pOffset = -(((scroll * 0.48) % propPeriod + propPeriod) % propPeriod);
      const animStep = Math.floor(timeSec * 2.2);
      for (let x = pOffset - propPeriod; x < VIRTUAL_W + propPeriod; x += propPeriod) {
        const idx = Math.abs(Math.round((x + scroll * 0.48) / propPeriod));
        const sway = (idx + animStep) % 2 === 0;
        if (biome === 'WOODS') {
          const art =
            idx % 2 === 0
              ? sway
                ? ['   ^   ', '  /^\\  ', ' /^^^\\ ', '///|\\\\\\', '   |   ']
                : ['  ~^   ', '  /^\\~ ', ' /^^^\\ ', '///|\\\\\\', '   |   ']
              : ['   ^   ', '  /^\\  ', '  |||  ', '  _|_  '];
          drawAsciiLines(art, x + 65, HORIZON_Y - 2, 14, 'rgba(127, 182, 133, 0.28)', 13);
        } else if (biome === 'CAVERNS') {
          const art =
            idx % 2 === 0
              ? sway
                ? ['  /\\  ', ' <2ⁿ> ', ' /◊ \\ ', ' ╚══╝ ']
                : [' */\\* ', ' ◊2ⁿ◊ ', ' /♦ \\ ', ' ╚══╝ ']
              : ['  /\\  ', ' [√x] ', ' _||_ '];
          drawAsciiLines(art, x + 65, HORIZON_Y - 2, 14, 'rgba(143, 184, 201, 0.3)', 13);
        } else if (biome === 'GORGE') {
          const art =
            idx % 2 === 0
              ? ['  /|  ', ' /∫|\\ ', '| ∂| |', '┴──┴─┴']
              : ['  ╭─╮ ', ' / ∂ \\', '│  ║  │'];
          drawAsciiLines(art, x + 65, HORIZON_Y - 2, 14, 'rgba(212, 154, 106, 0.28)', 13);
        } else if (biome === 'MATRIX') {
          const art = sway
            ? [' ╔══╗ ', ' ║λ ║ ', ' ║01║ ', ' ╚══╝ ']
            : [' ╔══╗ ', ' ║⊗ ║ ', ' ║10║ ', ' ╚══╝ '];
          drawAsciiLines(art, x + 65, HORIZON_Y - 2, 14, 'rgba(158, 179, 194, 0.28)', 13);
        } else if (biome === 'GRAPH') {
          const art = sway
            ? ['  ▲  ', ' ─┼─ ', '  │  ']
            : ['  ▲  ', ' ─*─ ', '  │  '];
          drawAsciiLines(art, x + 65, HORIZON_Y - 2, 14, 'rgba(111, 209, 184, 0.3)', 13);
        } else {
          const art = sway
            ? ['  ╔Ω╗ ', '  ║∞║ ', '  ║∅║ ', '  ╚═╝ ']
            : [' *╔Ω╗*', '  ║∀║ ', '  ║∅║ ', '  ╚═╝ '];
          drawAsciiLines(art, x + 65, HORIZON_Y - 2, 14, 'rgba(217, 123, 115, 0.28)', 13);
        }
      }

      // ── 6. Walkable Ground Plane (HORIZON_Y to VIRTUAL_H) ──
      const floorGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, VIRTUAL_H);
      if (biome === 'WOODS') {
        floorGrad.addColorStop(0, '#141B17');
        floorGrad.addColorStop(0.45, '#0F1411');
        floorGrad.addColorStop(1, '#080B09');
      } else if (biome === 'CAVERNS') {
        floorGrad.addColorStop(0, '#111822');
        floorGrad.addColorStop(0.45, '#0C1219');
        floorGrad.addColorStop(1, '#070A0F');
      } else if (biome === 'GORGE') {
        floorGrad.addColorStop(0, '#1D1410');
        floorGrad.addColorStop(0.45, '#140E0B');
        floorGrad.addColorStop(1, '#0A0706');
      } else if (biome === 'MATRIX') {
        floorGrad.addColorStop(0, '#101820');
        floorGrad.addColorStop(0.45, '#0B1117');
        floorGrad.addColorStop(1, '#070A0E');
      } else if (biome === 'GRAPH') {
        floorGrad.addColorStop(0, '#0C1B22');
        floorGrad.addColorStop(0.45, '#081319');
        floorGrad.addColorStop(1, '#050B0E');
      } else {
        floorGrad.addColorStop(0, '#180E14');
        floorGrad.addColorStop(0.45, '#110A0E');
        floorGrad.addColorStop(1, '#080507');
      }
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, HORIZON_Y, VIRTUAL_W, VIRTUAL_H - HORIZON_Y);

      // Crisp Horizon Line
      ctx.strokeStyle =
        biome === 'GRAPH'
          ? 'rgba(111, 209, 184, 0.44)'
          : biome === 'GORGE'
          ? 'rgba(212, 154, 106, 0.36)'
          : biome === 'VOID'
          ? 'rgba(217, 123, 115, 0.34)'
          : 'rgba(200, 169, 110, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, HORIZON_Y);
      ctx.lineTo(VIRTUAL_W, HORIZON_Y);
      ctx.stroke();

      // Village Ambient Lanterns & Fences OR Combat Frontier Track
      const groundPeriod = 240;
      const gOff = -(((scroll * 1.0) % groundPeriod + groundPeriod) % groundPeriod);
      if (isVillage) {
        // Village wooden/metal fence line + warm lanterns along HORIZON_Y
        ctx.font = '500 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = 'rgba(185, 178, 165, 0.26)';
        for (let x = gOff - groundPeriod; x < VIRTUAL_W + groundPeriod; x += groundPeriod) {
          ctx.fillText('──┼────┼────┼────┼──', x, HORIZON_Y + 4);
          // Warm glowing lantern every 240px
          const lx = x + 120;
          const lGlow = ctx.createRadialGradient(lx, HORIZON_Y - 22, 2, lx, HORIZON_Y - 22, 34);
          lGlow.addColorStop(0, 'rgba(242, 208, 138, 0.24)');
          lGlow.addColorStop(1, 'rgba(242, 208, 138, 0)');
          ctx.fillStyle = lGlow;
          ctx.beginPath();
          ctx.arc(lx, HORIZON_Y - 22, 34, 0, Math.PI * 2);
          ctx.fill();
          drawAsciiLines([' ╭┴╮', ' │✦│', '  │ ', ' ─┴─'], lx, HORIZON_Y, 12, 'rgba(242, 208, 138, 0.52)', 11);
          ctx.fillStyle = 'rgba(185, 178, 165, 0.26)';
        }

        // Cobble footpath band across village floor
        ctx.strokeStyle = 'rgba(200, 169, 110, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 344);
        ctx.lineTo(VIRTUAL_W, 344);
        ctx.moveTo(0, 418);
        ctx.lineTo(VIRTUAL_W, 418);
        ctx.stroke();
      } else {
        // Combat field outer boundary rail & drifting dust motes
        ctx.strokeStyle = 'rgba(230, 225, 214, 0.08)';
        ctx.beginPath();
        ctx.moveTo(0, 452);
        ctx.lineTo(VIRTUAL_W, 452);
        ctx.stroke();
      }

      // Rich Organic Ground Strata (1.0x scroll)
      const strataRows = [
        { dy: 28, text: isVillage ? '[::]  ·  [::]  ·  [::]  ·  ' : ',, . _  ~  . ,,  _ .  \'  ', alpha: 0.14 },
        { dy: 72, text: isVillage ? ' .  _  ·  .  _  ·  .  _  ' : '_ . , ~ _ - . , _ ~ . _ ', alpha: 0.13 },
        { dy: 120, text: isVillage ? '[::]   .  [::]  .   [::] ' : ';  . _  , ~  .  _  ;  \' ', alpha: 0.12 },
        { dy: 168, text: ' _  ·  ~  _  ·  ,  _  ~  ', alpha: 0.1 },
      ];
      ctx.font = '400 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      for (let r = 0; r < strataRows.length; r++) {
        const row = strataRows[r];
        ctx.fillStyle = `rgba(230, 225, 214, ${row.alpha})`;
        const shift = (r % 2) * 80;
        for (let x = gOff - groundPeriod; x < VIRTUAL_W + groundPeriod; x += groundPeriod) {
          ctx.fillText(row.text, x + shift, HORIZON_Y + row.dy);
        }
      }
    };

    const drawTitleScene = (sim: SimulationRefState) => {
      const t = sim.titleTime;
      const obeliskX = 760;
      const baseY = 392;
      drawAsciiLines(OBELISK_ART, obeliskX, baseY, 20, 'rgba(200, 169, 110, 0.72)', 18, 'center', true);

      const symbols = ['∑', '∫', '√', 'π', 'λ', 'Ω'];
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      symbols.forEach((sym, i) => {
        const angle = t * 0.7 + (i * Math.PI * 2) / symbols.length;
        const sx = obeliskX + Math.cos(angle) * 78;
        const sy = baseY - 72 + Math.sin(angle * 1.5) * 22;
        const alpha = 0.4 + 0.35 * Math.sin(t * 2 + i);
        ctx.fillStyle = `rgba(200, 169, 110, ${alpha.toFixed(2)})`;
        ctx.fillText(sym, sx, sy);
      });

      const fireIdx = Math.floor(t * 6) % CAMPFIRE_FRAMES.length;
      drawAsciiLines(CAMPFIRE_FRAMES[fireIdx], 620, baseY, 18, '#E09F5A', 17, 'center', true);

      const titleHeroFrame = HERO_FRAMES.idle[Math.floor(t * 3) % HERO_FRAMES.idle.length];
      drawAsciiLines(titleHeroFrame, 550, baseY, 22, '#E6E1D6', 20, 'center', true);
    };

    const drawHero = (sim: SimulationRefState, timeSec: number, screenXOverride?: number) => {
      const hero = sim.hero;
      const hx = screenXOverride !== undefined ? screenXOverride : hero.x;

      ctx.font = '400 14px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.textAlign = 'center';
      ctx.fillText('(___)', hx, hero.y + 6);

      if (sim.gameState !== 'VILLAGE') {
        for (const aft of sim.afterimages) {
          const alpha = (aft.timer / aft.duration) * 0.45;
          drawAsciiLines(HERO_FRAMES.idle[0], aft.x, aft.y, 20, `rgba(143, 184, 201, ${alpha.toFixed(2)})`, 19, 'center', false);
        }
      }

      const idleIdx = Math.floor(timeSec * 3.2) % HERO_FRAMES.idle.length;
      let sprite = HERO_FRAMES.idle[idleIdx];
      if (hero.attackAnimTimer > 0) {
        const swingProgress = Math.min(1, Math.max(0, 1 - hero.attackAnimTimer / 0.22));
        if (hero.attackKind === 'CAST') {
          const cIdx = Math.min(HERO_FRAMES.cast.length - 1, Math.floor(swingProgress * HERO_FRAMES.cast.length));
          sprite = HERO_FRAMES.cast[cIdx];
        } else {
          const seq = hero.facing === 1 ? HERO_FRAMES.slashRight : HERO_FRAMES.slashLeft;
          const sIdx = Math.min(seq.length - 1, Math.floor(swingProgress * seq.length));
          sprite = seq[sIdx];
        }
      } else if (hero.isMoving) {
        const idx = Math.floor(hero.walkPhase * 10) % HERO_FRAMES.walk.length;
        sprite = HERO_FRAMES.walk[idx];
      }

      const color =
        hero.hitFlashTimer > 0
          ? '#D9534F'
          : hero.dashTimer > 0
          ? '#8FB8C9'
          : '#E6E1D6';

      drawAsciiLines(sprite, hx, hero.y, 20, color, 19, 'center', true);

      // Highlight Unknown (?) head glow
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillStyle = '#F2D08A';
      ctx.textAlign = 'center';
      ctx.fillText('?', hx, hero.y - 40);

      if (sim.gameState !== 'VILLAGE') {
        const wGlyph = WEAPON_GLYPHS[hero.weapon.op];
        const glyphStr = hero.facing === 1 ? wGlyph.right : wGlyph.left;
        const wx = hx + hero.facing * 26;
        const wy = hero.y - 24;
        ctx.font = '700 14px "JetBrains Mono", monospace';
        ctx.fillStyle = hero.weapon.op === 'BASIC' ? '#8E887C' : '#C8A96E';
        ctx.textAlign = 'center';
        ctx.fillText(glyphStr, wx, wy);

        if (hero.weapon.resonance !== null) {
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.fillStyle = '#F2D08A';
          ctx.fillText(`[${hero.weapon.resonance}]`, hx, hero.y - 68);
        }
      }

      if (hero.evasionCharges > 0 && sim.gameState !== 'VILLAGE') {
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.fillStyle = '#C8A96E';
        ctx.fillText(`∅×${hero.evasionCharges}`, hx, hero.y - 82);
      }
    };

    const drawStorySequenceScene = (sim: SimulationRefState, timeSec: number) => {
      const seq = sim.storySequence;
      if (!seq) return;
      const beat = seq.beats[seq.beatIndex] || seq.beats[0];
      const phase = beat.scenePhase;
      const p = Math.min(1, seq.beatTimer / Math.max(0.5, beat.duration));

      let anchorX = VIRTUAL_W / 2;
      let anchorY = 230;

      if (seq.kind === 'PROLOGUE') {
        let heroX = 360;
        let omegaX = 555;
        let deusemX = 445;
        let bbaeusemX = 525;

        if (phase === 0) {
          // Cliff top confrontation: Omega detaches Hero's (★) head!
          ctx.strokeStyle = 'rgba(217, 123, 115, 0.45)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 345);
          ctx.lineTo(640, 345);
          ctx.lineTo(675, VIRTUAL_H);
          ctx.stroke();

          ctx.fillStyle = 'rgba(22, 16, 20, 0.65)';
          ctx.beginPath();
          ctx.moveTo(0, 345);
          ctx.lineTo(640, 345);
          ctx.lineTo(675, VIRTUAL_H);
          ctx.lineTo(0, VIRTUAL_H);
          ctx.closePath();
          ctx.fill();

          const headDetached = p > 0.45;
          const heroArt = headDetached ? HERO_STORY_SPRITES.headless : HERO_STORY_SPRITES.crowned;
          drawAsciiLines(heroArt, heroX, 345, 22, '#E6E1D6', 20, 'center', true);

          if (headDetached) {
            const floatT = Math.min(1, (p - 0.45) / 0.45);
            const starX = heroX + (520 - heroX) * floatT;
            const starY = 298 - Math.sin(floatT * Math.PI) * 32;
            ctx.font = '700 18px "JetBrains Mono", monospace';
            ctx.fillStyle = '#F2D08A';
            ctx.textAlign = 'center';
            ctx.fillText('(★)', starX, starY);
          }

          const omegaSet = ENEMY_SPRITES.BOSS_OMEGA;
          const omegaArt = p > 0.35 ? omegaSet.windup : omegaSet.idle[Math.floor(timeSec * 3) % omegaSet.idle.length];
          drawAsciiLines(omegaArt, omegaX, 345, 24, '#D97B73', 22, 'center', true);
          anchorX = omegaX;
          anchorY = 230;
        } else if (phase === 1) {
          // Falling down the dark cliff side!
          for (let i = 0; i < 8; i++) {
            const wallY = ((i * 75 - timeSec * 220) % VIRTUAL_H + VIRTUAL_H) % VIRTUAL_H;
            ctx.font = '700 16px "JetBrains Mono", monospace';
            ctx.fillStyle = 'rgba(158, 151, 139, 0.35)';
            ctx.textAlign = 'left';
            ctx.fillText('│\\   |', 140, wallY);
            ctx.fillText('│ \\  |', 140, wallY + 22);
          }
          const fallX = 420 + Math.sin(p * 8) * 32;
          const fallY = 210 + p * 170;
          const tumble = HERO_STORY_SPRITES.tumbleFrames[Math.floor(timeSec * 10) % HERO_STORY_SPRITES.tumbleFrames.length];
          drawAsciiLines(tumble, fallX, fallY, 20, '#E6E1D6', 20, 'center', true);

          ctx.font = '500 14px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(230, 225, 214, 0.3)';
          ctx.textAlign = 'center';
          for (let w = 0; w < 6; w++) {
            const wy = ((w * 90 - timeSec * 340) % VIRTUAL_H + VIRTUAL_H) % VIRTUAL_H;
            ctx.fillText('|', 330 + w * 48, wy);
          }
          anchorX = fallX;
          anchorY = Math.max(150, fallY - 68);
        } else if (phase === 2 || phase === 3 || phase === 4) {
          // Cliff bottom in Ch.1's poor village!
          drawAsciiLines(
            ['  |\\\\    ', '  | \\\\   ', '  |  \\\\  ', '  | [!]  ', '__|___\\\\_'],
            125,
            352,
            20,
            '#8E887C',
            16,
            'center',
            true
          );
          drawAsciiLines(
            ['     _/\\_     ~~[t]-[=]~~', '    /|..\\|\\    |         |', '   /_|__|_\\   |         |'],
            770,
            340,
            18,
            'rgba(168, 159, 145, 0.45)',
            14,
            'center',
            false
          );

          heroX = 355;
          if (phase === 2) {
            drawAsciiLines(HERO_STORY_SPRITES.lyingHeadless, heroX, 392, 18, '#A8A195', 19, 'center', true);
          } else if (phase === 3) {
            drawAsciiLines(
              p > 0.6 ? HERO_STORY_SPRITES.lyingUnknown : HERO_STORY_SPRITES.lyingHeadless,
              heroX,
              392,
              18,
              p > 0.6 ? '#F2D08A' : '#E6E1D6',
              19,
              'center',
              true
            );
            const sparkX = 435 + (heroX - 435) * p;
            const sparkY = 342 - Math.sin(p * Math.PI) * 35;
            ctx.font = '700 19px "JetBrains Mono", monospace';
            ctx.fillStyle = '#F2D08A';
            ctx.textAlign = 'center';
            ctx.fillText(p > 0.7 ? '✦ ? ✦' : '  +  ', sparkX, sparkY);
          } else {
            const riseFrame = HERO_FRAMES.idle[Math.floor(timeSec * 4) % HERO_FRAMES.idle.length];
            drawAsciiLines(riseFrame, heroX, 392, 20, '#F2D08A', 20, 'center', true);
            ctx.font = '700 14px "JetBrains Mono", monospace';
            ctx.fillStyle = '#FFE39C';
            ctx.textAlign = 'center';
            ctx.fillText('[ 미지수 ? ]', heroX, 326);
          }

          const walkProgress = phase === 2 ? Math.min(1, p * 1.4) : 1;
          deusemX = 630 - walkProgress * 185;
          bbaeusemX = 690 - walkProgress * 165;

          const dFrames = [
            ['(+.+)', ' /|\\ ', ' / \\ '],
            ['(^.+)', ' \\|/ ', ' / \\ '],
          ];
          const bFrames = [
            ['(-.-)', ' /|\\ ', ' / \\ '],
            ['(u_u)', ' /|\\ ', ' / \\ '],
          ];
          drawAsciiLines(
            dFrames[Math.floor(timeSec * 3.5) % dFrames.length],
            deusemX,
            386,
            19,
            '#F2D08A',
            18,
            'center',
            true
          );
          drawAsciiLines(
            bFrames[Math.floor(timeSec * 2.5) % bFrames.length],
            bbaeusemX,
            372,
            19,
            '#8FB8C9',
            18,
            'center',
            true
          );

          if (beat.speakerAnchor === 'BBAEUSEM') {
            anchorX = bbaeusemX;
            anchorY = 304;
          } else if (beat.speakerAnchor === 'DEUSEM') {
            anchorX = deusemX;
            anchorY = 318;
          } else {
            anchorX = heroX;
            anchorY = 315;
          }
        }
      } else if (seq.kind === 'BOSS_INTRO') {
        const camX = sim.battleCameraX;
        ctx.save();
        ctx.translate(-camX, 0);
        drawHero(sim, timeSec);
        const stage = STAGES[Math.min(seq.stageIndex, STAGES.length - 1)];
        const bossSpriteSet = ENEMY_SPRITES[stage.bossKind];
        const targetBossX = Math.min(1820, camX + 760);
        const bossX = targetBossX + 220 - Math.min(1, p * 1.35) * 220;
        const bossY = 365;
        const lines =
          p > 0.45
            ? bossSpriteSet.windup
            : bossSpriteSet.idle[Math.floor(timeSec * 3.5) % bossSpriteSet.idle.length];

        ctx.font = '400 14px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.textAlign = 'center';
        ctx.fillText('(_____)', bossX, bossY + 6);

        drawAsciiLines(lines, bossX, bossY, 22, beat.accentColor, 21, 'center', true);
        ctx.font = '700 14px "Noto Sans KR", sans-serif';
        ctx.fillStyle = beat.accentColor;
        ctx.fillText(stage.bossName, bossX, bossY - lines.length * 22 - 14);
        ctx.restore();

        anchorX = bossX - camX;
        anchorY = bossY - lines.length * 22 - 34;
      } else if (seq.kind === 'CH1_TO_CH2') {
        // Chapter 1 Ending: π shatters, Deusem & Bbaeusem wave hero off on crystal mine rail to Ch.2
        if (phase === 0) {
          drawHero(sim, timeSec, 320);
          const bossX = 670;
          const bossY = 365;
          const jitterX = (1 - p) * Math.sin(timeSec * 40) * 5;
          drawAsciiLines(
            ['╔(×_×)╗', '│ 3.14│', '╚═╦═╦═╝'],
            bossX + jitterX,
            bossY,
            22,
            '#C8A96E',
            20,
            'center',
            true
          );
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.fillStyle = '#8FB8C9';
          ctx.textAlign = 'center';
          ctx.fillText('═╬═[◊ 2ⁿ ◊] 광산 입구 개방 ═╬═►', 760, 398);
          anchorX = bossX;
          anchorY = 278;
        } else if (phase === 1) {
          const deusemX = 240;
          const bbaeusemX = 335;
          const cartHeroX = 480 + p * 170;
          drawAsciiLines(['(+.+)', ' \\|/*', ' / \\ '], deusemX, 384, 19, '#F2D08A', 18, 'center', true);
          drawAsciiLines(['(-.-)', ' /|\\~', ' / \\ '], bbaeusemX, 384, 19, '#8FB8C9', 18, 'center', true);
          ctx.font = '600 11px "Noto Sans KR", sans-serif';
          ctx.fillStyle = '#F2D08A';
          ctx.textAlign = 'center';
          ctx.fillText('드셈', deusemX, 322);
          ctx.fillStyle = '#8FB8C9';
          ctx.fillText('빼으셈', bbaeusemX, 322);

          drawHero(sim, timeSec, cartHeroX);
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.fillStyle = '#8FB8C9';
          ctx.fillText('_[◊ 2ⁿ ◊]_', cartHeroX, 404);
          ctx.fillStyle = 'rgba(143, 184, 201, 0.55)';
          ctx.fillText('════════════════════════════════════════', 600, 418);
          anchorX = (deusemX + bbaeusemX) / 2;
          anchorY = 305;
        } else {
          const heroX = 360 + p * 160;
          drawHero(sim, timeSec, heroX);
          drawAsciiLines(
            ['   <◊ 2ⁿ ◊>   ', '  ╔══[x²]══╗  ', '═╬══황금광산══╬═'],
            700,
            382,
            20,
            '#8FB8C9',
            16,
            'center',
            true
          );
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.fillStyle = '#FFE39C';
          ctx.textAlign = 'center';
          ctx.fillText('→ 제2장 · 지수 세상 (물가 n²)', 700, 418);
          anchorX = heroX;
          anchorY = 300;
        }
      } else if (seq.kind === 'CH2_TO_CH3') {
        // Chapter 2 Ending: 2ⁿ collapses, arrogant Newton/Leibniz scholars bicker atop ivory gorge
        if (phase === 0) {
          drawHero(sim, timeSec, 320);
          const bossX = 670;
          const bossY = 365;
          const jitterX = (1 - p) * Math.sin(timeSec * 42) * 5;
          drawAsciiLines(
            ['╔╣× ×╠╗', '║ 2ⁿ  ║', '╚═╩═╩═╝'],
            bossX + jitterX,
            bossY,
            22,
            '#8FB8C9',
            20,
            'center',
            true
          );
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.fillStyle = '#D49A6A';
          ctx.textAlign = 'center';
          ctx.fillText('╭─[ ∂ / ∫ ] 상아탑 협곡 통로 ─╮', 740, 398);
          anchorX = bossX;
          anchorY = 278;
        } else if (phase === 1 || phase === 2) {
          const heroX = 250;
          const deltaX = 520;
          const sigmaX = 720;
          drawHero(sim, timeSec, heroX);

          const deltaWave = phase === 1 ? Math.sin(timeSec * 14) * 3 : 0;
          const sigmaWave = phase === 2 ? Math.sin(timeSec * 14) * 3 : 0;
          drawAsciiLines(['(∂_∂)', ' /|\\!', ' / \\ '], deltaX, 344 + deltaWave, 19, '#E6C27A', 18, 'center', true);
          drawAsciiLines(['(∫_∫)', '!/|\\ ', ' / \\ '], sigmaX, 344 + sigmaWave, 19, '#D49A6A', 18, 'center', true);
          ctx.font = '700 12px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(212, 154, 106, 0.65)';
          ctx.textAlign = 'center';
          ctx.fillText('╔═══════════╗', deltaX, 360);
          ctx.fillText('╔═══════════╗', sigmaX, 360);

          ctx.font = '600 11px "Noto Sans KR", sans-serif';
          ctx.fillStyle = '#E6C27A';
          ctx.fillText('델타 (유율파)', deltaX, 282);
          ctx.fillStyle = '#D49A6A';
          ctx.fillText('시그마 (기호파)', sigmaX, 282);

          anchorX = beat.speakerAnchor === 'DELTA' ? deltaX : sigmaX;
          anchorY = 285;
        } else {
          const heroX = 330 + p * 170;
          drawHero(sim, timeSec, heroX);
          drawAsciiLines(
            ['  ╭─[∂/dt]─╮  ', '  ║ 상아탑 ║  ', '═╤══벼랑고지══╤═'],
            720,
            382,
            20,
            '#D49A6A',
            16,
            'center',
            true
          );
          ctx.font = '700 13px "JetBrains Mono", monospace';
          ctx.fillStyle = '#D49A6A';
          ctx.textAlign = 'center';
          ctx.fillText('→ 제3장 · 미적분 월드 (오만의 협곡)', 720, 418);
          anchorX = heroX;
          anchorY = 300;
        }
      } else if (seq.kind === 'CH3_EXILE') {
        // Chapter 3 Ending: Boss ∫ collapses & drops Convergence Seal, then Newton/Leibniz/Cauchy banish Hero!
        if (phase === 0) {
          drawHero(sim, timeSec, 320);
          const bossX = 670;
          const bossY = 366;
          const jitterX = (1 - p) * Math.sin(timeSec * 42) * 5;
          drawAsciiLines(
            ['  ╭─┤×├─╮ ', '  │ ÷ / │ ', '  ╰─┤*├─╯ '],
            bossX + jitterX,
            bossY,
            22,
            '#D49A6A',
            20,
            'center',
            true
          );
          // Convergence Seal floating toward Hero!
          const sealX = bossX + (365 - bossX) * Math.min(1, p * 1.25);
          const sealY = 315 - Math.sin(Math.min(1, p * 1.25) * Math.PI) * 55;
          ctx.font = '700 15px "JetBrains Mono", monospace';
          ctx.fillStyle = '#FFE39C';
          ctx.textAlign = 'center';
          ctx.fillText('『∫=const』', sealX, sealY);
          anchorX = bossX;
          anchorY = 278;
        } else {
          // Arrogant scholars crowd left/right pointing Hero out toward Ch.4 upward stairs
          const pushShift = phase === 3 ? p * 70 : 0;
          const heroX = 240 - pushShift * 0.4;
          const deltaX = 480 - (phase === 1 ? Math.sin(p * Math.PI) * 14 : 0);
          const sigmaX = 610 - (phase === 2 ? Math.sin(p * Math.PI) * 14 : 0);
          const scholarX = 740 - (phase === 3 ? Math.sin(p * Math.PI) * 12 : 0);

          drawHero(sim, timeSec, heroX);
          ctx.font = '700 12px "JetBrains Mono", monospace';
          ctx.fillStyle = '#D49A6A';
          ctx.textAlign = 'center';
          ctx.fillText('『∫=c』', heroX, 310);

          drawAsciiLines(['(∂_∂)', ' /|\\!', ' / \\ '], deltaX, 384, 19, '#E6C27A', 18, 'center', true);
          drawAsciiLines(['(∫_∫)', '!/|\\ ', ' / \\ '], sigmaX, 384, 19, '#D49A6A', 18, 'center', true);
          drawAsciiLines(['(Δ_Δ)', ' \\|/!', ' / \\ '], scholarX, 384, 19, '#FF9C94', 18, 'center', true);

          ctx.font = '600 11px "Noto Sans KR", sans-serif';
          ctx.fillStyle = '#E6C27A';
          ctx.fillText('델타 (유율파)', deltaX, 322);
          ctx.fillStyle = '#D49A6A';
          ctx.fillText('시그마 (기호파)', sigmaX, 322);
          ctx.fillStyle = '#FF9C94';
          ctx.fillText('코시 (비평가)', scholarX, 322);

          if (phase === 3) {
            ctx.font = '700 13px "JetBrains Mono", monospace';
            ctx.fillStyle = '#9EB3C2';
            ctx.fillText('← 제4장 · 고차원의 성채로 추방!', 205, 425);
          }

          if (beat.speakerAnchor === 'DELTA') anchorX = deltaX;
          else if (beat.speakerAnchor === 'SIGMA') anchorX = sigmaX;
          else anchorX = (deltaX + scholarX) / 2;
          anchorY = 305;
        }
      } else if (seq.kind === 'CH4_INFINITY_EYE') {
        // Chapter 4 Ending: Lord λ shatters into 4D rift, Hero acquires Eye of Infinity!
        if (phase === 0) {
          drawHero(sim, timeSec, 330);
          const bossX = 670;
          const bossY = 365;
          const jitter = (1 - p) * Math.sin(timeSec * 38) * 6;
          drawAsciiLines(
            ['┌─[×]─┐', '│ λ/0 │', '└─[w]─┘'],
            bossX + jitter,
            bossY,
            22,
            '#9EB3C2',
            20,
            'center',
            true
          );
          anchorX = bossX;
          anchorY = 278;
        } else if (phase === 1) {
          drawHero(sim, timeSec, 340);
          // 4D Infinity Eye descending with glowing rays
          const eyeY = 225 + Math.sin(timeSec * 3) * 6;
          const eyeX = 520;
          drawAsciiLines(
            ['  ╲   │   ╱  ', ' ── ( ∞ ) ── ', '  ╱   │   ╲  '],
            eyeX,
            eyeY,
            22,
            '#FFE39C',
            20,
            'center',
            true
          );
          anchorX = eyeX;
          anchorY = eyeY - 58;
        } else {
          const heroX = 480;
          drawHero(sim, timeSec, heroX);
          ctx.font = '700 16px "JetBrains Mono", monospace';
          ctx.fillStyle = '#FFE39C';
          ctx.textAlign = 'center';
          ctx.fillText('✦ ( ∞ ) ✦', heroX, 312 + Math.sin(timeSec * 3) * 4);
          anchorX = heroX;
          anchorY = 290;
        }
      } else if (seq.kind === 'VICTORY') {
        const heroX = 340;
        const dotX = 470;
        drawHero(sim, timeSec, heroX);
        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.fillStyle = '#F2D08A';
        ctx.textAlign = 'center';
        ctx.fillText('✦ (★) ✦', heroX, 290 + Math.sin(timeSec * 3) * 6);

        const dotSprite =
          phase === 0
            ? ['  ·  ', ' (·) ', ' _/_ ']
            : [' *1* ', ' /|\\ ', ' / \\ '];
        drawAsciiLines(dotSprite, dotX, 386, 20, '#FFE39C', 19, 'center', true);
        drawAsciiLines(['(^.+)', ' \\|/ ', ' / \\ '], 575, 382, 19, '#F2D08A', 18, 'center', true);
        drawAsciiLines(['(-.-)', ' /|\\ ', ' / \\ '], 665, 376, 19, '#8FB8C9', 18, 'center', true);

        if (beat.speakerAnchor === 'DOT') {
          anchorX = dotX + 35;
          anchorY = 312;
        } else {
          anchorX = heroX;
          anchorY = 278;
        }
      } else if (seq.kind === 'RAFT_TRAVEL') {
        const fromIdx = seq.fromStageIndex ?? 0;
        const toIdx = seq.toStageIndex ?? seq.stageIndex;
        const fromV = WORLD_VILLAGES[fromIdx] || WORLD_VILLAGES[0];
        const toV = WORLD_VILLAGES[toIdx] || WORLD_VILLAGES[0];

        const totalDur = Math.max(
          0.1,
          seq.beats.reduce((acc, b) => acc + b.duration, 0)
        );
        const travelP = Math.min(1, seq.totalTimer / totalDur);

        // Deep river/sea water fill
        const waterTop = 368;
        const waterGrad = ctx.createLinearGradient(0, waterTop, 0, VIRTUAL_H);
        waterGrad.addColorStop(0, '#0E1C28');
        waterGrad.addColorStop(0.55, '#09131C');
        waterGrad.addColorStop(1, '#060B11');
        ctx.fillStyle = waterGrad;
        ctx.fillRect(0, waterTop, VIRTUAL_W, VIRTUAL_H - waterTop);

        // Shoreline surface shimmer
        ctx.strokeStyle = 'rgba(143, 184, 201, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, waterTop);
        ctx.lineTo(VIRTUAL_W, waterTop);
        ctx.stroke();

        // Departing Pier (recedes left during first half)
        const departX = 110 - travelP * 540;
        if (departX > -180) {
          drawAsciiLines(
            [
              ` [${fromV.symbol}] 등불`,
              ' ╤═══╤═══╤ ',
              ' │   │   │ ',
            ],
            departX,
            waterTop + 18,
            17,
            fromV.accentColor,
            13,
            'center',
            true
          );
          ctx.font = '600 11px "Noto Sans KR", sans-serif';
          ctx.fillStyle = fromV.accentColor;
          ctx.textAlign = 'center';
          ctx.fillText(fromV.name, departX, waterTop - 42);
        }

        // Destination Pier (glides in from right during second half)
        const arriveX = VIRTUAL_W + 210 - travelP * 320;
        if (arriveX < VIRTUAL_W + 180) {
          drawAsciiLines(
            [
              `  ★ [${toV.symbol}] ★ `,
              ' ╤═══╤═══╤ ',
              ' │   │   │ ',
            ],
            arriveX,
            waterTop + 18,
            17,
            toV.accentColor,
            13,
            'center',
            true
          );
          ctx.font = '700 12px "Noto Sans KR", sans-serif';
          ctx.fillStyle = toV.accentColor;
          ctx.textAlign = 'center';
          ctx.fillText(toV.name, arriveX, waterTop - 42);
        }

        // Scrolling ASCII River Waves
        ctx.font = '600 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        for (let row = 0; row < 5; row++) {
          const wy = waterTop + 20 + row * 28;
          const speed = 135 + row * 28;
          const shift = (timeSec * speed) % 160;
          ctx.fillStyle =
            row === 0
              ? 'rgba(143, 184, 201, 0.55)'
              : `rgba(111, 168, 201, ${(0.34 - row * 0.05).toFixed(2)})`;
          for (let wx = -160; wx < VIRTUAL_W + 160; wx += 160) {
            const waveStr =
              row % 2 === 0 ? '≈ ~ ∼ ≈ ~ ∼ ≈' : '~ ≈ ~ ≋ ~ ≈ ~';
            ctx.fillText(waveStr, wx - shift, wy);
          }
        }

        // Raft X moves smoothly left-to-center-right, bobbing on the water
        const raftX = 230 + travelP * 510;
        const bobY = Math.sin(timeSec * 4.4) * 4.5;
        const raftBaseY = waterTop + 14 + bobY;
        const oarFrame = Math.floor(timeSec * 5.2) % 2;

        // Trailing wake ripples behind raft
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(170, 212, 232, 0.65)';
        ctx.fillText(
          oarFrame === 0 ? '≈ ~ ∼ ~ ≈' : '~ ≈ ~ ∼ ~',
          raftX - 78,
          raftBaseY - 2
        );

        // Sail & Mast behind Hero on the Raft
        drawAsciiLines(
          [
            `   ╭──[${toV.symbol}]──╮  `,
            '   │   ⛵   │  ',
            '   ╰───┬────╯  ',
          ],
          raftX + 26,
          raftBaseY - 62,
          17,
          toV.accentColor,
          13,
          'center',
          true
        );

        // Hero standing on the raft deck facing right!
        const savedHeroX = sim.hero.x;
        const savedHeroY = sim.hero.y;
        const savedFacing = sim.hero.facing;
        const savedMoving = sim.hero.isMoving;
        sim.hero.facing = 1;
        sim.hero.isMoving = false;
        sim.hero.y = raftBaseY - 26;
        drawHero(sim, timeSec, raftX - 8);
        sim.hero.x = savedHeroX;
        sim.hero.y = savedHeroY;
        sim.hero.facing = savedFacing;
        sim.hero.isMoving = savedMoving;

        // Animated Paddle / Oar & Wooden Log Raft Hull
        const oarLine =
          oarFrame === 0
            ? ' ╔═══════════╗ ╱ '
            : ' ╔═══════════╗╱  ';
        drawAsciiLines(
          [
            oarLine,
            ' ╠═══╬═══╬═══╣   ',
            ' ╚═○═○═○═○═○═╝   ',
          ],
          raftX,
          raftBaseY + 12,
          15,
          '#C8A96E',
          14,
          'center',
          true
        );

        // Route banner at top
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFE39C';
        ctx.fillText(
          `⛵ 땟목 항해 중 · ${fromV.name} (${fromV.symbol})  ───►  ${toV.name} (${toV.symbol})`,
          VIRTUAL_W / 2,
          78
        );

        anchorX = raftX;
        anchorY = raftBaseY - 118;
      } else if (seq.kind === 'GRAPH_VICTORY') {
        drawHero(sim, timeSec, 280);
        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.fillStyle = '#FFE39C';
        ctx.textAlign = 'center';
        const maxDots = Math.floor(p * 18) + 2;
        for (let i = 0; i < maxDots; i++) {
          const px = 220 + i * 32;
          const norm = (i - 9) / 9;
          const py = 210 + norm * norm * 85 - 50;
          ctx.fillText(i === maxDots - 1 ? '★' : '*', px, py);
        }
        drawAsciiLines(ENEMY_SPRITES.BOSS_GRAPH.idle[0], 730, 368, 22, '#6FD1B8', 21, 'center', true);
        anchorX = 730;
        anchorY = 278;
      }

      // Draw Option B Overhead ASCII Speech Bubble!
      const revealTime = Math.min(1.5, Math.max(0.45, beat.text.length * 0.022));
      const revealProgress = Math.min(1, seq.beatTimer / revealTime);
      drawAsciiSpeechBubble(
        anchorX,
        anchorY,
        beat.speaker,
        beat.speakerFace,
        beat.text,
        beat.accentColor,
        revealProgress,
        timeSec,
        `${seq.beatIndex + 1}/${seq.beats.length}`
      );

      // Subtle bottom-right ASCII cutscene prompt + Hold-Space Skip Gauge
      ctx.save();
      const holdRatio = Math.max(0, Math.min(1, (seq.skipHoldTimer ?? 0) / 0.65));
      if (seq.kind === 'RAFT_TRAVEL' || holdRatio > 0.02) {
        const barLen = 12;
        const filled = Math.round(holdRatio * barLen);
        const barStr = '█'.repeat(filled) + '░'.repeat(barLen - filled);
        const boxW = 340;
        const boxH = 30;
        const bx = VIRTUAL_W - boxW - 20;
        const by = VIRTUAL_H - boxH - 14;

        ctx.fillStyle = 'rgba(11, 13, 16, 0.9)';
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.strokeStyle = holdRatio > 0.05 ? '#FFE39C' : 'rgba(200, 169, 110, 0.55)';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(bx, by, boxW, boxH);

        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = holdRatio > 0.05 ? '#FFE39C' : '#C8A96E';
        ctx.fillText(
          `[Space 꾹: 스킵] [${barStr}] ${Math.round(holdRatio * 100)}%`,
          bx + boxW / 2,
          by + boxH / 2
        );
      } else {
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(200, 169, 110, 0.78)';
        ctx.fillText(
          '[Space / 클릭: 다음] · [Space 꾹 / Esc: 건너뛰기]',
          VIRTUAL_W - 22,
          VIRTUAL_H - 16
        );
      }
      ctx.restore();
    };

    const drawVillageScene = (sim: SimulationRefState, timeSec: number) => {
      const village = WORLD_VILLAGES[sim.villageStageIndex] || WORLD_VILLAGES[0];
      const camX = sim.villageCameraX;
      const npcs = village.npcs;
      const structures = village.structures || [];

      // Subtle village title at top of sky
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillStyle = village.accentColor;
      ctx.textAlign = 'center';
      ctx.fillText(
        `~ ${village.name} ${village.symbol} · ${Math.round((sim.hero.x / village.worldWidth) * 100)}% 탐험 ~`,
        VIRTUAL_W / 2,
        HORIZON_Y - 76
      );

      // Ch.4 Higher-Dimension Madness ambient hallucination glyphs
      if (sim.villageStageIndex === 3) {
        const glyphs = ['[w축]', 'Aᵀ≠A', 'λ?', '@_@', '4D↑'];
        ctx.save();
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        for (let g = 0; g < 10; g++) {
          const gx = ((g * 213 - camX * 0.45 + Math.sin(timeSec * 1.4 + g) * 26) % (VIRTUAL_W + 80) + (VIRTUAL_W + 80)) % (VIRTUAL_W + 80) - 40;
          const gy = 135 + ((g * 37) % 120) + Math.cos(timeSec * 1.8 + g) * 8;
          const alpha = 0.14 + 0.1 * Math.sin(timeSec * 3 + g);
          ctx.fillStyle = `rgba(158, 179, 194, ${alpha.toFixed(2)})`;
          ctx.fillText(glyphs[g % glyphs.length], gx, gy);
        }
        ctx.restore();
      }

      // Compute single nearest interactable (NPC or Structure) so prompts never overlap
      let bestDist = 90;
      let nearestNpcId: string | null = null;
      let nearestStructId: string | null = null;

      for (const npc of npcs) {
        const d = Math.hypot(sim.hero.x - npc.x, sim.hero.y - npc.y);
        if (d < bestDist) {
          bestDist = d;
          nearestNpcId = npc.id;
          nearestStructId = null;
        }
      }
      for (const st of structures) {
        const d = Math.hypot(sim.hero.x - st.x, sim.hero.y - st.y);
        if (d < bestDist) {
          bestDist = d;
          nearestStructId = st.id;
          nearestNpcId = null;
        }
      }

      // Draw Detailed Structures in world space
      for (let i = 0; i < structures.length; i++) {
        const st: VillageStructure = structures[i];
        const sx = st.x - camX;
        if (sx < -240 || sx > VIRTUAL_W + 240) continue;

        const frames = st.artFrames.length > 0 ? st.artFrames : [['[?]']];
        const fIdx = Math.floor(timeSec * 3.0 + i * 0.7) % frames.length;
        const lines = frames[fIdx];
        const wobbleX =
          st.actionKind === 'DUMMY' && sim.dummyHitTimer > 0
            ? Math.sin(timeSec * 45) * 6
            : 0;

        const isNearStruct = nearestStructId === st.id;
        drawAsciiLines(
          lines,
          sx + wobbleX,
          st.y,
          17,
          isNearStruct ? '#FFE39C' : st.color,
          15,
          'center',
          true
        );

        const topY = st.y - lines.length * 17;
        ctx.font = '500 11px "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isNearStruct ? '#F2D08A' : 'rgba(214, 208, 196, 0.72)';
        ctx.fillText(st.name, sx, topY - 4);

        if (isNearStruct) {
          const prompt = `[Space / 클릭] ${st.promptLabel}`;
          ctx.font = '700 11px "JetBrains Mono", monospace';
          const pw = ctx.measureText(prompt).width + 16;
          const boxY = topY - 40;
          ctx.fillStyle = 'rgba(14, 17, 20, 0.92)';
          ctx.fillRect(sx - pw / 2, boxY, pw, 22);
          ctx.strokeStyle = '#C8A96E';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(sx - pw / 2, boxY, pw, 22);
          ctx.fillStyle = '#FFE39C';
          ctx.textBaseline = 'middle';
          ctx.fillText(prompt, sx, boxY + 11);
          ctx.textBaseline = 'bottom';
        }
      }

      // World border right-end hint arrow
      if (sim.hero.x > village.worldWidth - 420) {
        const pulse = 0.6 + 0.4 * Math.sin(timeSec * 5);
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillStyle = `rgba(242, 208, 138, ${pulse.toFixed(2)})`;
        ctx.fillText('오른쪽 끝 도달 시 → 세계 선택 지도', VIRTUAL_W - 24, 305);
      }

      // Depth-sort Hero + NPCs
      type VActor = { y: number; kind: 'HERO' | 'NPC'; npcIdx?: number };
      const list: VActor[] = [{ y: sim.hero.y, kind: 'HERO' }];
      npcs.forEach((_, idx) => list.push({ y: npcs[idx].y, kind: 'NPC', npcIdx: idx }));
      list.sort((a, b) => a.y - b.y);

      for (const item of list) {
        if (item.kind === 'HERO') {
          drawHero(sim, timeSec, sim.hero.x - camX);
        } else if (item.npcIdx !== undefined) {
          const npc: VillageNpc = npcs[item.npcIdx];
          const nx = npc.x - camX;
          if (nx < -180 || nx > VIRTUAL_W + 180) continue;

          const near = nearestNpcId === npc.id;
          const frames =
            npc.animFrames && npc.animFrames.length > 0 ? npc.animFrames : [npc.faceLines];
          const npcFrameIdx = Math.floor(timeSec * 3.4 + item.npcIdx * 1.3) % frames.length;
          const lines =
            npc.id === 'DOT' && sim.clearedChapters >= 5
              ? npcFrameIdx % 2 === 0
                ? ['  (1) ', '  /|\\ ', '  / \\ ']
                : [' * 1 *', '  \\|/ ', '  / \\ ']
              : frames[npcFrameIdx];

          const npcColor =
            npc.kind === 'EXTRA'
              ? near
                ? '#F2D08A'
                : '#C7C1B5'
              : near
              ? '#F2D08A'
              : '#E6E1D6';

          ctx.font = '400 13px "JetBrains Mono", monospace';
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.textAlign = 'center';
          ctx.fillText('(___)', nx, npc.y + 5);

          drawAsciiLines(lines, nx, npc.y, 19, npcColor, 18, 'center', true);

          // Quest Status Marker (prioritize MAIN over SUB)
          let questBadge: { label: string; color: string } | null = null;
          if (npc.questIds && npc.questIds.length > 0) {
            const npcQDefs = npc.questIds
              .map((qid) => QUESTS.find((q) => q.id === qid))
              .filter((q): q is NonNullable<typeof q> => Boolean(q));

            const pickBadge = (
              list: typeof npcQDefs,
              isMain: boolean
            ): { label: string; color: string } | null => {
              for (const qDef of list) {
                const qEntry = sim.questState[qDef.id];
                if (qEntry && qEntry.status === 'ACTIVE' && qEntry.progress >= qDef.requiredCount) {
                  return isMain
                    ? { label: '[ ★ 메인 완료 ? ]', color: '#FFE39C' }
                    : { label: '[ 서브 완료 ? ]', color: '#7FB685' };
                }
              }
              for (const qDef of list) {
                const qEntry = sim.questState[qDef.id];
                if (!qEntry) {
                  return isMain
                    ? { label: '[ ★ 메인 ! ]', color: '#F2D08A' }
                    : { label: '[ 서브 ! ]', color: '#8FB8C9' };
                }
              }
              for (const qDef of list) {
                const qEntry = sim.questState[qDef.id];
                if (qEntry && qEntry.status === 'ACTIVE') {
                  return isMain
                    ? { label: '[ ★ 메인 … ]', color: '#E09F5A' }
                    : { label: '[ 서브 … ]', color: '#8FB8C9' };
                }
              }
              return null;
            };

            const mainList = npcQDefs.filter((q) => q.category === 'MAIN');
            const subList = npcQDefs.filter((q) => q.category === 'SUB');
            questBadge = pickBadge(mainList, true) || pickBadge(subList, false);
          }

          const topY = npc.y - lines.length * 19;
          if (questBadge) {
            const bob = Math.sin(timeSec * 5) * 2.5;
            ctx.font = '700 12px "JetBrains Mono", monospace';
            ctx.fillStyle = questBadge.color;
            ctx.textAlign = 'center';
            ctx.fillText(questBadge.label, nx, topY - 24 + bob);
          }

          ctx.font = '600 12px "Noto Sans KR", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = near ? '#F2D08A' : '#C7C1B5';
          ctx.fillText(npc.name, nx, topY - 6);

          if (near) {
            const prompt = `[Space / 클릭] ${npc.roleLabel}`;
            ctx.font = '700 11px "JetBrains Mono", monospace';
            const pw = ctx.measureText(prompt).width + 16;
            const boxY = topY - (questBadge ? 56 : 38);
            ctx.fillStyle = 'rgba(14, 17, 20, 0.92)';
            ctx.fillRect(nx - pw / 2, boxY, pw, 22);
            ctx.strokeStyle = '#C8A96E';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(nx - pw / 2, boxY, pw, 22);
            ctx.fillStyle = '#FFE39C';
            ctx.textBaseline = 'middle';
            ctx.fillText(prompt, nx, boxY + 11);
            ctx.textBaseline = 'bottom';
          }
        }
      }

      for (const ft of sim.floatingTexts) {
        const fx = ft.x - camX;
        const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.textAlign = 'center';
        ctx.font = ft.isCrit
          ? '700 19px "JetBrains Mono", monospace'
          : '600 15px "JetBrains Mono", monospace';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, fx, ft.y);
        ctx.restore();
      }

      // Overhead ASCII Speech Bubble in Village (Lore structures & EXTRA residents)
      if (sim.villageBubble) {
        const vb = sim.villageBubble;
        const revealTime = Math.min(1.2, Math.max(0.4, vb.text.length * 0.02));
        const revealProgress = Math.min(1, vb.timer / revealTime);
        drawAsciiSpeechBubble(
          vb.worldX - camX,
          vb.worldY - 72,
          vb.speaker,
          vb.speakerFace,
          vb.text,
          vb.accentColor,
          revealProgress,
          timeSec,
          '[Space/클릭: 닫기]'
        );
      }
    };

    const drawEnemy = (enemy: Enemy, sim: SimulationRefState, timeSec: number) => {
      const spriteSet = ENEMY_SPRITES[enemy.kind];
      const idleFrame = Math.floor(timeSec * 3.2) % spriteSet.idle.length;
      const isWindingUp = enemy.windupTimer > 0;
      const lines = isWindingUp ? spriteSet.windup : spriteSet.idle[idleFrame];

      if (isWindingUp && !enemy.isRangedEnemy) {
        const p = 1 - enemy.windupTimer / enemy.windupDuration;
        ctx.save();
        ctx.strokeStyle = 'rgba(217, 83, 79, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(enemy.telegraphX, enemy.telegraphY - 4, enemy.telegraphRadius, enemy.telegraphRadius * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgba(217, 83, 79, ${(0.12 + p * 0.22).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(
          enemy.telegraphX,
          enemy.telegraphY - 4,
          enemy.telegraphRadius * p,
          enemy.telegraphRadius * 0.42 * p,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }

      ctx.font = '400 14px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.textAlign = 'center';
      ctx.fillText(enemy.isBoss ? '(_____)' : '(___)', enemy.x, enemy.y + 6);

      const ex = enemy.x + enemy.hurtOffsetX;
      const fontSize = enemy.isBoss ? 21 : 18;
      const lineH = enemy.isBoss ? 22 : 19;

      const heroRes = sim.hero.weapon.resonance;
      const isWeakMatched =
        heroRes !== null && Math.abs(heroRes - enemy.target) <= approxRef.current;

      const eColor =
        enemy.hitFlashTimer > 0
          ? '#FFFFFF'
          : enemy.stunTimer > 0
          ? '#8FB8C9'
          : isWindingUp
          ? '#E56B6F'
          : enemy.isBoss
          ? '#E6C27A'
          : '#D8D2C5';

      drawAsciiLines(lines, ex, enemy.y, lineH, eColor, fontSize, 'center', true);

      const spriteTopY = enemy.y - lines.length * lineH;
      const hudY = spriteTopY - 12;

      const targetLabel = isWeakMatched ? `★ 목표: ${enemy.target} ★` : `목표: ${enemy.target}`;
      ctx.font = '700 14px "JetBrains Mono", monospace';
      const tw = ctx.measureText(targetLabel).width + 16;
      ctx.fillStyle = isWeakMatched ? 'rgba(42, 34, 18, 0.95)' : 'rgba(14, 17, 20, 0.88)';
      ctx.fillRect(ex - tw / 2, hudY - 48, tw, 24);
      ctx.strokeStyle = isWeakMatched ? '#F2D08A' : isWindingUp ? '#D9534F' : '#6A6254';
      ctx.lineWidth = isWeakMatched ? 1.8 : 1.2;
      ctx.strokeRect(ex - tw / 2, hudY - 48, tw, 24);

      ctx.fillStyle = isWeakMatched ? '#FFE39C' : '#E6C27A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(targetLabel, ex, hudY - 36);

      ctx.font = '600 12px "Noto Sans KR", sans-serif';
      ctx.fillStyle = enemy.isBoss ? '#E6C27A' : '#C7C1B5';
      ctx.fillText(enemy.name, ex, hudY - 14);

      const barW = enemy.isBoss ? 132 : 96;
      const barH = 6;
      const hpRatio = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(ex - barW / 2, hudY - 4, barW, barH);
      ctx.fillStyle = isWindingUp ? '#D9534F' : '#C86D67';
      ctx.fillRect(ex - barW / 2, hudY - 4, barW * hpRatio, barH);

      if (enemy.armor > 0 && enemy.maxArmor > 0) {
        const armorRatio = Math.min(1, enemy.armor / enemy.maxArmor);
        ctx.fillStyle = '#8FB8C9';
        ctx.fillRect(ex - barW / 2, hudY - 8, barW * armorRatio, 3);
      }

      if (enemy.stunTimer > 0) {
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#8FB8C9';
        ctx.fillText('~ 기절 ~', ex, hudY - 58);
      } else if (isWindingUp) {
        ctx.font = '700 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#FF7B72';
        ctx.fillText('! 회피 !', ex, hudY - 58);
      }
    };

    const drawCombatScene = (sim: SimulationRefState, timeSec: number) => {
      const camX = sim.battleCameraX;

      ctx.save();
      ctx.translate(-camX, 0);

      // Battlefield Boundaries (2000px Arena)
      ctx.font = '600 12px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(200, 169, 110, 0.36)';
      ctx.textAlign = 'center';
      ctx.fillText('║ 전장 좌측 끝 ║', 55, 294);
      ctx.fillText('║ 전장 우측 끝 ║', 1945, 294);

      // Telegraphed Boss Hazard Zones
      for (const hz of sim.hazardZones) {
        const p = Math.min(1, Math.max(0, 1 - hz.delay / Math.max(0.05, hz.maxDelay)));
        ctx.save();
        if (hz.shape === 'CIRCLE') {
          ctx.strokeStyle = hz.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(hz.x, hz.y - 4, hz.radius, hz.radius * 0.44, 0, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = `rgba(217, 83, 79, ${(0.12 + p * 0.28).toFixed(2)})`;
          ctx.beginPath();
          ctx.ellipse(hz.x, hz.y - 4, hz.radius * p, hz.radius * 0.44 * p, 0, 0, Math.PI * 2);
          ctx.fill();

          if (hz.label) {
            ctx.font = '700 12px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FF9C94';
            ctx.fillText(hz.label, hz.x, hz.y - hz.radius * 0.46 - 8);
          }
        } else if (hz.shape === 'BEAM_H') {
          const hw = hz.halfW ?? 420;
          const hh = hz.halfH ?? 30;
          ctx.fillStyle = `rgba(217, 83, 79, ${(0.12 + p * 0.26).toFixed(2)})`;
          ctx.fillRect(hz.x - hw, hz.y - hh, hw * 2, hh * 2);
          ctx.fillStyle = `rgba(255, 130, 120, ${(0.25 + p * 0.45).toFixed(2)})`;
          ctx.fillRect(hz.x - hw, hz.y - hh * p, hw * 2, hh * 2 * p);
          ctx.strokeStyle = hz.color;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(hz.x - hw, hz.y - hh, hw * 2, hh * 2);
          if (hz.label) {
            ctx.font = '700 12px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFE39C';
            ctx.fillText(hz.label, hz.x, hz.y - hh - 8);
          }
        } else if (hz.shape === 'BEAM_V') {
          const hw = hz.halfW ?? 38;
          const hh = hz.halfH ?? 110;
          ctx.fillStyle = `rgba(217, 83, 79, ${(0.12 + p * 0.26).toFixed(2)})`;
          ctx.fillRect(hz.x - hw, hz.y - hh, hw * 2, hh * 2);
          ctx.fillStyle = `rgba(255, 130, 120, ${(0.25 + p * 0.45).toFixed(2)})`;
          ctx.fillRect(hz.x - hw * p, hz.y - hh, hw * 2 * p, hh * 2);
          ctx.strokeStyle = hz.color;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(hz.x - hw, hz.y - hh, hw * 2, hh * 2);
          if (hz.label) {
            ctx.font = '700 12px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFE39C';
            ctx.fillText(hz.label, hz.x, hz.y - hh - 8);
          }
        }
        ctx.restore();
      }

      for (const z of sim.zones) {
        const alpha = Math.min(0.65, (z.life / z.maxLife) * 0.7);
        ctx.save();
        ctx.strokeStyle = `rgba(212, 154, 106, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(z.x, z.y - 4, z.radius, z.radius * 0.44, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = `rgba(212, 154, 106, ${(alpha * 0.18).toFixed(2)})`;
        ctx.fill();

        ctx.font = '700 15px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(242, 208, 138, ${alpha.toFixed(2)})`;
        ctx.fillText('~ ∫ ~ ∫ ~', z.x, z.y - 4);
        ctx.restore();
      }

      for (const pk of sim.pickups) {
        const bob = Math.sin(timeSec * 5) * 3;
        ctx.font = '700 16px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = pk.kind === 'HEAL' ? '#7FB685' : '#F2D08A';
        ctx.fillText(pk.kind === 'HEAL' ? `[+${pk.value}]` : `[◆${pk.value}]`, pk.x, pk.y - 6 + bob);
      }

      type Actor =
        | { y: number; kind: 'HERO' }
        | { y: number; kind: 'ENEMY'; enemy: Enemy }
        | { y: number; kind: 'PROP'; prop: (typeof sim.combatStructures)[number] };
      const actors: Actor[] = [{ y: sim.hero.y, kind: 'HERO' }];
      for (const e of sim.enemies) {
        actors.push({ y: e.y, kind: 'ENEMY', enemy: e });
      }
      for (const st of sim.combatStructures) {
        actors.push({ y: st.y, kind: 'PROP', prop: st });
      }
      actors.sort((a, b) => a.y - b.y);

      for (const actor of actors) {
        if (actor.kind === 'HERO') {
          drawHero(sim, timeSec);
        } else if (actor.kind === 'ENEMY') {
          drawEnemy(actor.enemy, sim, timeSec);
        } else {
          const st = actor.prop;
          const broken = st.hp <= 0;
          const wobbleX =
            st.shakeTimer > 0 ? Math.sin(timeSec * 55) * 4.5 * (st.shakeTimer / 0.18) : 0;

          if (broken) {
            drawAsciiLines(
              st.stumpLines,
              st.x,
              st.y,
              15,
              'rgba(150, 144, 134, 0.38)',
              13,
              'center',
              false
            );
          } else {
            ctx.font = '400 12px "JetBrains Mono", monospace';
            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            ctx.textAlign = 'center';
            ctx.fillText('(____)', st.x, st.y + 4);

            const drawColor = st.hitFlashTimer > 0 ? '#FFFFFF' : st.color;
            drawAsciiLines(st.artLines, st.x + wobbleX, st.y, 16, drawColor, 15, 'center', true);

            if (st.hp < st.maxHp) {
              const topY = st.y - st.artLines.length * 16;
              const ratio = Math.max(0, st.hp / st.maxHp);
              ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
              ctx.fillRect(st.x - 24, topY - 10, 48, 4);
              ctx.fillStyle = st.kind === 'TREE' ? '#7FB685' : '#C8A96E';
              ctx.fillRect(st.x - 24, topY - 10, 48 * ratio, 4);
            }
          }
        }
      }

      for (const proj of sim.projectiles) {
        ctx.font = '700 17px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = proj.color;
        ctx.fillText(proj.char, proj.x, proj.y - 20);
      }

      for (const fx of sim.slashEffects) {
        const p = Math.min(0.99, Math.max(0, 1 - fx.timer / fx.duration));
        const frameIdx = Math.floor(p * 4);
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, 1 - p * 0.85);
        ctx.font = '700 20px "JetBrains Mono", monospace';
        ctx.fillStyle = fx.color;
        ctx.textAlign = 'center';
        if (fx.type === 'CRIT_SLASH') {
          const critFrames = [
            '───────►',
            '═══╬═══► *CRIT*',
            '\\ \\ │ / / *✦*',
            '*  ·  *  ·  *',
          ];
          ctx.fillText(critFrames[frameIdx], fx.x, fx.y - 26 - p * 12);
        } else if (fx.type === 'SLASH') {
          const rFrames = ['  /  ', '  ) ) ', ' ) ) )', '  ─ ─ '];
          const lFrames = ['  \\  ', ' ( (  ', '( ( ( ', ' ─ ─  '];
          const seq = fx.facing === 1 ? rFrames : lFrames;
          ctx.fillText(seq[frameIdx], fx.x + fx.facing * (18 + p * 14), fx.y - 20);
        } else if (fx.type === 'SHOCKWAVE') {
          const swFrames = ['  (■)  ', ' (( ■ )) ', '((( ■ )))', '* · ■ · *'];
          ctx.fillText(swFrames[frameIdx], fx.x, fx.y - 20 - p * 14);
        } else if (fx.type === 'LIGHTNING') {
          const boltFrames = [
            ['   /⚡/  ', '   \\ \\   '],
            ['  ⚡!⚡  ', '   │ │   '],
            ['  *⚡*  ', '  / │ \\  '],
            ['  · ! ·  ', '         '],
          ];
          const b = boltFrames[frameIdx];
          ctx.fillText(b[0], fx.x, fx.y - 54);
          ctx.fillText(b[1], fx.x, fx.y - 30);
        } else if (fx.type === 'HEAL') {
          const hFrames = ['   +   ', '  + · + ', ' +  *  +', '  ·   · '];
          ctx.fillText(hFrames[frameIdx], fx.x, fx.y - 44 - p * 16);
        }
        ctx.restore();
      }

      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const pt of sim.particles) {
        if (!pt.active) continue;
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillText(pt.char, pt.x, pt.y);
      }
      ctx.globalAlpha = 1;

      for (const ft of sim.floatingTexts) {
        const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.textAlign = 'center';
        ctx.font = ft.isCrit
          ? '700 21px "JetBrains Mono", monospace'
          : '600 15px "JetBrains Mono", monospace';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        if (ft.subtext) {
          ctx.font = '500 12px "JetBrains Mono", monospace';
          ctx.fillStyle = '#E6E1D6';
          ctx.fillText(ft.subtext, ft.x, ft.y + 16);
        }
        ctx.restore();
      }

      ctx.restore();

      // Screen-Space 2,000px Battlefield Radar Bar
      const radarW = 280;
      const radarX = VIRTUAL_W / 2 - radarW / 2;
      const radarY = HORIZON_Y - 18;
      ctx.fillStyle = 'rgba(11, 13, 16, 0.78)';
      ctx.fillRect(radarX, radarY - 8, radarW, 16);
      ctx.strokeStyle = 'rgba(200, 169, 110, 0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(radarX, radarY - 8, radarW, 16);

      // Viewport window on radar
      const vpStart = (camX / 2000) * radarW;
      const vpW = (VIRTUAL_W / 2000) * radarW;
      ctx.strokeStyle = 'rgba(230, 225, 214, 0.45)';
      ctx.strokeRect(radarX + vpStart, radarY - 7, vpW, 14);

      for (const st of sim.combatStructures) {
        if (st.hp <= 0) continue;
        const sx = radarX + (st.x / 2000) * radarW;
        ctx.fillStyle = st.kind === 'TREE' ? 'rgba(127, 182, 133, 0.55)' : 'rgba(168, 159, 145, 0.55)';
        ctx.fillRect(sx - 1, radarY - 2, 2, 4);
      }
      for (const e of sim.enemies) {
        const ex = radarX + (e.x / 2000) * radarW;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = e.isBoss ? '#F2D08A' : '#E56B6F';
        ctx.fillText(e.isBoss ? 'Ω' : '×', ex, radarY);
      }
      const hxRadar = radarX + (sim.hero.x / 2000) * radarW;
      ctx.font = '700 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFE39C';
      ctx.fillText('?', hxRadar, radarY);
      ctx.textBaseline = 'bottom';
    };

    const renderFrame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      onTickRef.current(dt);

      const sim = simRef.current;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, viewW, viewH);

      const scale = Math.min(viewW / VIRTUAL_W, viewH / VIRTUAL_H);
      const offsetX = (viewW - VIRTUAL_W * scale) / 2;
      const offsetY = (viewH - VIRTUAL_H * scale) / 2;

      ctx.fillStyle = '#0B0D0F';
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      if (sim.gameState === 'PLAYING' && sim.shakeTimer > 0) {
        const sx = (Math.random() * 2 - 1) * sim.shakeIntensity;
        const sy = (Math.random() * 2 - 1) * sim.shakeIntensity;
        ctx.translate(sx, sy);
      }

      const timeSec = now / 1000;
      drawBiomeBackground(sim, timeSec);

      if (sim.gameState === 'TITLE_MENU') {
        drawTitleScene(sim);
      } else if (sim.gameState === 'CUTSCENE' && sim.storySequence) {
        drawStorySequenceScene(sim, timeSec);
      } else if (sim.gameState === 'VILLAGE') {
        drawVillageScene(sim, timeSec);
      } else {
        drawCombatScene(sim, timeSec);
      }

      ctx.restore();
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [simRef]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onCanvasAttackRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIRTUAL_W, rect.height / VIRTUAL_H);
    const offsetX = (rect.width - VIRTUAL_W * scale) / 2;
    const offsetY = (rect.height - VIRTUAL_H * scale) / 2;
    const vx = (e.clientX - rect.left - offsetX) / scale;
    const vy = (e.clientY - rect.top - offsetY) / scale;
    const camX =
      simRef.current.gameState === 'VILLAGE'
        ? simRef.current.villageCameraX
        : simRef.current.gameState === 'PLAYING'
        ? simRef.current.battleCameraX
        : 0;
    const wx = vx + camX;
    onCanvasAttackRef.current(wx, vy);
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      className="block h-full w-full cursor-crosshair select-none"
      aria-label="Stone & Sigma ASCII 월드"
    />
  );
};
