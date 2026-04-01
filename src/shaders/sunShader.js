export const vertexShader = /* glsl */ `
attribute vec2 position;
attribute vec2 uv;

varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

export const fragmentShader = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform sampler2D uNoiseTexture;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
uniform float uHover;
uniform float uActivity;
uniform float uGlowIntensity;
uniform float uProminenceIntensity;
uniform float uEruptionIntensity;
uniform float uNoiseScale;
uniform float uRotationSpeed;
uniform float uProminenceSway;
uniform float uProminenceStretch;
uniform float uEruptionSpread;
uniform float uEruptionDrift;

const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;

mat2 rotate2d(float angle) {
  float s = sin(angle);
  float c = cos(angle);
  return mat2(c, -s, s, c);
}

float angularDistance(float a, float b) {
  return abs(mod(a - b + PI, TAU) - PI);
}

vec3 textureNoise(vec2 p) {
  return texture2D(uNoiseTexture, fract(p)).rgb;
}

float bandNoise(float angle01, float scale, float row, float timeShift) {
  return dot(textureNoise(vec2(angle01 * scale + timeShift, row)), vec3(0.56, 0.29, 0.15));
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  vec2 coord = p;

  for (int i = 0; i < 5; i++) {
    value += amplitude * dot(textureNoise(coord), vec3(0.50, 0.32, 0.18));
    coord = rotate2d(0.6) * coord * 2.03 + vec2(0.17, 0.29);
    amplitude *= 0.5;
  }

  return value;
}

vec3 surfacePalette(float heat) {
  vec3 deep = vec3(0.34, 0.05, 0.01);
  vec3 warm = vec3(0.92, 0.28, 0.05);
  vec3 bright = vec3(1.00, 0.76, 0.24);
  vec3 core = vec3(1.00, 0.95, 0.78);

  vec3 color = mix(deep, warm, smoothstep(0.10, 0.55, heat));
  color = mix(color, bright, smoothstep(0.35, 0.85, heat));
  color = mix(color, core, smoothstep(0.82, 1.10, heat));
  return color;
}

float sectorMask(float angle, float center, float width) {
  return 1.0 - smoothstep(width, width + 0.14, angularDistance(angle, center));
}

float eruptionGate(float speed, float phase, float threshold) {
  float wave = sin(uTime * speed + phase) * 0.5 + 0.5;
  return smoothstep(threshold, 1.0, wave);
}

vec3 eruptionSource(
  float angle,
  float outerDistance,
  float diskSdf,
  float center,
  float width,
  float speed,
  float phase,
  float strength
) {
  float tunedWidth = max(width * uEruptionSpread, 0.035);
  float gate = eruptionGate(speed, phase, 0.78 - clamp(strength, 0.0, 1.5) * 0.08);
  float sector = sectorMask(angle, center, tunedWidth);
  float edgeBand = exp(-abs(diskSdf) * 40.0);

  float reach = (0.045 + gate * 0.09) * (0.84 + strength * 0.32);
  float plumeBase = smoothstep(0.0, 0.012, outerDistance);
  float plumeTip = 1.0 - smoothstep(reach, reach + 0.03, outerDistance);
  float plumeNorm = clamp(outerDistance / max(reach, 0.0001), 0.0, 1.0);

  float flameBands =
    sin(angle * (28.0 + strength * 4.0) - uTime * (6.0 + strength * 2.0) + plumeNorm * 11.0 + phase)
    * 0.5 + 0.5;
  flameBands = pow(max(flameBands, 0.0), mix(4.0, 1.8, plumeNorm));

  float flicker = 0.68 + 0.32 * sin(uTime * (9.0 + strength * 1.6) + angle * 12.0 + phase * 3.0);
  float diskFlash = sector * gate * edgeBand * flicker;
  float plume = sector * gate * plumeBase * plumeTip * mix(0.42, 1.0, flameBands);
  float coronaFlash =
    sector *
    gate *
    exp(-outerDistance * 6.5) *
    (1.0 - smoothstep(0.0, 0.34, outerDistance)) *
    (0.65 + 0.35 * flameBands);

  return vec3(diskFlash * strength, plume * strength, coronaFlash * strength);
}

void main() {
  vec2 uv = vUv;
  vec2 centered = uv - 0.5;
  centered.x *= uResolution.x / uResolution.y;

  float radius = length(centered);
  float angle = atan(centered.y, centered.x);
  float angle01 = angle / TAU + 0.5;
  float sunRadius = 0.29;
  float diskSdf = radius - sunRadius;
  float diskMask = 1.0 - smoothstep(-0.004, 0.004, diskSdf);
  float outerDistance = max(diskSdf, 0.0);
  float hoverBoost = mix(0.0, 0.28, uHover);
  float activity = uActivity + hoverBoost;
  float radial = clamp(radius / sunRadius, 0.0, 1.0);
  float mu = sqrt(max(1.0 - radial * radial, 0.0));

  // Surface: large convection rolls, mid-scale heat flow, and restrained granulation.
  vec2 local = centered / sunRadius;
  vec2 rotationFlow = rotate2d(uTime * uRotationSpeed * (0.18 + activity * 0.03)) * local;

  vec2 macroWarp = vec2(
    fbm(rotationFlow * 0.55 + vec2(0.0, uTime * 0.022)),
    fbm(rotationFlow * 0.55 + vec2(0.31, -uTime * 0.018))
  ) - 0.5;

  vec2 mediumWarp = vec2(
    fbm(rotationFlow * 1.25 - vec2(uTime * 0.038, 0.0)),
    fbm(rotationFlow * 1.25 + vec2(0.0, uTime * 0.034))
  ) - 0.5;

  vec2 turbulenceUv =
    (
      rotationFlow +
      macroWarp * (0.38 + activity * 0.06) +
      mediumWarp * (0.13 + activity * 0.03)
    ) * uNoiseScale;

  // Large-scale convection cells: broad domes and slow overturning motion.
  float macroA = fbm(turbulenceUv * 0.45 + vec2(0.0, uTime * 0.021));
  float macroB = fbm(rotate2d(-0.55) * turbulenceUv * 0.72 - vec2(uTime * 0.027, 0.0));
  float macroField = mix(macroA, macroB, 0.42);
  float macroRoll = smoothstep(0.28, 0.84, macroField);
  float macroLanes = smoothstep(0.07, 0.34, abs(macroA - macroB));

  // Mid-scale thermal flow: flowing bands and sheared heat channels.
  float thermalA =
    fbm(turbulenceUv * 1.45 + macroWarp * 1.4 + vec2(uTime * 0.058, -uTime * 0.024));
  float thermalB =
    fbm(rotate2d(0.82) * turbulenceUv * 2.05 - mediumWarp * 1.1 - vec2(uTime * 0.044, uTime * 0.037));
  float thermalField = mix(thermalA, thermalB, 0.45);
  float thermalTexture = smoothstep(0.24, 0.88, thermalField);
  float thermalLanes = smoothstep(0.14, 0.52, abs(thermalA - thermalB));

  // Small-scale granulation: bright granule tops with subdued dark intergranular boundaries.
  float granuleA = fbm(turbulenceUv * 4.8 + vec2(uTime * 0.11, -uTime * 0.07));
  float granuleB = fbm(rotate2d(0.37) * turbulenceUv * 6.4 - vec2(uTime * 0.085, uTime * 0.052));
  float granuleC = fbm(rotate2d(-0.6) * turbulenceUv * 7.1 + vec2(-uTime * 0.072, uTime * 0.093));
  float granuleBright = smoothstep(0.52, 0.90, granuleA);
  float granuleBoundary = smoothstep(0.10, 0.32, abs(granuleB - granuleC));
  float granulation = mix(granuleBright, granuleBright * (1.0 - granuleBoundary * 0.72), 0.72);

  // Restrained hotspots: tied to convection domes so they read as active cells, not random speckles.
  float hotspotSeed =
    fbm(turbulenceUv * 2.6 + vec2(thermalA, thermalB) * 1.15 + vec2(uTime * 0.046, -uTime * 0.031));
  float hotspotMask =
    pow(smoothstep(0.84, 0.98, hotspotSeed), 3.0) *
    macroRoll *
    (0.45 + thermalTexture * 0.35);

  float limbDarkening = mix(0.62, 1.0, pow(mu, 0.72));
  float centerLift = 1.0 - smoothstep(0.12, 0.96, radial);

  float surfaceHeat =
    macroRoll * 0.44 +
    thermalTexture * 0.28 +
    granulation * 0.18 +
    (1.0 - macroLanes) * 0.10;

  surfaceHeat -= macroLanes * 0.16;
  surfaceHeat -= thermalLanes * 0.08;
  surfaceHeat += hotspotMask * 0.10 * (0.70 + activity * 0.20);
  surfaceHeat = clamp(surfaceHeat, 0.0, 1.12);
  surfaceHeat = surfaceHeat * limbDarkening + centerLift * 0.08;

  vec3 diskColor = surfacePalette(surfaceHeat);
  diskColor *= limbDarkening;
  diskColor += vec3(0.08, 0.04, 0.01) * centerLift * 0.35;
  diskColor -= vec3(0.08, 0.025, 0.01) * macroLanes * (0.5 + radial * 0.5);
  diskColor -= vec3(0.03, 0.012, 0.005) * thermalLanes;
  diskColor += vec3(0.18, 0.08, 0.015) * hotspotMask * 0.32;

  // Corona: broad glow that decays with distance from the disk SDF.
  float coronaNoise =
    fbm(vec2(angle / TAU * 2.4 + 0.5, uTime * 0.05) * 4.0) * 0.65 +
    fbm(vec2(cos(angle), sin(angle)) * 3.5 + vec2(0.0, uTime * 0.08)) * 0.35;

  float coronaDecay = exp(-outerDistance * 9.5);
  float coronaBand = 1.0 - smoothstep(0.0, 0.48, outerDistance);
  float corona = coronaDecay * coronaBand * (0.45 + coronaNoise * 0.85) * uGlowIntensity;
  vec3 coronaColor = vec3(1.00, 0.54, 0.16) * corona;

  // Prominence: polar-space ribbon flames with angle-varying length and temporal sway.
  float prominenceBandA = bandNoise(angle01, 2.8, 0.14, uTime * 0.016);
  float prominenceBandB = bandNoise(angle01, 7.4, 0.37, -uTime * 0.024);
  float prominenceBandC = bandNoise(angle01, 13.2, 0.61, uTime * 0.038);

  float swayPhase =
    sin(angle * 9.0 - uTime * 1.7) * 0.6 +
    sin(angle * 17.0 + uTime * 2.3) * 0.4;
  float swayOffset = (swayPhase * 0.010 + (prominenceBandC - 0.5) * 0.018) * uProminenceSway;
  float warpedAngle = angle + swayOffset;
  float warpedAngle01 = warpedAngle / TAU + 0.5;

  float prominenceSeed = prominenceBandA * 0.52 + prominenceBandB * 0.33 + prominenceBandC * 0.15;
  float prominenceLength = 0.018 + pow(prominenceSeed, 1.35) * 0.11;
  prominenceLength += pow(smoothstep(0.56, 1.0, prominenceBandB), 2.0) * 0.05;

  float lengthPulse =
    1.0 +
    (
      sin(uTime * 2.1 + angle * 11.0) * 0.08 +
      (prominenceBandC - 0.5) * 0.25
    ) * uProminenceStretch;

  prominenceLength *= uProminenceIntensity * (0.76 + activity * 0.42) * lengthPulse;
  prominenceLength = max(prominenceLength, 0.006);

  float prominenceBase = smoothstep(0.0, 0.014, outerDistance);
  float prominenceCap = 1.0 - smoothstep(prominenceLength, prominenceLength + 0.018, outerDistance);
  float prominenceNorm = clamp(outerDistance / prominenceLength, 0.0, 1.0);

  float ribbonNoise = bandNoise(warpedAngle01, 18.0, 0.82, -uTime * 0.052);
  float ribbonWaveA =
    sin(warpedAngle * 16.0 - uTime * 3.8 + prominenceNorm * 7.0 + prominenceBandA * 5.0)
    * 0.5 + 0.5;
  float ribbonWaveB =
    sin(warpedAngle * 29.0 + uTime * 2.6 + prominenceNorm * 12.0 - prominenceBandB * 6.0)
    * 0.5 + 0.5;

  float ribbonBody = pow(max(mix(ribbonWaveA, ribbonNoise, 0.35), 0.0), mix(3.4, 1.6, prominenceNorm));
  float ribbonFilaments = pow(max(ribbonWaveB, 0.0), 4.0);
  float shimmer = 0.84 + 0.16 * sin(uTime * 10.0 + angle * 21.0 + prominenceBandB * 9.0);

  float prominenceMask = prominenceBase * prominenceCap * mix(0.38, 1.0, ribbonBody) * shimmer;
  float prominenceFilamentsMask = prominenceMask * ribbonFilaments * (1.0 - prominenceNorm * 0.42);

  vec3 prominenceColor = vec3(1.00, 0.41, 0.16) * prominenceMask * (0.92 + activity * 0.38);
  prominenceColor += vec3(1.00, 0.79, 0.38) * prominenceFilamentsMask * 0.95;

  // Eruptions: three independent local burst sources with distinct timing and drift.
  float pointerBias = (uPointer.x - 0.5) * 0.9;
  float drift = 0.24 * uEruptionDrift;

  vec3 eruptionA = eruptionSource(
    angle,
    outerDistance,
    diskSdf,
    -1.85 + sin(uTime * 0.32 + 0.3) * drift + pointerBias * 0.45,
    0.10,
    4.4,
    0.0,
    1.02 * uEruptionIntensity * (1.0 + uHover * 0.18)
  );

  vec3 eruptionB = eruptionSource(
    angle,
    outerDistance,
    diskSdf,
    0.45 + sin(uTime * 0.25 + 1.8) * drift * 0.8 - pointerBias * 0.15,
    0.08,
    3.6,
    2.1,
    0.82 * uEruptionIntensity
  );

  vec3 eruptionC = eruptionSource(
    angle,
    outerDistance,
    diskSdf,
    2.22 + sin(uTime * 0.18 + 4.4) * drift * 1.1 + pointerBias * 0.10,
    0.12,
    5.2,
    4.3,
    0.68 * uEruptionIntensity
  );

  float eruptionDisk = eruptionA.x + eruptionB.x + eruptionC.x;
  float eruptionPlume = eruptionA.y + eruptionB.y + eruptionC.y;
  float eruptionCorona = eruptionA.z + eruptionB.z + eruptionC.z;

  diskColor += vec3(1.00, 0.55, 0.14) * eruptionDisk * 0.82;
  diskColor += vec3(1.00, 0.80, 0.32) * eruptionDisk * 0.18;
  prominenceColor += vec3(1.00, 0.74, 0.32) * eruptionPlume * 0.90;
  coronaColor += vec3(1.00, 0.58, 0.22) * (eruptionCorona * 0.78 + eruptionPlume * 0.38);

  float diskAlpha = clamp(diskMask + centerLift * 0.04, 0.0, 1.0);
  vec3 color = diskColor * diskAlpha;
  color += coronaColor;
  color += prominenceColor;

  float alpha = max(diskAlpha, corona * 0.95);
  alpha = max(alpha, prominenceMask * 0.95);
  alpha = max(alpha, prominenceFilamentsMask);
  alpha = max(alpha, eruptionPlume * 0.95);
  alpha = max(alpha, eruptionCorona * 0.92);
  alpha = clamp(alpha, 0.0, 1.0);

  color *= 1.0 + uHover * 0.05;

  gl_FragColor = vec4(color, alpha);
}
`;
