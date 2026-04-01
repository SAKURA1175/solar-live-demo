export const INITIAL_PARAMS = {
  activity: 1.05,
  glowIntensity: 1.25,
  prominenceIntensity: 1.1,
  eruptionIntensity: 1.0,
  noiseScale: 2.4,
  rotationSpeed: 0.22,
};

export const PARAM_CONFIG = [
  {
    id: 'activity',
    label: 'Activity',
    min: 0.4,
    max: 2.0,
    step: 0.01,
    hint: '控制整体流动、翻滚和颗粒强度。',
  },
  {
    id: 'glowIntensity',
    label: 'Glow',
    min: 0.2,
    max: 2.5,
    step: 0.01,
    hint: '控制日冕外圈辉光与边缘泛光。',
  },
  {
    id: 'prominenceIntensity',
    label: 'Prominence',
    min: 0.1,
    max: 2.5,
    step: 0.01,
    hint: '控制边缘日珥的高度与可见度。',
  },
  {
    id: 'eruptionIntensity',
    label: 'Eruption',
    min: 0.1,
    max: 2.5,
    step: 0.01,
    hint: '控制局部爆发/耀斑的亮度和脉冲。',
  },
  {
    id: 'noiseScale',
    label: 'Noise Scale',
    min: 0.6,
    max: 4.5,
    step: 0.01,
    hint: '控制表面纹理尺度，越大越细碎。',
  },
  {
    id: 'rotationSpeed',
    label: 'Rotation',
    min: 0.0,
    max: 0.7,
    step: 0.005,
    hint: '控制表面流场的旋转速度。',
  },
];
