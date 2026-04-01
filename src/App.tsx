/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, HelpCircle, RefreshCw, Trophy, BrainCircuit, Search } from 'lucide-react';
import confetti from 'canvas-confetti';

// --- Constants & Types ---

interface Cell {
  char: string;
  row: number;
  col: number;
  isFound: boolean;
}

interface Selection {
  start: { row: number; col: number };
  end: { row: number; col: number };
  cells: { row: number; col: number }[];
}

const QUESTIONS = [
  { id: 1, q: "Qual é o conceito recente de IA em que os sistemas tomam decisões e agem de forma autónoma para atingir objetivos?", a: "AGENTICAI" },
  { id: 2, q: "Que cientista foi um dos pioneiros da inteligência artificial e trabalhou em conjunto com Herbert Simon?", a: "ALLENNEWELL" },
  { id: 3, q: "Qual foi o programa de IA da DeepMind que venceu um campeão mundial no jogo Go?", a: "ALPHAGO" },
  { id: 4, q: "Como se chama a área da IA que usa redes neurais com muitas camadas para aprender padrões complexos?", a: "DEEPLEARNING" },
  { id: 5, q: "Qual foi o primeiro chatbot criado nos anos 60 que simulava um psicólogo?", a: "ELIZA" },
  { id: 6, q: "Quem criou o termo “Inteligência Artificial” em 1956?", a: "JOHNMCCARTHY" },
  { id: 7, q: "Como se chama a área da IA em que os computadores aprendem a partir de dados?", a: "MACHINELEARNING" },
  { id: 8, q: "Que investigador do MIT foi um dos fundadores da IA e trabalhou muito com redes neurais?", a: "MINSKY" },
  { id: 9, q: "Qual foi um sistema especialista usado para diagnosticar doenças nos anos 70?", a: "MYCIN" },
  { id: 10, q: "Qual foi o primeiro modelo simples de rede neuronal criado nos anos 50?", a: "PERCEPTRON" },
  { id: 11, q: "Qual é a linguagem de programação muito usada em inteligência artificial nos primeiros anos da área?", a: "PROLOG" },
  { id: 12, q: "Como se chama a área da tecnologia que junta programação e máquinas físicas inteligentes?", a: "ROBOTICS" },
  { id: 13, q: "Como se chama o robô humanoide famoso que já deu entrevistas e participou em eventos?", a: "SOFIA" },
  { id: 14, q: "Que matemático criou o teste que avalia se uma máquina consegue pensar como um humano?", a: "TURING" }
];

const GRID_ROWS = 20;
const GRID_COLS = 22;

const STATIC_GRID_DATA = [
  "SIRARMZCUCPEMACHINACAB",
  "ARIWITAAFIPYKSNIMCEAEC",
  "FFOFURICUCPHAPNILLAGLV",
  "OROBDFTCHEAZRHNGENGEIM",
  "ASMZOPIARIREPSOLOKNNZA",
  "AZRSKTCUCPNNMAKSFOFTAC",
  "UCPHANICYMXEARVPBARSHH",
  "MACHINUCPHAXLRGEEFEGRI",
  "TLLEWENASOFIPEEESROMEI",
  "CREPSJOHNMYCHMACJLCTCI",
  "YNORTPECREPSAEZROFIEON",
  "ALPHAXHERCYMGAZRNUAHGE",
  "TYSTRAETSSTDOTPEHIBNGT",
  "SAPIAROBOTETCZEAYANRNR",
  "AEEMLSEWENPHAXRYWEIGIO",
  "DHEFOFXYHTRACCMNHOJRRB",
  "UBCYMACHINNEFYHTRARTUH",
  "AGENTICAIWAREBOTZREZTB",
  "BFKMLUISLLEWENNELLAYEO",
  "DEEPLEARNINGWERCYMGUTO"
];

// --- Helper Functions ---

const getStaticGrid = () => {
  const grid: Cell[][] = STATIC_GRID_DATA.map((row, r) =>
    row.split('').map((char, c) => ({
      char,
      row: r,
      col: c,
      isFound: false,
    }))
  );
  return grid;
};

// --- Components ---

export default function App() {
  const [gameState, setGameState] = useState<{
    grid: Cell[][];
    foundWords: string[];
  } | null>(null);

  const [selection, setSelection] = useState<Selection | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const initGame = useCallback(() => {
    const grid = getStaticGrid();
    setGameState({ grid, foundWords: [] });
    setSelection(null);
    setMessage(null);
  }, []);

  useEffect(() => {
    initGame();
  }, [initGame]);

  // Global click listener to clear selection when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (gridRef.current && !gridRef.current.contains(e.target as Node)) {
        setSelection(null);
      }
    };

    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getCellsBetween = (start: { row: number; col: number }, end: { row: number; col: number }) => {
    const dr = end.row - start.row;
    const dc = end.col - start.col;
    const steps = Math.max(Math.abs(dr), Math.abs(dc));
    
    if (steps === 0) return [start];

    // Check if it's a valid word search line (horizontal, vertical, or 45-degree diagonal)
    const isHorizontal = dr === 0;
    const isVertical = dc === 0;
    const isDiagonal = Math.abs(dr) === Math.abs(dc);

    if (!isHorizontal && !isVertical && !isDiagonal) return null;

    const stepR = dr === 0 ? 0 : dr / Math.abs(dr);
    const stepC = dc === 0 ? 0 : dc / Math.abs(dc);

    const cells = [];
    for (let i = 0; i <= steps; i++) {
      const r = start.row + stepR * i;
      const c = start.col + stepC * i;
      // Safety check for grid boundaries
      if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) {
        cells.push({ row: r, col: c });
      }
    }
    return cells;
  };

  const gridRef = useRef<HTMLDivElement>(null);

  const getCellFromCoords = (x: number, y: number) => {
    if (!gridRef.current) return null;
    const rect = gridRef.current.getBoundingClientRect();
    const cellWidth = rect.width / GRID_COLS;
    const cellHeight = rect.height / GRID_ROWS;
    
    const col = Math.floor((x - rect.left) / cellWidth);
    const row = Math.floor((y - rect.top) / cellHeight);
    
    if (row >= 0 && row < GRID_ROWS && col >= 0 && col < GRID_COLS) {
      return { row, col };
    }
    return null;
  };

  const startSelection = (row: number, col: number) => {
    setIsSelecting(true);
    setSelection({ start: { row, col }, end: { row, col }, cells: [{ row, col }] });
  };

  const updateSelection = (row: number, col: number) => {
    if (!isSelecting || !selection) return;
    const cells = getCellsBetween(selection.start, { row, col });
    if (cells) {
      setSelection({ ...selection, end: { row, col }, cells });
    }
  };

  const endSelection = () => {
    if (!isSelecting || !selection || !gameState) {
      setIsSelecting(false);
      return;
    }

    const selectedWord = selection.cells.map(c => gameState.grid[c.row][c.col].char).join('');
    const reversedWord = selectedWord.split('').reverse().join('');

    const foundWord = QUESTIONS.find(q => 
      (q.a.toUpperCase() === selectedWord || q.a.toUpperCase() === reversedWord) && 
      !gameState.foundWords.includes(q.a)
    );

    if (foundWord) {
      const newFoundWords = [...gameState.foundWords, foundWord.a];
      const newGrid = [...gameState.grid];
      
      selection.cells.forEach(c => {
        newGrid[c.row][c.col].isFound = true;
      });

      setGameState({ ...gameState, grid: newGrid, foundWords: newFoundWords });
      setMessage(`Encontraste: ${foundWord.a}!`);
      setSelection(null); // Clear selection if valid
      
      if (newFoundWords.length === QUESTIONS.length) {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    } else {
      // If not valid, we keep the selection visible but stop the "selecting" mode
      // The user can then see the word and decide to click elsewhere to clear it
    }

    setIsSelecting(false);
    setTimeout(() => setMessage(null), 2000);
  };

  const handleMouseDown = (row: number, col: number) => {
    startSelection(row, col);
  };

  const handleMouseEnter = (row: number, col: number) => {
    updateSelection(row, col);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    const cell = getCellFromCoords(touch.clientX, touch.clientY);
    if (cell) {
      startSelection(cell.row, cell.col);
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    const cell = getCellFromCoords(touch.clientX, touch.clientY);
    if (cell) {
      updateSelection(cell.row, cell.col);
    }
    // Prevent scrolling while selecting
    if (isSelecting) {
      e.preventDefault();
    }
  };

  const handleTouchEnd = () => {
    endSelection();
  };

  if (!gameState) return null;

  const isCellSelected = (r: number, c: number) => {
    return selection?.cells.some(cell => cell.row === r && cell.col === c);
  };

  return (
    <div className="min-h-screen bg-white text-nova-black font-sans p-4 md:p-8">
      {/* Header */}
      <header className="max-w-6xl mx-auto mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 border-b-4 border-nova-green pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-nova-blue mb-2">
            <BrainCircuit size={16} />
            <span>Spring Bootcamp • Nova IMS</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-none">
            Sopa de Letras <span className="text-nova-green">AI 101</span>
          </h1>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-50 mb-1">Progresso</p>
            <p className="text-3xl font-mono font-black text-nova-blue">
              {gameState.foundWords.length}/{QUESTIONS.length}
            </p>
          </div>
          <button 
            onClick={initGame}
            className="p-3 rounded-none border-2 border-nova-black hover:bg-nova-black hover:text-white transition-all group"
            title="Reiniciar Jogo"
          >
            <RefreshCw size={20} className="group-active:rotate-180 transition-transform duration-500" />
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Grid Section */}
        <section className="lg:col-span-8 select-none">
          <div 
            ref={gridRef}
            className="grid bg-nova-black rounded-none shadow-2xl shadow-nova-blue/10 border-2 border-nova-black overflow-hidden touch-none"
            style={{ 
              gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${GRID_ROWS}, minmax(0, 1fr))`
            }}
            onMouseLeave={(e) => {
              // Only end selection if we are actually selecting (dragging)
              if (isSelecting) endSelection();
            }}
            onMouseUp={() => {
              if (isSelecting) endSelection();
            }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {gameState.grid.map((row, r) => (
              row.map((cell, c) => (
                <div
                  key={`${r}-${c}`}
                  onMouseDown={() => handleMouseDown(r, c)}
                  onMouseEnter={() => handleMouseEnter(r, c)}
                  className={`
                    aspect-square flex items-center justify-center text-[10px] sm:text-xs md:text-sm font-mono font-black rounded-none cursor-pointer transition-all duration-150 bg-white
                    border-r border-b border-nova-black/20
                    ${c === GRID_COLS - 1 ? 'border-r-0' : ''}
                    ${r === GRID_ROWS - 1 ? 'border-b-0' : ''}
                    ${cell.isFound ? '!bg-nova-green text-white !border-nova-green/30' : ''}
                    ${isCellSelected(r, c) ? (isSelecting ? '!bg-nova-blue text-white scale-110 z-10 !border-nova-blue/30' : '!bg-gray-200 text-nova-black z-10') : ''}
                    ${!cell.isFound && !isCellSelected(r, c) ? 'hover:bg-nova-green/10' : ''}
                  `}
                >
                  {cell.char}
                </div>
              ))
            ))}
          </div>

          <AnimatePresence>
            {message && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-4 text-center text-nova-blue font-black uppercase tracking-widest flex items-center justify-center gap-2"
              >
                <Search size={18} />
                {message}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Questions Section */}
        <section className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-none p-8 border-2 border-nova-black shadow-lg">
            <h2 className="text-2xl font-black uppercase tracking-tight mb-6 flex items-center gap-2">
              <HelpCircle size={24} className="text-nova-green" />
              Pistas do Workshop
            </h2>
            
            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
              {QUESTIONS.map((q) => (
                <div 
                  key={q.id}
                  className={`p-4 rounded-none border-l-4 transition-all duration-300 ${
                    gameState.foundWords.includes(q.a) 
                      ? 'bg-nova-green/5 border-nova-green opacity-60' 
                      : 'bg-gray-50 border-gray-200 hover:border-nova-blue'
                  }`}
                >
                  <div className="flex gap-3">
                    <div className="mt-1">
                      {gameState.foundWords.includes(q.a) ? (
                        <CheckCircle2 size={18} className="text-nova-green" />
                      ) : (
                        <div className="w-[18px] h-[18px] rounded-none border-2 border-nova-black/20" />
                      )}
                    </div>
                    <div>
                      <p className={`text-sm font-medium leading-relaxed ${gameState.foundWords.includes(q.a) ? 'line-through' : ''}`}>
                        {q.q}
                      </p>
                      {gameState.foundWords.includes(q.a) && (
                        <p className="text-[10px] uppercase tracking-widest font-black text-nova-green mt-2">
                          Resposta: {q.a}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Win State */}
          {gameState.foundWords.length === QUESTIONS.length && (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-nova-black text-white rounded-none p-8 text-center border-b-8 border-nova-green"
            >
              <Trophy size={48} className="mx-auto mb-4 text-nova-green" />
              <h3 className="text-3xl font-black uppercase tracking-tighter mb-2">Excelente!</h3>
              <p className="text-sm text-white/70 font-medium mb-6">Completaste o desafio AI 101 com distinção.</p>
              <button 
                onClick={initGame}
                className="w-full py-4 bg-nova-green hover:bg-nova-green/90 text-white font-black uppercase tracking-widest transition-colors"
              >
                Jogar Novamente
              </button>
            </motion.div>
          )}
        </section>
      </main>

      <footer className="max-w-6xl mx-auto mt-12 pt-8 border-t-2 border-nova-black flex justify-between items-center text-[10px] font-bold uppercase tracking-[0.3em] opacity-60">
        <span>© 2026 Nova IMS Information Management School</span>
        <span className="text-nova-blue">Here & Now</span>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(26, 26, 26, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(26, 26, 26, 0.2);
        }
      `}</style>
    </div>
  );
}
