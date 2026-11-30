export type GameState =
  | 'TITLE_MENU'
  | 'CUTSCENE'
  | 'VILLAGE'
  | 'PLAYING'
  | 'PAUSED'
  | 'RELIC_DRAFT'
  | 'VICTORY'
  | 'GAME_OVER';

export type GameMode = 'ADVENTURE' | 'ENDLESS';

export type Operator =
  | '+'
  | '-'
  | '*'
  | '/'
  | 'pow2'
  | 'sqrt'
  | 'deriv'
  | 'integ'
  | 'matrix'
  | 'fact'
  | 'graph';

export type RelicId =
  | 'PI_STONE'
  | 'SIGMA_STONE'
  | 'INFINITY_STONE'
  | 'ROOT_STONE'
  | 'EMPTY_SET_STONE'
  | 'APPROX_STONE'
  | 'FACTORIAL_STONE'
  | 'DELTA_STONE';

export interface RelicDef {
  id: RelicId;
  symbol: string;
  name: string;
  description: string;
}

export interface NumberRune {
  id: string;
  value: number;
  isNew?: boolean;
}

export interface ForgedWeapon {
  id: string;
  name: string;
  op: Operator | 'BASIC';
  formulaText: string;
  resonance: number | null;
  damage: number;
  range: number;
  cooldown: number;
  durability: number;
  maxDurability: number;
  isRanged: boolean;
  projectileCount: number;
  isParabolic: boolean;
  spawnsZone: boolean;
  allEnemyLightning: boolean;
  hitCount: number;
  armorMult: number;
  healOnHit: number;
  shieldOnHit: number;
  piercesArmor: boolean;
  stunsOnCrit: boolean;
}

export type EnemyKind =
  | 'SLIME'
  | 'GOBLIN'
  | 'SKELETON'
  | 'SPIDER'
  | 'BAT'
  | 'GOLEM'
  | 'WRAITH'
  | 'VECTOR'
  | 'VOID_SHADE'
  | 'PARABOLA_BEAST'
  | 'ASYMPTOTE_WRAITH'
  | 'BOSS_PI'
  | 'BOSS_EXP'
  | 'BOSS_INTEGRAL'
  | 'BOSS_MATRIX'
  | 'BOSS_OMEGA'
  | 'BOSS_GRAPH';

export interface Enemy {
  uid: string;
  kind: EnemyKind;
  name: string;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  target: number;
  x: number;
  y: number;
  facing: 1 | -1;
  speed: number;
  preferredRange: number;
  isRangedEnemy: boolean;
  baseAtk: number;
  attackCooldown: number;
  attackTimer: number;
  windupDuration: number;
  windupTimer: number;
  telegraphX: number;
  telegraphY: number;
  telegraphRadius: number;
  hitFlashTimer: number;
  hurtOffsetX: number;
  stunTimer: number;
  isBoss: boolean;
  patternCount?: number;
  activePattern?: string;
  dashTimer?: number;
  dashVx?: number;
  dashVy?: number;
  summonUsed?: boolean;
}

export interface Projectile {
  id: string;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravityY?: number;
  waveAmp?: number;
  waveFreq?: number;
  wavePhase?: number;
  char: string;
  color: string;
  damage: number;
  radius: number;
  life: number;
  resonance: number | null;
  piercesArmor: boolean;
  stunsOnCrit: boolean;
  op: Operator | 'BASIC';
}

export interface IntegralZone {
  id: string;
  x: number;
  y: number;
  radius: number;
  damagePerTick: number;
  resonance: number | null;
  life: number;
  maxLife: number;
  tickTimer: number;
}

export type CombatStructureKind = 'TREE' | 'ROCK';

export interface CombatStructure {
  id: string;
  kind: CombatStructureKind;
  name: string;
  x: number;
  y: number;
  radius: number;
  artLines: string[];
  stumpLines: string[];
  color: string;
  hp: number;
  maxHp: number;
  hitFlashTimer: number;
  shakeTimer: number;
  dropKind: 'SHARD' | 'HEAL';
  dropValue: number;
}

export interface HazardZone {
  id: string;
  shape: 'CIRCLE' | 'BEAM_H' | 'BEAM_V';
  x: number;
  y: number;
  radius: number;
  halfW?: number;
  halfH?: number;
  damage: number;
  delay: number;
  maxDelay: number;
  color: string;
  label?: string;
  pullStrength?: number;
}

export interface FloorPickup {
  id: string;
  kind: 'HEAL' | 'SHARD';
  x: number;
  y: number;
  char: string;
  value: number;
  life: number;
}

export type BiomeType = 'WOODS' | 'CAVERNS' | 'GORGE' | 'MATRIX' | 'VOID' | 'GRAPH';

export interface StageConfig {
  index: number;
  title: string;
  subtitle: string;
  biome: BiomeType;
  accentColor: string;
  wavesCount: number;
  unlockedOperators: Operator[];
  bossKind: EnemyKind;
  bossName: string;
  isHidden?: boolean;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  char: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  vy: number;
  text: string;
  subtext?: string;
  color: string;
  isCrit: boolean;
  life: number;
  maxLife: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  facing: 1 | -1;
  type: 'SLASH' | 'CRIT_SLASH' | 'BEAM' | 'SHOCKWAVE' | 'LIGHTNING' | 'HEAL';
  timer: number;
  duration: number;
  color: string;
}

export interface DashAfterimage {
  x: number;
  y: number;
  timer: number;
  duration: number;
}

export interface MindRule {
  id: string;
  label: string;
  conditionText: string;
  actionText: string;
  enabled: boolean;
}

export interface VillageUpgrades {
  atkBonus: number;
  durabilityBonus: number;
  maxHpBonus: number;
  startShieldBonus: number;
  graphUnlocked: boolean;
  hasConvergenceSeal?: boolean;
  hasInfinityEye?: boolean;
}

export type VillageNpcKind = 'QUEST' | 'SMITH' | 'SHOP' | 'REST' | 'LORE' | 'GATE' | 'EXTRA';

export interface VillageNpc {
  id: string;
  kind: VillageNpcKind;
  name: string;
  face: string;
  faceLines: string[];
  animFrames?: string[][];
  x: number;
  y: number;
  roleLabel: string;
  greeting: string;
  questIds?: string[];
}

export type VillageStructureActionKind =
  | 'LORE'
  | 'CAMPFIRE'
  | 'SMITH'
  | 'SHOP'
  | 'DUMMY'
  | 'WORLD_EXIT';

export interface VillageStructure {
  id: string;
  name: string;
  x: number;
  y: number;
  artFrames: string[][];
  color: string;
  actionKind: VillageStructureActionKind;
  promptLabel: string;
  loreTitle?: string;
  loreBody?: string;
}

export interface WorldVillageConfig {
  stageIndex: number;
  name: string;
  symbol: string;
  description: string;
  accentColor: string;
  biome: BiomeType;
  worldWidth: number;
  npcs: VillageNpc[];
  structures: VillageStructure[];
}

export type QuestObjectiveType =
  | 'SLAY_IN_STAGE'
  | 'FORGE_OP'
  | 'EXACT_CRIT'
  | 'DASH_DODGE'
  | 'CLEAR_BOSS'
  | 'BREAK_PROP';

export type QuestCategory = 'MAIN' | 'SUB';

export interface QuestDef {
  id: string;
  stageIndex: number;
  npcId: string;
  category: QuestCategory;
  title: string;
  dialogue: string;
  completionDialogue: string;
  objectiveType: QuestObjectiveType;
  objectiveLabel: string;
  requiredCount: number;
  targetOp?: Operator;
  targetStageIndex?: number;
  targetPropKind?: CombatStructureKind;
  rewardExp: number;
  rewardShards: number;
}

export type QuestStateMap = Record<
  string,
  {
    status: 'ACTIVE' | 'COMPLETED';
    progress: number;
  }
>;

export type StorySequenceKind =
  | 'PROLOGUE'
  | 'CH1_TO_CH2'
  | 'CH2_TO_CH3'
  | 'BOSS_INTRO'
  | 'CH3_EXILE'
  | 'CH4_INFINITY_EYE'
  | 'RAFT_TRAVEL'
  | 'VICTORY'
  | 'GRAPH_VICTORY';

export interface StoryBeat {
  speaker: string;
  speakerFace: string;
  accentColor: string;
  text: string;
  duration: number;
  scenePhase: number;
  speakerAnchor?:
    | 'HERO'
    | 'OMEGA'
    | 'DEUSEM'
    | 'BBAEUSEM'
    | 'BOSS'
    | 'DELTA'
    | 'SIGMA'
    | 'SCHOLAR'
    | 'DOT'
    | 'CENTER';
}

export interface ActiveStorySequence {
  id: string;
  kind: StorySequenceKind;
  stageIndex: number;
  fromStageIndex?: number;
  toStageIndex?: number;
  skipHoldTimer?: number;
  beatIndex: number;
  beatTimer: number;
  totalTimer: number;
  beats: StoryBeat[];
  onCompleteTarget:
    | 'VILLAGE'
    | 'TRAVEL_VILLAGE'
    | 'RESUME_BATTLE'
    | 'RELIC_OR_NEXT'
    | 'VICTORY';
}

export interface VillageBubble {
  speaker: string;
  speakerFace: string;
  text: string;
  accentColor: string;
  worldX: number;
  worldY: number;
  timer: number;
  duration: number;
}

export interface RunStats {
  score: number;
  enemiesSlain: number;
  weaponsForged: number;
  exactCrits: number;
  maxCombo: number;
  dodges: number;
  stageReached: number;
}

export interface HeroState {
  level: number;
  exp: number;
  nextLevelExp: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  x: number;
  y: number;
  facing: 1 | -1;
  isMoving: boolean;
  walkPhase: number;
  attackCooldownTimer: number;
  attackAnimTimer: number;
  attackKind: 'SLASH' | 'CAST';
  dashTimer: number;
  dashCooldown: number;
  dashVx: number;
  dashVy: number;
  invulnTimer: number;
  hitFlashTimer: number;
  combo: number;
  evasionCharges: number;
  forgeCount: number;
  weapon: ForgedWeapon;
}

export interface SimulationRefState {
  gameState: GameState;
  mode: GameMode;
  stageIndex: number;
  villageStageIndex: number;
  villageCameraX: number;
  battleCameraX: number;
  waveIndex: number;
  scrollX: number;
  waveClearDelay: number;
  hitstopTimer: number;
  shakeTimer: number;
  shakeIntensity: number;
  dummyHitTimer: number;
  dummyLastDmg: number;
  speedBoostTimer: number;
  clearedChapters: number;
  hero: HeroState;
  enemies: Enemy[];
  projectiles: Projectile[];
  zones: IntegralZone[];
  hazardZones: HazardZone[];
  combatStructures: CombatStructure[];
  pickups: FloorPickup[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  slashEffects: SlashEffect[];
  afterimages: DashAfterimage[];
  biome: BiomeType;
  accentColor: string;
  rerollCooldown: number;
  titleTime: number;
  questState: QuestStateMap;
  storySequence: ActiveStorySequence | null;
  villageBubble: VillageBubble | null;
}

export interface GameSettings {
  muted: boolean;
  volume: number;
  screenShake: boolean;
  autoAttackDefault: boolean;
}

export interface SaveData {
  savedAt: string;
  mode: GameMode;
  stageIndex: number;
  villageStageIndex: number;
  waveIndex: number;
  endlessLoop: number;
  clearedChapters: number;
  shards: number;
  level: number;
  exp: number;
  nextLevelExp: number;
  upgrades: VillageUpgrades;
  questState: QuestStateMap;
  hp: number;
  maxHp: number;
  shield: number;
  combo: number;
  evasionCharges: number;
  forgeCount: number;
  weapon: ForgedWeapon;
  relics: RelicId[];
  stats: RunStats;
  hand: NumberRune[];
  inVillage: boolean;
}
