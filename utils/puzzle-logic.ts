import { Delaunay } from 'd3-delaunay';

export const PALETTE = {
  wood: '#FEF1D1', // Cream/Yellow Light
  stain: '#8A4D99', // Nervous System Purple
  line: '#4a3b2a', // Burnt edge (Default)
  lineDark: '#ffffff', // White edge for dark mode
  woodDark: '#eaddcf'
};

export interface PuzzleConfig {
  width: number;
  height: number;
  cellCount: number;
  relaxationIterations: number;
  edgeAmplitude: number;
  edgeComplexity: number;
  edgeFrequency: number;
  chaos: number;
  seed: number;
  colorScheme: string; // 'organic' | 'monochrome' | 'neon'
  spacing: number;
  texturePrompt: string;
}

export interface PuzzlePiece {
  id: number;
  path: string;
  center: [number, number];
  type: number; // 0 = wood, 1 = stain
  color: string;
  neighbors: number[];
}

export interface PuzzleData {
  pieces: PuzzlePiece[];
  edges: string[];
}

function mulberry32(a: number) {
  return function() {
    var t = a += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}

function generateComplexEdge(
  p1: [number, number],
  p2: [number, number],
  config: PuzzleConfig,
  rng: () => number
): [number, number][] {
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const dist = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx);
  
  if (dist < 5) return [p2];

  const stepDivisor = Math.max(2, 12 - config.edgeComplexity); 
  const steps = Math.ceil(dist / stepDivisor); 

  const ampBase = config.edgeAmplitude;
  const freqBase = config.edgeFrequency;
  const chaosFactor = config.chaos;
  
  const path: [number, number][] = [];

  for (let i = 1; i < steps; i++) {
    const t = i / steps; 
    let x = p1[0] + dx * t;
    let y = p1[1] + dy * t;
    const envelope = Math.pow(Math.sin(t * Math.PI), 0.5);

    let noise = Math.sin(t * Math.PI * (dist / 15) * freqBase);
    noise += Math.sin(t * Math.PI * (dist / 5) * freqBase * 2.5 + rng() * 10) * 0.5;
    
    if (chaosFactor > 0) {
       noise += (rng() - 0.5) * chaosFactor * 2;
    }

    const offset = noise * ampBase * envelope * 0.2; 
    const perpX = -Math.sin(angle);
    const perpY = Math.cos(angle);

    x += perpX * offset;
    y += perpY * offset;

    path.push([x, y]);
  }
  
  path.push(p2);
  return path;
}

function generateColor(scheme: string, type: number, index: number): string {
  if (scheme === 'monochrome') {
    const val = 20 + Math.random() * 20;
    return `hsl(0, 0%, ${val}%)`;
  }
  
  if (scheme === 'neon') {
    const hue = (index * 137.5) % 360;
    return `hsl(${hue}, 80%, 60%)`;
  }

  return type === 1 ? PALETTE.stain : PALETTE.wood;
}

export function generatePuzzleData(config: PuzzleConfig): PuzzleData {
  const { width, height, cellCount, relaxationIterations, seed } = config;
  
  const rng = mulberry32(Math.floor(seed * 100000));
  let points = Float64Array.from({ length: cellCount * 2 }, () => rng() * Math.max(width, height));
  
  for (let i = 0; i < points.length; i += 2) {
    points[i] = (points[i] % width);
    points[i+1] = (points[i+1] % height);
  }

  for (let k = 0; k < relaxationIterations; k++) {
    const delaunay = new Delaunay(points);
    const voronoi = delaunay.voronoi([0, 0, width, height]);
    for (let i = 0; i < cellCount; i++) {
      const cell = voronoi.cellPolygon(i);
      if (!cell) continue;
      let x = 0, y = 0, area = 0;
      for (let j = 0; j < cell.length - 1; j++) {
        const x0 = cell[j][0], y0 = cell[j][1];
        const x1 = cell[j+1][0], y1 = cell[j+1][1];
        const cross = x0 * y1 - x1 * y0;
        area += cross;
        x += (x0 + x1) * cross;
        y += (y0 + y1) * cross;
      }
      area /= 2;
      if (area !== 0) {
        x /= (6 * area);
        y /= (6 * area);
        points[i * 2] = x;
        points[i * 2 + 1] = y;
      }
    }
  }

  const delaunay = new Delaunay(points);
  const voronoi = delaunay.voronoi([0, 0, width, height]);
  const edgeMap = new Map<string, [number, number][]>();

  const getEdgeKey = (a: [number, number], b: [number, number]) => {
    const q = (v: number) => Math.round(v * 100);
    const p1 = `${q(a[0])},${q(a[1])}`;
    const p2 = `${q(b[0])},${q(b[1])}`;
    return p1 < p2 ? `${p1}|${p2}` : `${p2}|${p1}`;
  };

  const getDeformedPath = (p1: [number, number], p2: [number, number]) => {
    const key = getEdgeKey(p1, p2);
    if (edgeMap.has(key)) {
       const path = edgeMap.get(key)!;
       const last = path[path.length - 1];
       const distEnd = Math.hypot(last[0] - p1[0], last[1] - p1[1]);
       
       if (distEnd < 10) {
         return [...path].reverse();
       }
       return path;
    }

    const edgeSeed = Math.abs((p1[0] + p1[1] * width) * (p2[0] + p2[1] * height)); 
    const edgeRng = mulberry32(Math.floor(seed * 100000 + edgeSeed));
    
    const isBoundary = (
      (p1[0] <= 1e-3 || p1[0] >= width - 1e-3 || p1[1] <= 1e-3 || p1[1] >= height - 1e-3) &&
      (p2[0] <= 1e-3 || p2[0] >= width - 1e-3 || p2[1] <= 1e-3 || p2[1] >= height - 1e-3)
    );

    let points: [number, number][];
    if (isBoundary) {
      points = [p2];
    } else {
      points = generateComplexEdge(p1, p2, config, edgeRng);
    }
    
    edgeMap.set(key, points);
    return points;
  };

  const pieces: PuzzlePiece[] = [];
  const renderedEdges: string[] = [];

  for (let i = 0; i < cellCount; i++) {
    const polygon = voronoi.cellPolygon(i);
    if (!polygon) continue;

    let fullPathPoints: [number, number][] = [];
    fullPathPoints.push(polygon[0]);

    for (let j = 0; j < polygon.length - 1; j++) {
      const start = polygon[j];
      const end = polygon[j+1];
      const segment = getDeformedPath(start, end);
      fullPathPoints.push(...segment);
    }

    const d = `M ${fullPathPoints[0][0].toFixed(2)} ${fullPathPoints[0][1].toFixed(2)} ` + 
              fullPathPoints.slice(1).map(p => `L ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ') + 
              ' Z';

    const neighbors = [...voronoi.neighbors(i)];
    
    const type = rng() > 0.75 ? 1 : 0; 

    pieces.push({
      id: i,
      path: d,
      center: [points[i*2], points[i*2+1]],
      type: type,
      color: generateColor(config.colorScheme, type, i),
      neighbors
    });
  }

  return { pieces, edges: renderedEdges };
}