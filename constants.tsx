
import { Molecule, MoleculeType, Point } from './types';

export const COLORS = {
  BACKGROUND: '#050507',
  GRID_LINE: '#1a202c',
  RING_INNER: 'rgba(255, 255, 255, 0.05)',
};

export const MOLECULES: Record<MoleculeType, Molecule> = {
  [MoleculeType.NAPHTHALENE]: {
    type: MoleculeType.NAPHTHALENE,
    color: '#94a3b8',
    shape: [{q: 0, r: 0}, {q: 1, r: 0}],
    description: 'Simple bicyclic',
    weight: 1.0
  },
  [MoleculeType.PHENANTHRENE]: {
    type: MoleculeType.PHENANTHRENE,
    color: '#ed64a6',
    shape: [{q: -1, r: 0}, {q: 0, r: 0}, {q: 0, r: 1}],
    description: 'Bent tricyclic',
    weight: 1.0
  },
  [MoleculeType.PYRENE]: {
    type: MoleculeType.PYRENE,
    color: '#3182ce',
    shape: [{q: 0, r: 0}, {q: 1, r: -1}, {q: 1, r: 0}, {q: 0, r: 1}],
    description: 'Compact polycyclic',
    weight: 1.0
  },
  [MoleculeType.TETRACENE]: {
    type: MoleculeType.TETRACENE,
    color: '#dd6b20',
    shape: [{q: -1, r: 0}, {q: 0, r: 0}, {q: 1, r: 0}, {q: 2, r: 0}],
    description: 'Linear acene',
    weight: 1.0
  },
  [MoleculeType.CHRYZENE]: {
    type: MoleculeType.CHRYZENE,
    color: '#e53e3e',
    shape: [{q: -1, r: 0}, {q: 0, r: 0}, {q: 1, r: -1}, {q: 2, r: -1}],
    description: 'Zigzag isomer',
    weight: 1.0
  },
  [MoleculeType.CHRYZENE_MIRROR]: {
    type: MoleculeType.CHRYZENE_MIRROR,
    color: '#f56565',
    shape: [{q: -1, r: 0}, {q: 0, r: 0}, {q: 0, r: 1}, {q: 1, r: 1}],
    description: 'Reflected zigzag',
    weight: 1.0
  },
  [MoleculeType.TRIPHENYLENE]: {
    type: MoleculeType.TRIPHENYLENE,
    color: '#d69e2e',
    shape: [{q: 0, r: 0}, {q: 1, r: -1}, {q: -1, r: 0}, {q: 0, r: 1}],
    description: 'Star-shaped aromatic',
    weight: 0.67 // Rare
  },
  [MoleculeType.BENZ_ANTHRACENE]: {
    type: MoleculeType.BENZ_ANTHRACENE,
    color: '#38a169',
    shape: [{q: -1, r: 0}, {q: 0, r: 0}, {q: 1, r: 0}, {q: 1, r: 1}],
    description: 'Bent chain',
    weight: 1.0
  },
  [MoleculeType.BENZ_ANTHRACENE_MIRROR]: {
    type: MoleculeType.BENZ_ANTHRACENE_MIRROR,
    color: '#48bb78',
    shape: [{q: -1, r: 0}, {q: 0, r: 0}, {q: 1, r: 0}, {q: 1, r: -1}],
    description: 'Reflected bent chain',
    weight: 1.0
  },
  [MoleculeType.BENZO_PHENANTHRENE]: {
    type: MoleculeType.BENZO_PHENANTHRENE,
    color: '#805ad5',
    shape: [{q: 0, r: 0}, {q: 1, r: 0}, {q: 1, r: 1}, {q: 0, r: 2}],
    description: 'Helical precursor',
    weight: 0.67 // Rare
  }
};

export const MOLECULE_LIST = Object.values(MOLECULES);
