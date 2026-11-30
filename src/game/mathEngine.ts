import {
  CombatStructure,
  Enemy,
  EnemyKind,
  ForgedWeapon,
  NumberRune,
  Operator,
  RelicId,
  VillageUpgrades,
} from '../types/game';
import { DEFAULT_UPGRADES, OPERATOR_META, STAGES } from './stages';

let uidCounter = 1;
export function nextUid(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export interface EvalResult {
  valid: boolean;
  value: number | null;
  reason?: string;
  expressionText: string;
}

const FACTORIALS = [1, 1, 2, 6, 24, 120];

export function evaluateExpression(
  a: number | null,
  op: Operator | null,
  b: number | null
): EvalResult {
  if (op === null) {
    return {
      valid: false,
      value: a,
      expressionText: a !== null ? `${a}` : '?',
    };
  }

  if (op === 'sqrt') {
    if (a === null) return { valid: false, value: null, expressionText: '√(?)' };
    if (a < 0) return { valid: false, value: null, reason: '음수의 제곱근 불가', expressionText: `√(${a})` };
    const r = Math.round(Math.sqrt(a));
    if (r * r !== a) {
      return {
        valid: false,
        value: Number(Math.sqrt(a).toFixed(2)),
        reason: '완전제곱수만 가능',
        expressionText: `√${a}`,
      };
    }
    return { valid: true, value: r, expressionText: `√${a}` };
  }

  if (op === 'pow2') {
    if (a === null) return { valid: false, value: null, expressionText: '(?)²' };
    return { valid: true, value: a * a, expressionText: `${a}²` };
  }

  if (op === 'deriv') {
    if (a === null) return { valid: false, value: null, expressionText: '∂(?²)' };
    return { valid: true, value: 2 * a, expressionText: `∂(${a}²)` };
  }

  if (op === 'integ') {
    if (a === null) return { valid: false, value: null, expressionText: '∫₁^(?) k' };
    if (a < 1 || a > 12) {
      return {
        valid: false,
        value: null,
        reason: '1~12 사이 정수만 적분 가능',
        expressionText: `∫₁..${a}`,
      };
    }
    const sum = (a * (a + 1)) / 2;
    return { valid: true, value: sum, expressionText: `∫₁..${a}` };
  }

  if (op === 'fact') {
    if (a === null) return { valid: false, value: null, expressionText: '(?)!' };
    if (a < 0 || a > 5) {
      return {
        valid: false,
        value: null,
        reason: '0~5 사이 정수만 계승(!) 가능',
        expressionText: `${a}!`,
      };
    }
    return { valid: true, value: FACTORIALS[a], expressionText: `${a}!` };
  }

  if (a === null || b === null) {
    if (op === 'matrix') {
      return { valid: false, value: null, expressionText: `2(${a ?? '?'}) + ${b ?? '?'}` };
    }
    if (op === 'graph') {
      return { valid: false, value: null, expressionText: `${a ?? '?'}² − ${b ?? '?'}` };
    }
    const sym = op === '*' ? '×' : op === '/' ? '÷' : op === '-' ? '−' : '+';
    return { valid: false, value: null, expressionText: `${a ?? '?'} ${sym} ${b ?? '?'}` };
  }

  switch (op) {
    case '+':
      return { valid: true, value: a + b, expressionText: `${a} + ${b}` };
    case '-':
      return { valid: true, value: a - b, expressionText: `${a} − ${b}` };
    case '*':
      return { valid: true, value: a * b, expressionText: `${a} × ${b}` };
    case '/':
      if (b === 0) {
        return { valid: false, value: null, reason: '0으로 나눌 수 없음', expressionText: `${a} ÷ 0` };
      }
      if (a % b !== 0) {
        return {
          valid: false,
          value: Number((a / b).toFixed(2)),
          reason: '정수로 나누어 떨어져야 함',
          expressionText: `${a} ÷ ${b}`,
        };
      }
      return { valid: true, value: a / b, expressionText: `${a} ÷ ${b}` };
    case 'matrix':
      return { valid: true, value: 2 * a + b, expressionText: `2(${a})+${b}` };
    case 'graph':
      return { valid: true, value: a * a - b, expressionText: `${a}²−${b}` };
  }
}

export function createStarterWeapon(
  upgrades: VillageUpgrades = DEFAULT_UPGRADES,
  heroLevel = 1
): ForgedWeapon {
  const levelBonus = Math.max(0, heroLevel - 1) * 2;
  return {
    id: 'starter',
    name: '수습생 석검',
    op: 'BASIC',
    formulaText: '기본 무기',
    resonance: null,
    damage: 8 + upgrades.atkBonus + levelBonus,
    range: 105,
    cooldown: 0.34,
    durability: 99,
    maxDurability: 99,
    isRanged: false,
    projectileCount: 0,
    isParabolic: false,
    spawnsZone: false,
    allEnemyLightning: false,
    hitCount: 1,
    armorMult: 1,
    healOnHit: 0,
    shieldOnHit: 0,
    piercesArmor: false,
    stunsOnCrit: false,
  };
}

export function forgeWeaponFromEquation(params: {
  op: Operator;
  value: number;
  formulaText: string;
  forgeCount: number;
  relics: RelicId[];
  upgrades?: VillageUpgrades;
  heroLevel?: number;
}): ForgedWeapon {
  const {
    op,
    value,
    formulaText,
    forgeCount,
    relics,
    upgrades = DEFAULT_UPGRADES,
    heroLevel = 1,
  } = params;
  const meta = OPERATOR_META[op];
  const hasPi = relics.includes('PI_STONE');
  const hasSigma = relics.includes('SIGMA_STONE');
  const hasRoot = relics.includes('ROOT_STONE');

  const levelBonus = Math.max(0, heroLevel - 1) * 2;
  const magBonus = Math.min(20, Math.max(3, Math.round(Math.abs(value) * 0.28 + 6)));
  let damage = 10 + magBonus + upgrades.atkBonus + levelBonus;
  let range = 115;
  let cooldown = 0.32;
  let durability = 7 + upgrades.durabilityBonus;
  let isRanged = false;
  let projectileCount = 0;
  let isParabolic = false;
  let spawnsZone = false;
  let allEnemyLightning = false;
  let hitCount = 1;
  let armorMult = 1;
  let healOnHit = 0;
  let shieldOnHit = 0;
  let piercesArmor = false;
  let stunsOnCrit = false;

  switch (op) {
    case '+':
      damage = 11 + magBonus + upgrades.atkBonus + (hasSigma ? 4 : 0);
      range = 118;
      cooldown = 0.32;
      healOnHit = 3 + (hasSigma ? 2 : 0);
      break;
    case '-':
      damage = 10 + magBonus + upgrades.atkBonus;
      range = 128;
      cooldown = 0.34;
      shieldOnHit = 4;
      break;
    case '*':
      damage = Math.round((9 + magBonus + upgrades.atkBonus) * 0.72);
      range = 108;
      cooldown = 0.27;
      durability = 8 + upgrades.durabilityBonus;
      hitCount = 2;
      break;
    case '/':
      damage = 12 + magBonus + upgrades.atkBonus;
      range = 104;
      cooldown = 0.25;
      durability = 8 + upgrades.durabilityBonus;
      armorMult = 2.6;
      break;
    case 'pow2':
      damage = Math.round((13 + magBonus + upgrades.atkBonus) * 1.38);
      range = 152;
      cooldown = 0.44;
      durability = 6 + upgrades.durabilityBonus;
      stunsOnCrit = true;
      break;
    case 'sqrt':
      damage = 14 + magBonus + upgrades.atkBonus;
      range = 440;
      cooldown = 0.35;
      isRanged = true;
      projectileCount = 1;
      piercesArmor = true;
      stunsOnCrit = true || hasRoot;
      break;
    case 'deriv':
      damage = 15 + magBonus + upgrades.atkBonus;
      range = 135;
      cooldown = 0.2;
      durability = 9 + upgrades.durabilityBonus;
      piercesArmor = true;
      break;
    case 'integ':
      damage = 12 + magBonus + upgrades.atkBonus;
      range = 240;
      cooldown = 0.46;
      durability = 6 + upgrades.durabilityBonus;
      spawnsZone = true;
      break;
    case 'matrix':
      damage = Math.round((12 + magBonus + upgrades.atkBonus) * 0.78);
      range = 440;
      cooldown = 0.36;
      isRanged = true;
      projectileCount = 3;
      break;
    case 'fact':
      damage = Math.round((16 + magBonus + upgrades.atkBonus) * 1.45);
      range = 999;
      cooldown = 0.48;
      durability = 6 + upgrades.durabilityBonus;
      allEnemyLightning = true;
      piercesArmor = true;
      stunsOnCrit = true;
      break;
    case 'graph':
      damage = Math.round((15 + magBonus + upgrades.atkBonus) * 1.25);
      range = 480;
      cooldown = 0.32;
      isRanged = true;
      isParabolic = true;
      projectileCount = 2;
      piercesArmor = true;
      break;
  }

  damage += levelBonus;

  if (hasPi && (forgeCount + 1) % 3 === 0) {
    damage = Math.round(damage * 1.45);
  }

  return {
    id: nextUid('wpn'),
    name: `${meta.weaponName} [${value}]`,
    op,
    formulaText,
    resonance: value,
    damage,
    range,
    cooldown,
    durability,
    maxDurability: durability,
    isRanged,
    projectileCount,
    isParabolic,
    spawnsZone,
    allEnemyLightning,
    hitCount,
    armorMult,
    healOnHit,
    shieldOnHit,
    piercesArmor,
    stunsOnCrit,
  };
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateTargetAndHand(
  stageIndex: number,
  unlockedOps: Operator[],
  existingValues: number[] = []
): { target: number; hand: NumberRune[] } {
  const poolOps = unlockedOps.length > 0 ? unlockedOps : (['+', '-'] as Operator[]);
  const chosenOp =
    stageIndex >= 1 && Math.random() < 0.48
      ? poolOps[poolOps.length - 1 - randInt(0, Math.min(1, poolOps.length - 1))]
      : pickRandom(poolOps);

  const difficulty = stageIndex + 1;
  let a = 2;
  let b = 3;
  let target = 5;

  if (chosenOp === '+') {
    a = randInt(2, 6 + difficulty * 3);
    b = randInt(2, 6 + difficulty * 3);
    target = a + b;
  } else if (chosenOp === '-') {
    b = randInt(2, 5 + difficulty * 2);
    target = randInt(2, 7 + difficulty * 3);
    a = target + b;
  } else if (chosenOp === '*') {
    a = randInt(2, 5 + Math.min(4, difficulty));
    b = randInt(2, 5 + Math.min(4, difficulty));
    target = a * b;
  } else if (chosenOp === '/') {
    b = randInt(2, 5 + Math.min(3, difficulty));
    target = randInt(2, 6 + difficulty * 2);
    a = target * b;
  } else if (chosenOp === 'pow2') {
    a = randInt(2, 5 + Math.min(4, difficulty));
    target = a * a;
  } else if (chosenOp === 'sqrt') {
    const root = randInt(2, 6 + Math.min(3, difficulty));
    a = root * root;
    target = root;
  } else if (chosenOp === 'deriv') {
    a = randInt(2, 12);
    target = 2 * a;
  } else if (chosenOp === 'integ') {
    a = randInt(3, 8);
    target = (a * (a + 1)) / 2;
  } else if (chosenOp === 'matrix') {
    a = randInt(2, 9);
    b = randInt(2, 9);
    target = 2 * a + b;
  } else if (chosenOp === 'fact') {
    a = randInt(3, 5);
    target = FACTORIALS[a];
  } else if (chosenOp === 'graph') {
    a = randInt(3, 7);
    b = randInt(1, Math.min(9, a * a - 1));
    target = a * a - b;
  }

  const isUnary = OPERATOR_META[chosenOp].unary;
  const values: number[] = isUnary ? [a] : [a, b];

  while (values.length < 4) {
    if (existingValues.length > values.length && Math.random() < 0.3) {
      values.push(existingValues[values.length]);
    } else if (unlockedOps.includes('sqrt') && Math.random() < 0.25) {
      const sq = randInt(2, 7);
      values.push(sq * sq);
    } else if (unlockedOps.includes('fact') && Math.random() < 0.25) {
      values.push(randInt(3, 5));
    } else {
      values.push(randInt(2, 9 + difficulty * 2));
    }
  }

  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }

  return {
    target,
    hand: values.map((v) => ({ id: nextUid('rune'), value: v, isNew: true })),
  };
}

export function hasSolution(
  handValues: number[],
  target: number,
  unlockedOps: Operator[],
  approxTolerance = 0
): boolean {
  const isMatch = (v: number) => Math.abs(v - target) <= approxTolerance;

  for (let i = 0; i < handValues.length; i++) {
    const a = handValues[i];
    for (const op of unlockedOps) {
      if (OPERATOR_META[op].unary) {
        const res = evaluateExpression(a, op, null);
        if (res.valid && res.value !== null && isMatch(res.value)) return true;
      }
    }
    for (let j = 0; j < handValues.length; j++) {
      if (i === j) continue;
      const b = handValues[j];
      for (const op of unlockedOps) {
        if (OPERATOR_META[op].unary) continue;
        const res = evaluateExpression(a, op, b);
        if (res.valid && res.value !== null && isMatch(res.value)) return true;
      }
    }
  }
  return false;
}

export function generateGuaranteedHandForTarget(
  target: number,
  unlockedOps: Operator[],
  stageIndex: number
): NumberRune[] {
  const ops = unlockedOps.length > 0 ? unlockedOps : (['+'] as Operator[]);
  const values: number[] = [];

  if (ops.includes('graph') && target >= 4 && target <= 45 && Math.random() < 0.4) {
    const a = Math.ceil(Math.sqrt(target + 1));
    const b = a * a - target;
    if (b >= 1 && b <= 20) {
      values.push(a, b);
    }
  }

  if (values.length === 0 && ops.includes('fact')) {
    const fIdx = FACTORIALS.indexOf(target);
    if (fIdx >= 2 && Math.random() < 0.5) {
      values.push(fIdx);
    }
  }

  if (values.length === 0 && ops.includes('deriv') && target % 2 === 0 && target >= 4 && target <= 30 && Math.random() < 0.4) {
    values.push(target / 2);
  }

  if (values.length === 0 && ops.includes('integ')) {
    for (let n = 2; n <= 10; n++) {
      if ((n * (n + 1)) / 2 === target && Math.random() < 0.45) {
        values.push(n);
        break;
      }
    }
  }

  const perfectRoot = Math.round(Math.sqrt(Math.max(0, target)));
  if (values.length === 0 && ops.includes('pow2') && target >= 4 && perfectRoot * perfectRoot === target && Math.random() < 0.45) {
    values.push(perfectRoot);
  } else if (values.length === 0 && ops.includes('sqrt') && target >= 2 && target <= 10 && Math.random() < 0.45) {
    values.push(target * target);
  } else if (values.length === 0 && ops.includes('matrix') && target >= 6 && Math.random() < 0.4) {
    const a = randInt(2, Math.min(9, Math.floor((target - 2) / 2)));
    const b = target - 2 * a;
    if (b >= 1 && b <= 20) {
      values.push(a, b);
    }
  }

  if (values.length === 0 && ops.includes('*') && target >= 4) {
    const factors: Array<[number, number]> = [];
    for (let d = 2; d <= Math.sqrt(target); d++) {
      if (target % d === 0 && target / d <= 16) {
        factors.push([d, target / d]);
      }
    }
    if (factors.length > 0 && Math.random() < 0.55) {
      const [f1, f2] = pickRandom(factors);
      values.push(f1, f2);
    }
  }

  if (values.length === 0) {
    if (ops.includes('-') && Math.random() < 0.45) {
      const b = randInt(2, 8);
      values.push(target + b, b);
    } else if (ops.includes('/') && target >= 2 && target <= 12 && Math.random() < 0.35) {
      const b = randInt(2, 5);
      values.push(target * b, b);
    } else {
      const split = target > 2 ? randInt(1, target - 1) : 1;
      values.push(split, target - split);
    }
  }

  while (values.length < 4) {
    if (ops.includes('sqrt') && Math.random() < 0.22) {
      const r = randInt(2, 7);
      values.push(r * r);
    } else {
      values.push(randInt(1, 9 + stageIndex * 3));
    }
  }

  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }

  return values.map((v) => ({ id: nextUid('rune'), value: v, isNew: true }));
}

export function refillHandEnsuringSolvable(
  remainingValues: number[],
  targets: number[],
  unlockedOps: Operator[],
  stageIndex: number,
  approxTolerance = 0
): NumberRune[] {
  const nextValues = [...remainingValues];
  const maxVal = 9 + stageIndex * 3;

  while (nextValues.length < 4) {
    if (unlockedOps.includes('sqrt') && Math.random() < 0.25) {
      const sq = randInt(2, 7);
      nextValues.push(sq * sq);
    } else {
      nextValues.push(randInt(1, maxVal));
    }
  }

  const anyMatch = targets.some((t) => hasSolution(nextValues, t, unlockedOps, approxTolerance));
  if (anyMatch || targets.length === 0) {
    return nextValues.map((v, idx) => ({
      id: nextUid('rune'),
      value: v,
      isNew: idx >= remainingValues.length,
    }));
  }

  return generateGuaranteedHandForTarget(targets[0], unlockedOps, stageIndex);
}

export function createCombatStructuresForStage(stageIndex: number): CombatStructure[] {
  const idx = Math.min(Math.max(stageIndex, 0), 5);
  const propThemes = [
    {
      treeName: '숲의 소나무',
      treeArt: [
        '   ^   ',
        '  /^\\  ',
        ' /~*~\\ ',
        '///|\\\\\\',
        '  |||  ',
      ],
      treeStump: [' _/|\\_ '],
      treeColor: '#7FB685',
      rockName: '이끼 낀 바위',
      rockArt: [
        '  _.-._  ',
        ' / ~.. \\ ',
        '/_______\\',
      ],
      rockStump: [' ..___.. '],
      rockColor: '#9E978B',
    },
    {
      treeName: '수정 버섯나무',
      treeArt: [
        '  .-*-.  ',
        ' /◊ 2ⁿ \\ ',
        ' ╰─┬─┬─╯ ',
        '   │ │   ',
      ],
      treeStump: ['  _┴_┴_  '],
      treeColor: '#8FB8C9',
      rockName: '원석 수정 바위',
      rockArt: [
        '  /\\ /\\  ',
        ' /♦ \\/ \\ ',
        '/_______\\',
      ],
      rockStump: [' ..◊_..  '],
      rockColor: '#A8B8C8',
    },
    {
      treeName: '벼랑 바람나무',
      treeArt: [
        '   ~^~   ',
        '  / ∂ \\  ',
        ' /~~*~~\\ ',
        '   │││   ',
      ],
      treeStump: ['  _|||__ '],
      treeColor: '#93A876',
      rockName: '협곡 사암 바위',
      rockArt: [
        '  ╭─_─╮  ',
        ' / ∫ : \\ ',
        '/_______\\',
      ],
      rockStump: [' .._._.. '],
      rockColor: '#D49A6A',
    },
    {
      treeName: '격자 회로목',
      treeArt: [
        '  ┌─λ─┐  ',
        ' ┌┴─┼─┴┐ ',
        ' └─┬─┬─┘ ',
        '   │ │   ',
      ],
      treeStump: ['  _╧_╧_  '],
      treeColor: '#8FB8C9',
      rockName: '흑요석 광석',
      rockArt: [
        '  ╭─┬─╮  ',
        ' / 0 1 \\ ',
        '└───────┘',
      ],
      rockStump: [' ._[]_.. '],
      rockColor: '#9EB3C2',
    },
    {
      treeName: '메마른 공허 고목',
      treeArt: [
        '  \\ ∞ /  ',
        '   \\|/   ',
        '   /|\\   ',
        '  //|\\\\  ',
      ],
      treeStump: [' _/∅\\_  '],
      treeColor: '#C87A74',
      rockName: '공허 운석 바위',
      rockArt: [
        '  .-∅-.  ',
        ' / Ω . \\ ',
        '/_______\\',
      ],
      rockStump: [' .._∅_.. '],
      rockColor: '#A68996',
    },
    {
      treeName: '프랙탈 나무',
      treeArt: [
        '  y   y  ',
        '  \\│/│/  ',
        '   \\│/   ',
        '   ─┼─   ',
      ],
      treeStump: ['  _─┼─_  '],
      treeColor: '#6FD1B8',
      rockName: '직교 결정석',
      rockArt: [
        '  ╭(x)╮  ',
        ' / y=k \\ ',
        '└───────┘',
      ],
      rockStump: [' ..(·).. '],
      rockColor: '#9BD8C6',
    },
  ];

  const t = propThemes[idx];
  const placements: Array<{
    kind: 'TREE' | 'ROCK';
    x: number;
    y: number;
    dropKind: 'SHARD' | 'HEAL';
  }> = [
    { kind: 'TREE', x: 380, y: 326, dropKind: 'SHARD' },
    { kind: 'ROCK', x: 520, y: 416, dropKind: 'SHARD' },
    { kind: 'TREE', x: 690, y: 312, dropKind: 'HEAL' },
    { kind: 'ROCK', x: 860, y: 398, dropKind: 'SHARD' },
    { kind: 'TREE', x: 1030, y: 336, dropKind: 'SHARD' },
    { kind: 'ROCK', x: 1185, y: 424, dropKind: 'HEAL' },
    { kind: 'TREE', x: 1350, y: 318, dropKind: 'SHARD' },
    { kind: 'ROCK', x: 1510, y: 394, dropKind: 'SHARD' },
    { kind: 'TREE', x: 1680, y: 332, dropKind: 'HEAL' },
    { kind: 'ROCK', x: 1835, y: 410, dropKind: 'SHARD' },
  ];

  return placements.map((p, i) => {
    const isTree = p.kind === 'TREE';
    const maxHp = (isTree ? 22 : 28) + idx * 6;
    return {
      id: nextUid(isTree ? `tree_${i}` : `rock_${i}`),
      kind: p.kind,
      name: isTree ? t.treeName : t.rockName,
      x: p.x,
      y: p.y,
      radius: isTree ? 34 : 32,
      artLines: isTree ? t.treeArt : t.rockArt,
      stumpLines: isTree ? t.treeStump : t.rockStump,
      color: isTree ? t.treeColor : t.rockColor,
      hp: maxHp,
      maxHp,
      hitFlashTimer: 0,
      shakeTimer: 0,
      dropKind: p.dropKind,
      dropValue: p.dropKind === 'HEAL' ? 12 + idx * 2 : 12 + idx * 4,
    };
  });
}

export function spawnWaveEnemies(
  stageIndex: number,
  waveIndex: number,
  isBossWave: boolean,
  endlessLoop = 0,
  heroX = 240
): { enemies: Enemy[]; hand: NumberRune[] } {
  const stage = STAGES[Math.min(stageIndex, STAGES.length - 1)];
  const ops = endlessLoop > 0 ? STAGES[STAGES.length - 1].unlockedOperators : stage.unlockedOperators;
  const scaleMult = 1 + stageIndex * 0.34 + endlessLoop * 0.6;

  if (isBossWave) {
    const { target, hand } = generateTargetAndHand(stageIndex + endlessLoop, ops);
    const maxHp = Math.round((165 + stageIndex * 64) * (1 + endlessLoop * 0.45));
    const maxArmor = stageIndex >= 1 ? Math.round(20 + stageIndex * 10) : 8;
    const bossSpawnX = Math.min(1820, Math.max(920, heroX + 460));

    return {
      enemies: [
        {
          uid: nextUid('boss'),
          kind: stage.bossKind,
          name: endlessLoop > 0 ? `각성한 ${stage.bossName}` : stage.bossName,
          hp: maxHp,
          maxHp,
          armor: maxArmor,
          maxArmor,
          target,
          x: bossSpawnX,
          y: 368,
          facing: -1,
          speed: 82 + stageIndex * 7,
          preferredRange: stageIndex >= 1 ? 260 : 120,
          isRangedEnemy: stageIndex >= 1,
          baseAtk: Math.round(13 + stageIndex * 3.5 + endlessLoop * 5),
          attackCooldown: Math.max(1.85, 2.75 - stageIndex * 0.16),
          attackTimer: 1.4,
          windupDuration: 0.95,
          windupTimer: 0,
          telegraphX: 0,
          telegraphY: 0,
          telegraphRadius: 78,
          hitFlashTimer: 0,
          hurtOffsetX: 0,
          stunTimer: 0,
          isBoss: true,
          patternCount: 0,
          summonUsed: false,
        },
      ],
      hand,
    };
  }

  const rosters: Record<
    number,
    Array<{
      kind: EnemyKind;
      name: string;
      hp: number;
      armor: number;
      atk: number;
      cd: number;
      speed: number;
      range: number;
      ranged: boolean;
      radius: number;
    }>
  > = {
    0: [
      { kind: 'SLIME', name: '영점 슬라임', hp: 38, armor: 0, atk: 7, cd: 2.5, speed: 72, range: 78, ranged: false, radius: 52 },
      { kind: 'GOBLIN', name: '분수 고블린', hp: 46, armor: 0, atk: 8, cd: 2.2, speed: 110, range: 86, ranged: false, radius: 54 },
      { kind: 'SKELETON', name: '미지수 해골', hp: 54, armor: 6, atk: 9, cd: 2.4, speed: 92, range: 92, ranged: false, radius: 58 },
    ],
    1: [
      { kind: 'SPIDER', name: '제곱 거미', hp: 58, armor: 0, atk: 11, cd: 2.1, speed: 132, range: 80, ranged: false, radius: 52 },
      { kind: 'BAT', name: '지수 박쥐', hp: 50, armor: 4, atk: 10, cd: 2.2, speed: 115, range: 240, ranged: true, radius: 44 },
      { kind: 'GOLEM', name: '근호 골렘', hp: 76, armor: 14, atk: 13, cd: 2.8, speed: 66, range: 96, ranged: false, radius: 68 },
    ],
    2: [
      { kind: 'GOBLIN', name: '접선 사냥개', hp: 68, armor: 8, atk: 13, cd: 2.0, speed: 136, range: 84, ranged: false, radius: 54 },
      { kind: 'WRAITH', name: '극한 망령', hp: 66, armor: 10, atk: 13, cd: 2.3, speed: 90, range: 290, ranged: true, radius: 44 },
      { kind: 'GOLEM', name: '적분 거신', hp: 94, armor: 20, atk: 15, cd: 2.9, speed: 64, range: 102, ranged: false, radius: 74 },
    ],
    3: [
      { kind: 'VECTOR', name: '벡터 추적자', hp: 80, armor: 14, atk: 15, cd: 2.1, speed: 126, range: 90, ranged: false, radius: 58 },
      { kind: 'WRAITH', name: '역행렬 망령', hp: 76, armor: 12, atk: 15, cd: 2.2, speed: 98, range: 300, ranged: true, radius: 44 },
      { kind: 'GOLEM', name: '행렬식 골렘', hp: 108, armor: 24, atk: 17, cd: 2.8, speed: 68, range: 104, ranged: false, radius: 76 },
    ],
    4: [
      { kind: 'VOID_SHADE', name: '공허 사도 (÷0)', hp: 88, armor: 14, atk: 17, cd: 2.1, speed: 112, range: 280, ranged: true, radius: 46 },
      { kind: 'SPIDER', name: '무한 그림자 (∞)', hp: 90, armor: 12, atk: 17, cd: 1.9, speed: 145, range: 84, ranged: false, radius: 54 },
      { kind: 'VECTOR', name: '공리 수호자 (∀)', hp: 114, armor: 26, atk: 19, cd: 2.6, speed: 82, range: 106, ranged: false, radius: 74 },
    ],
    5: [
      { kind: 'PARABOLA_BEAST', name: '포물선 야수 (y=x²)', hp: 98, armor: 16, atk: 18, cd: 2.0, speed: 142, range: 90, ranged: false, radius: 58 },
      { kind: 'ASYMPTOTE_WRAITH', name: '점근선 망령 (1/x)', hp: 92, armor: 14, atk: 18, cd: 2.0, speed: 120, range: 290, ranged: true, radius: 48 },
      { kind: 'GOLEM', name: '기울기 거신 (Δy/Δx)', hp: 126, armor: 30, atk: 20, cd: 2.6, speed: 78, range: 108, ranged: false, radius: 76 },
    ],
  };

  const pool = rosters[Math.min(stageIndex, 5)];
  const enemyCount = waveIndex === 0 ? 2 : waveIndex >= 2 || stageIndex >= 2 ? 3 : 2;
  const enemies: Enemy[] = [];
  let firstHand: NumberRune[] = [];

  for (let i = 0; i < enemyCount; i++) {
    const template = pool[(waveIndex + i) % pool.length];
    const { target, hand } = generateTargetAndHand(stageIndex + endlessLoop, ops);
    if (i === 0) firstHand = hand;

    const maxHp = Math.round(template.hp * (1 + waveIndex * 0.08) * (1 + endlessLoop * 0.45));
    const maxArmor = Math.round(template.armor * (1 + endlessLoop * 0.35));

    // Spread enemies across the 2000px field in front of hero (or flanking on later waves)
    const baseSpawnX = heroX > 1350 ? heroX - 420 - i * 130 : heroX + 420 + i * 165;
    const spawnX = Math.max(180, Math.min(1860, baseSpawnX));
    const spawnY = enemyCount === 2 ? (i === 0 ? 330 : 405) : [318, 370, 422][i % 3];

    enemies.push({
      uid: nextUid('enemy'),
      kind: template.kind,
      name: template.name,
      hp: maxHp,
      maxHp,
      armor: maxArmor,
      maxArmor,
      target,
      x: spawnX,
      y: spawnY,
      facing: spawnX >= heroX ? -1 : 1,
      speed: template.speed,
      preferredRange: template.range,
      isRangedEnemy: template.ranged,
      baseAtk: Math.round(template.atk * scaleMult * 0.85),
      attackCooldown: Math.max(1.8, template.cd - endlessLoop * 0.12),
      attackTimer: 1.0 + i * 0.55,
      windupDuration: 0.88,
      windupTimer: 0,
      telegraphX: 0,
      telegraphY: 0,
      telegraphRadius: template.radius,
      hitFlashTimer: 0,
      hurtOffsetX: 0,
      stunTimer: 0,
      isBoss: false,
    });
  }

  return { enemies, hand: firstHand };
}

export interface HitOutcome {
  damageToHp: number;
  damageToArmor: number;
  isExactCrit: boolean;
  stunEnemy: boolean;
}

export function calculateWeaponHitOutcome(params: {
  weapon: ForgedWeapon;
  enemy: Enemy;
  combo: number;
  relics: RelicId[];
}): HitOutcome {
  const { weapon, enemy, combo, relics } = params;
  const hasApprox = relics.includes('APPROX_STONE');
  const hasFactorial = relics.includes('FACTORIAL_STONE');

  const isExactCrit =
    weapon.resonance !== null &&
    (hasApprox ? Math.abs(weapon.resonance - enemy.target) <= 1 : weapon.resonance === enemy.target);

  let rawDmg = weapon.damage;
  if (isExactCrit) {
    rawDmg = Math.round(rawDmg * 2.1) + 5;
  }

  const comboMult = 1 + Math.min(8, combo) * (hasFactorial ? 0.1 : 0.04);
  rawDmg = Math.round(rawDmg * comboMult);

  let damageToArmor = 0;
  let damageToHp = 0;

  if (enemy.armor > 0 && !weapon.piercesArmor) {
    const armorHits = Math.round(rawDmg * weapon.armorMult);
    damageToArmor = Math.min(enemy.armor, armorHits);
    damageToHp = Math.max(0, rawDmg - Math.round(damageToArmor / weapon.armorMult));
  } else {
    damageToHp = rawDmg;
  }

  const stunEnemy = (isExactCrit && weapon.stunsOnCrit) || (weapon.op === 'sqrt' && relics.includes('ROOT_STONE'));

  return {
    damageToHp,
    damageToArmor,
    isExactCrit,
    stunEnemy,
  };
}
