
export interface Point {
  q: number; // axial q
  r: number; // axial r
}

export enum MoleculeType {
  CHRYZENE = 'Chryzene',
  CHRYZENE_MIRROR = 'Chryzene (Mirror)',
  TRIPHENYLENE = 'Triphenylene',
  BENZ_ANTHRACENE = 'Benz[a]anthracene',
  BENZ_ANTHRACENE_MIRROR = 'Benz[a]anthracene (Mirror)',
  PYRENE = 'Pyrene',
  BENZO_PHENANTHRENE = 'Benzo[c]phenanthrene',
  TETRACENE = 'Tetracene',
  NAPHTHALENE = 'Naphthalene',
  PHENANTHRENE = 'Phenanthrene'
}

export interface Molecule {
  type: MoleculeType;
  color: string;
  shape: Point[]; // Relative axial coordinates
  description: string;
  weight: number; // For spawning frequency control
}

export interface ActivePiece {
  molecule: Molecule;
  position: Point; // Position in axial coordinates
  rotation: number; // 0-5 for 60 degree steps
}

export type GameStatus = 'nameEntry' | 'menu' | 'playing' | 'levelUp' | 'gameOver';

export interface GameState {
  status: GameStatus;
  synthesizerName: string;
  grid: (string | null)[][];
  activePiece: ActivePiece | null;
  nextPiece: Molecule;
  score: number;
  highScore: number;
  totalLayers: number; // Total layers cleared in entire history
  currentLevelLayers: number; // Layers cleared in THIS level
  clearedLinesArchive: (string | null)[][]; // Visual archive for the panel
  nanotubeSegments: number;
  level: number;
  maxLevelReached: number;
  isPaused: boolean;
}

export const GRID_WIDTH = 12;
export const GRID_HEIGHT = 20;

export const getLayersNeededForLevel = (lvl: number): number => {
  if (lvl <= 6) return lvl * 5;
  if (lvl < 100) return 30;
  if (lvl < 500) return 40;
  return 50;
};
