function fract(value) {
  return value - Math.floor(value);
}

function smoothstep(edge0, edge1, value) {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function pseudoRandom2D(x, y, seed) {
  return fract(Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123);
}

function tileableValueNoise(u, v, gridSize, seed) {
  const x = u * gridSize;
  const y = v * gridSize;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = (x0 + 1) % gridSize;
  const y1 = (y0 + 1) % gridSize;
  const tx = smoothstep(0, 1, x - x0);
  const ty = smoothstep(0, 1, y - y0);

  const v00 = pseudoRandom2D(x0 % gridSize, y0 % gridSize, seed);
  const v10 = pseudoRandom2D(x1, y0 % gridSize, seed);
  const v01 = pseudoRandom2D(x0 % gridSize, y1, seed);
  const v11 = pseudoRandom2D(x1, y1, seed);

  const top = v00 + (v10 - v00) * tx;
  const bottom = v01 + (v11 - v01) * tx;
  return top + (bottom - top) * ty;
}

function fractalNoise(u, v, octaves, seedOffset = 0) {
  let amplitude = 0.5;
  let frequency = 2;
  let sum = 0;
  let weight = 0;

  for (let index = 0; index < octaves; index += 1) {
    sum += tileableValueNoise(u, v, frequency, seedOffset + index * 11.0) * amplitude;
    weight += amplitude;
    frequency *= 2;
    amplitude *= 0.5;
  }

  return sum / weight;
}

export function createNoiseTextureData(size) {
  const data = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const v = y / size;
      const index = (y * size + x) * 4;

      const primary = fractalNoise(u, v, 5, 3.1);
      const secondary = fractalNoise(u + 0.13, v + 0.27, 4, 17.4);
      const spark = fractalNoise(u + 0.41, v + 0.63, 3, 29.8);

      data[index + 0] = Math.round(primary * 255);
      data[index + 1] = Math.round(secondary * 255);
      data[index + 2] = Math.round(spark * 255);
      data[index + 3] = 255;
    }
  }

  return data;
}
