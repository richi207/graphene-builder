
import { Point, GRID_WIDTH, GRID_HEIGHT, Molecule } from '../types';

export const rotateAxial = (p: Point): Point => {
  return { q: -p.r, r: p.q + p.r };
};

export const rotateShape = (shape: Point[], steps: number = 1): Point[] => {
  let rotated = [...shape];
  for (let i = 0; i < (steps % 6); i++) {
    rotated = rotated.map(rotateAxial);
  }
  return rotated;
};

export const checkCollision = (
  shape: Point[],
  pos: Point,
  grid: (string | null)[][]
): boolean => {
  for (const p of shape) {
    const absQ = p.q + pos.q;
    const absR = p.r + pos.r;
    const col = absQ;
    const row = absR + Math.floor(absQ / 2);

    if (row < 0) {
      if (col < 0 || col >= GRID_WIDTH) return true;
      continue; 
    }
    if (col < 0 || col >= GRID_WIDTH || row >= GRID_HEIGHT) return true;
    if (grid[row][col]) return true;
  }
  return false;
};

/**
 * Picks a molecule based on its weight property.
 */
export const getRandomMolecule = (list: Molecule[]): Molecule => {
  const totalWeight = list.reduce((sum, m) => sum + (m.weight || 1), 0);
  let random = Math.random() * totalWeight;
  
  for (const molecule of list) {
    const weight = molecule.weight || 1;
    if (random < weight) {
      return molecule;
    }
    random -= weight;
  }
  
  // Fallback to absolute random if something fails
  return list[Math.floor(Math.random() * list.length)];
};

export const getNeighborDirections = (col: number) => {
  const isOdd = col % 2 !== 0;
  return isOdd 
    ? [[0, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]
    : [[0, -1], [1, -1], [1, 0], [0, 1], [-1, 0], [-1, -1]];
};

export const getNeighbors = (col: number, row: number, grid: (string | null)[][]): boolean[] => {
  const directions = getNeighborDirections(col);
  return directions.map(([dc, dr]) => {
    const nc = col + dc;
    const nr = row + dr;
    if (nc >= 0 && nc < GRID_WIDTH && nr >= 0 && nr < GRID_HEIGHT) {
      return grid[nr][nc] !== null;
    }
    return false;
  });
};

const findIslands = (grid: (string | null)[][]): { r: number, c: number, color: string }[][] => {
  const visited = new Set<string>();
  const islands: { r: number, c: number, color: string }[][] = [];

  for (let r = 0; r < GRID_HEIGHT; r++) {
    for (let c = 0; c < GRID_WIDTH; c++) {
      if (grid[r][c] !== null && !visited.has(`${r},${c}`)) {
        const island: { r: number, c: number, color: string }[] = [];
        const queue: [number, number][] = [[r, c]];
        visited.add(`${r},${c}`);

        while (queue.length > 0) {
          const [currR, currC] = queue.shift()!;
          island.push({ r: currR, c: currC, color: grid[currR][currC]! });

          const directions = getNeighborDirections(currC);
          for (const [dc, dr] of directions) {
            const nr = currR + dr;
            const nc = currC + dc;
            const key = `${nr},${nc}`;
            if (
              nr >= 0 && nr < GRID_HEIGHT && 
              nc >= 0 && nc < GRID_WIDTH && 
              grid[nr][nc] !== null && 
              !visited.has(key)
            ) {
              visited.add(key);
              queue.push([nr, nc]);
            }
          }
        }
        islands.push(island);
      }
    }
  }
  return islands;
};

export const applyIslandGravity = (grid: (string | null)[][]): (string | null)[][] => {
  let currentGrid = grid.map(row => [...row]);
  let movedAny = true;

  while (movedAny) {
    movedAny = false;
    const islands = findIslands(currentGrid);
    
    islands.sort((a, b) => Math.max(...b.map(p => p.r)) - Math.max(...a.map(p => p.r)));

    for (const island of islands) {
      let canFall = true;
      for (const cell of island) {
        const belowR = cell.r + 1;
        const belowC = cell.c;

        if (belowR >= GRID_HEIGHT) {
          canFall = false;
          break;
        }
        
        const cellBelow = currentGrid[belowR][belowC];
        if (cellBelow !== null) {
          const isPartOfIsland = island.some(p => p.r === belowR && p.c === belowC);
          if (!isPartOfIsland) {
            canFall = false;
            break;
          }
        }
      }

      if (canFall) {
        for (const cell of island) {
          currentGrid[cell.r][cell.c] = null;
        }
        for (const cell of island) {
          currentGrid[cell.r + 1][cell.c] = cell.color;
        }
        movedAny = true;
      }
    }
  }

  return currentGrid;
};
