
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GameState, Point, GRID_WIDTH, GRID_HEIGHT, getLayersNeededForLevel, GameStatus } from './types';
import { MOLECULE_LIST } from './constants';
import { checkCollision, rotateShape, getRandomMolecule, getNeighbors, applyIslandGravity } from './logic/gameEngine';
import HexCell from './components/HexCell';
import StatsPanel from './components/StatsPanel';

const STORAGE_KEY = 'graphene_builder_max_level';
const NAME_KEY = 'graphene_builder_user_name';
const HIGHSCORE_KEY = 'graphene_builder_highscore';

const INITIAL_STATE: GameState = {
  status: 'nameEntry',
  synthesizerName: '',
  grid: Array.from({ length: GRID_HEIGHT }, () => Array(GRID_WIDTH).fill(null)),
  activePiece: null,
  nextPiece: getRandomMolecule(MOLECULE_LIST),
  score: 0,
  highScore: 0,
  totalLayers: 0,
  currentLevelLayers: 0,
  clearedLinesArchive: [],
  nanotubeSegments: 0,
  level: 1,
  maxLevelReached: 1,
  isPaused: false,
};

const App: React.FC = () => {
  const [state, setState] = useState<GameState>(() => {
    const savedLevel = localStorage.getItem(STORAGE_KEY);
    const savedName = localStorage.getItem(NAME_KEY);
    const savedHighScore = localStorage.getItem(HIGHSCORE_KEY);
    return { 
      ...INITIAL_STATE, 
      maxLevelReached: savedLevel ? parseInt(savedLevel, 10) : 1,
      synthesizerName: savedName || '',
      highScore: savedHighScore ? parseInt(savedHighScore, 10) : 0,
      status: savedName ? 'menu' : 'nameEntry'
    };
  });
  
  const [tempName, setTempName] = useState(state.synthesizerName);
  const gameLoopRef = useRef<number>(0);
  const lastTimeRef = useRef<number>(0);
  const dropCounterRef = useRef<number>(0);

  // Sync state to local storage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, state.maxLevelReached.toString());
    localStorage.setItem(HIGHSCORE_KEY, state.highScore.toString());
    if (state.synthesizerName) {
      localStorage.setItem(NAME_KEY, state.synthesizerName);
    }
  }, [state.maxLevelReached, state.synthesizerName, state.highScore]);

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tempName.trim()) {
      setState(prev => ({ ...prev, synthesizerName: tempName.trim().toUpperCase(), status: 'menu' }));
    }
  };

  const startGame = (level: number) => {
    setState(prev => ({
      ...INITIAL_STATE,
      synthesizerName: prev.synthesizerName,
      highScore: prev.highScore,
      status: 'playing',
      level: level,
      maxLevelReached: prev.maxLevelReached,
      nextPiece: getRandomMolecule(MOLECULE_LIST),
    }));
    lastTimeRef.current = performance.now();
    dropCounterRef.current = 0;
  };

  const resetToMenu = () => {
    setState(prev => ({ 
      ...INITIAL_STATE, 
      synthesizerName: prev.synthesizerName, 
      maxLevelReached: prev.maxLevelReached, 
      highScore: prev.highScore,
      status: 'menu' 
    }));
  };

  const proceedToNextLevel = useCallback(() => {
    setState(prev => ({
      ...prev,
      grid: Array.from({ length: GRID_HEIGHT }, () => Array(GRID_WIDTH).fill(null)),
      status: 'playing',
      currentLevelLayers: 0,
      clearedLinesArchive: [],
      activePiece: null,
    }));
    dropCounterRef.current = 0;
  }, []);

  const spawnPiece = useCallback(() => {
    setState(prev => {
      if (prev.status !== 'playing') return prev;
      const newMolecule = { ...prev.nextPiece };
      const startPos: Point = { q: Math.floor(GRID_WIDTH / 2) - 1, r: -3 };
      
      if (checkCollision(newMolecule.shape, startPos, prev.grid)) {
        return { ...prev, status: 'gameOver' };
      }

      return {
        ...prev,
        activePiece: { molecule: newMolecule, position: startPos, rotation: 0 },
        nextPiece: getRandomMolecule(MOLECULE_LIST)
      };
    });
  }, []);

  const clearLinesAndGravity = useCallback((grid: (string | null)[][]) => {
    const clearedRows: (string | null)[][] = [];
    let clearedCount = 0;
    let workingGrid = grid.map(row => [...row]);
    const indicesToClear: number[] = [];
    
    workingGrid.forEach((row, idx) => {
      if (row.every(cell => cell !== null)) {
        indicesToClear.push(idx);
        clearedCount++;
        clearedRows.push([...row]);
      }
    });

    indicesToClear.forEach(idx => {
      workingGrid[idx] = Array(GRID_WIDTH).fill(null);
    });

    workingGrid = applyIslandGravity(workingGrid);
    return { finalGrid: workingGrid, clearedCount, clearedRows };
  }, []);

  const drop = useCallback(() => {
    setState(prev => {
      if (prev.status !== 'playing' || prev.isPaused || !prev.activePiece) return prev;

      const { molecule, position } = prev.activePiece;
      const nextPos = { ...position, r: position.r + 1 };

      if (checkCollision(molecule.shape, nextPos, prev.grid)) {
        const tempGrid = prev.grid.map(row => [...row]);
        molecule.shape.forEach(p => {
          const absQ = p.q + position.q;
          const absR = p.r + position.r;
          const col = absQ;
          const row = absR + Math.floor(absQ / 2);
          if (row >= 0 && row < GRID_HEIGHT && col >= 0 && col < GRID_WIDTH) {
            tempGrid[row][col] = molecule.color;
          }
        });

        const { finalGrid, clearedCount, clearedRows } = clearLinesAndGravity(tempGrid);
        
        const newTotalLayers = prev.totalLayers + clearedCount;
        const newCurrentLevelLayers = prev.currentLevelLayers + clearedCount;
        const needed = getLayersNeededForLevel(prev.level);
        
        const levelCompleted = newCurrentLevelLayers >= needed;
        const nextLvl = prev.level + 1;

        let newArchive = [...prev.clearedLinesArchive, ...clearedRows];
        if (newArchive.length > 10) newArchive = newArchive.slice(-10);

        let lineScore = 0;
        if (clearedCount === 1) lineScore = 10;
        else if (clearedCount === 2) lineScore = 40 * 2;
        else if (clearedCount === 3) lineScore = 120 * 3;
        else if (clearedCount >= 4) lineScore = 360 * clearedCount;

        const bonus = levelCompleted ? 1000 : 5;
        const newScore = prev.score + lineScore + bonus;
        const newHighScore = Math.max(prev.highScore, newScore);

        return {
          ...prev,
          grid: finalGrid,
          activePiece: null,
          score: newScore,
          highScore: newHighScore,
          totalLayers: newTotalLayers,
          currentLevelLayers: newCurrentLevelLayers,
          clearedLinesArchive: newArchive,
          nanotubeSegments: Math.floor(newTotalLayers / 10),
          level: levelCompleted ? nextLvl : prev.level,
          maxLevelReached: levelCompleted ? Math.max(prev.maxLevelReached, nextLvl) : prev.maxLevelReached,
          status: levelCompleted ? 'levelUp' : 'playing',
        };
      }

      return {
        ...prev,
        activePiece: { ...prev.activePiece, position: nextPos }
      };
    });
  }, [clearLinesAndGravity]);

  const move = (dq: number) => {
    setState(prev => {
      if (!prev.activePiece || prev.status !== 'playing' || prev.isPaused) return prev;
      const nextPos = { 
        q: prev.activePiece.position.q + dq, 
        r: prev.activePiece.position.r - Math.floor((prev.activePiece.position.q + dq) / 2) + Math.floor(prev.activePiece.position.q / 2)
      };
      if (!checkCollision(prev.activePiece.molecule.shape, nextPos, prev.grid)) {
        return { ...prev, activePiece: { ...prev.activePiece, position: nextPos } };
      }
      return prev;
    });
  };

  const rotate = () => {
    setState(prev => {
      if (!prev.activePiece || prev.status !== 'playing' || prev.isPaused) return prev;
      const newShape = rotateShape(prev.activePiece.molecule.shape, 1);
      if (!checkCollision(newShape, prev.activePiece.position, prev.grid)) {
        return {
          ...prev,
          activePiece: {
            ...prev.activePiece,
            molecule: { ...prev.activePiece.molecule, shape: newShape }
          }
        };
      }
      return prev;
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (state.status !== 'playing') return;

      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowDown') drop();
      if (e.key === 'ArrowUp') rotate();
      if (e.key === ' ') rotate();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drop, state.status]);

  const update = (time: number) => {
    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;
    
    if (state.status !== 'playing' || state.isPaused) return;

    dropCounterRef.current += deltaTime;
    const dropInterval = Math.max(50, 800 - (state.level * 1.5));

    if (dropCounterRef.current > dropInterval) {
      drop();
      dropCounterRef.current = 0;
    }
    if (!state.activePiece && state.status === 'playing') spawnPiece();
    gameLoopRef.current = requestAnimationFrame(update);
  };

  useEffect(() => {
    if (state.status === 'playing' && !state.isPaused) {
      gameLoopRef.current = requestAnimationFrame(update);
    }
    return () => cancelAnimationFrame(gameLoopRef.current);
  }, [state.activePiece, state.status, state.isPaused, state.level, drop]);

  const cellSize = 26;
  const gridWidthPx = GRID_WIDTH * cellSize * 1.5 + cellSize * 0.5;
  const h = Math.sqrt(3) * cellSize;
  const gridHeightPx = GRID_HEIGHT * h + h / 2;

  // NAME ENTRY SCREEN
  if (state.status === 'nameEntry') {
    return (
      <div className="h-screen w-screen bg-[#050507] flex flex-col items-center justify-center p-8 relative overflow-hidden font-orbitron">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(34,211,238,0.08)_0%,_transparent_70%)]" />
        <div className="relative z-10 text-center mb-12 animate-in fade-in zoom-in duration-700">
            <h2 className="text-cyan-500 tracking-[0.5em] text-xs mb-2 uppercase opacity-60">Identity Verification</h2>
            <h1 className="text-5xl font-bold text-white tracking-tighter mb-4 drop-shadow-[0_0_20px_rgba(34,211,238,0.3)] uppercase">Synthetiker Initialisierung</h1>
            <div className="h-px w-64 bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent mx-auto mb-10" />
            
            <form onSubmit={handleNameSubmit} className="flex flex-col items-center gap-6">
               <div className="relative group w-80">
                  <input 
                    type="text" 
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    placeholder="NAME EINGEBEN"
                    className="relative z-20 w-full bg-slate-900/60 border border-slate-700 rounded-xl px-6 py-4 text-center text-cyan-400 font-bold tracking-widest outline-none transition-all group-hover:border-cyan-500/50 focus:border-cyan-500 focus:shadow-[0_0_20px_rgba(34,211,238,0.1)] uppercase"
                    autoFocus
                  />
                  <div className="absolute -inset-1 bg-cyan-500/10 rounded-xl blur opacity-0 group-hover:opacity-100 transition duration-500 pointer-events-none"></div>
               </div>
               
               <button 
                 type="submit"
                 disabled={!tempName.trim()}
                 className={`px-12 py-4 rounded-xl font-bold text-[10px] tracking-[0.3em] uppercase transition-all
                   ${tempName.trim() 
                     ? 'bg-cyan-600 text-white hover:bg-cyan-500 hover:shadow-[0_0_25px_rgba(34,211,238,0.4)] cursor-pointer' 
                     : 'bg-slate-800 text-slate-500 cursor-not-allowed opacity-50'}`}
               >
                 Protokoll starten
               </button>
            </form>
        </div>
      </div>
    );
  }

  // MAIN MENU
  if (state.status === 'menu') {
    return (
      <div className="h-screen w-screen bg-[#050507] flex flex-col items-center justify-center p-8 relative overflow-hidden font-orbitron">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(34,211,238,0.05)_0%,_transparent_70%)]" />
        <div className="relative z-10 text-center mb-8">
            <h2 className="text-cyan-500 tracking-[0.4em] text-xs mb-2 uppercase opacity-60">Synthetiker: {state.synthesizerName}</h2>
            <h1 className="text-6xl font-bold text-white tracking-tighter mb-4 drop-shadow-[0_0_20px_rgba(34,211,238,0.3)] uppercase">Graphene Builder</h1>
            <div className="h-px w-64 bg-gradient-to-r from-transparent via-cyan-500/40 to-transparent mx-auto mt-4" />
            
            <div className="mt-8 flex flex-col items-center">
                <span className="text-[10px] text-slate-500 tracking-[0.4em] uppercase mb-1">Best Protocol</span>
                <span className="text-3xl font-bold text-purple-400 drop-shadow-[0_0_10px_rgba(192,132,252,0.3)]">{state.highScore}</span>
            </div>
        </div>

        <div className="relative z-10 grid grid-cols-5 gap-3 max-w-2xl max-h-[50vh] overflow-y-auto p-6 bg-slate-900/20 rounded-3xl border border-white/5 backdrop-blur-xl mt-4">
           {Array.from({ length: 99 }).map((_, i) => {
             const levelNum = i + 1;
             const isUnlocked = levelNum <= state.maxLevelReached;
             return (
               <button
                 key={levelNum}
                 disabled={!isUnlocked}
                 onClick={() => startGame(levelNum)}
                 className={`h-12 w-12 rounded-lg border transition-all flex items-center justify-center text-xs font-bold
                   ${isUnlocked 
                     ? 'border-cyan-500/30 bg-cyan-500/5 text-cyan-400 hover:bg-cyan-500/20 hover:scale-110 active:scale-95 shadow-[0_0_15px_rgba(34,211,238,0.1)]' 
                     : 'border-slate-800 bg-slate-900/40 text-slate-700 cursor-not-allowed opacity-40'}`}
               >
                 {levelNum}
               </button>
             );
           })}
        </div>
        <div className="flex flex-col items-center gap-4 mt-8">
            <p className="text-slate-500 text-[10px] tracking-widest uppercase opacity-40">Select Unlocked Phase to Initiate</p>
            <button 
              onClick={() => {
                setTempName(state.synthesizerName);
                setState(prev => ({...prev, status: 'nameEntry'}));
              }}
              className="text-[8px] text-slate-600 hover:text-cyan-500 uppercase tracking-widest transition-colors"
            >
              Identität wechseln
            </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-[#050507] overflow-hidden text-slate-200 font-inter">
      <div className="absolute inset-0 opacity-20 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] bg-fixed" />
      
      <div className="flex-1 flex flex-col items-center justify-center relative p-4">
        {/* Level Indicator */}
        <div className="absolute top-8 left-12 flex flex-col">
            <span className="text-[10px] font-orbitron text-cyan-500 tracking-[0.3em] uppercase opacity-50">Synthesizer: {state.synthesizerName}</span>
            <span className="text-4xl font-orbitron font-bold text-white tracking-tighter uppercase">Level {state.level}</span>
        </div>

        <div className="relative z-10 p-6 bg-slate-900/30 rounded-[2.5rem] border border-white/5 backdrop-blur-2xl shadow-[0_0_80px_rgba(0,0,0,0.6)]">
          <svg width={gridWidthPx} height={gridHeightPx} viewBox={`0 0 ${gridWidthPx} ${gridHeightPx}`}>
            <defs>
              <filter id="ringGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
            {state.grid.map((row, r) => row.map((_, q) => (
              <HexCell key={`bg-${q}-${r}`} col={q} row={r} color={null} size={cellSize} />
            )))}
            {state.grid.map((row, r) => row.map((color, q) => color && (
              <HexCell key={`grid-${q}-${r}`} col={q} row={r} color={color} size={cellSize} neighbors={getNeighbors(q, r, state.grid)} />
            )))}
            {state.activePiece && state.activePiece.molecule.shape.map((p, i) => {
              const absQ = p.q + state.activePiece!.position.q;
              const absR = p.r + state.activePiece!.position.r;
              const col = absQ;
              const row = absR + Math.floor(absQ / 2);
              return (
                <g key={`active-${i}`} filter="url(#ringGlow)">
                  <HexCell col={col} row={row} color={state.activePiece!.molecule.color} size={cellSize} />
                </g>
              );
            })}
          </svg>
        </div>

        {/* MODALS */}
        {state.status === 'levelUp' && (
          <div className="absolute inset-0 z-[60] bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-8 animate-in zoom-in duration-300">
             <div className="bg-slate-900/90 border border-cyan-500/30 p-10 rounded-3xl shadow-[0_0_50px_rgba(34,211,238,0.2)] text-center flex flex-col items-center max-w-sm font-orbitron">
                <div className="w-20 h-20 mb-6 bg-cyan-500/10 rounded-full flex items-center justify-center border border-cyan-500/20">
                   <svg className="w-10 h-10 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                   </svg>
                </div>
                <h2 className="text-3xl font-bold text-white mb-2 tracking-tighter uppercase">Phase Complete</h2>
                <p className="text-slate-400 text-[10px] font-inter mb-8 leading-relaxed uppercase tracking-widest">Die Graphen-Struktur ist stabil. Bereit für Ebene {state.level}.</p>
                <button 
                   onClick={proceedToNextLevel}
                   className="group relative px-8 py-3 bg-cyan-600 text-white hover:bg-cyan-500 rounded-xl transition-all shadow-[0_4px_15px_rgba(34,211,238,0.3)] hover:shadow-[0_6px_25px_rgba(34,211,238,0.4)]"
                >
                   <span className="relative text-[10px] font-bold tracking-[0.2em] uppercase">Nächste Phase starten</span>
                </button>
             </div>
          </div>
        )}

        {state.status === 'gameOver' && (
           <div className="absolute inset-0 z-[60] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-700 font-orbitron">
              <h2 className="text-red-500 text-4xl font-bold mb-2 tracking-tighter uppercase">Collapse Detected</h2>
              
              <div className="mb-10 flex flex-col items-center">
                 <div className="text-[10px] text-slate-500 uppercase tracking-widest mb-1">Final Stability</div>
                 <div className="text-5xl font-bold text-white mb-4">{state.score}</div>
                 
                 {state.score === state.highScore && state.score > 0 && (
                   <div className="bg-yellow-500/10 border border-yellow-500/30 px-4 py-1 rounded-full animate-pulse">
                      <span className="text-yellow-500 text-[9px] font-bold uppercase tracking-[0.3em]">New Record Initialized</span>
                   </div>
                 )}
              </div>

              <div className="flex gap-4">
                  <button onClick={() => startGame(state.level)} className="px-8 py-3 border border-cyan-500/30 text-cyan-400 text-[10px] font-bold tracking-widest uppercase hover:bg-cyan-500/10 rounded-xl transition-all">Retry Phase</button>
                  <button onClick={resetToMenu} className="px-8 py-3 bg-slate-800 text-white text-[10px] font-bold tracking-widest uppercase hover:bg-slate-700 rounded-xl transition-all">Main Menu</button>
              </div>
           </div>
        )}
        
        <div className="mt-10 flex gap-12 items-center">
            <button onClick={resetToMenu} className="text-[9px] font-orbitron text-slate-500 hover:text-cyan-400 transition-colors uppercase tracking-[0.2em]">Abort Session</button>
            <div className="h-px w-32 bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
            <div className="text-[11px] font-orbitron text-slate-400 uppercase tracking-widest">
                Graphene Synthesis v7.8
            </div>
        </div>
      </div>

      <StatsPanel state={state} onReset={resetToMenu} />
    </div>
  );
};

export default App;
