import { ActiveStorySequence } from '../types/game';
import { WORLD_VILLAGES } from './stages';

export function createPrologueSequence(): ActiveStorySequence {
  return {
    id: 'PROLOGUE',
    kind: 'PROLOGUE',
    stageIndex: 0,
    beatIndex: 0,
    beatTimer: 0,
    totalTimer: 0,
    onCompleteTarget: 'VILLAGE',
    beats: [
      {
        speaker: '종결의 공리 Ω',
        speakerFace: '╔═Ω═╗',
        accentColor: '#D97B73',
        text: '“너의 근원(★)을 거두었다. 머리를 잃은 빈 껍데기는 이제 `0`일 뿐, 절벽 아래에서 영원히 소멸하리라.”',
        duration: 4.5,
        scenePhase: 0,
        speakerAnchor: 'OMEGA',
      },
      {
        speaker: '추락하는 빈 껍데기',
        speakerFace: '╲ │ ╱',
        accentColor: '#9E978B',
        text: '머리를 빼앗긴 채 절벽 끝에서 내던져진 방랑자… 하지만 껍데기는 `0`으로 사라지지 않았다.',
        duration: 3.2,
        scenePhase: 1,
        speakerAnchor: 'HERO',
      },
      {
        speaker: '빼으셈',
        speakerFace: '(-.-)',
        accentColor: '#8FB8C9',
        text: '“어이쿠… 머리가 통째로 없잖아. 계산 끝난 시체(`0`) 맞네. 우리 가난한 야영지 옆에 조용히 묻어주자.”',
        duration: 4.2,
        scenePhase: 2,
        speakerAnchor: 'BBAEUSEM',
      },
      {
        speaker: '드셈',
        speakerFace: '(+.+)',
        accentColor: '#F2D08A',
        text: '“잠깐! 맥박이 `0`이 아니라 텅 빈 여백(`□`)이야! 내가 가진 작은 더하기(`+`) 불씨라도 얹어볼게!”',
        duration: 4.2,
        scenePhase: 3,
        speakerAnchor: 'DEUSEM',
      },
      {
        speaker: '드셈 & 빼으셈',
        speakerFace: '(+.+) (-.-)',
        accentColor: '#C8A96E',
        text: '“말도 안 돼… 머리 자리에 물음표(`?`)가 뜨면서 살아났어! 어떤 공식이든 삼키는 미지수가 됐구나. 어서 마을로 가자!”',
        duration: 4.5,
        scenePhase: 4,
        speakerAnchor: 'DEUSEM',
      },
    ],
  };
}

export function createBossIntroSequence(stageIndex: number): ActiveStorySequence {
  const configs: Record<
    number,
    { speaker: string; face: string; accent: string; text: string }
  > = {
    0: {
      speaker: '사칙의 문지기 π',
      face: '╔(o_o)╗',
      accent: '#C8A96E',
      text: '“3.141592… 아무리 재도 딱 떨어지지 않아! 가난한 숲을 벗어날 수 있다고 생각했느냐!”',
    },
    1: {
      speaker: '거듭제곱의 군주 2ⁿ',
      face: '╔╣^ ^╠╗',
      accent: '#8FB8C9',
      text: '“2→4→8→16… 제곱으로 불어난 황금과 수정이 동굴을 채웠다. 빈민가 출신 따위가 어딜 감히!”',
    },
    2: {
      speaker: '적분의 군주 ∫',
      face: '╭─┤∂├─╮',
      accent: '#D49A6A',
      text: '“네가 1·2장에서 주워온 조잡한 수식 따위, 내 거대한 총합 이론 앞에서는 오차(ε)에도 못 미친다!”',
    },
    3: {
      speaker: '고유값의 군주 λ',
      face: '┌─[λ]─┐',
      accent: '#9EB3C2',
      text: '“흐흐… 고차원 틈새가 보이지? 나만은 고유벡터(`Av=λv`)로 버티고 있어… 어서 미쳐버리라고!”',
    },
    4: {
      speaker: '종결의 공리 Ω',
      face: '╔═Ω═╗',
      accent: '#D97B73',
      text: '“절벽 밑으로 버렸던 빈 껍데기가 무한을 직시하는 눈까지 뜨고 오다니! 네 원래 머리도, 저 마을들도 전부 `0`으로 지워주마!”',
    },
    5: {
      speaker: '직교좌표의 설계자 Θ',
      face: '─┼Θ┼─►',
      accent: '#6FD1B8',
      text: '“수식이 숫자에 머무르지 않고 궤적(x, y)으로 흐르는 진정한 좌표계에서 네 증명을 시험해 보겠다!”',
    },
  };

  const cfg = configs[stageIndex] || configs[0];
  return {
    id: `BOSS_${stageIndex}`,
    kind: 'BOSS_INTRO',
    stageIndex,
    beatIndex: 0,
    beatTimer: 0,
    totalTimer: 0,
    onCompleteTarget: 'RESUME_BATTLE',
    beats: [
      {
        speaker: cfg.speaker,
        speakerFace: cfg.face,
        accentColor: cfg.accent,
        text: cfg.text,
        duration: 4.0,
        scenePhase: 0,
        speakerAnchor: 'BOSS',
      },
    ],
  };
}

export function createChapter1To2Sequence(): ActiveStorySequence {
  return {
    id: 'CH1_TO_CH2',
    kind: 'CH1_TO_CH2',
    stageIndex: 0,
    beatIndex: 0,
    beatTimer: 0,
    totalTimer: 0,
    onCompleteTarget: 'RELIC_OR_NEXT',
    beats: [
      {
        speaker: '사칙의 문지기 π · 붕괴',
        speakerFace: '╔(×_×)╗',
        accentColor: '#C8A96E',
        text: '“3.14159… 끝없던 소수점의 장벽이 무너졌다! 이 숲 너머 황금 수정 광산의 부자 나라가 네 값을 시험할 것이다…!”',
        duration: 4.4,
        scenePhase: 0,
        speakerAnchor: 'BOSS',
      },
      {
        speaker: '드셈 & 빼으셈',
        speakerFace: '(+.+) (-.-)',
        accentColor: '#F2D08A',
        text: '“조심해! 2장 「지수 세상」은 물건값도 제곱(n²)으로 받는 부자 나라래. 파편이 모자라면 언제든 우리 1장 마을로 돌아와!”',
        duration: 4.6,
        scenePhase: 1,
        speakerAnchor: 'DEUSEM',
      },
      {
        speaker: '방랑자 (?)',
        speakerFace: '( ? )',
        accentColor: '#8FB8C9',
        text: '가난한 사칙 야영지를 뒤로하고, 황금빛 수정 레일을 따라 제2장 「거듭빛 황금 광산촌」으로 발걸음을 내디뎠다.',
        duration: 4.0,
        scenePhase: 2,
        speakerAnchor: 'HERO',
      },
    ],
  };
}

export function createChapter2To3Sequence(): ActiveStorySequence {
  return {
    id: 'CH2_TO_CH3',
    kind: 'CH2_TO_CH3',
    stageIndex: 1,
    beatIndex: 0,
    beatTimer: 0,
    totalTimer: 0,
    onCompleteTarget: 'RELIC_OR_NEXT',
    beats: [
      {
        speaker: '거듭제곱의 군주 2ⁿ · 붕괴',
        speakerFace: '╔╣× ×╠╗',
        accentColor: '#8FB8C9',
        text: '“제곱으로 쌓아 올린 황금 탑이 무너지다니… 흥, 고지대의 오만한 미적분 학자들이 네 촌스러운 수식을 가만두지 않을 테다!”',
        duration: 4.5,
        scenePhase: 0,
        speakerAnchor: 'BOSS',
      },
      {
        speaker: '유율파 델타',
        speakerFace: '(∂_∂)',
        accentColor: '#E6C27A',
        text: '“밑바닥 광산에서 기어 올라온 미지수(`?`) 녀석인가? 내 정통 유율법(`ẋ`) 앞에선 계산 노가다 나부랭이일 뿐!”',
        duration: 4.2,
        scenePhase: 1,
        speakerAnchor: 'DELTA',
      },
      {
        speaker: '기호파 시그마',
        speakerFace: '(∫_∫)',
        accentColor: '#D49A6A',
        text: '“시끄러워, 델타! 네 촌스러운 점 표기보다 내 적분(`∫`) 기호가 백 배 우아해. 저 녀석에게 진짜 학문이 뭔지 가르쳐주마!”',
        duration: 4.4,
        scenePhase: 2,
        speakerAnchor: 'SIGMA',
      },
      {
        speaker: '방랑자 (?)',
        speakerFace: '( ? )',
        accentColor: '#D49A6A',
        text: '서로를 깎아내리는 설전이 메아리치는 절벽 위— 제3장 「오만의 상아탑 벼랑」으로 올라섰다.',
        duration: 3.9,
        scenePhase: 3,
        speakerAnchor: 'HERO',
      },
    ],
  };
}

export function createChapter3ExileSequence(): ActiveStorySequence {
  return {
    id: 'CH3_EXILE',
    kind: 'CH3_EXILE',
    stageIndex: 2,
    beatIndex: 0,
    beatTimer: 0,
    totalTimer: 0,
    onCompleteTarget: 'RELIC_OR_NEXT',
    beats: [
      {
        speaker: '적분의 군주 ∫ · 붕괴',
        speakerFace: '╭─┤×├─╮',
        accentColor: '#D49A6A',
        text: '“크윽… 근본 없는 미지수(`?`)한테 내 총합 이론이 꺾이다니! 좋아, 이 『절대 수렴의 인장(∫=const)』이나 챙겨서 4장 광인들한테 가보시지!”',
        duration: 4.8,
        scenePhase: 0,
        speakerAnchor: 'BOSS',
      },
      {
        speaker: '유율파 델타',
        speakerFace: '(∂_∂)',
        accentColor: '#E6C27A',
        text: '“잠깐, 적분 군주가 무너졌잖아! 내가 평생 반박하던 원조 논문까지 전부 물거품이 돼버렸다고!”',
        duration: 4.0,
        scenePhase: 1,
        speakerAnchor: 'DELTA',
      },
      {
        speaker: '기호파 시그마',
        speakerFace: '(∫_∫)',
        accentColor: '#D49A6A',
        text: '“다 저 출처 불명의 미지수(`?`) 녀석 때문이야! 저런 정의역 없는 변수가 우리 학계의 권위를 짓밟았어!”',
        duration: 4.2,
        scenePhase: 2,
        speakerAnchor: 'SIGMA',
      },
      {
        speaker: '미적분 학자 일동',
        speakerFace: '(∂_∂)(∫_∫)(Δ_Δ)',
        accentColor: '#FF9C94',
        text: '“당장 이 협곡에서 꺼져! 다시는 발 들이지 마! 차라리 4장 고차원 성채로 올라가서 저 미친놈들처럼 정신이나 나가버리라고!”',
        duration: 4.6,
        scenePhase: 3,
        speakerAnchor: 'SCHOLAR',
      },
    ],
  };
}

export function createChapter4InfinityEyeSequence(): ActiveStorySequence {
  return {
    id: 'CH4_INFINITY_EYE',
    kind: 'CH4_INFINITY_EYE',
    stageIndex: 3,
    beatIndex: 0,
    beatTimer: 0,
    totalTimer: 0,
    onCompleteTarget: 'RELIC_OR_NEXT',
    beats: [
      {
        speaker: '고유값의 군주 λ · 붕괴',
        speakerFace: '┌─[×]─┐',
        accentColor: '#9EB3C2',
        text: '“고차원 격자가… 갈라지고 있어… 4번째 축 너머에서 순수한 무한(`∞`)이 쏟아져 들어온다…!”',
        duration: 4.2,
        scenePhase: 0,
        speakerAnchor: 'BOSS',
      },
      {
        speaker: '차원 너머의 각성',
        speakerFace: '( ∞ )',
        accentColor: '#FFE39C',
        text: '남들은 4차원의 그림자만 보고도 미쳐버렸지만, 고정값이 없던 미지수(`?`)는 끝없는 심연을 버텨냈다. 『무한을 직시하는 눈(∞)』을 획득했다!',
        duration: 4.8,
        scenePhase: 1,
        speakerAnchor: 'CENTER',
      },
      {
        speaker: '방랑자 (?)',
        speakerFace: '( ? )',
        accentColor: '#F2D08A',
        text: '“이제 제5장 「무한과 공리의 공허」의 문이 열렸어… 나를 절벽 아래로 던졌던 공리 Ω와 마주할 때야!”',
        duration: 4.0,
        scenePhase: 2,
        speakerAnchor: 'HERO',
      },
    ],
  };
}

export function createVictorySequence(): ActiveStorySequence {
  return {
    id: 'VICTORY_SEQ',
    kind: 'VICTORY',
    stageIndex: 4,
    beatIndex: 0,
    beatTimer: 0,
    totalTimer: 0,
    onCompleteTarget: 'VICTORY',
    beats: [
      {
        speaker: '종결의 공리 Ω · 붕괴',
        speakerFace: '✦ ★ ✦',
        accentColor: '#F2D08A',
        text: '공허의 굴레가 깨지며 봉인되어 있던 원래의 빛(★)이 방랑자에게 돌아왔습니다. 하지만 당신은 고정된 답이 아닌 살아있는 미지수(`?`)로 남길 택했습니다.',
        duration: 4.8,
        scenePhase: 0,
        speakerAnchor: 'HERO',
      },
      {
        speaker: '작은 점 도트 (1) & 드셈',
        speakerFace: '(1) (+.+)',
        accentColor: '#7FB685',
        text: '“해냈어요! 가난했던 사칙 마을부터 공허까지 모두 이어졌고, 작은 점(·)이었던 저도 이제 숫자 ‘1’로 우뚝 섰답니다!”',
        duration: 4.8,
        scenePhase: 1,
        speakerAnchor: 'DOT',
      },
    ],
  };
}

export function createGraphVictorySequence(): ActiveStorySequence {
  return {
    id: 'GRAPH_VICTORY_SEQ',
    kind: 'GRAPH_VICTORY',
    stageIndex: 5,
    beatIndex: 0,
    beatTimer: 0,
    totalTimer: 0,
    onCompleteTarget: 'VICTORY',
    beats: [
      {
        speaker: '직교좌표의 설계자 Θ',
        speakerFace: 'y=f(x)',
        accentColor: '#6FD1B8',
        text: '“완벽한 증명이었다. 이제 모든 기호와 미지수는 흩어진 조각이 아니라 하나의 아름다운 함수 곡선으로 영원히 흐를 것이다.”',
        duration: 4.8,
        scenePhase: 0,
        speakerAnchor: 'BOSS',
      },
    ],
  };
}

export function createRaftTravelSequence(
  fromStageIndex: number,
  toStageIndex: number
): ActiveStorySequence {
  const fromV = WORLD_VILLAGES[fromStageIndex] || WORLD_VILLAGES[0];
  const toV = WORLD_VILLAGES[toStageIndex] || WORLD_VILLAGES[0];

  return {
    id: `RAFT_TRAVEL_${fromStageIndex}_${toStageIndex}`,
    kind: 'RAFT_TRAVEL',
    stageIndex: toStageIndex,
    fromStageIndex,
    toStageIndex,
    skipHoldTimer: 0,
    beatIndex: 0,
    beatTimer: 0,
    totalTimer: 0,
    onCompleteTarget: 'TRAVEL_VILLAGE',
    beats: [
      {
        speaker: `${fromV.name} 나루터 출항`,
        speakerFace: '≈ ⛵ ≈',
        accentColor: fromV.accentColor,
        text: `${fromV.name} ${fromV.symbol} 부두에서 땟목을 띄워 물길 너머 ${toV.name} ${toV.symbol} 방면으로 노를 저어 갑니다…`,
        duration: 2.3,
        scenePhase: 0,
        speakerAnchor: 'HERO',
      },
      {
        speaker: `${toV.name} 입항 중`,
        speakerFace: `⛵ ${toV.symbol}`,
        accentColor: toV.accentColor,
        text: `물안개 너머로 ${toV.name} ${toV.symbol}의 등불이 보입니다. 곧 부두에 닿습니다!`,
        duration: 2.2,
        scenePhase: 1,
        speakerAnchor: 'HERO',
      },
    ],
  };
}
