
import React from 'react';

interface HexCellProps {
  col: number;
  row: number;
  color: string | null;
  size: number;
  isGhost?: boolean;
  neighbors?: boolean[]; // [N, NE, SE, S, SW, NW]
}

const HexCell: React.FC<HexCellProps> = ({ col, row, color, size, isGhost = false, neighbors = [] }) => {
  const h = Math.sqrt(3) * size;
  
  // Flat-topped positioning (Odd-Q staggered)
  const cx = col * size * 1.5 + size;
  const cy = row * h + (col % 2 === 1 ? h / 2 : 0) + h / 2;

  // Hexagon outer points (the Carbon atoms in a skeletal formula)
  const points: {x: number, y: number}[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    points.push({
      x: cx + size * Math.cos(angle),
      y: cy + size * Math.sin(angle)
    });
  }

  const pointsString = points.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <g className="transition-all duration-300">
      {/* Background or Ghost Slot */}
      {!color || isGhost ? (
        <polygon
          points={pointsString}
          fill={isGhost ? color || 'transparent' : 'transparent'}
          fillOpacity={isGhost ? 0.1 : 0}
          stroke={isGhost ? color || '#2d3748' : '#1a202c'}
          strokeWidth={isGhost ? 1 : 0.5}
        />
      ) : (
        /* Polycyclic Aromatic Hydrocarbon (PAH) Ring */
        <>
          {/* Main Hexagon (Carbon-Carbon Bonds) */}
          <polygon
            points={pointsString}
            fill={color}
            fillOpacity="0.15"
            stroke={color}
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          
          {/* Delocalized Pi-Electron System (Aromatic Circle) */}
          <circle
            cx={cx}
            cy={cy}
            r={size * 0.55}
            fill="none"
            stroke={color}
            strokeWidth="1.2"
            strokeDasharray="3,2"
            className="opacity-50"
          />
          
          {/* Carbon Atoms at Vertices (Chemically Correct Placement) */}
          {points.map((p, i) => (
            <circle 
              key={i} 
              cx={p.x} 
              cy={p.y} 
              r="2" 
              fill={color} 
              className="opacity-80 shadow-sm" 
            />
          ))}
          
          {/* Subtle Inner Glow */}
          <circle
            cx={cx}
            cy={cy}
            r={size * 0.2}
            fill={color}
            className="opacity-10 blur-[2px]"
          />
        </>
      )}
    </g>
  );
};

export default HexCell;
