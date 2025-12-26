
import React from 'react';
import { GameState, GRID_WIDTH, Molecule, getLayersNeededForLevel } from '../types';

interface StatsPanelProps {
  state: GameState;
  onReset: () => void;
}

const MiniHex: React.FC<{ color: string | null; size: number }> = ({ color, size }) => {
  const points: {x: number, y: number}[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    points.push({
      x: size * Math.cos(angle),
      y: size * Math.sin(angle)
    });
  }
  const pointsString = points.map(p => `${p.x},${p.y}`).join(' ');

  return (
    <g>
      <polygon
        points={pointsString}
        fill={color || 'rgba(255,255,255,0.03)'}
        fillOpacity={color ? 0.4 : 1}
        stroke={color || 'rgba(255,255,255,0.05)'}
        strokeWidth={color ? 1.5 : 0.3}
      />
      {color && (
        <>
          <circle r={size * 0.55} fill="none" stroke={color} strokeWidth="0.8" strokeDasharray="1.5,1" opacity="0.6" />
          {points.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r="1.2" fill={color} opacity="0.9" />
          ))}
        </>
      )}
    </g>
  );
};

const MoleculePreview: React.FC<{ molecule: Molecule; size: number }> = ({ molecule, size }) => {
  const h = Math.sqrt(3) * size;
  
  const coords = molecule.shape.map(p => {
    const col = p.q;
    const row = p.r + Math.floor(p.q / 2);
    return {
      x: col * size * 1.5,
      y: row * h + (Math.abs(col) % 2 === 1 ? h / 2 : 0)
    };
  });

  const minX = Math.min(...coords.map(c => c.x));
  const maxX = Math.max(...coords.map(c => c.x));
  const minY = Math.min(...coords.map(c => c.y));
  const maxY = Math.max(...coords.map(c => c.y));
  
  const width = (maxX - minX) + size * 3;
  const height = (maxY - minY) + h * 2;
  
  const offsetX = -minX + size * 1.5;
  const offsetY = -minY + h;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="drop-shadow-[0_0_12px_rgba(0,0,0,0.6)]">
      {coords.map((c, i) => (
        <g key={i} transform={`translate(${c.x + offsetX}, ${c.y + offsetY})`}>
          <MiniHex color={molecule.color} size={size} />
        </g>
      ))}
    </svg>
  );
};

const StatsPanel: React.FC<StatsPanelProps> = ({ state, onReset }) => {
  const layersNeeded = getLayersNeededForLevel(state.level);
  const progressPercent = Math.min(100, (state.currentLevelLayers / layersNeeded) * 100);
  
  const miniSize = 8;
  const h = Math.sqrt(3) * miniSize;
  const archiveWidth = GRID_WIDTH * miniSize * 1.5 + miniSize * 0.5;
  const archiveHeight = 10 * h + h / 2;

  const isNewRecord = state.score >= state.highScore && state.score > 0;

  return (
    <div className="w-80 flex flex-col gap-6 p-6 bg-[#0a0a0c] border-l border-slate-800 h-full overflow-y-auto z-20 font-orbitron">
      <div className="space-y-1">
        <h2 className="text-[9px] uppercase tracking-[0.3em] text-cyan-500 opacity-70">Authenticated User</h2>
        <h1 className="text-xl font-bold text-slate-100 uppercase tracking-tighter truncate">{state.synthesizerName}</h1>
      </div>

      <div className="relative group">
        <div className={`absolute -inset-0.5 rounded-2xl blur opacity-20 transition duration-1000 group-hover:opacity-40 ${isNewRecord ? 'bg-yellow-500' : 'bg-purple-600'}`}></div>
        <div className="relative bg-slate-900/60 backdrop-blur-md p-4 rounded-xl border border-white/5 shadow-2xl">
          <div className="flex justify-between items-start mb-1">
            <span className="text-[10px] text-slate-500 uppercase tracking-[0.2em]">Best Protocol</span>
            {isNewRecord && (
                <span className="text-[8px] bg-yellow-500/20 text-yellow-500 px-2 py-0.5 rounded border border-yellow-500/30 animate-pulse">RECORD BREAKING</span>
            )}
          </div>
          <div className={`text-4xl font-bold tracking-tighter ${isNewRecord ? 'text-yellow-400' : 'text-purple-400'}`}>
            {state.highScore.toLocaleString()}
          </div>
          <div className="mt-2 h-0.5 w-full bg-slate-800 overflow-hidden rounded-full">
             <div className={`h-full transition-all duration-1000 ${isNewRecord ? 'bg-yellow-500' : 'bg-purple-500'}`} style={{ width: isNewRecord ? '100%' : `${Math.min(100, (state.score / (state.highScore || 1)) * 100)}%` }} />
          </div>
        </div>
      </div>

      <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 shadow-inner">
        <div className="text-[10px] text-slate-500 uppercase tracking-[0.2em] mb-1">Current Stability</div>
        <div className="text-3xl font-bold text-cyan-400 tracking-tighter">
          {state.score.toLocaleString()}
        </div>
      </div>

      <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 flex flex-col gap-3 flex-1 min-h-0">
        <div className="flex justify-between items-center">
            <h3 className="text-[10px] uppercase tracking-widest text-slate-400">Phase Progress</h3>
            <span className="text-[9px] text-cyan-600 font-bold">LVL {state.level}</span>
        </div>
        
        <div className="flex-1 bg-black/60 rounded-lg border border-white/5 shadow-inner overflow-hidden flex items-center justify-center p-2 relative">
            <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #22d3ee 0.5px, transparent 0.5px)', backgroundSize: '12px 12px' }} />
            <svg width={archiveWidth} height={archiveHeight} viewBox={`0 0 ${archiveWidth} ${archiveHeight}`} className="drop-shadow-[0_0_15px_rgba(34,211,238,0.2)]">
              {Array.from({ length: 10 }).map((_, rIdx) => (
                Array.from({ length: GRID_WIDTH }).map((_, cIdx) => {
                  const displayRow = 9 - rIdx;
                  const archivedRow = state.clearedLinesArchive[rIdx];
                  const color = archivedRow ? archivedRow[cIdx] : null;
                  return (
                    <g key={`${rIdx}-${cIdx}`} transform={`translate(${cIdx * miniSize * 1.5 + miniSize}, ${displayRow * h + (cIdx % 2 === 1 ? h / 2 : 0) + h / 2})`}>
                      <MiniHex color={color} size={miniSize} />
                    </g>
                  );
                })
              ))}
            </svg>
        </div>
        
        <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden border border-white/5">
            <div className="h-full bg-cyan-500 transition-all duration-700 ease-out shadow-[0_0_10px_rgba(34,211,238,0.5)]" style={{ width: `${progressPercent}%` }} />
        </div>
        <p className="text-[8px] text-slate-500 text-center uppercase tracking-widest">
            {Math.max(0, layersNeeded - state.currentLevelLayers)} Layers to reach Phase {state.level + 1}
        </p>
      </div>

      <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 flex flex-col gap-3">
        <h3 className="text-[10px] uppercase tracking-widest text-slate-400">Carbon Nanotube</h3>
        <div className="relative h-20 w-full bg-black/40 rounded-xl flex flex-col-reverse items-center p-4 border border-white/5 overflow-hidden">
          <div className="w-16 relative">
             {[...Array(5)].map((_, i) => (
               <div 
                 key={i} 
                 className={`h-5 w-full mb-[-10px] border-x border-t rounded-t-[50%] transition-all duration-1000 ${4-i < state.nanotubeSegments ? 'border-cyan-400 bg-cyan-900/30 shadow-[0_-3px_10px_rgba(6,182,212,0.2)]' : 'border-slate-800 bg-slate-900/10'}`}
                 style={{ 
                   zIndex: 10 - i,
                   transform: `scale(${1 - i*0.08}) perspective(80px) rotateX(15deg)`
                 }}
               />
             ))}
          </div>
        </div>
      </div>

      <div className="mt-auto pt-4 border-t border-slate-800/50">
        <h3 className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">Molecular Feed</h3>
        <div className="bg-black/80 rounded-xl border border-slate-800 p-4 shadow-xl flex gap-4 items-center group hover:border-cyan-500/30 transition-colors">
            <div className="w-16 h-16 bg-slate-900/50 rounded-lg border border-white/5 flex items-center justify-center overflow-hidden">
                <div className="group-hover:scale-110 transition-transform duration-500 flex items-center justify-center">
                  <MoleculePreview molecule={state.nextPiece} size={10} />
                </div>
            </div>
            <div className="flex-1">
                <div className="text-[10px] font-bold leading-none mb-1 uppercase tracking-tight" style={{ color: state.nextPiece.color }}>
                  {state.nextPiece.type}
                </div>
                <p className="text-[7px] text-slate-400 uppercase tracking-tighter leading-tight font-inter">
                  {state.nextPiece.description}
                </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default StatsPanel;
