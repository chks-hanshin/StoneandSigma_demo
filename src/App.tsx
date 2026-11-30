import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { AsciiCanvas } from './components/AsciiCanvas';
import { EquationDock } from './components/EquationDock';
import { HudOverlay } from './components/HudOverlay';
import {
  EndOrPauseModal,
  LoadSaveModal,
  MindStoneModal,
  RelicDraftModal,
  SettingsModal,
} from './components/Modals';
import { TitleScreen } from './components/TitleScreen';
import {
  VillageNpcModal,
  WorldSelectModal,
} from './components/VillageModals';
import {
  createBossIntroSequence,
  createChapter1To2Sequence,
  createChapter2To3Sequence,
  createChapter3ExileSequence,
  createChapter4InfinityEyeSequence,
  createGraphVictorySequence,
  createPrologueSequence,
  createRaftTravelSequence,
  createVictorySequence,
} from './game/storySequences';
import {
  calculateWeaponHitOutcome,
  createCombatStructuresForStage,
  createStarterWeapon,
  evaluateExpression,
  forgeWeaponFromEquation,
  generateGuaranteedHandForTarget,
  nextUid,
  refillHandEnsuringSolvable,
  spawnWaveEnemies,
} from './game/mathEngine';
import {
  calcNextLevelExp,
  clearSavedGame,
  DEFAULT_MIND_RULES,
  DEFAULT_UPGRADES,
  getVillageUpgradeCosts,
  getWorldQuestStats,
  isWorldRegionReachable,
  loadSavedGame,
  loadSettings,
  OPERATOR_META,
  QUESTS,
  RELICS,
  saveSettings,
  STAGES,
  WORLD_VILLAGES,
  writeSavedGame,
} from './game/stages';
import {
  ActiveStorySequence,
  CombatStructure,
  CombatStructureKind,
  Enemy,
  ForgedWeapon,
  GameMode,
  GameSettings,
  GameState,
  MindRule,
  NumberRune,
  Operator,
  Particle,
  QuestStateMap,
  RelicDef,
  RelicId,
  RunStats,
  SaveData,
  SimulationRefState,
  VillageNpc,
  VillageStructure,
  VillageUpgrades,
} from './types/game';

const BEST_SCORE_KEY = 'stone_sigma_best_score_v2';
const BATTLE_WIDTH = 2000;
const ARENA_MIN_X = 64;
const ARENA_MAX_X = 1936;
const ARENA_MIN_Y = 294;
const ARENA_MAX_Y = 442;
const HERO_SPEED = 225;

function createParticlePool(count = 160): Particle[] {
  return Array.from({ length: count }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    char: '*',
    color: '#E6E1D6',
    life: 0,
    maxLife: 0.5,
    scale: 1,
  }));
}

function createInitialSim(mode: GameMode): SimulationRefState {
  const stage = STAGES[0];
  return {
    gameState: 'TITLE_MENU',
    mode,
    stageIndex: 0,
    villageStageIndex: 0,
    villageCameraX: 0,
    battleCameraX: 0,
    waveIndex: 0,
    scrollX: 0,
    waveClearDelay: 0,
    hitstopTimer: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    dummyHitTimer: 0,
    dummyLastDmg: 0,
    speedBoostTimer: 0,
    clearedChapters: 0,
    hero: {
      level: 1,
      exp: 0,
      nextLevelExp: calcNextLevelExp(1),
      hp: 100,
      maxHp: 100,
      shield: 0,
      maxShield: 40,
      x: 240,
      y: 368,
      facing: 1,
      isMoving: false,
      walkPhase: 0,
      attackCooldownTimer: 0,
      attackAnimTimer: 0,
      attackKind: 'SLASH',
      dashTimer: 0,
      dashCooldown: 0,
      dashVx: 0,
      dashVy: 0,
      invulnTimer: 0,
      hitFlashTimer: 0,
      combo: 0,
      evasionCharges: 0,
      forgeCount: 0,
      weapon: createStarterWeapon(),
    },
    enemies: [],
    projectiles: [],
    zones: [],
    hazardZones: [],
    combatStructures: [],
    pickups: [],
    particles: createParticlePool(),
    floatingTexts: [],
    slashEffects: [],
    afterimages: [],
    biome: stage.biome,
    accentColor: stage.accentColor,
    rerollCooldown: 0,
    titleTime: 0,
    questState: {},
    storySequence: null,
    villageBubble: null,
  };
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [mode, setMode] = useState<GameMode>('ADVENTURE');
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedGame, setSavedGame] = useState<SaveData | null>(() => loadSavedGame());
  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(BEST_SCORE_KEY) || 0);
    } catch {
      return 0;
    }
  });

  const [shards, setShards] = useState(40);
  const [upgrades, setUpgrades] = useState<VillageUpgrades>(DEFAULT_UPGRADES);
  const [clearedChapters, setClearedChapters] = useState(0);
  const [villageStageIndex, setVillageStageIndex] = useState(0);
  const [questState, setQuestState] = useState<QuestStateMap>({});
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [worldSelectOpen, setWorldSelectOpen] = useState(false);
  const [pausedFromVillage, setPausedFromVillage] = useState(false);

  const [hudState, setHudState] = useState({
    level: 1,
    exp: 0,
    nextLevelExp: calcNextLevelExp(1),
    hp: 100,
    maxHp: 100,
    shield: 0,
    combo: 0,
    score: 0,
    stageIndex: 0,
    waveIndex: 0,
    totalWaves: STAGES[0].wavesCount,
    endlessLoop: 0,
    enemyTargets: [] as number[],
    weapon: createStarterWeapon() as ForgedWeapon,
    dashCooldown: 0,
    rerollCooldown: 0,
  });

  const [hand, setHand] = useState<NumberRune[]>([]);
  const [slotAIndex, setSlotAIndex] = useState<number | null>(null);
  const [selectedOp, setSelectedOp] = useState<Operator | null>(null);
  const [slotBIndex, setSlotBIndex] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [relics, setRelics] = useState<RelicId[]>([]);
  const [relicChoices, setRelicChoices] = useState<RelicDef[]>([]);
  const [mindRules, setMindRules] = useState<MindRule[]>(DEFAULT_MIND_RULES);
  const [mindModalOpen, setMindModalOpen] = useState(false);

  const [stats, setStats] = useState<RunStats>({
    score: 0,
    enemiesSlain: 0,
    weaponsForged: 0,
    exactCrits: 0,
    maxCombo: 0,
    dodges: 0,
    stageReached: 1,
  });

  const simRef = useRef<SimulationRefState>(createInitialSim('ADVENTURE'));
  const heldKeysRef = useRef<Set<string>>(new Set());
  const endlessLoopRef = useRef(0);
  const seenBossCutscenesRef = useRef<Set<number>>(new Set());

  const relicsRef = useRef<RelicId[]>(relics);
  relicsRef.current = relics;
  const mindRulesRef = useRef<MindRule[]>(mindRules);
  mindRulesRef.current = mindRules;
  const handRef = useRef<NumberRune[]>(hand);
  handRef.current = hand;
  const statsRef = useRef<RunStats>(stats);
  statsRef.current = stats;
  const mindModalOpenRef = useRef(mindModalOpen);
  mindModalOpenRef.current = mindModalOpen;
  const settingsRef = useRef<GameSettings>(settings);
  settingsRef.current = settings;
  const shardsRef = useRef(shards);
  shardsRef.current = shards;
  const upgradesRef = useRef<VillageUpgrades>(upgrades);
  upgradesRef.current = upgrades;
  const clearedChaptersRef = useRef(clearedChapters);
  clearedChaptersRef.current = clearedChapters;
  const activeNpcIdRef = useRef<string | null>(activeNpcId);
  activeNpcIdRef.current = activeNpcId;
  const worldSelectOpenRef = useRef(worldSelectOpen);
  worldSelectOpenRef.current = worldSelectOpen;
  const questStateRef = useRef<QuestStateMap>(questState);
  questStateRef.current = questState;

  useEffect(() => {
    soundEngine.setMuted(settings.muted);
    soundEngine.setVolume(settings.volume);
    saveSettings(settings);
  }, [settings]);

  const unlockedOperators = useMemo<Operator[]>(() => {
    if (endlessLoopRef.current > 0) return STAGES[STAGES.length - 1].unlockedOperators;
    return STAGES[Math.min(hudState.stageIndex, STAGES.length - 1)].unlockedOperators;
  }, [hudState.stageIndex]);

  const approxTolerance = relics.includes('APPROX_STONE') ? 1 : 0;

  const triggerShake = useCallback((duration: number, intensity: number) => {
    if (!settingsRef.current.screenShake) return;
    simRef.current.shakeTimer = duration;
    simRef.current.shakeIntensity = intensity;
  }, []);

  const syncHudFromSim = useCallback(() => {
    const sim = simRef.current;
    const stage = STAGES[Math.min(sim.stageIndex, STAGES.length - 1)];
    setHudState({
      level: sim.hero.level,
      exp: sim.hero.exp,
      nextLevelExp: sim.hero.nextLevelExp,
      hp: sim.hero.hp,
      maxHp: sim.hero.maxHp,
      shield: sim.hero.shield,
      combo: sim.hero.combo,
      score: statsRef.current.score,
      stageIndex: sim.stageIndex,
      waveIndex: sim.waveIndex,
      totalWaves: stage.wavesCount,
      endlessLoop: endlessLoopRef.current,
      enemyTargets: sim.enemies.map((e) => e.target),
      weapon: { ...sim.hero.weapon },
      dashCooldown: sim.hero.dashCooldown,
      rerollCooldown: sim.rerollCooldown,
    });
  }, []);

  const saveCurrentRun = useCallback(
    (overrideHand?: NumberRune[], overrideInVillage?: boolean) => {
      const sim = simRef.current;
      if (sim.gameState === 'GAME_OVER' || sim.gameState === 'TITLE_MENU') {
        return;
      }
      const inVillage =
        overrideInVillage !== undefined
          ? overrideInVillage
          : sim.gameState === 'VILLAGE';
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const payload: SaveData = {
        savedAt: timeStr,
        mode: sim.mode,
        stageIndex: sim.stageIndex,
        villageStageIndex: sim.villageStageIndex,
        waveIndex: sim.waveIndex,
        endlessLoop: endlessLoopRef.current,
        clearedChapters: clearedChaptersRef.current,
        shards: shardsRef.current,
        level: sim.hero.level,
        exp: sim.hero.exp,
        nextLevelExp: sim.hero.nextLevelExp,
        upgrades: { ...upgradesRef.current },
        questState: { ...questStateRef.current },
        hp: sim.hero.hp,
        maxHp: sim.hero.maxHp,
        shield: sim.hero.shield,
        combo: sim.hero.combo,
        evasionCharges: sim.hero.evasionCharges,
        forgeCount: sim.hero.forgeCount,
        weapon: { ...sim.hero.weapon },
        relics: [...relicsRef.current],
        stats: { ...statsRef.current },
        hand: overrideHand ? [...overrideHand] : [...handRef.current],
        inVillage,
      };
      writeSavedGame(payload);
      setSavedGame(payload);
    },
    []
  );

  const updateBestScore = useCallback((newScore: number) => {
    setBestScore((prev) => {
      if (newScore > prev) {
        try {
          localStorage.setItem(BEST_SCORE_KEY, String(newScore));
        } catch {
          // ignore
        }
        return newScore;
      }
      return prev;
    });
  }, []);

  const spawnBurst = useCallback(
    (x: number, y: number, count: number, color: string, chars: string[]) => {
      const pool = simRef.current.particles;
      let spawned = 0;
      for (let i = 0; i < pool.length && spawned < count; i++) {
        if (!pool[i].active) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 75 + Math.random() * 195;
          pool[i].active = true;
          pool[i].x = x + (Math.random() * 16 - 8);
          pool[i].y = y + (Math.random() * 16 - 8);
          pool[i].vx = Math.cos(angle) * speed;
          pool[i].vy = Math.sin(angle) * speed - 65;
          pool[i].char = chars[spawned % chars.length];
          pool[i].color = color;
          pool[i].maxLife = 0.32 + Math.random() * 0.34;
          pool[i].life = pool[i].maxLife;
          spawned++;
        }
      }
    },
    []
  );

  const addFloatingText = useCallback(
    (
      x: number,
      y: number,
      text: string,
      color: string,
      isCrit = false,
      subtext?: string
    ) => {
      simRef.current.floatingTexts.push({
        id: nextUid('ft'),
        x,
        y,
        vy: isCrit ? -50 : -36,
        text,
        subtext,
        color,
        isCrit,
        life: isCrit ? 1.1 : 0.85,
        maxLife: isCrit ? 1.1 : 0.85,
      });
    },
    []
  );

  const grantExp = useCallback(
    (amount: number) => {
      const sim = simRef.current;
      const hero = sim.hero;
      hero.exp += amount;
      let leveled = false;
      while (hero.exp >= hero.nextLevelExp) {
        hero.exp -= hero.nextLevelExp;
        hero.level += 1;
        hero.nextLevelExp = calcNextLevelExp(hero.level);
        hero.maxHp += 12;
        hero.hp = hero.maxHp;
        leveled = true;
      }
      if (leveled) {
        if (hero.weapon.op === 'BASIC') {
          hero.weapon = createStarterWeapon(upgradesRef.current, hero.level);
        }
        soundEngine.stageClear();
        spawnBurst(hero.x, hero.y - 24, 20, '#F2D08A', ['★', '+', '↑', 'Lv']);
        addFloatingText(
          hero.x,
          hero.y - 78,
          `LEVEL UP! Lv.${hero.level}`,
          '#F2D08A',
          true,
          '최대 HP +12 · 공격력 +2'
        );
      }
      syncHudFromSim();
    },
    [addFloatingText, spawnBurst, syncHudFromSim]
  );

  const advanceQuests = useCallback(
    (event: {
      type: 'SLAY' | 'FORGE' | 'CRIT' | 'DODGE' | 'BOSS' | 'BREAK_PROP';
      stageIndex?: number;
      op?: Operator;
      propKind?: CombatStructureKind;
    }) => {
      const prevMap = questStateRef.current;
      let changed = false;
      const nextMap: QuestStateMap = { ...prevMap };

      for (const q of QUESTS) {
        const cur = nextMap[q.id];
        if (!cur || cur.status !== 'ACTIVE' || cur.progress >= q.requiredCount) continue;

        let match = false;
        if (
          event.type === 'SLAY' &&
          q.objectiveType === 'SLAY_IN_STAGE' &&
          q.targetStageIndex === event.stageIndex
        ) {
          match = true;
        } else if (
          event.type === 'FORGE' &&
          q.objectiveType === 'FORGE_OP' &&
          q.targetOp === event.op
        ) {
          match = true;
        } else if (event.type === 'CRIT' && q.objectiveType === 'EXACT_CRIT') {
          match = true;
        } else if (event.type === 'DODGE' && q.objectiveType === 'DASH_DODGE') {
          match = true;
        } else if (
          event.type === 'BOSS' &&
          q.objectiveType === 'CLEAR_BOSS' &&
          q.targetStageIndex === event.stageIndex
        ) {
          match = true;
        } else if (
          event.type === 'BREAK_PROP' &&
          q.objectiveType === 'BREAK_PROP' &&
          q.targetStageIndex === event.stageIndex &&
          (!q.targetPropKind || q.targetPropKind === event.propKind)
        ) {
          match = true;
        }

        if (match) {
          const nextProg = Math.min(q.requiredCount, cur.progress + 1);
          nextMap[q.id] = { ...cur, progress: nextProg };
          changed = true;
          if (nextProg === q.requiredCount) {
            soundEngine.heal();
            addFloatingText(
              simRef.current.hero.x,
              simRef.current.hero.y - 92,
              `퀘스트 목표 달성: ${q.title}`,
              '#7FB685',
              true
            );
          }
        }
      }

      if (changed) {
        questStateRef.current = nextMap;
        simRef.current.questState = nextMap;
        setQuestState(nextMap);
      }
    },
    [addFloatingText]
  );

  const enterVillage = useCallback(
    (targetStageIdx?: number) => {
      const sim = simRef.current;
      const vIdx = targetStageIdx !== undefined ? targetStageIdx : sim.villageStageIndex;
      const village = WORLD_VILLAGES[vIdx] || WORLD_VILLAGES[0];

      heldKeysRef.current.clear();
      sim.gameState = 'VILLAGE';
      sim.storySequence = null;
      sim.villageBubble = null;
      sim.villageStageIndex = vIdx;
      sim.villageCameraX = 0;
      sim.battleCameraX = 0;
      sim.stageIndex = vIdx;
      sim.biome = village.biome;
      sim.accentColor = village.accentColor;
      sim.enemies = [];
      sim.projectiles = [];
      sim.zones = [];
      sim.hazardZones = [];
      sim.combatStructures = [];
      sim.pickups = [];
      sim.slashEffects = [];
      sim.afterimages = [];
      sim.waveClearDelay = 0;
      sim.shakeTimer = 0;
      sim.shakeIntensity = 0;
      sim.hitstopTimer = 0;
      sim.dummyHitTimer = 0;
      sim.speedBoostTimer = 0;
      sim.clearedChapters = clearedChaptersRef.current;

      const up = upgradesRef.current;
      const levelHpBonus = (sim.hero.level - 1) * 12;
      sim.hero.x = vIdx === 0 ? 215 : 280;
      sim.hero.y = 382;
      sim.hero.facing = 1;
      sim.hero.isMoving = false;
      sim.hero.maxHp = 100 + up.maxHpBonus + levelHpBonus;
      sim.hero.hp = sim.hero.maxHp;
      sim.hero.maxShield = Math.max(40, 40 + up.startShieldBonus);
      sim.hero.shield = Math.min(sim.hero.maxShield, up.startShieldBonus);
      sim.hero.combo = 0;
      if (sim.hero.weapon.op === 'BASIC') {
        sim.hero.weapon = createStarterWeapon(up, sim.hero.level);
      }

      setVillageStageIndex(vIdx);
      setActiveNpcId(null);
      setWorldSelectOpen(false);
      setPausedFromVillage(false);
      setMindModalOpen(false);
      setGameState('VILLAGE');
      addFloatingText(sim.hero.x + 120, 185, `${village.name} ${village.symbol}`, village.accentColor, true);
      syncHudFromSim();
      saveCurrentRun(undefined, true);
    },
    [addFloatingText, saveCurrentRun, syncHudFromSim]
  );

  const startStorySequence = useCallback((seq: ActiveStorySequence) => {
    const sim = simRef.current;
    heldKeysRef.current.clear();
    sim.shakeTimer = 0;
    sim.shakeIntensity = 0;
    sim.hitstopTimer = 0;
    sim.villageBubble = null;
    sim.storySequence = seq;
    sim.gameState = 'CUTSCENE';
    setGameState('CUTSCENE');
  }, []);

  const travelVillageWithRaft = useCallback(
    (targetStageIdx: number) => {
      const sim = simRef.current;
      const fromIdx = sim.villageStageIndex;
      setActiveNpcId(null);
      setWorldSelectOpen(false);
      if (fromIdx === targetStageIdx) {
        enterVillage(targetStageIdx);
        return;
      }
      const fromVillage = WORLD_VILLAGES[fromIdx] || WORLD_VILLAGES[0];
      sim.biome = fromVillage.biome;
      sim.accentColor = fromVillage.accentColor;
      soundEngine.selectOperator();
      startStorySequence(createRaftTravelSequence(fromIdx, targetStageIdx));
    },
    [enterVillage, startStorySequence]
  );

  const completeStorySequence = useCallback(() => {
    const sim = simRef.current;
    const seq = sim.storySequence;
    sim.storySequence = null;

    if (!seq) {
      enterVillage(0);
      return;
    }

    if (seq.onCompleteTarget === 'VILLAGE') {
      enterVillage(0);
    } else if (seq.onCompleteTarget === 'TRAVEL_VILLAGE') {
      enterVillage(seq.toStageIndex ?? seq.stageIndex);
    } else if (seq.onCompleteTarget === 'RESUME_BATTLE') {
      heldKeysRef.current.clear();
      sim.gameState = 'PLAYING';
      setGameState('PLAYING');
      syncHudFromSim();
    } else if (seq.onCompleteTarget === 'RELIC_OR_NEXT') {
      const available = RELICS.filter((r) => !relicsRef.current.includes(r.id));
      if (available.length > 0) {
        const shuffled = [...available].sort(() => Math.random() - 0.5).slice(0, 3);
        setRelicChoices(shuffled);
        sim.gameState = 'RELIC_DRAFT';
        setGameState('RELIC_DRAFT');
        syncHudFromSim();
      } else {
        sim.hero.maxHp += 15;
        sim.hero.hp = Math.min(sim.hero.maxHp, sim.hero.hp + 25);
        const nextStage = seq.stageIndex + 1;
        if (nextStage >= 5 && sim.mode === 'ENDLESS') {
          endlessLoopRef.current += 1;
          enterVillage(0);
        } else {
          enterVillage(Math.min(nextStage, 5));
        }
      }
    } else if (seq.onCompleteTarget === 'VICTORY') {
      sim.gameState = 'VICTORY';
      setGameState('VICTORY');
      syncHudFromSim();
    }
  }, [enterVillage, syncHudFromSim]);

  const advanceStoryBeat = useCallback(() => {
    const sim = simRef.current;
    const seq = sim.storySequence;
    if (!seq) {
      completeStorySequence();
      return;
    }
    if (seq.beatIndex + 1 < seq.beats.length) {
      seq.beatIndex += 1;
      seq.beatTimer = 0;
      if (seq.kind === 'PROLOGUE' && seq.beats[seq.beatIndex].scenePhase >= 2) {
        sim.biome = 'WOODS';
      }
    } else {
      completeStorySequence();
    }
  }, [completeStorySequence]);

  const handleCutsceneInteract = useCallback(() => {
    const seq = simRef.current.storySequence;
    if (!seq) {
      completeStorySequence();
      return;
    }
    const beat = seq.beats[seq.beatIndex];
    if (beat) {
      const revealTime = Math.min(1.5, Math.max(0.45, beat.text.length * 0.022));
      if (seq.beatTimer < revealTime) {
        seq.beatTimer = revealTime;
        return;
      }
    }
    advanceStoryBeat();
  }, [advanceStoryBeat, completeStorySequence]);

  const startNextWave = useCallback(
    (stageIdx: number, waveIdx: number, shouldSave = true) => {
      const sim = simRef.current;
      const stage = STAGES[Math.min(stageIdx, STAGES.length - 1)];
      const isBossWave = waveIdx >= stage.wavesCount;

      sim.stageIndex = stageIdx;
      sim.villageStageIndex = stageIdx;
      sim.waveIndex = waveIdx;
      sim.biome = stage.biome;
      sim.accentColor = stage.accentColor;
      sim.projectiles = [];
      sim.zones = [];
      sim.hazardZones = [];
      sim.waveClearDelay = 0;
      if (waveIdx === 0 || sim.combatStructures.length === 0) {
        sim.combatStructures = createCombatStructuresForStage(stageIdx);
      }
      sim.battleCameraX = Math.max(0, Math.min(BATTLE_WIDTH - 1000, sim.hero.x - 420));

      const { enemies, hand: freshHand } = spawnWaveEnemies(
        stageIdx,
        waveIdx,
        isBossWave,
        endlessLoopRef.current,
        sim.hero.x
      );
      sim.enemies = enemies;
      setVillageStageIndex(stageIdx);
      setHand(freshHand);
      handRef.current = freshHand;
      setSlotAIndex(null);
      setSelectedOp(null);
      setSlotBIndex(null);
      setStatusMessage(null);

      if (isBossWave && enemies[0]) {
        soundEngine.bossWarning();
        addFloatingText(enemies[0].x, 175, `보스 출현 · ${enemies[0].name}`, '#E6C27A', true);

        if (!seenBossCutscenesRef.current.has(stageIdx)) {
          seenBossCutscenesRef.current.add(stageIdx);
          startStorySequence(createBossIntroSequence(stageIdx));
        }
      } else if (waveIdx === 0) {
        addFloatingText(sim.hero.x + 150, 175, stage.title, stage.accentColor, true);
      }

      syncHudFromSim();
      if (shouldSave) {
        saveCurrentRun(freshHand, false);
      }
    },
    [addFloatingText, saveCurrentRun, startStorySequence, syncHudFromSim]
  );

  const startNewRun = useCallback(
    (selectedMode: GameMode) => {
      endlessLoopRef.current = 0;
      seenBossCutscenesRef.current.clear();
      heldKeysRef.current.clear();

      const freshSim = createInitialSim(selectedMode);
      freshSim.biome = 'VOID';
      simRef.current = freshSim;

      const initStats: RunStats = {
        score: 0,
        enemiesSlain: 0,
        weaponsForged: 0,
        exactCrits: 0,
        maxCombo: 0,
        dodges: 0,
        stageReached: 1,
      };
      statsRef.current = initStats;
      setStats(initStats);
      setShards(40);
      shardsRef.current = 40;
      setUpgrades(DEFAULT_UPGRADES);
      upgradesRef.current = DEFAULT_UPGRADES;
      setClearedChapters(0);
      clearedChaptersRef.current = 0;
      setVillageStageIndex(0);
      setQuestState({});
      questStateRef.current = {};

      setRelics([]);
      relicsRef.current = [];
      setRelicChoices([]);
      setActiveNpcId(null);
      setWorldSelectOpen(false);
      setPausedFromVillage(false);
      setMindModalOpen(false);
      setLoadModalOpen(false);
      setSettingsModalOpen(false);
      setMindRules(
        DEFAULT_MIND_RULES.map((r) =>
          r.id === 'AUTO_ATTACK'
            ? { ...r, enabled: settingsRef.current.autoAttackDefault }
            : r
        )
      );

      startStorySequence(createPrologueSequence());
      syncHudFromSim();
    },
    [startStorySequence, syncHudFromSim]
  );

  const loadExistingRun = useCallback(() => {
    const data = loadSavedGame();
    if (!data) return;

    endlessLoopRef.current = data.endlessLoop;
    heldKeysRef.current.clear();

    const loadedCleared = data.clearedChapters ?? 0;
    const rawUpgrades = data.upgrades ?? DEFAULT_UPGRADES;
    const loadedUpgrades: VillageUpgrades = {
      ...DEFAULT_UPGRADES,
      ...rawUpgrades,
      hasConvergenceSeal: Boolean(rawUpgrades.hasConvergenceSeal || loadedCleared >= 3),
      hasInfinityEye: Boolean(rawUpgrades.hasInfinityEye || loadedCleared >= 4),
    };
    const loadedShards = data.shards ?? 40;
    const loadedQuests = data.questState ?? {};
    const loadedVillageIdx = data.villageStageIndex ?? data.stageIndex ?? 0;

    setUpgrades(loadedUpgrades);
    upgradesRef.current = loadedUpgrades;
    setClearedChapters(loadedCleared);
    clearedChaptersRef.current = loadedCleared;
    setShards(loadedShards);
    shardsRef.current = loadedShards;
    setQuestState(loadedQuests);
    questStateRef.current = loadedQuests;
    setVillageStageIndex(loadedVillageIdx);

    const loadedSim = createInitialSim(data.mode);
    loadedSim.stageIndex = data.stageIndex;
    loadedSim.villageStageIndex = loadedVillageIdx;
    loadedSim.waveIndex = data.waveIndex;
    loadedSim.clearedChapters = loadedCleared;
    loadedSim.questState = loadedQuests;
    loadedSim.hero.level = data.level ?? 1;
    loadedSim.hero.exp = data.exp ?? 0;
    loadedSim.hero.nextLevelExp = data.nextLevelExp ?? calcNextLevelExp(loadedSim.hero.level);
    loadedSim.hero.hp = data.hp;
    loadedSim.hero.maxHp = data.maxHp;
    loadedSim.hero.shield = data.shield;
    loadedSim.hero.maxShield = Math.max(40, 40 + loadedUpgrades.startShieldBonus);
    loadedSim.hero.combo = data.combo;
    loadedSim.hero.evasionCharges = data.evasionCharges;
    loadedSim.hero.forgeCount = data.forgeCount;
    loadedSim.hero.weapon = { ...data.weapon };
    simRef.current = loadedSim;

    setMode(data.mode);
    setRelics(data.relics);
    relicsRef.current = data.relics;
    statsRef.current = data.stats;
    setStats(data.stats);
    setMindModalOpen(false);
    setLoadModalOpen(false);
    setSettingsModalOpen(false);
    setActiveNpcId(null);
    setWorldSelectOpen(false);

    if (data.inVillage) {
      enterVillage(loadedVillageIdx);
    } else {
      loadedSim.gameState = 'PLAYING';
      setGameState('PLAYING');
      startNextWave(data.stageIndex, data.waveIndex, false);
    }
  }, [enterVillage, startNextWave]);

  const handleEnemyKilled = useCallback(
    (enemy: Enemy) => {
      const sim = simRef.current;
      soundEngine.enemyDefeat();
      spawnBurst(
        enemy.x,
        enemy.y - 20,
        22,
        enemy.isBoss ? '#F2D08A' : '#E6E1D6',
        ['*', '+', '×', '·', '#']
      );

      const richMult = sim.stageIndex === 1 ? 1.5 : 1;
      const dropKind: 'HEAL' | 'SHARD' =
        sim.hero.hp < sim.hero.maxHp * 0.65 && Math.random() < 0.5 ? 'HEAL' : 'SHARD';
      sim.pickups.push({
        id: nextUid('pk'),
        kind: dropKind,
        x: enemy.x,
        y: enemy.y,
        char: dropKind === 'HEAL' ? '+' : '◆',
        value: dropKind === 'HEAL' ? 14 : Math.round((enemy.isBoss ? 60 : 25) * richMult),
        life: 16,
      });

      const directShards = Math.round((enemy.isBoss ? 80 : 15) * richMult);
      const nextShards = shardsRef.current + directShards;
      shardsRef.current = nextShards;
      setShards(nextShards);

      const expGain = enemy.isBoss ? 90 : 25;
      grantExp(expGain);

      advanceQuests({ type: 'SLAY', stageIndex: sim.stageIndex });
      if (enemy.isBoss) {
        advanceQuests({ type: 'BOSS', stageIndex: sim.stageIndex });
      }

      const scoreGain = (enemy.isBoss ? 380 : 110) + sim.hero.combo * 20;
      const nextStats: RunStats = {
        ...statsRef.current,
        score: statsRef.current.score + scoreGain,
        enemiesSlain: statsRef.current.enemiesSlain + 1,
        stageReached: Math.max(
          statsRef.current.stageReached,
          sim.stageIndex + 1 + endlessLoopRef.current * 5
        ),
      };
      statsRef.current = nextStats;
      setStats(nextStats);
      updateBestScore(nextStats.score);
    },
    [advanceQuests, grantExp, spawnBurst, updateBestScore]
  );

  const checkWaveCleared = useCallback(
    (defeatedBoss: boolean) => {
      const sim = simRef.current;
      if (sim.enemies.length > 0) return;

      const stage = STAGES[Math.min(sim.stageIndex, STAGES.length - 1)];

      if (defeatedBoss) {
        soundEngine.stageClear();
        const healAmt = Math.round(sim.hero.maxHp * 0.3);
        sim.hero.hp = Math.min(sim.hero.maxHp, sim.hero.hp + healAmt);
        sim.hero.shield = Math.min(sim.hero.maxShield, upgradesRef.current.startShieldBonus);

        const nextCleared = Math.max(clearedChaptersRef.current, sim.stageIndex + 1);
        clearedChaptersRef.current = nextCleared;
        setClearedChapters(nextCleared);
        sim.clearedChapters = nextCleared;

        if (sim.stageIndex === 0) {
          startStorySequence(createChapter1To2Sequence());
          saveCurrentRun(undefined, true);
          syncHudFromSim();
          return;
        }

        if (sim.stageIndex === 1) {
          startStorySequence(createChapter2To3Sequence());
          saveCurrentRun(undefined, true);
          syncHudFromSim();
          return;
        }

        if (sim.stageIndex === 2) {
          const nextUp = { ...upgradesRef.current, hasConvergenceSeal: true };
          upgradesRef.current = nextUp;
          setUpgrades(nextUp);
          startStorySequence(createChapter3ExileSequence());
          saveCurrentRun(undefined, true);
          syncHudFromSim();
          return;
        }

        if (sim.stageIndex === 3) {
          const nextUp = { ...upgradesRef.current, hasInfinityEye: true };
          upgradesRef.current = nextUp;
          setUpgrades(nextUp);
          startStorySequence(createChapter4InfinityEyeSequence());
          saveCurrentRun(undefined, true);
          syncHudFromSim();
          return;
        }

        if (sim.stageIndex === 5) {
          startStorySequence(createGraphVictorySequence());
          saveCurrentRun(undefined, true);
          syncHudFromSim();
          return;
        }

        if (sim.mode === 'ADVENTURE' && sim.stageIndex === 4) {
          const nextUp = { ...upgradesRef.current, graphUnlocked: true };
          upgradesRef.current = nextUp;
          setUpgrades(nextUp);

          startStorySequence(createVictorySequence());
          saveCurrentRun(undefined, true);
          syncHudFromSim();
          return;
        }

        const available = RELICS.filter((r) => !relicsRef.current.includes(r.id));
        if (available.length > 0) {
          const shuffled = [...available].sort(() => Math.random() - 0.5).slice(0, 3);
          setRelicChoices(shuffled);
          sim.shakeTimer = 0;
          sim.shakeIntensity = 0;
          sim.hitstopTimer = 0;
          sim.gameState = 'RELIC_DRAFT';
          setGameState('RELIC_DRAFT');
          syncHudFromSim();
          return;
        } else {
          sim.hero.maxHp += 15;
          sim.hero.hp = Math.min(sim.hero.maxHp, sim.hero.hp + 25);
          const nextStage = sim.stageIndex + 1;
          if (nextStage >= 5 && sim.mode === 'ENDLESS') {
            endlessLoopRef.current += 1;
            enterVillage(0);
          } else {
            enterVillage(Math.min(nextStage, 5));
          }
          return;
        }
      }

      sim.waveClearDelay = 0.85;
      if (sim.waveIndex + 1 <= stage.wavesCount) {
        addFloatingText(sim.hero.x, sim.hero.y - 65, '다음 구역으로 전진...', '#9E978B');
      }
    },
    [addFloatingText, enterVillage, saveCurrentRun, startStorySequence, syncHudFromSim]
  );

  const applyHitToEnemy = useCallback(
    (enemy: Enemy, weapon: ForgedWeapon) => {
      const sim = simRef.current;
      const outcome = calculateWeaponHitOutcome({
        weapon,
        enemy,
        combo: sim.hero.combo,
        relics: relicsRef.current,
      });

      const hasInfinity = relicsRef.current.includes('INFINITY_STONE');

      if (outcome.isExactCrit) {
        sim.hero.combo += 1;
        soundEngine.critStrike();
        sim.hitstopTimer = 0.048;
        triggerShake(0.2, 6);
        sim.slashEffects.push({
          x: enemy.x,
          y: enemy.y,
          facing: sim.hero.facing,
          type: 'CRIT_SLASH',
          timer: 0.3,
          duration: 0.3,
          color: '#F2D08A',
        });
        spawnBurst(enemy.x, enemy.y - 20, 18, '#F2D08A', ['*', '+', '×', '!']);
        advanceQuests({ type: 'CRIT' });
      } else {
        if (!hasInfinity && weapon.op !== 'BASIC') {
          sim.hero.combo = 0;
        }
        soundEngine.normalStrike();
        sim.hitstopTimer = 0.02;
        triggerShake(0.1, 2.5);
        sim.slashEffects.push({
          x: enemy.x,
          y: enemy.y,
          facing: sim.hero.facing,
          type: weapon.allEnemyLightning
            ? 'LIGHTNING'
            : weapon.op === 'pow2'
            ? 'SHOCKWAVE'
            : 'SLASH',
          timer: 0.24,
          duration: 0.24,
          color: weapon.allEnemyLightning ? '#D97B73' : '#E6E1D6',
        });
        spawnBurst(enemy.x, enemy.y - 20, 8, '#E6E1D6', ['/', '*', '·']);
      }

      if (weapon.healOnHit > 0) {
        sim.hero.hp = Math.min(sim.hero.maxHp, sim.hero.hp + weapon.healOnHit);
      }
      if (weapon.shieldOnHit > 0) {
        sim.hero.shield = Math.min(sim.hero.maxShield, sim.hero.shield + weapon.shieldOnHit);
      }

      enemy.armor = Math.max(0, enemy.armor - outcome.damageToArmor);
      enemy.hp = Math.max(0, enemy.hp - outcome.damageToHp);
      enemy.hitFlashTimer = 0.14;
      enemy.hurtOffsetX = sim.hero.facing * (outcome.isExactCrit ? 12 : 6);

      if (outcome.stunEnemy) {
        enemy.windupTimer = 0;
        enemy.stunTimer = 1.3;
      }

      const totalDmg = outcome.damageToHp + outcome.damageToArmor;
      addFloatingText(
        enemy.x,
        enemy.y - 54,
        outcome.isExactCrit ? `CRIT -${totalDmg}!` : `-${totalDmg}`,
        outcome.isExactCrit ? '#F2D08A' : '#E6E1D6',
        outcome.isExactCrit
      );

      const nextStats: RunStats = {
        ...statsRef.current,
        score: statsRef.current.score + (outcome.isExactCrit ? 35 : 10),
        exactCrits: statsRef.current.exactCrits + (outcome.isExactCrit ? 1 : 0),
        maxCombo: Math.max(statsRef.current.maxCombo, sim.hero.combo),
      };
      statsRef.current = nextStats;
      setStats(nextStats);
      updateBestScore(nextStats.score);
    },
    [addFloatingText, advanceQuests, spawnBurst, triggerShake, updateBestScore]
  );

  const damageCombatProp = useCallback(
    (st: CombatStructure, rawDamage: number) => {
      const sim = simRef.current;
      if (st.hp <= 0) return;
      const dmg = Math.max(8, Math.round(rawDamage));
      st.hp = Math.max(0, st.hp - dmg);
      st.hitFlashTimer = 0.12;
      st.shakeTimer = 0.18;

      const isTree = st.kind === 'TREE';
      soundEngine.normalStrike();
      spawnBurst(
        st.x,
        st.y - 20,
        isTree ? 7 : 8,
        st.color,
        isTree ? ['*', '/', '^', '·'] : ['◊', '#', '*', '.']
      );
      addFloatingText(st.x, st.y - 52, `-${dmg}`, '#D6D0C4');

      if (st.hp <= 0) {
        soundEngine.parry();
        triggerShake(0.12, 3);
        spawnBurst(
          st.x,
          st.y - 24,
          16,
          st.dropKind === 'HEAL' ? '#7FB685' : '#F2D08A',
          st.dropKind === 'HEAL' ? ['+', '*', '·'] : ['◆', '*', '◊']
        );
        sim.pickups.push({
          id: nextUid('pk'),
          kind: st.dropKind,
          x: st.x,
          y: st.y,
          char: st.dropKind === 'HEAL' ? '+' : '◆',
          value: st.dropValue,
          life: 20,
        });
        addFloatingText(
          st.x,
          st.y - 68,
          `${st.name} 파괴!`,
          st.dropKind === 'HEAL' ? '#7FB685' : '#F2D08A',
          true
        );
        grantExp(6);
        advanceQuests({
          type: 'BREAK_PROP',
          stageIndex: sim.stageIndex,
          propKind: st.kind,
        });
      }
    },
    [addFloatingText, advanceQuests, grantExp, spawnBurst, triggerShake]
  );

  const performWeaponAttack = useCallback(
    (targetWorldX?: number, targetWorldY?: number) => {
      const sim = simRef.current;
      if (sim.gameState !== 'PLAYING' || sim.hero.attackCooldownTimer > 0) return;

      const hero = sim.hero;
      const weapon = hero.weapon;

      if (targetWorldX !== undefined) {
        hero.facing = targetWorldX >= hero.x ? 1 : -1;
      }

      hero.attackCooldownTimer = weapon.cooldown;
      hero.attackAnimTimer = 0.22;
      hero.attackKind =
        weapon.isRanged || weapon.spawnsZone || weapon.allEnemyLightning ? 'CAST' : 'SLASH';

      if (weapon.allEnemyLightning) {
        soundEngine.critStrike();
        let bossDead = false;
        for (let i = sim.enemies.length - 1; i >= 0; i--) {
          const enemy = sim.enemies[i];
          applyHitToEnemy(enemy, weapon);
          if (enemy.hp <= 0) {
            if (enemy.isBoss) bossDead = true;
            handleEnemyKilled(enemy);
            sim.enemies.splice(i, 1);
          }
        }
        if (sim.enemies.length === 0) checkWaveCleared(bossDead);
      } else if (weapon.spawnsZone) {
        soundEngine.heal();
        let zx = hero.x + hero.facing * 130;
        let zy = hero.y;
        if (targetWorldX !== undefined && targetWorldY !== undefined) {
          zx = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, targetWorldX));
          zy = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, targetWorldY));
        } else if (sim.enemies.length > 0) {
          const nearest = [...sim.enemies].sort(
            (a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y)
          )[0];
          zx = nearest.x;
          zy = nearest.y;
        }
        sim.zones.push({
          id: nextUid('zone'),
          x: zx,
          y: zy,
          radius: 90,
          damagePerTick: Math.max(8, Math.round(weapon.damage * 0.52)),
          resonance: weapon.resonance,
          life: 2.6,
          maxLife: 2.6,
          tickTimer: 0.05,
        });
      } else if (weapon.isParabolic) {
        soundEngine.selectOperator();
        let dirX: number = hero.facing;
        let aimDy = 0;
        if (targetWorldX !== undefined && targetWorldY !== undefined) {
          dirX = targetWorldX >= hero.x ? 1 : -1;
          hero.facing = dirX as 1 | -1;
          aimDy = (targetWorldY - hero.y) * 0.6;
        } else if (sim.enemies.length > 0) {
          const nearest = [...sim.enemies].sort(
            (a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y)
          )[0];
          dirX = nearest.x >= hero.x ? 1 : -1;
          hero.facing = dirX as 1 | -1;
          aimDy = (nearest.y - hero.y) * 0.55;
        }

        const speeds = [
          { vx: dirX * 370, vy: -245 + aimDy },
          { vx: dirX * 450, vy: -175 + aimDy },
        ];
        for (const arc of speeds) {
          sim.projectiles.push({
            id: nextUid('proj'),
            fromPlayer: true,
            x: hero.x + dirX * 22,
            y: hero.y - 10,
            vx: arc.vx,
            vy: arc.vy,
            gravityY: 660,
            char: '~f~>',
            color: '#6FD1B8',
            damage: weapon.damage,
            radius: 30,
            life: 1.5,
            resonance: weapon.resonance,
            piercesArmor: true,
            stunsOnCrit: weapon.stunsOnCrit,
            op: weapon.op,
          });
        }
      } else if (weapon.isRanged) {
        soundEngine.selectOperator();
        let baseAngle = hero.facing === 1 ? 0 : Math.PI;
        if (targetWorldX !== undefined && targetWorldY !== undefined) {
          baseAngle = Math.atan2(targetWorldY - hero.y, targetWorldX - hero.x);
        } else if (sim.enemies.length > 0) {
          const nearest = [...sim.enemies].sort(
            (a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y)
          )[0];
          baseAngle = Math.atan2(nearest.y - hero.y, nearest.x - hero.x);
          hero.facing = nearest.x >= hero.x ? 1 : -1;
        }

        const count = Math.max(1, weapon.projectileCount);
        const offsets = count === 3 ? [-0.22, 0, 0.22] : [0];
        for (const off of offsets) {
          const ang = baseAngle + off;
          sim.projectiles.push({
            id: nextUid('proj'),
            fromPlayer: true,
            x: hero.x + Math.cos(ang) * 24,
            y: hero.y + Math.sin(ang) * 16,
            vx: Math.cos(ang) * 510,
            vy: Math.sin(ang) * 510,
            char: weapon.op === 'matrix' ? '[λ]' : hero.facing === 1 ? '─√*>' : '<*√─',
            color: weapon.op === 'matrix' ? '#9EB3C2' : '#A99BE0',
            damage: weapon.damage,
            radius: 28,
            life: 1.05,
            resonance: weapon.resonance,
            piercesArmor: weapon.piercesArmor,
            stunsOnCrit: weapon.stunsOnCrit,
            op: weapon.op,
          });
        }
      } else {
        sim.slashEffects.push({
          x: hero.x + hero.facing * 26,
          y: hero.y,
          facing: hero.facing,
          type: weapon.op === 'pow2' ? 'SHOCKWAVE' : 'SLASH',
          timer: 0.2,
          duration: 0.2,
          color: weapon.op === 'BASIC' ? '#A8A195' : '#E6E1D6',
        });

        let hitAny = false;
        const hitsPerSwing = weapon.hitCount;
        const deadBossFlag = { boss: false };

        for (let h = 0; h < hitsPerSwing; h++) {
          for (let i = sim.enemies.length - 1; i >= 0; i--) {
            const enemy = sim.enemies[i];
            const dx = enemy.x - hero.x;
            const dy = Math.abs(enemy.y - hero.y);
            const inFront =
              weapon.op === 'pow2'
                ? Math.abs(dx) <= weapon.range
                : dx * hero.facing >= -24 && Math.abs(dx) <= weapon.range;
            if (inFront && dy <= (weapon.op === 'pow2' ? 76 : 58)) {
              hitAny = true;
              applyHitToEnemy(enemy, weapon);
              if (enemy.hp <= 0) {
                if (enemy.isBoss) deadBossFlag.boss = true;
                handleEnemyKilled(enemy);
                sim.enemies.splice(i, 1);
              }
            }
          }
        }

        // Hit breakable natural trees and rocks in melee swing arc
        for (const st of sim.combatStructures) {
          if (st.hp <= 0) continue;
          const dxP = st.x - hero.x;
          const dyP = Math.abs(st.y - hero.y);
          const propInReach =
            weapon.op === 'pow2'
              ? Math.abs(dxP) <= weapon.range + st.radius * 0.5
              : dxP * hero.facing >= -24 && Math.abs(dxP) <= weapon.range + st.radius * 0.5;
          if (propInReach && dyP <= (weapon.op === 'pow2' ? 78 : 60)) {
            hitAny = true;
            damageCombatProp(st, weapon.damage);
          }
        }

        if (!hitAny) {
          soundEngine.normalStrike();
        }

        if (sim.enemies.length === 0 && hitAny) {
          checkWaveCleared(deadBossFlag.boss);
        }
      }

      if (weapon.op !== 'BASIC') {
        weapon.durability -= 1;
        if (weapon.durability <= 0) {
          addFloatingText(hero.x, hero.y - 68, '무기 내구도 소진!', '#9E978B');
          hero.weapon = createStarterWeapon(upgradesRef.current, hero.level);
        }
      }

      syncHudFromSim();
    },
    [addFloatingText, applyHitToEnemy, checkWaveCleared, damageCombatProp, handleEnemyKilled, syncHudFromSim]
  );

  const performDash = useCallback(() => {
    const sim = simRef.current;
    if (sim.gameState !== 'PLAYING' || sim.hero.dashCooldown > 0) return;

    const held = heldKeysRef.current;
    let dx = 0;
    let dy = 0;
    if (held.has('w') || held.has('arrowup')) dy -= 1;
    if (held.has('s') || held.has('arrowdown')) dy += 1;
    if (held.has('a') || held.has('arrowleft')) dx -= 1;
    if (held.has('d') || held.has('arrowright')) dx += 1;

    if (dx === 0 && dy === 0) {
      dx = sim.hero.facing;
    } else {
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
    }

    sim.hero.dashTimer = 0.18;
    sim.hero.dashCooldown = 1.1;
    sim.hero.invulnTimer = 0.25;
    sim.hero.dashVx = dx * 560;
    sim.hero.dashVy = dy * 420;
    soundEngine.shield();
    spawnBurst(sim.hero.x, sim.hero.y - 16, 8, '#8FB8C9', ['~', '·', '-']);

    const dodgedThreat = sim.enemies.some(
      (e) => e.windupTimer > 0 && Math.hypot(e.x - sim.hero.x, e.y - sim.hero.y) < 130
    );
    if (dodgedThreat) {
      statsRef.current = { ...statsRef.current, dodges: statsRef.current.dodges + 1 };
      setStats(statsRef.current);
      addFloatingText(sim.hero.x, sim.hero.y - 54, '회피!', '#8FB8C9');
      advanceQuests({ type: 'DODGE' });

      if (relicsRef.current.includes('DELTA_STONE')) {
        let bossDead = false;
        for (let i = sim.enemies.length - 1; i >= 0; i--) {
          const e = sim.enemies[i];
          if (Math.hypot(e.x - sim.hero.x, e.y - sim.hero.y) < 150) {
            e.hp = Math.max(0, e.hp - 14);
            e.hitFlashTimer = 0.14;
            addFloatingText(e.x, e.y - 45, 'Δ 충격 -14', '#C8A96E');
            if (e.hp <= 0) {
              if (e.isBoss) bossDead = true;
              handleEnemyKilled(e);
              sim.enemies.splice(i, 1);
            }
          }
        }
        if (sim.enemies.length === 0) checkWaveCleared(bossDead);
      }
    }

    syncHudFromSim();
  }, [
    addFloatingText,
    advanceQuests,
    checkWaveCleared,
    handleEnemyKilled,
    spawnBurst,
    syncHudFromSim,
  ]);

  const executeWeaponForge = useCallback(
    (idxA: number, op: Operator, idxB: number | null) => {
      const sim = simRef.current;
      if (sim.gameState !== 'PLAYING') return;

      const currentHand = handRef.current;
      const runeA = currentHand[idxA];
      const runeB = idxB !== null ? currentHand[idxB] : null;
      if (!runeA) return;

      const evalRes = evaluateExpression(runeA.value, op, runeB ? runeB.value : null);
      if (!evalRes.valid || evalRes.value === null) {
        soundEngine.invalidFormula();
        setStatusMessage(evalRes.reason || '유효하지 않은 수식입니다');
        if (idxB !== null) setSlotBIndex(null);
        else setSelectedOp(null);
        return;
      }

      setStatusMessage(null);

      const newWeapon = forgeWeaponFromEquation({
        op,
        value: evalRes.value,
        formulaText: `${evalRes.expressionText} = ${evalRes.value}`,
        forgeCount: sim.hero.forgeCount,
        relics: relicsRef.current,
        upgrades: upgradesRef.current,
        heroLevel: sim.hero.level,
      });

      sim.hero.weapon = newWeapon;
      sim.hero.forgeCount += 1;

      advanceQuests({ type: 'FORGE', op });

      const lowHpHeal = mindRulesRef.current.find((r) => r.id === 'LOW_HP_HEAL')?.enabled;
      if (lowHpHeal && sim.hero.hp < sim.hero.maxHp * 0.4) {
        sim.hero.hp = Math.min(sim.hero.maxHp, sim.hero.hp + 8);
        addFloatingText(sim.hero.x, sim.hero.y - 78, '+8 생존 회복', '#7FB685');
      }

      const tol = relicsRef.current.includes('APPROX_STONE') ? 1 : 0;
      const matchesTarget = sim.enemies.some((e) => Math.abs(evalRes.value! - e.target) <= tol);

      if (relicsRef.current.includes('EMPTY_SET_STONE') && (evalRes.value === 0 || matchesTarget)) {
        sim.hero.evasionCharges = Math.min(2, sim.hero.evasionCharges + 1);
      }

      if (matchesTarget) {
        soundEngine.critStrike();
        spawnBurst(sim.hero.x, sim.hero.y - 30, 14, '#F2D08A', ['*', '◆', '+']);
        addFloatingText(
          sim.hero.x,
          sim.hero.y - 62,
          `공명 무기 제련! [${evalRes.value}]`,
          '#F2D08A',
          true
        );
      } else {
        soundEngine.parry();
        spawnBurst(sim.hero.x, sim.hero.y - 30, 8, '#C8A96E', ['*', '+']);
        addFloatingText(sim.hero.x, sim.hero.y - 62, `제련: ${newWeapon.name}`, '#C8A96E');
      }

      statsRef.current = {
        ...statsRef.current,
        weaponsForged: statsRef.current.weaponsForged + 1,
        score: statsRef.current.score + 20,
      };
      setStats(statsRef.current);
      updateBestScore(statsRef.current.score);

      setSlotAIndex(null);
      setSelectedOp(null);
      setSlotBIndex(null);

      const remainingValues = currentHand
        .filter((_, idx) => idx !== idxA && idx !== idxB)
        .map((r) => r.value);
      const stageOps =
        endlessLoopRef.current > 0
          ? STAGES[STAGES.length - 1].unlockedOperators
          : STAGES[Math.min(sim.stageIndex, STAGES.length - 1)].unlockedOperators;

      const nextHand = refillHandEnsuringSolvable(
        remainingValues,
        sim.enemies.map((e) => e.target),
        stageOps,
        sim.stageIndex + endlessLoopRef.current,
        tol
      );
      setHand(nextHand);
      handRef.current = nextHand;
      syncHudFromSim();
    },
    [addFloatingText, advanceQuests, spawnBurst, syncHudFromSim, updateBestScore]
  );

  const handleSelectNumber = useCallback(
    (index: number) => {
      if (simRef.current.gameState !== 'PLAYING') return;
      soundEngine.clickRune();
      setStatusMessage(null);

      if (selectedOp && OPERATOR_META[selectedOp].unary) {
        executeWeaponForge(index, selectedOp, null);
        return;
      }

      if (slotAIndex === null) {
        setSlotAIndex(index);
        return;
      }
      if (slotAIndex === index) {
        setSlotAIndex(null);
        return;
      }
      if (selectedOp !== null) {
        executeWeaponForge(slotAIndex, selectedOp, index);
        return;
      }
      setSlotAIndex(index);
    },
    [executeWeaponForge, selectedOp, slotAIndex]
  );

  const handleSelectOperator = useCallback(
    (op: Operator) => {
      if (simRef.current.gameState !== 'PLAYING') return;
      soundEngine.selectOperator();
      setStatusMessage(null);

      if (OPERATOR_META[op].unary && slotAIndex !== null) {
        executeWeaponForge(slotAIndex, op, null);
        return;
      }
      setSelectedOp((prev) => (prev === op ? null : op));
    },
    [executeWeaponForge, slotAIndex]
  );

  const handleReroll = useCallback(() => {
    const sim = simRef.current;
    if (sim.gameState !== 'PLAYING' || sim.rerollCooldown > 0) return;

    soundEngine.clickRune();
    sim.rerollCooldown = 2.2;
    const ops =
      endlessLoopRef.current > 0
        ? STAGES[STAGES.length - 1].unlockedOperators
        : STAGES[Math.min(sim.stageIndex, STAGES.length - 1)].unlockedOperators;

    const target = sim.enemies[0]?.target ?? 10;
    const fresh = generateGuaranteedHandForTarget(
      target,
      ops,
      sim.stageIndex + endlessLoopRef.current
    );
    setHand(fresh);
    handRef.current = fresh;
    setSlotAIndex(null);
    setSelectedOp(null);
    setSlotBIndex(null);
    setStatusMessage(null);
    syncHudFromSim();
  }, [syncHudFromSim]);

  const handlePickRelic = useCallback(
    (relic: RelicDef) => {
      const sim = simRef.current;
      const nextRelics = [...relicsRef.current, relic.id];
      relicsRef.current = nextRelics;
      setRelics(nextRelics);
      setRelicChoices([]);

      const nextStage = sim.stageIndex + 1;
      if (nextStage >= 5 && sim.mode === 'ENDLESS') {
        endlessLoopRef.current += 1;
        enterVillage(0);
      } else {
        enterVillage(Math.min(nextStage, 5));
      }
    },
    [enterVillage]
  );

  const startWorldBattle = useCallback(
    (stageIdx: number) => {
      const reachable = isWorldRegionReachable(
        stageIdx,
        clearedChaptersRef.current,
        upgradesRef.current.graphUnlocked,
        questStateRef.current,
        Boolean(upgradesRef.current.hasInfinityEye)
      );
      const qStats = getWorldQuestStats(
        stageIdx,
        questStateRef.current,
        clearedChaptersRef.current
      );
      if (!reachable || !qStats.battleUnlocked) {
        soundEngine.invalidFormula();
        addFloatingText(
          simRef.current.hero.x,
          simRef.current.hero.y - 68,
          !reachable
            ? stageIdx === 4
              ? '제4장 완주 후 「무한을 직시하는 눈(∞)」을 획득하세요!'
              : '이전 월드를 먼저 클리어하세요!'
            : '마을에서 ★ 메인 퀘스트를 수락해야 전장이 열립니다!',
          '#FF9C94',
          true
        );
        return;
      }

      setActiveNpcId(null);
      setWorldSelectOpen(false);
      heldKeysRef.current.clear();
      const sim = simRef.current;
      const levelHpBonus = (sim.hero.level - 1) * 12;
      sim.gameState = 'PLAYING';
      sim.villageBubble = null;
      sim.hero.x = 240;
      sim.hero.y = 368;
      sim.hero.facing = 1;
      sim.battleCameraX = 0;
      sim.speedBoostTimer = 0;
      sim.combatStructures = createCombatStructuresForStage(stageIdx);
      sim.hazardZones = [];
      sim.hero.maxHp = 100 + upgradesRef.current.maxHpBonus + levelHpBonus;
      sim.hero.hp = sim.hero.maxHp;
      sim.hero.maxShield = Math.max(40, 40 + upgradesRef.current.startShieldBonus);
      sim.hero.shield = Math.min(sim.hero.maxShield, upgradesRef.current.startShieldBonus);
      sim.hero.weapon = createStarterWeapon(upgradesRef.current, sim.hero.level);
      setGameState('PLAYING');
      startNextWave(stageIdx, 0, true);
    },
    [addFloatingText, startNextWave]
  );

  const interactNearestNpc = useCallback(
    (clickWorldX?: number, clickWorldY?: number) => {
      const sim = simRef.current;
      if (sim.gameState !== 'VILLAGE') return;

      const village = WORLD_VILLAGES[sim.villageStageIndex] || WORLD_VILLAGES[0];
      const structures = village.structures || [];

      let targetNpc: VillageNpc | null = null;
      let targetStruct: VillageStructure | null = null;
      let bestDist = clickWorldX !== undefined ? 82 : 90;

      for (const npc of village.npcs) {
        const d =
          clickWorldX !== undefined && clickWorldY !== undefined
            ? Math.hypot(clickWorldX - npc.x, clickWorldY - (npc.y - 24))
            : Math.hypot(sim.hero.x - npc.x, sim.hero.y - npc.y);
        if (d < bestDist) {
          bestDist = d;
          targetNpc = npc;
          targetStruct = null;
        }
      }

      for (const st of structures) {
        const d =
          clickWorldX !== undefined && clickWorldY !== undefined
            ? Math.hypot(clickWorldX - st.x, clickWorldY - (st.y - 28))
            : Math.hypot(sim.hero.x - st.x, sim.hero.y - st.y);
        if (d < bestDist) {
          bestDist = d;
          targetStruct = st;
          targetNpc = null;
        }
      }

      if (!targetNpc && !targetStruct) {
        sim.villageBubble = null;
        return;
      }

      if (targetNpc) {
        heldKeysRef.current.clear();
        const hasQuests = Boolean(targetNpc.questIds && targetNpc.questIds.length > 0);
        if (targetNpc.kind === 'EXTRA' && !hasQuests) {
          if (sim.villageBubble && sim.villageBubble.speaker === targetNpc.name) {
            const revealTime = Math.min(1.2, Math.max(0.4, sim.villageBubble.text.length * 0.02));
            if (sim.villageBubble.timer < revealTime) {
              sim.villageBubble.timer = revealTime;
            } else {
              sim.villageBubble = null;
            }
            return;
          }
          soundEngine.clickRune();
          sim.villageBubble = {
            speaker: targetNpc.name,
            speakerFace: targetNpc.face,
            text: targetNpc.greeting,
            accentColor: village.accentColor,
            worldX: targetNpc.x,
            worldY: targetNpc.y,
            timer: 0,
            duration: 7.5,
          };
          return;
        }
        sim.villageBubble = null;
        soundEngine.clickRune();
        setActiveNpcId(targetNpc.id);
        return;
      }

      if (targetStruct) {
        heldKeysRef.current.clear();
        if (targetStruct.actionKind === 'CAMPFIRE') {
          sim.villageBubble = null;
          sim.hero.hp = sim.hero.maxHp;
          soundEngine.heal();
          addFloatingText(sim.hero.x, sim.hero.y - 58, '모닥불 휴식 · 체력 회복!', '#7FB685', true);
          syncHudFromSim();
          saveCurrentRun(undefined, true);
        } else if (targetStruct.actionKind === 'SMITH') {
          sim.villageBubble = null;
          const smith = village.npcs.find((n) => n.kind === 'SMITH');
          if (smith) {
            soundEngine.clickRune();
            setActiveNpcId(smith.id);
          }
        } else if (targetStruct.actionKind === 'SHOP') {
          sim.villageBubble = null;
          const shop = village.npcs.find((n) => n.kind === 'SHOP');
          if (shop) {
            soundEngine.clickRune();
            setActiveNpcId(shop.id);
          }
        } else if (targetStruct.actionKind === 'DUMMY') {
          sim.villageBubble = null;
          sim.hero.facing = targetStruct.x >= sim.hero.x ? 1 : -1;
          sim.hero.attackAnimTimer = 0.22;
          sim.dummyHitTimer = 0.26;
          const dmg = sim.hero.weapon.damage;
          sim.dummyLastDmg = dmg;
          soundEngine.normalStrike();
          spawnBurst(targetStruct.x, targetStruct.y - 28, 10, '#F2D08A', ['*', '×', '+']);
          addFloatingText(targetStruct.x, targetStruct.y - 68, `-${dmg} 시험 타격!`, '#F2D08A', true);
        } else if (targetStruct.actionKind === 'WORLD_EXIT') {
          sim.villageBubble = null;
          soundEngine.clickRune();
          setWorldSelectOpen(true);
        } else if (targetStruct.actionKind === 'LORE') {
          const title = targetStruct.loreTitle || targetStruct.name;
          if (sim.villageBubble && sim.villageBubble.speaker === title) {
            const revealTime = Math.min(1.2, Math.max(0.4, sim.villageBubble.text.length * 0.02));
            if (sim.villageBubble.timer < revealTime) {
              sim.villageBubble.timer = revealTime;
            } else {
              sim.villageBubble = null;
            }
            return;
          }
          soundEngine.clickRune();
          sim.villageBubble = {
            speaker: title,
            speakerFace: '◈',
            text: targetStruct.loreBody || '',
            accentColor: village.accentColor,
            worldX: targetStruct.x,
            worldY: targetStruct.y,
            timer: 0,
            duration: 8.5,
          };
        }
      }
    },
    [addFloatingText, saveCurrentRun, spawnBurst, syncHudFromSim]
  );

  // Main 60fps simulation tick
  const onSimTick = useCallback(
    (dt: number) => {
      const sim = simRef.current;

      if (sim.gameState === 'TITLE_MENU') {
        sim.titleTime += dt;
        sim.scrollX += 24 * dt;
        return;
      }

      if (sim.gameState === 'CUTSCENE' && sim.storySequence) {
        const seq = sim.storySequence;
        seq.beatTimer += dt;
        seq.totalTimer += dt;

        // Hold Space to skip cutscene / raft travel
        if (heldKeysRef.current.has(' ')) {
          seq.skipHoldTimer = (seq.skipHoldTimer ?? 0) + dt;
          if (seq.skipHoldTimer >= 0.65) {
            soundEngine.selectOperator();
            completeStorySequence();
            return;
          }
        } else if ((seq.skipHoldTimer ?? 0) > 0) {
          seq.skipHoldTimer = Math.max(0, (seq.skipHoldTimer ?? 0) - dt * 2.5);
        }

        const beat = seq.beats[seq.beatIndex];
        if (beat) {
          if (seq.kind === 'PROLOGUE' && beat.scenePhase >= 2 && sim.biome !== 'WOODS') {
            sim.biome = 'WOODS';
          }
          if (seq.kind === 'RAFT_TRAVEL' && beat.scenePhase >= 1) {
            const destVillage = WORLD_VILLAGES[seq.toStageIndex ?? seq.stageIndex];
            if (destVillage && sim.biome !== destVillage.biome) {
              sim.biome = destVillage.biome;
              sim.accentColor = destVillage.accentColor;
            }
          }
          if (seq.beatTimer >= beat.duration) {
            advanceStoryBeat();
          }
        } else {
          completeStorySequence();
        }
        return;
      }

      if (sim.gameState === 'VILLAGE') {
        const village = WORLD_VILLAGES[sim.villageStageIndex] || WORLD_VILLAGES[0];
        const worldW = village.worldWidth || 2800;

        if (sim.dummyHitTimer > 0) {
          sim.dummyHitTimer = Math.max(0, sim.dummyHitTimer - dt);
        }
        if (sim.hero.attackAnimTimer > 0) {
          sim.hero.attackAnimTimer = Math.max(0, sim.hero.attackAnimTimer - dt);
        }
        if (sim.villageBubble) {
          sim.villageBubble.timer += dt;
          if (
            sim.villageBubble.timer >= sim.villageBubble.duration ||
            Math.hypot(sim.hero.x - sim.villageBubble.worldX, sim.hero.y - sim.villageBubble.worldY) > 250
          ) {
            sim.villageBubble = null;
          }
        }

        for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
          sim.floatingTexts[i].life -= dt;
          sim.floatingTexts[i].y += sim.floatingTexts[i].vy * dt;
          if (sim.floatingTexts[i].life <= 0) sim.floatingTexts.splice(i, 1);
        }

        for (const pt of sim.particles) {
          if (!pt.active) continue;
          pt.life -= dt;
          if (pt.life <= 0) {
            pt.active = false;
            continue;
          }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += 320 * dt;
        }

        if (
          activeNpcIdRef.current ||
          mindModalOpenRef.current ||
          worldSelectOpenRef.current
        ) {
          sim.hero.isMoving = false;
          return;
        }

        const held = heldKeysRef.current;
        let mx = 0;
        let my = 0;
        if (held.has('w') || held.has('arrowup')) my -= 1;
        if (held.has('s') || held.has('arrowdown')) my += 1;
        if (held.has('a') || held.has('arrowleft')) mx -= 1;
        if (held.has('d') || held.has('arrowright')) mx += 1;

        if (mx !== 0 || my !== 0) {
          const len = Math.hypot(mx, my);
          mx /= len;
          my /= len;
          sim.hero.x += mx * (HERO_SPEED * 1.15) * dt;
          sim.hero.y += my * (HERO_SPEED * 0.72) * dt;
          if (mx !== 0) sim.hero.facing = mx > 0 ? 1 : -1;
          sim.hero.isMoving = true;
          sim.hero.walkPhase += dt;
        } else {
          sim.hero.isMoving = false;
        }

        sim.hero.x = Math.max(48, Math.min(worldW - 48, sim.hero.x));
        sim.hero.y = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, sim.hero.y));

        const targetCamX = Math.max(0, Math.min(worldW - 1000, sim.hero.x - 420));
        sim.villageCameraX += (targetCamX - sim.villageCameraX) * Math.min(1, dt * 8);

        if (sim.hero.x >= worldW - 115) {
          heldKeysRef.current.clear();
          sim.hero.isMoving = false;
          if (!worldSelectOpenRef.current) {
            soundEngine.selectOperator();
          }
          worldSelectOpenRef.current = true;
          setWorldSelectOpen(true);
        }
        return;
      }

      if (sim.gameState !== 'PLAYING') {
        sim.shakeTimer = 0;
        sim.shakeIntensity = 0;
        sim.hitstopTimer = 0;
        return;
      }

      if (!settingsRef.current.screenShake) {
        sim.shakeTimer = 0;
        sim.shakeIntensity = 0;
      } else if (sim.shakeTimer > 0) {
        sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
      }

      if (mindModalOpenRef.current) {
        return;
      }

      if (sim.hitstopTimer > 0) {
        sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
        return;
      }

      if (sim.speedBoostTimer > 0) {
        sim.speedBoostTimer = Math.max(0, sim.speedBoostTimer - dt);
      }

      let hudDirty = false;
      const hero = sim.hero;

      const hurtHero = (rawDamage: number): boolean => {
        if (hero.invulnTimer > 0) return false;
        if (hero.evasionCharges > 0) {
          hero.evasionCharges -= 1;
          soundEngine.parry();
          addFloatingText(hero.x, hero.y - 52, '∅ 회피!', '#C8A96E', true);
          hudDirty = true;
          return false;
        }
        soundEngine.playerHurt();
        hero.hitFlashTimer = 0.2;
        hero.invulnTimer = 0.36;
        triggerShake(0.18, 5.5);

        let incoming = rawDamage;
        if (hero.shield > 0) {
          const absorbed = Math.min(hero.shield, incoming);
          hero.shield -= absorbed;
          incoming -= absorbed;
        }
        hero.hp = Math.max(0, hero.hp - incoming);
        addFloatingText(hero.x, hero.y - 50, `-${rawDamage}`, '#FF7B72');
        hudDirty = true;
        if (hero.hp <= 0) {
          sim.shakeTimer = 0;
          sim.shakeIntensity = 0;
          sim.hitstopTimer = 0;
          sim.gameState = 'GAME_OVER';
          setGameState('GAME_OVER');
          syncHudFromSim();
          return true;
        }
        return false;
      };

      const cdRate = sim.speedBoostTimer > 0 ? 1.45 : 1.0;
      if (hero.attackCooldownTimer > 0) hero.attackCooldownTimer = Math.max(0, hero.attackCooldownTimer - dt * cdRate);
      if (hero.attackAnimTimer > 0) hero.attackAnimTimer = Math.max(0, hero.attackAnimTimer - dt);
      if (hero.hitFlashTimer > 0) hero.hitFlashTimer = Math.max(0, hero.hitFlashTimer - dt);
      if (hero.invulnTimer > 0) hero.invulnTimer = Math.max(0, hero.invulnTimer - dt);

      if (hero.dashCooldown > 0) {
        hero.dashCooldown = Math.max(0, hero.dashCooldown - dt);
        if (Math.floor((hero.dashCooldown + dt) * 10) !== Math.floor(hero.dashCooldown * 10)) hudDirty = true;
      }
      if (sim.rerollCooldown > 0) {
        sim.rerollCooldown = Math.max(0, sim.rerollCooldown - dt);
        if (Math.floor((sim.rerollCooldown + dt) * 5) !== Math.floor(sim.rerollCooldown * 5)) hudDirty = true;
      }

      const held = heldKeysRef.current;
      const moveMult = sim.speedBoostTimer > 0 ? 1.35 : 1.0;
      if (hero.dashTimer > 0) {
        hero.dashTimer = Math.max(0, hero.dashTimer - dt);
        hero.x += hero.dashVx * dt;
        hero.y += hero.dashVy * dt;
        sim.afterimages.push({ x: hero.x, y: hero.y, timer: 0.18, duration: 0.18 });
      } else {
        let mx = 0;
        let my = 0;
        if (held.has('w') || held.has('arrowup')) my -= 1;
        if (held.has('s') || held.has('arrowdown')) my += 1;
        if (held.has('a') || held.has('arrowleft')) mx -= 1;
        if (held.has('d') || held.has('arrowright')) mx += 1;

        if (mx !== 0 || my !== 0) {
          const len = Math.hypot(mx, my);
          mx /= len;
          my /= len;
          hero.x += mx * HERO_SPEED * moveMult * dt;
          hero.y += my * (HERO_SPEED * 0.72 * moveMult) * dt;
          if (mx !== 0) hero.facing = mx > 0 ? 1 : -1;
          hero.isMoving = true;
          hero.walkPhase += dt;
          sim.scrollX += mx * 38 * dt;
        } else {
          hero.isMoving = false;
        }
      }

      hero.x = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, hero.x));
      hero.y = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, hero.y));

      const targetBattleCamX = Math.max(0, Math.min(BATTLE_WIDTH - 1000, hero.x - 420));
      sim.battleCameraX += (targetBattleCamX - sim.battleCameraX) * Math.min(1, dt * 8);

      // Update breakable TREE / ROCK visual hit-flash and wobble timers
      for (const st of sim.combatStructures) {
        if (st.hitFlashTimer > 0) st.hitFlashTimer = Math.max(0, st.hitFlashTimer - dt);
        if (st.shakeTimer > 0) st.shakeTimer = Math.max(0, st.shakeTimer - dt);
      }

      // Tick & Detonate Telegraphed Boss HazardZones
      for (let i = sim.hazardZones.length - 1; i >= 0; i--) {
        const hz = sim.hazardZones[i];
        hz.delay -= dt;

        if (hz.pullStrength) {
          const pdx = hz.x - hero.x;
          const pdy = hz.y - hero.y;
          const pdist = Math.hypot(pdx, pdy) || 1;
          if (pdist > 14 && pdist < 420) {
            hero.x = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, hero.x + (pdx / pdist) * hz.pullStrength * dt));
            hero.y = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, hero.y + (pdy / pdist) * hz.pullStrength * 0.55 * dt));
          }
        }

        const autoDash = mindRulesRef.current.find((r) => r.id === 'AUTO_DASH')?.enabled;
        const heroInside =
          hz.shape === 'CIRCLE'
            ? Math.hypot(hero.x - hz.x, hero.y - hz.y) <= hz.radius
            : hz.shape === 'BEAM_H'
            ? Math.abs(hero.x - hz.x) <= (hz.halfW ?? 420) && Math.abs(hero.y - hz.y) <= (hz.halfH ?? 30)
            : Math.abs(hero.x - hz.x) <= (hz.halfW ?? 38);

        if (autoDash && hz.delay <= 0.22 && heroInside && hero.dashCooldown <= 0) {
          performDash();
        }

        if (hz.delay <= 0) {
          soundEngine.critStrike();
          triggerShake(0.16, 4.5);
          spawnBurst(hz.x, hz.y - 14, hz.shape === 'CIRCLE' ? 14 : 18, hz.color, ['*', '!', '×', 'Ω']);
          sim.hazardZones.splice(i, 1);
          if (heroInside) {
            if (hurtHero(hz.damage)) return;
          }
        }
      }

      if (held.has(' ') && hero.attackCooldownTimer <= 0) {
        performWeaponAttack();
      } else if (
        mindRulesRef.current.find((r) => r.id === 'AUTO_ATTACK')?.enabled &&
        hero.attackCooldownTimer <= 0 &&
        sim.enemies.length > 0
      ) {
        const nearest = sim.enemies.find(
          (e) => Math.hypot(e.x - hero.x, e.y - hero.y) <= hero.weapon.range + 15
        );
        if (nearest) {
          hero.facing = nearest.x >= hero.x ? 1 : -1;
          performWeaponAttack();
        }
      }

      if (sim.waveClearDelay > 0) {
        sim.scrollX += 210 * dt;
        hero.walkPhase += dt;
        hero.isMoving = true;
        sim.waveClearDelay -= dt;
        if (sim.waveClearDelay <= 0) {
          const stage = STAGES[Math.min(sim.stageIndex, STAGES.length - 1)];
          const nextWave = sim.waveIndex + 1;
          if (nextWave <= stage.wavesCount) {
            startNextWave(sim.stageIndex, nextWave, true);
          }
        }
      }

      let bossKilledByZone = false;
      for (let i = sim.zones.length - 1; i >= 0; i--) {
        const z = sim.zones[i];
        z.life -= dt;
        z.tickTimer -= dt;
        if (z.tickTimer <= 0) {
          z.tickTimer = 0.45;
          for (let j = sim.enemies.length - 1; j >= 0; j--) {
            const enemy = sim.enemies[j];
            if (Math.hypot(enemy.x - z.x, enemy.y - z.y) <= z.radius) {
              const tempWeapon: ForgedWeapon = {
                ...hero.weapon,
                op: 'integ',
                damage: z.damagePerTick,
                resonance: z.resonance,
                healOnHit: 0,
                shieldOnHit: 0,
              };
              applyHitToEnemy(enemy, tempWeapon);
              if (enemy.hp <= 0) {
                if (enemy.isBoss) bossKilledByZone = true;
                handleEnemyKilled(enemy);
                sim.enemies.splice(j, 1);
              }
            }
          }
          for (const st of sim.combatStructures) {
            if (st.hp > 0 && Math.hypot(st.x - z.x, st.y - z.y) <= z.radius + st.radius * 0.4) {
              damageCombatProp(st, z.damagePerTick);
            }
          }
        }
        if (z.life <= 0) sim.zones.splice(i, 1);
      }
      if (bossKilledByZone && sim.enemies.length === 0) {
        checkWaveCleared(true);
      }

      for (let i = sim.afterimages.length - 1; i >= 0; i--) {
        sim.afterimages[i].timer -= dt;
        if (sim.afterimages[i].timer <= 0) sim.afterimages.splice(i, 1);
      }

      for (const pt of sim.particles) {
        if (!pt.active) continue;
        pt.life -= dt;
        if (pt.life <= 0) {
          pt.active = false;
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
      }

      for (let i = sim.floatingTexts.length - 1; i >= 0; i--) {
        sim.floatingTexts[i].life -= dt;
        sim.floatingTexts[i].y += sim.floatingTexts[i].vy * dt;
        if (sim.floatingTexts[i].life <= 0) sim.floatingTexts.splice(i, 1);
      }

      for (let i = sim.slashEffects.length - 1; i >= 0; i--) {
        sim.slashEffects[i].timer -= dt;
        if (sim.slashEffects[i].timer <= 0) sim.slashEffects.splice(i, 1);
      }

      for (let i = sim.pickups.length - 1; i >= 0; i--) {
        const pk = sim.pickups[i];
        pk.life -= dt;
        if (pk.life <= 0) {
          sim.pickups.splice(i, 1);
          continue;
        }
        if (Math.hypot(pk.x - hero.x, pk.y - hero.y) < 38) {
          if (pk.kind === 'HEAL') {
            hero.hp = Math.min(hero.maxHp, hero.hp + pk.value);
            soundEngine.heal();
            addFloatingText(hero.x, hero.y - 54, `+${pk.value} HP`, '#7FB685');
          } else {
            const nextShards = shardsRef.current + pk.value;
            shardsRef.current = nextShards;
            setShards(nextShards);
            soundEngine.clickRune();
            addFloatingText(hero.x, hero.y - 54, `+${pk.value} ◆ 파편`, '#F2D08A');
          }
          sim.pickups.splice(i, 1);
          hudDirty = true;
        }
      }

      let bossKilledByProj = false;
      for (let i = sim.projectiles.length - 1; i >= 0; i--) {
        const proj = sim.projectiles[i];
        proj.life -= dt;
        if (proj.gravityY) {
          proj.vy += proj.gravityY * dt;
        }
        if (proj.waveAmp && proj.waveFreq) {
          proj.wavePhase = (proj.wavePhase ?? 0) + proj.waveFreq * dt;
          proj.y += Math.cos(proj.wavePhase) * proj.waveAmp * dt;
        }
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;
        const minY = proj.gravityY ? 120 : 240;
        if (proj.life <= 0 || proj.x < 0 || proj.x > BATTLE_WIDTH || proj.y < minY || proj.y > 495) {
          sim.projectiles.splice(i, 1);
          continue;
        }

        if (proj.fromPlayer) {
          let hit = false;
          for (let j = sim.enemies.length - 1; j >= 0; j--) {
            const enemy = sim.enemies[j];
            if (Math.hypot(proj.x - enemy.x, proj.y - enemy.y) < proj.radius + 18) {
              hit = true;
              const tempWeapon: ForgedWeapon = {
                ...hero.weapon,
                op: proj.op,
                damage: proj.damage,
                resonance: proj.resonance,
                piercesArmor: proj.piercesArmor,
                stunsOnCrit: proj.stunsOnCrit,
              };
              applyHitToEnemy(enemy, tempWeapon);
              if (enemy.hp <= 0) {
                if (enemy.isBoss) bossKilledByProj = true;
                handleEnemyKilled(enemy);
                sim.enemies.splice(j, 1);
              }
              break;
            }
          }

          if (!hit) {
            for (const st of sim.combatStructures) {
              if (st.hp > 0 && Math.hypot(proj.x - st.x, proj.y - st.y) <= st.radius + 14) {
                hit = true;
                damageCombatProp(st, proj.damage);
                break;
              }
            }
          }

          if (hit) sim.projectiles.splice(i, 1);
        } else {
          if (Math.hypot(proj.x - hero.x, proj.y - hero.y) < 28) {
            sim.projectiles.splice(i, 1);
            if (hurtHero(proj.damage)) return;
          }
        }
      }

      if (
        bossKilledByProj ||
        (sim.enemies.length === 0 && sim.waveClearDelay === 0 && sim.gameState === 'PLAYING')
      ) {
        if (sim.enemies.length === 0) checkWaveCleared(bossKilledByProj);
      }

      for (const enemy of sim.enemies) {
        if (enemy.hitFlashTimer > 0) enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
        if (enemy.hurtOffsetX !== 0) {
          const sign = Math.sign(enemy.hurtOffsetX);
          enemy.hurtOffsetX -= sign * 85 * dt;
          if (Math.sign(enemy.hurtOffsetX) !== sign) enemy.hurtOffsetX = 0;
        }

        if (enemy.stunTimer > 0) {
          enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
          continue;
        }

        if (enemy.dashTimer && enemy.dashTimer > 0) {
          enemy.dashTimer = Math.max(0, enemy.dashTimer - dt);
          enemy.x = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, enemy.x + (enemy.dashVx ?? 0) * dt));
          enemy.y = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, enemy.y + (enemy.dashVy ?? 0) * dt));
          if (Math.hypot(hero.x - enemy.x, hero.y - enemy.y) < 42) {
            if (hurtHero(Math.round(enemy.baseAtk * 1.15))) return;
          }
          continue;
        }

        const dx = hero.x - enemy.x;
        const dy = hero.y - enemy.y;
        const dist = Math.hypot(dx, dy) || 1;
        enemy.facing = dx >= 0 ? 1 : -1;

        if (enemy.windupTimer > 0) {
          enemy.windupTimer -= dt;

          const autoDash = mindRulesRef.current.find((r) => r.id === 'AUTO_DASH')?.enabled;
          if (
            autoDash &&
            enemy.windupTimer <= 0.2 &&
            hero.dashCooldown <= 0 &&
            Math.hypot(hero.x - enemy.telegraphX, hero.y - enemy.telegraphY) <= enemy.telegraphRadius
          ) {
            performDash();
          }

          if (enemy.windupTimer <= 0) {
            enemy.windupTimer = 0;
            enemy.attackTimer = enemy.attackCooldown;

            if (enemy.isBoss) {
              const pIdx = enemy.patternCount ?? 0;
              enemy.patternCount = (pIdx + 1) % 3;

              // Boss Phase Summon under 60% HP (Exp Lord & Omega)
              if (!enemy.summonUsed && enemy.hp < enemy.maxHp * 0.6 && sim.enemies.length < 3) {
                if (enemy.kind === 'BOSS_EXP' || enemy.kind === 'BOSS_OMEGA') {
                  enemy.summonUsed = true;
                  const summonKind = enemy.kind === 'BOSS_EXP' ? 'SPIDER' : 'VOID_SHADE';
                  addFloatingText(
                    enemy.x,
                    enemy.y - 90,
                    enemy.kind === 'BOSS_EXP' ? '⚠ 2ⁿ 증식 분열!' : '⚠ 공허 사도 소환!',
                    '#FFE39C',
                    true
                  );
                  sim.enemies.push({
                    uid: nextUid('min'),
                    kind: summonKind,
                    name: enemy.kind === 'BOSS_EXP' ? '분열된 제곱 거미' : '공허의 파편',
                    hp: 42 + sim.stageIndex * 8,
                    maxHp: 42 + sim.stageIndex * 8,
                    armor: 0,
                    maxArmor: 0,
                    target: enemy.kind === 'BOSS_EXP' ? 8 : 10,
                    x: Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, enemy.x + (hero.x > enemy.x ? 90 : -90))),
                    y: enemy.y,
                    facing: enemy.facing,
                    speed: 135,
                    preferredRange: enemy.kind === 'BOSS_EXP' ? 82 : 250,
                    isRangedEnemy: enemy.kind === 'BOSS_OMEGA',
                    baseAtk: Math.max(8, Math.round(enemy.baseAtk * 0.65)),
                    attackCooldown: 2.2,
                    attackTimer: 1.2,
                    windupDuration: 0.85,
                    windupTimer: 0,
                    telegraphX: 0,
                    telegraphY: 0,
                    telegraphRadius: 50,
                    hitFlashTimer: 0,
                    hurtOffsetX: 0,
                    stunTimer: 0,
                    isBoss: false,
                  });
                }
              }

              // Execute Unique Boss Signatures!
              if (enemy.kind === 'BOSS_PI') {
                if (pIdx === 0) {
                  // Decimal Fan Barrage (3, 1, 4, 1, 5)
                  const digits = ['3', '1', '4', '1', '5'];
                  const baseAng = Math.atan2(dy, dx);
                  digits.forEach((d, idx) => {
                    const ang = baseAng + (idx - 2) * 0.2;
                    sim.projectiles.push({
                      id: nextUid('bproj'),
                      fromPlayer: false,
                      x: enemy.x,
                      y: enemy.y,
                      vx: Math.cos(ang) * 320,
                      vy: Math.sin(ang) * 320,
                      char: `[${d}]`,
                      color: '#F2D08A',
                      damage: enemy.baseAtk,
                      radius: 18,
                      life: 2.6,
                      resonance: null,
                      piercesArmor: false,
                      stunsOnCrit: false,
                      op: 'BASIC',
                    });
                  });
                } else if (pIdx === 1) {
                  // Circular Radius Shockwave (telegraphed ring burst)
                  spawnBurst(enemy.x, enemy.y - 16, 22, '#FF7B72', ['π', '○', '*']);
                  if (dist <= 165 && hero.invulnTimer <= 0) {
                    if (hurtHero(Math.round(enemy.baseAtk * 1.25))) return;
                  }
                } else {
                  // Surveyor Charge Dash
                  const ang = Math.atan2(dy, dx);
                  enemy.dashTimer = 0.42;
                  enemy.dashVx = Math.cos(ang) * 620;
                  enemy.dashVy = Math.sin(ang) * 260;
                  soundEngine.bossWarning();
                }
              } else if (enemy.kind === 'BOSS_EXP') {
                if (pIdx === 0) {
                  // Exponential 2^n Split Volley (4 fast crystal darts)
                  const baseAng = Math.atan2(dy, dx);
                  [-0.28, -0.1, 0.1, 0.28].forEach((off) => {
                    const ang = baseAng + off;
                    sim.projectiles.push({
                      id: nextUid('bproj'),
                      fromPlayer: false,
                      x: enemy.x,
                      y: enemy.y,
                      vx: Math.cos(ang) * 355,
                      vy: Math.sin(ang) * 355,
                      char: '2ⁿ◊',
                      color: '#8FB8C9',
                      damage: enemy.baseAtk,
                      radius: 18,
                      life: 2.5,
                      resonance: null,
                      piercesArmor: false,
                      stunsOnCrit: false,
                      op: 'BASIC',
                    });
                  });
                } else if (pIdx === 1) {
                  // Triple Crystal Eruption already telegraphed in HazardZones!
                  soundEngine.selectOperator();
                } else {
                  // Exponential Leap Slam
                  const ang = Math.atan2(dy, dx);
                  enemy.dashTimer = 0.36;
                  enemy.dashVx = Math.cos(ang) * 580;
                  enemy.dashVy = Math.sin(ang) * 300;
                }
              } else if (enemy.kind === 'BOSS_INTEGRAL') {
                if (pIdx === 0) {
                  // Parabolic Waterfall Rain
                  for (let k = -2; k <= 2; k++) {
                    sim.projectiles.push({
                      id: nextUid('bproj'),
                      fromPlayer: false,
                      x: enemy.x,
                      y: enemy.y - 18,
                      vx: (dx >= 0 ? 1 : -1) * (200 + Math.abs(k) * 75) + k * 40,
                      vy: -280 - (2 - Math.abs(k)) * 45,
                      gravityY: 640,
                      char: '~∫~',
                      color: '#D49A6A',
                      damage: enemy.baseAtk,
                      radius: 22,
                      life: 2.1,
                      resonance: null,
                      piercesArmor: false,
                      stunsOnCrit: false,
                      op: 'BASIC',
                    });
                  }
                } else {
                  // Vortex / Vertical Band already telegraphed in HazardZones + mild shot
                  const ang = Math.atan2(dy, dx);
                  sim.projectiles.push({
                    id: nextUid('bproj'),
                    fromPlayer: false,
                    x: enemy.x,
                    y: enemy.y,
                    vx: Math.cos(ang) * 310,
                    vy: Math.sin(ang) * 310,
                    char: '∂/∫',
                    color: '#E6C27A',
                    damage: enemy.baseAtk,
                    radius: 22,
                    life: 2.4,
                    resonance: null,
                    piercesArmor: false,
                    stunsOnCrit: false,
                    op: 'BASIC',
                  });
                }
              } else if (enemy.kind === 'BOSS_MATRIX') {
                if (pIdx === 0) {
                  // Teleport Flank + 4-way [λ] Cross!
                  const flankX = hero.x + (hero.x > 1000 ? -340 : 340);
                  spawnBurst(enemy.x, enemy.y - 20, 14, '#9EB3C2', ['[', 'λ', ']']);
                  enemy.x = Math.max(ARENA_MIN_X + 40, Math.min(ARENA_MAX_X - 40, flankX));
                  spawnBurst(enemy.x, enemy.y - 20, 14, '#9EB3C2', ['[', 'λ', ']']);
                  [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].forEach((ang) => {
                    sim.projectiles.push({
                      id: nextUid('bproj'),
                      fromPlayer: false,
                      x: enemy.x,
                      y: enemy.y,
                      vx: Math.cos(ang) * 320,
                      vy: Math.sin(ang) * 240,
                      char: '[λ]',
                      color: '#9EB3C2',
                      damage: enemy.baseAtk,
                      radius: 20,
                      life: 2.4,
                      resonance: null,
                      piercesArmor: false,
                      stunsOnCrit: false,
                      op: 'BASIC',
                    });
                  });
                } else if (pIdx === 1) {
                  // Laser Cross Hazards already telegraphed!
                  soundEngine.selectOperator();
                } else {
                  // Matrix Determinant Armor Regen (+10) & Volley
                  enemy.armor = Math.min(enemy.maxArmor, enemy.armor + 10);
                  addFloatingText(enemy.x, enemy.y - 76, 'det(A) 방어막 +10!', '#8FB8C9', true);
                  const baseAng = Math.atan2(dy, dx);
                  [-0.18, 0, 0.18].forEach((off) => {
                    sim.projectiles.push({
                      id: nextUid('bproj'),
                      fromPlayer: false,
                      x: enemy.x,
                      y: enemy.y,
                      vx: Math.cos(baseAng + off) * 345,
                      vy: Math.sin(baseAng + off) * 345,
                      char: '⊗',
                      color: '#FF7B72',
                      damage: enemy.baseAtk,
                      radius: 19,
                      life: 2.4,
                      resonance: null,
                      piercesArmor: false,
                      stunsOnCrit: false,
                      op: 'BASIC',
                    });
                  });
                }
              } else if (enemy.kind === 'BOSS_OMEGA') {
                if (pIdx === 0) {
                  // 8-Way Abyssal Nova
                  const glyphs = ['∞', '∅', '∀', 'Ω', '∞', '∅', '∀', 'Ω'];
                  for (let k = 0; k < 8; k++) {
                    const ang = (k * Math.PI * 2) / 8;
                    sim.projectiles.push({
                      id: nextUid('bproj'),
                      fromPlayer: false,
                      x: enemy.x,
                      y: enemy.y,
                      vx: Math.cos(ang) * 315,
                      vy: Math.sin(ang) * 235,
                      char: glyphs[k],
                      color: '#D97B73',
                      damage: enemy.baseAtk,
                      radius: 20,
                      life: 2.6,
                      resonance: null,
                      piercesArmor: false,
                      stunsOnCrit: false,
                      op: 'BASIC',
                    });
                  }
                } else if (pIdx === 1) {
                  // Void Collapse Zones already telegraphed!
                  soundEngine.bossWarning();
                } else {
                  // Head-Severing Crescent Dash
                  const ang = Math.atan2(dy, dx);
                  enemy.dashTimer = 0.44;
                  enemy.dashVx = Math.cos(ang) * 660;
                  enemy.dashVy = Math.sin(ang) * 310;
                  spawnBurst(enemy.x, enemy.y - 24, 16, '#FF7B72', ['Ω', '★', '∅']);
                }
              } else if (enemy.kind === 'BOSS_GRAPH') {
                if (pIdx === 0) {
                  // Live Sine Wave Projectiles: y = sin(x)!
                  const dir = dx >= 0 ? 1 : -1;
                  [-1, 0, 1].forEach((lane) => {
                    sim.projectiles.push({
                      id: nextUid('bproj'),
                      fromPlayer: false,
                      x: enemy.x,
                      y: Math.max(270, Math.min(430, hero.y + lane * 42)),
                      vx: dir * 320,
                      vy: 0,
                      waveAmp: 190,
                      waveFreq: 7.5,
                      wavePhase: lane * 1.4,
                      char: '∿y∿',
                      color: '#6FD1B8',
                      damage: enemy.baseAtk,
                      radius: 20,
                      life: 3.1,
                      resonance: null,
                      piercesArmor: false,
                      stunsOnCrit: false,
                      op: 'BASIC',
                    });
                  });
                } else {
                  // Staggered Parabolic Points / Crosshair Axes already telegraphed in HazardZones!
                  soundEngine.selectOperator();
                }
              }
            } else if (enemy.isRangedEnemy) {
              const px = hero.x - enemy.x;
              const py = hero.y - enemy.y;
              const plen = Math.hypot(px, py) || 1;
              sim.projectiles.push({
                id: nextUid('eproj'),
                fromPlayer: false,
                x: enemy.x,
                y: enemy.y,
                vx: (px / plen) * 305,
                vy: (py / plen) * 305,
                char: 'o~√',
                color: '#FF7B72',
                damage: enemy.baseAtk,
                radius: 20,
                life: 2.8,
                resonance: null,
                piercesArmor: false,
                stunsOnCrit: false,
                op: 'BASIC',
              });
            } else {
              spawnBurst(enemy.telegraphX, enemy.telegraphY - 12, 10, '#D9534F', ['*', '!', '×']);
              const hitDist = Math.hypot(hero.x - enemy.telegraphX, hero.y - enemy.telegraphY);
              if (hitDist <= enemy.telegraphRadius) {
                if (hurtHero(enemy.baseAtk)) return;
              }
            }
          }
        } else {
          if (dist > enemy.preferredRange) {
            enemy.x += (dx / dist) * enemy.speed * dt;
            enemy.y += (dy / dist) * (enemy.speed * 0.72) * dt;
            enemy.x = Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, enemy.x));
            enemy.y = Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, enemy.y));
          } else {
            enemy.attackTimer -= dt;
            if (enemy.attackTimer <= 0) {
              enemy.windupTimer = enemy.windupDuration;
              enemy.telegraphX = hero.x;
              enemy.telegraphY = hero.y;

              if (enemy.isBoss) {
                const nextP = enemy.patternCount ?? 0;
                // Spawn upfront visual HazardZones for telegraphed boss mechanics!
                if (enemy.kind === 'BOSS_PI') {
                  if (nextP === 0) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ π: 소수점 산탄 3.14159!', '#F2D08A', true);
                  } else if (nextP === 1) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ π: 원주율 충격파 (거리 유지!)', '#FF9C94', true);
                    enemy.telegraphX = enemy.x;
                    enemy.telegraphY = enemy.y;
                    enemy.telegraphRadius = 165;
                  } else {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ π: 직선 측량 돌진!', '#FF9C94', true);
                    sim.hazardZones.push({
                      id: nextUid('hz'),
                      shape: 'BEAM_H',
                      x: (enemy.x + hero.x) / 2,
                      y: hero.y,
                      radius: 40,
                      halfW: Math.max(220, Math.abs(hero.x - enemy.x) / 2 + 90),
                      halfH: 26,
                      damage: Math.round(enemy.baseAtk * 0.9),
                      delay: 0.95,
                      maxDelay: 0.95,
                      color: '#F2D08A',
                      label: '! 돌진 경로 !',
                    });
                  }
                } else if (enemy.kind === 'BOSS_EXP') {
                  if (nextP === 0) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ 2ⁿ: 지수 수정 연사!', '#8FB8C9', true);
                  } else if (nextP === 1) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ 2ⁿ: 연쇄 수정 폭격!', '#8FB8C9', true);
                    [-110, 0, 110].forEach((ox, idx) => {
                      sim.hazardZones.push({
                        id: nextUid('hz'),
                        shape: 'CIRCLE',
                        x: Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, hero.x + ox)),
                        y: Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, hero.y + (idx === 1 ? 0 : idx === 0 ? -24 : 24))),
                        radius: 66,
                        damage: enemy.baseAtk,
                        delay: 0.95 + idx * 0.14,
                        maxDelay: 0.95 + idx * 0.14,
                        color: '#8FB8C9',
                        label: '! 2ⁿ 폭발 !',
                      });
                    });
                  } else {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ 2ⁿ: 과열 도약 강타!', '#FF9C94', true);
                  }
                } else if (enemy.kind === 'BOSS_INTEGRAL') {
                  if (nextP === 0) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ ∫: 폭포 궤적 강우!', '#D49A6A', true);
                  } else if (nextP === 1) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ ∫: 적분 소용돌이 (끌어당김!)', '#D49A6A', true);
                    sim.hazardZones.push({
                      id: nextUid('hz'),
                      shape: 'CIRCLE',
                      x: hero.x,
                      y: hero.y,
                      radius: 95,
                      damage: Math.round(enemy.baseAtk * 1.2),
                      delay: 1.15,
                      maxDelay: 1.15,
                      color: '#D49A6A',
                      label: '← ∫ 소용돌이 →',
                      pullStrength: 95,
                    });
                  } else {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ ∫: 정적분 구간 [a..b] 봉쇄!', '#D49A6A', true);
                    [-95, 95].forEach((ox) => {
                      sim.hazardZones.push({
                        id: nextUid('hz'),
                        shape: 'BEAM_V',
                        x: Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, hero.x + ox)),
                        y: 368,
                        radius: 40,
                        halfW: 42,
                        halfH: 105,
                        damage: enemy.baseAtk,
                        delay: 1.05,
                        maxDelay: 1.05,
                        color: '#D49A6A',
                        label: '! 구간 [a..b] !',
                      });
                    });
                  }
                } else if (enemy.kind === 'BOSS_MATRIX') {
                  if (nextP === 0) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ λ: 차원 전이 기습!', '#9EB3C2', true);
                  } else if (nextP === 1) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ λ: 행렬 십자 레이저!', '#9EB3C2', true);
                    sim.hazardZones.push(
                      {
                        id: nextUid('hz'),
                        shape: 'BEAM_H',
                        x: hero.x,
                        y: hero.y,
                        radius: 30,
                        halfW: 420,
                        halfH: 24,
                        damage: enemy.baseAtk,
                        delay: 1.08,
                        maxDelay: 1.08,
                        color: '#9EB3C2',
                        label: '! 행 벡터 빔 !',
                      },
                      {
                        id: nextUid('hz'),
                        shape: 'BEAM_V',
                        x: hero.x,
                        y: 368,
                        radius: 38,
                        halfW: 36,
                        halfH: 105,
                        damage: enemy.baseAtk,
                        delay: 1.08,
                        maxDelay: 1.08,
                        color: '#9EB3C2',
                        label: '! 열 벡터 빔 !',
                      }
                    );
                  } else {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ λ: 행렬식 변환 방어!', '#9EB3C2', true);
                  }
                } else if (enemy.kind === 'BOSS_OMEGA') {
                  if (nextP === 0) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ Ω: 8방위 공리 방사!', '#D97B73', true);
                  } else if (nextP === 1) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ Ω: 공허 영점 붕괴!', '#FF7B72', true);
                    [
                      [0, 0],
                      [-135, -38],
                      [135, -38],
                      [0, 48],
                    ].forEach(([ox, oy], idx) => {
                      sim.hazardZones.push({
                        id: nextUid('hz'),
                        shape: 'CIRCLE',
                        x: Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, hero.x + ox)),
                        y: Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, hero.y + oy)),
                        radius: 68,
                        damage: Math.round(enemy.baseAtk * 1.15),
                        delay: 1.05 + idx * 0.08,
                        maxDelay: 1.05 + idx * 0.08,
                        color: '#D97B73',
                        label: '! ∅ 붕괴 !',
                      });
                    });
                  } else {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ Ω: 왕관 절단 돌진!', '#FF7B72', true);
                  }
                } else if (enemy.kind === 'BOSS_GRAPH') {
                  if (nextP === 0) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ Θ: 사인파 y=sin(x) 전개!', '#6FD1B8', true);
                  } else if (nextP === 1) {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ Θ: 포물선 y=x² 연쇄 폭격!', '#6FD1B8', true);
                    [-150, -50, 50, 150].forEach((ox, idx) => {
                      const norm = (idx - 1.5) / 1.5;
                      const oy = (norm * norm - 0.5) * 70;
                      sim.hazardZones.push({
                        id: nextUid('hz'),
                        shape: 'CIRCLE',
                        x: Math.max(ARENA_MIN_X, Math.min(ARENA_MAX_X, hero.x + ox)),
                        y: Math.max(ARENA_MIN_Y, Math.min(ARENA_MAX_Y, 368 + oy)),
                        radius: 62,
                        damage: enemy.baseAtk,
                        delay: 0.9 + idx * 0.16,
                        maxDelay: 0.9 + idx * 0.16,
                        color: '#6FD1B8',
                        label: `f(${idx + 1})`,
                      });
                    });
                  } else {
                    addFloatingText(enemy.x, enemy.y - 84, '⚠ Θ: 데카르트 (x,y) 십자축 섬멸!', '#FFE39C', true);
                    sim.hazardZones.push(
                      {
                        id: nextUid('hz'),
                        shape: 'BEAM_H',
                        x: hero.x,
                        y: hero.y,
                        radius: 30,
                        halfW: 440,
                        halfH: 24,
                        damage: Math.round(enemy.baseAtk * 1.1),
                        delay: 1.05,
                        maxDelay: 1.05,
                        color: '#6FD1B8',
                        label: '── X축 ──►',
                      },
                      {
                        id: nextUid('hz'),
                        shape: 'BEAM_V',
                        x: hero.x,
                        y: 368,
                        radius: 38,
                        halfW: 36,
                        halfH: 105,
                        damage: Math.round(enemy.baseAtk * 1.1),
                        delay: 1.05,
                        maxDelay: 1.05,
                        color: '#6FD1B8',
                        label: '▲ Y축',
                      }
                    );
                  }
                }
              }
            }
          }
        }
      }

      if (hudDirty) syncHudFromSim();
    },
    [
      addFloatingText,
      advanceStoryBeat,
      applyHitToEnemy,
      checkWaveCleared,
      completeStorySequence,
      damageCombatProp,
      handleEnemyKilled,
      performDash,
      performWeaponAttack,
      spawnBurst,
      startNextWave,
      syncHudFromSim,
      triggerShake,
    ]
  );

  // Keyboard & Blur Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      heldKeysRef.current.add(key);

      if (e.repeat) return;

      if (gameState === 'TITLE_MENU') {
        if (e.key === 'Escape') {
          setLoadModalOpen(false);
          setSettingsModalOpen(false);
          return;
        }
        if (e.key === 'Enter' && !loadModalOpen && !settingsModalOpen) {
          e.preventDefault();
          startNewRun(mode);
        }
        return;
      }

      if (gameState === 'CUTSCENE') {
        const seq = simRef.current.storySequence;
        if (e.key === ' ') {
          e.preventDefault();
          if (seq?.kind !== 'RAFT_TRAVEL') {
            handleCutsceneInteract();
          }
        } else if (e.key === 'Enter') {
          e.preventDefault();
          handleCutsceneInteract();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          completeStorySequence();
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (worldSelectOpen) {
          const v = WORLD_VILLAGES[simRef.current.villageStageIndex] || WORLD_VILLAGES[0];
          simRef.current.hero.x = Math.min(simRef.current.hero.x, v.worldWidth - 180);
          setWorldSelectOpen(false);
          return;
        }
        if (simRef.current.villageBubble) {
          simRef.current.villageBubble = null;
          return;
        }
        if (activeNpcId) {
          setActiveNpcId(null);
          return;
        }
        if (mindModalOpen) {
          setMindModalOpen(false);
          return;
        }
        if (gameState === 'PLAYING' || gameState === 'VILLAGE') {
          heldKeysRef.current.clear();
          setPausedFromVillage(gameState === 'VILLAGE');
          simRef.current.gameState = 'PAUSED';
          setGameState('PAUSED');
        } else if (gameState === 'PAUSED') {
          const restoreState = pausedFromVillage ? 'VILLAGE' : 'PLAYING';
          simRef.current.gameState = restoreState;
          setGameState(restoreState);
        }
        return;
      }

      if (key === 'm' && (gameState === 'PLAYING' || gameState === 'PAUSED' || gameState === 'VILLAGE')) {
        e.preventDefault();
        heldKeysRef.current.clear();
        setMindModalOpen((prev) => !prev);
        return;
      }

      if (
        gameState === 'VILLAGE' &&
        !activeNpcId &&
        !mindModalOpen &&
        !worldSelectOpen
      ) {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          interactNearestNpc();
        }
        return;
      }

      if (gameState !== 'PLAYING' || mindModalOpen) return;

      if (e.key === ' ') {
        e.preventDefault();
        performWeaponAttack();
      } else if (e.key === 'Shift') {
        e.preventDefault();
        performDash();
      } else if (key === '1' || key === '2' || key === '3' || key === '4') {
        handleSelectNumber(Number(key) - 1);
      } else if (key === 'q') {
        handleSelectOperator('+');
      } else if (key === 'e') {
        handleSelectOperator('-');
      } else if (key === 'r') {
        handleSelectOperator('*');
      } else if (key === 't' && unlockedOperators.includes('/')) {
        handleSelectOperator('/');
      } else if (key === 'x' && unlockedOperators.includes('pow2')) {
        handleSelectOperator('pow2');
      } else if (key === 'z' && unlockedOperators.includes('sqrt')) {
        handleSelectOperator('sqrt');
      } else if (key === 'f' && unlockedOperators.includes('deriv')) {
        handleSelectOperator('deriv');
      } else if (key === 'g' && unlockedOperators.includes('integ')) {
        handleSelectOperator('integ');
      } else if (key === 'v' && unlockedOperators.includes('matrix')) {
        handleSelectOperator('matrix');
      } else if (key === 'b' && unlockedOperators.includes('fact')) {
        handleSelectOperator('fact');
      } else if (key === 'y' && unlockedOperators.includes('graph')) {
        handleSelectOperator('graph');
      } else if (key === 'c') {
        handleReroll();
      } else if (e.key === 'Backspace') {
        setSlotAIndex(null);
        setSelectedOp(null);
        setSlotBIndex(null);
        setStatusMessage(null);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      heldKeysRef.current.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    activeNpcId,
    completeStorySequence,
    gameState,
    handleCutsceneInteract,
    handleReroll,
    handleSelectNumber,
    handleSelectOperator,
    interactNearestNpc,
    loadModalOpen,
    mindModalOpen,
    mode,
    pausedFromVillage,
    performDash,
    performWeaponAttack,
    settingsModalOpen,
    startNewRun,
    unlockedOperators,
    worldSelectOpen,
  ]);

  const valA = slotAIndex !== null && hand[slotAIndex] ? hand[slotAIndex].value : null;
  const valB = slotBIndex !== null && hand[slotBIndex] ? hand[slotBIndex].value : null;
  const evalPreview = useMemo(
    () => evaluateExpression(valA, selectedOp, valB),
    [selectedOp, valA, valB]
  );

  const showDock =
    gameState === 'PLAYING' ||
    (gameState === 'PAUSED' && !pausedFromVillage) ||
    gameState === 'RELIC_DRAFT';

  const isInVillage = gameState === 'VILLAGE' || (gameState === 'PAUSED' && pausedFromVillage);

  const currentVillage = WORLD_VILLAGES[villageStageIndex] || WORLD_VILLAGES[0];
  const activeNpcObj = activeNpcId
    ? currentVillage.npcs.find((n) => n.id === activeNpcId) || null
    : null;

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0B0D0F]">
      <div className={`h-full w-full ${showDock ? 'pb-[156px] md:pb-[150px]' : ''}`}>
        <AsciiCanvas
          simRef={simRef}
          onSimTick={onSimTick}
          approxTolerance={approxTolerance}
          onCanvasAttack={(wx, wy) => {
            if (gameState === 'CUTSCENE') {
              handleCutsceneInteract();
            } else if (
              gameState === 'VILLAGE' &&
              !activeNpcId &&
              !mindModalOpen &&
              !worldSelectOpen
            ) {
              interactNearestNpc(wx, wy);
            } else if (gameState === 'PLAYING' && !mindModalOpen) {
              performWeaponAttack(wx, wy);
            }
          }}
        />
      </div>

      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          mode={mode}
          onSelectMode={setMode}
          onStart={() => startNewRun(mode)}
          onOpenLoad={() => {
            setSavedGame(loadSavedGame());
            setLoadModalOpen(true);
          }}
          onOpenSettings={() => setSettingsModalOpen(true)}
          savedGame={savedGame}
          bestScore={bestScore}
        />
      )}

      {gameState === 'TITLE_MENU' && loadModalOpen && (
        <LoadSaveModal
          savedGame={savedGame}
          onLoad={loadExistingRun}
          onDelete={() => {
            clearSavedGame();
            setSavedGame(null);
          }}
          onClose={() => setLoadModalOpen(false)}
        />
      )}

      {gameState === 'TITLE_MENU' && settingsModalOpen && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={setSettings}
          onResetSaveData={() => {
            clearSavedGame();
            setSavedGame(null);
          }}
          hasSavedGame={savedGame !== null}
          onClose={() => setSettingsModalOpen(false)}
        />
      )}

      {gameState !== 'TITLE_MENU' && gameState !== 'CUTSCENE' && (
        <HudOverlay
          gameState={gameState}
          level={hudState.level}
          exp={hudState.exp}
          nextLevelExp={hudState.nextLevelExp}
          hp={hudState.hp}
          maxHp={hudState.maxHp}
          shield={hudState.shield}
          combo={hudState.combo}
          score={hudState.score}
          shards={shards}
          stageIndex={hudState.stageIndex}
          villageStageIndex={villageStageIndex}
          waveIndex={hudState.waveIndex}
          totalWaves={hudState.totalWaves}
          mode={mode}
          endlessLoop={hudState.endlessLoop}
          relics={relics}
          hasConvergenceSeal={upgrades.hasConvergenceSeal}
          hasInfinityEye={upgrades.hasInfinityEye}
          questState={questState}
          muted={settings.muted}
          onToggleMute={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
          onOpenMindStone={() => {
            heldKeysRef.current.clear();
            setMindModalOpen(true);
          }}
          onPause={() => {
            heldKeysRef.current.clear();
            setPausedFromVillage(gameState === 'VILLAGE');
            simRef.current.gameState = 'PAUSED';
            setGameState('PAUSED');
          }}
        />
      )}

      {showDock && (
        <EquationDock
          hand={hand}
          unlockedOperators={unlockedOperators}
          slotAIndex={slotAIndex}
          selectedOp={selectedOp}
          slotBIndex={slotBIndex}
          evalPreview={evalPreview}
          enemyTargets={hudState.enemyTargets}
          approxTolerance={approxTolerance}
          weapon={hudState.weapon}
          dashCooldown={hudState.dashCooldown}
          rerollCooldown={hudState.rerollCooldown}
          statusMessage={statusMessage}
          onSelectNumber={handleSelectNumber}
          onSelectOperator={handleSelectOperator}
          onClearSlots={() => {
            setSlotAIndex(null);
            setSelectedOp(null);
            setSlotBIndex(null);
            setStatusMessage(null);
          }}
          onForgeWeapon={() => {
            if (slotAIndex !== null && selectedOp !== null) {
              executeWeaponForge(slotAIndex, selectedOp, slotBIndex);
            }
          }}
          onAttack={() => performWeaponAttack()}
          onDash={performDash}
          onReroll={handleReroll}
        />
      )}

      {gameState === 'VILLAGE' && activeNpcObj && (
        <VillageNpcModal
          npc={activeNpcObj}
          villageStageIndex={villageStageIndex}
          shards={shards}
          clearedChapters={clearedChapters}
          upgrades={upgrades}
          ownedRelics={relics}
          questState={questState}
          onAcceptQuest={(questId) => {
            const prevStats = getWorldQuestStats(
              villageStageIndex,
              questStateRef.current,
              clearedChaptersRef.current
            );
            const nextMap: QuestStateMap = {
              ...questStateRef.current,
              [questId]: { status: 'ACTIVE', progress: 0 },
            };
            questStateRef.current = nextMap;
            simRef.current.questState = nextMap;
            setQuestState(nextMap);
            soundEngine.selectOperator();
            const qObj = QUESTS.find((item) => item.id === questId);
            const unlockedBattleNow =
              qObj?.category === 'MAIN' &&
              prevStats.mainAccepted === 0 &&
              qObj?.stageIndex === villageStageIndex;
            addFloatingText(
              simRef.current.hero.x,
              simRef.current.hero.y - 60,
              unlockedBattleNow
                ? '✦ 메인 퀘스트 수락 — 이 월드의 전장이 개방되었습니다!'
                : qObj?.category === 'MAIN'
                ? '★ 메인 퀘스트 수락!'
                : '서브 퀘스트 수락!',
              unlockedBattleNow ? '#7FB685' : '#F2D08A',
              unlockedBattleNow
            );
            saveCurrentRun(undefined, true);
          }}
          onClaimQuest={(questId) => {
            const q = QUESTS.find((item) => item.id === questId);
            if (!q) return;
            const nextMap: QuestStateMap = {
              ...questStateRef.current,
              [questId]: { status: 'COMPLETED', progress: q.requiredCount },
            };
            questStateRef.current = nextMap;
            simRef.current.questState = nextMap;
            setQuestState(nextMap);

            const nextShards = shardsRef.current + q.rewardShards;
            shardsRef.current = nextShards;
            setShards(nextShards);
            soundEngine.stageClear();
            addFloatingText(
              simRef.current.hero.x,
              simRef.current.hero.y - 62,
              `보상: EXP +${q.rewardExp} · ◆ +${q.rewardShards}`,
              '#7FB685',
              true
            );
            grantExp(q.rewardExp);
            saveCurrentRun(undefined, true);
          }}
          onUpgradeAtk={() => {
            const { atkCost: cost } = getVillageUpgradeCosts(villageStageIndex, upgrades);
            if (shards < cost) return;
            const nextShards = shards - cost;
            const nextUp = { ...upgrades, atkBonus: upgrades.atkBonus + 3 };
            shardsRef.current = nextShards;
            upgradesRef.current = nextUp;
            setShards(nextShards);
            setUpgrades(nextUp);
            if (simRef.current.hero.weapon.op === 'BASIC') {
              simRef.current.hero.weapon = createStarterWeapon(nextUp, simRef.current.hero.level);
            }
            soundEngine.parry();
            syncHudFromSim();
            saveCurrentRun(undefined, true);
          }}
          onUpgradeDurability={() => {
            const { durCost: cost } = getVillageUpgradeCosts(villageStageIndex, upgrades);
            if (shards < cost) return;
            const nextShards = shards - cost;
            const nextUp = { ...upgrades, durabilityBonus: upgrades.durabilityBonus + 1 };
            shardsRef.current = nextShards;
            upgradesRef.current = nextUp;
            setShards(nextShards);
            setUpgrades(nextUp);
            soundEngine.parry();
            saveCurrentRun(undefined, true);
          }}
          onBuyMaxHp={() => {
            const { hpCost: cost } = getVillageUpgradeCosts(villageStageIndex, upgrades);
            if (shards < cost) return;
            const nextShards = shards - cost;
            const nextUp = { ...upgrades, maxHpBonus: upgrades.maxHpBonus + 15 };
            shardsRef.current = nextShards;
            upgradesRef.current = nextUp;
            setShards(nextShards);
            setUpgrades(nextUp);
            simRef.current.hero.maxHp += 15;
            simRef.current.hero.hp += 15;
            soundEngine.heal();
            syncHudFromSim();
            saveCurrentRun(undefined, true);
          }}
          onBuyShield={() => {
            const { shieldCost: cost } = getVillageUpgradeCosts(villageStageIndex, upgrades);
            if (shards < cost) return;
            const nextShards = shards - cost;
            const nextUp = { ...upgrades, startShieldBonus: upgrades.startShieldBonus + 10 };
            shardsRef.current = nextShards;
            upgradesRef.current = nextUp;
            setShards(nextShards);
            setUpgrades(nextUp);
            simRef.current.hero.maxShield = Math.max(40, 40 + nextUp.startShieldBonus);
            simRef.current.hero.shield = Math.min(
              simRef.current.hero.maxShield,
              simRef.current.hero.shield + 10
            );
            soundEngine.shield();
            syncHudFromSim();
            saveCurrentRun(undefined, true);
          }}
          onBuyRelic={() => {
            const { relicCost: cost } = getVillageUpgradeCosts(villageStageIndex, upgrades);
            const unowned = RELICS.filter((r) => !relicsRef.current.includes(r.id));
            if (shards < cost || unowned.length === 0) return;
            const picked = unowned[Math.floor(Math.random() * unowned.length)];
            const nextShards = shards - cost;
            const nextRelics = [...relicsRef.current, picked.id];
            shardsRef.current = nextShards;
            relicsRef.current = nextRelics;
            setShards(nextShards);
            setRelics(nextRelics);
            soundEngine.stageClear();
            addFloatingText(
              simRef.current.hero.x,
              simRef.current.hero.y - 62,
              `획득: ${picked.name}`,
              '#F2D08A',
              true
            );
            saveCurrentRun(undefined, true);
          }}
          onUnlockGraphWorld={() => {
            const { graphKeyCost: cost } = getVillageUpgradeCosts(villageStageIndex, upgrades);
            if (shards < cost || clearedChapters < 2 || upgrades.graphUnlocked) return;
            const nextShards = shards - cost;
            const nextUp = { ...upgrades, graphUnlocked: true };
            shardsRef.current = nextShards;
            upgradesRef.current = nextUp;
            setShards(nextShards);
            setUpgrades(nextUp);
            soundEngine.stageClear();
            addFloatingText(
              simRef.current.hero.x,
              simRef.current.hero.y - 62,
              '그래프 월드 해금!',
              '#6FD1B8',
              true
            );
            saveCurrentRun(undefined, true);
          }}
          onRestCampfire={() => {
            simRef.current.hero.hp = simRef.current.hero.maxHp;
            soundEngine.heal();
            addFloatingText(
              simRef.current.hero.x,
              simRef.current.hero.y - 58,
              '모닥불 휴식 · 체력 회복!',
              '#7FB685',
              true
            );
            syncHudFromSim();
            saveCurrentRun(undefined, true);
          }}
          onEnterWorld={startWorldBattle}
          onTravelVillage={(targetIdx) => {
            travelVillageWithRaft(targetIdx);
          }}
          onClose={() => setActiveNpcId(null)}
        />
      )}

      {gameState === 'VILLAGE' && worldSelectOpen && (
        <WorldSelectModal
          currentVillageIndex={villageStageIndex}
          clearedChapters={clearedChapters}
          graphUnlocked={upgrades.graphUnlocked}
          hasInfinityEye={upgrades.hasInfinityEye}
          questState={questState}
          onEnterBattle={startWorldBattle}
          onVisitVillage={(targetIdx) => travelVillageWithRaft(targetIdx)}
          onClose={() => {
            const v = WORLD_VILLAGES[simRef.current.villageStageIndex] || WORLD_VILLAGES[0];
            simRef.current.hero.x = Math.min(simRef.current.hero.x, v.worldWidth - 180);
            setWorldSelectOpen(false);
          }}
        />
      )}

      {gameState === 'RELIC_DRAFT' && (
        <RelicDraftModal
          choices={relicChoices}
          stageClearedTitle={STAGES[Math.min(hudState.stageIndex, STAGES.length - 1)].title}
          onPickRelic={handlePickRelic}
        />
      )}

      {mindModalOpen && (
        <MindStoneModal
          rules={mindRules}
          onToggleRule={(id) =>
            setMindRules((prev) =>
              prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
            )
          }
          onClose={() => setMindModalOpen(false)}
        />
      )}

      {(gameState === 'PAUSED' || gameState === 'VICTORY' || gameState === 'GAME_OVER') && (
        <EndOrPauseModal
          gameState={gameState}
          inVillage={isInVillage}
          stats={stats}
          onResume={() => {
            const restoreState = pausedFromVillage ? 'VILLAGE' : 'PLAYING';
            simRef.current.gameState = restoreState;
            setGameState(restoreState);
          }}
          onSaveProgress={() => saveCurrentRun(undefined, pausedFromVillage)}
          onReturnToVillage={() => enterVillage(simRef.current.villageStageIndex)}
          onRestart={() => startNewRun(mode)}
          onQuitToTitle={() => {
            heldKeysRef.current.clear();
            const fresh = createInitialSim(mode);
            simRef.current = fresh;
            setActiveNpcId(null);
            setWorldSelectOpen(false);
            setSavedGame(loadSavedGame());
            setGameState('TITLE_MENU');
            setMindModalOpen(false);
          }}
        />
      )}
    </main>
  );
}
