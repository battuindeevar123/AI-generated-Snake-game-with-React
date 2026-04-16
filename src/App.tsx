import React, { useState, useEffect, useRef, useCallback } from 'react';
import { TerminalSquare, TriangleAlert, Cpu, Disc3, Volume1, SkipBack, SkipForward, Play, Square } from 'lucide-react';

const GRID_SIZE = 20;
const CELL_SIZE = 20; // raw pixels
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;

const PLAYLIST = [
  { id: 1, title: 'DATA_CORRUPTION_V1.WAV', src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
  { id: 2, title: 'SYNTHETIC_OVERRIDE.EXE', src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
  { id: 3, title: 'NULL_POINTER_EXCEPTION', src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' },
];

const EQ_BARS = Array.from({ length: 14 }, (_, i) => ({
    id: i,
    delay: Math.random() * -1,
    duration: 0.1 + Math.random() * 0.3
}));

export default function App() {
  // Game State
  const [snake, setSnake] = useState([{ x: 10, y: 10 }]);
  const [food, setFood] = useState({ x: 15, y: 15 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPlayingGame, setIsPlayingGame] = useState(false);

  // Music State
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [volume, setVolume] = useState(0.5);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const directionRef = useRef({ x: 0, y: -1 });

  useEffect(() => {
    document.title = "SYS_CORE_OVERRIDE";
  }, []);

  // Handle Input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }
      if (!isPlayingGame || gameOver) return;

      const currentDir = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
          if (currentDir.y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
          if (currentDir.y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
          if (currentDir.x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
          if (currentDir.x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPlayingGame, gameOver]);

  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // eslint-disable-next-line no-loop-func
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    setFood(newFood);
  }, []);

  const moveSnake = useCallback(() => {
    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = {
        x: head.x + directionRef.current.x,
        y: head.y + directionRef.current.y
      };

      // Check collisions (walls & self)
      if (
        newHead.x < 0 || newHead.x >= GRID_SIZE ||
        newHead.y < 0 || newHead.y >= GRID_SIZE ||
        prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)
      ) {
        setGameOver(true);
        setIsPlayingGame(false);
        if (score > highScore) setHighScore(score);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Eat food
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        generateFood(newSnake);
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [food, score, highScore, generateFood]);

  // Game Loop
  useEffect(() => {
    if (!isPlayingGame || gameOver) return;
    const tickRate = Math.max(50, 120 - Math.floor(score / 50) * 10);
    const interval = setInterval(moveSnake, tickRate);
    return () => clearInterval(interval);
  }, [isPlayingGame, gameOver, moveSnake, score]);

  // Render Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Static Grid
    ctx.strokeStyle = 'rgba(255, 0, 255, 0.2)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL_SIZE);
        ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE);
        ctx.stroke();
    }

    if (!isPlayingGame && !gameOver) return; // Don't draw if not playing yet

    // Snake
    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#FF00FF' : '#00FFFF';
      ctx.fillRect(segment.x * CELL_SIZE, segment.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
      
      // Raw CRT scanline across body
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(segment.x * CELL_SIZE, segment.y * CELL_SIZE + CELL_SIZE / 2, CELL_SIZE, 2);
    });

    // Food
    ctx.fillStyle = '#FF00FF';
    ctx.fillRect(food.x * CELL_SIZE + 3, food.y * CELL_SIZE + 3, CELL_SIZE - 6, CELL_SIZE - 6);
    ctx.strokeStyle = '#00FFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(food.x * CELL_SIZE, food.y * CELL_SIZE, CELL_SIZE, CELL_SIZE);

  }, [snake, food, isPlayingGame, gameOver]);

  // Music Logic
  useEffect(() => {
    if (audioRef.current) {
        audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlayingMusic) {
        audioRef.current.play().catch(e => console.error("Audio playback failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlayingMusic, currentTrackIndex]);

  const toggleMusic = () => setIsPlayingMusic(!isPlayingMusic);
  const nextTrack = () => setCurrentTrackIndex((prev) => (prev + 1) % PLAYLIST.length);
  const prevTrack = () => setCurrentTrackIndex((prev) => (prev - 1 + PLAYLIST.length) % PLAYLIST.length);

  return (
    <div 
        className="min-h-screen bg-black text-[#00FFFF] flex items-center justify-center relative overflow-hidden focus:outline-none select-none font-vt323 crt-overlay" 
        ref={containerRef} 
        tabIndex={-1}
    >
        {/* CSS INJECTION FOR STYLES */}
        <style>{`
            @import url('https://fonts.googleapis.com/css2?family=VT323&display=swap');
            
            .font-vt323 {
                font-family: 'VT323', monospace;
                text-transform: uppercase;
                letter-spacing: 0.05em;
            }

            ::selection {
                background: #FF00FF;
                color: #000;
            }

            .crt-overlay::after {
                content: " ";
                display: block;
                position: absolute;
                top: 0; left: 0; bottom: 0; right: 0;
                background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.4) 50%);
                background-size: 100% 4px;
                z-index: 100;
                pointer-events: none;
            }

            .static-noise {
                position: fixed;
                inset: 0;
                opacity: 0.08;
                pointer-events: none;
                background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E");
                z-index: 99;
            }

            .brutal-border {
                border: 4px solid #00FFFF;
                box-shadow: 10px 10px 0px #FF00FF;
            }

            .brutal-border-magenta {
                border: 4px solid #FF00FF;
                box-shadow: 10px 10px 0px #00FFFF;
            }

            .glitch-btn {
                border: 2px solid #00FFFF;
                background: transparent;
                color: #00FFFF;
                transition: transform 0.1s;
                position: relative;
            }

            .glitch-btn:hover {
                background: #00FFFF;
                color: #000;
                box-shadow: -8px 8px 0px #FF00FF;
                transform: translate(4px, -4px);
            }

            .glitch-btn-magenta {
                border: 2px solid #FF00FF;
                background: transparent;
                color: #FF00FF;
                transition: transform 0.1s;
            }

            .glitch-btn-magenta:hover {
                background: #FF00FF;
                color: #000;
                box-shadow: -8px 8px 0px #00FFFF;
                transform: translate(4px, -4px);
            }

            .glitch-text {
                position: relative;
            }

            .glitch-text::before, .glitch-text::after {
                content: attr(data-text);
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: #000;
            }
            
            .glitch-text::before {
                left: 3px;
                text-shadow: -2px 0 #FF00FF;
                clip: rect(24px, 550px, 90px, 0);
                animation: glitch-anim-1 2s infinite linear alternate-reverse;
            }
            
            .glitch-text::after {
                left: -3px;
                text-shadow: -2px 0 #00FFFF;
                clip: rect(85px, 550px, 140px, 0);
                animation: glitch-anim-2 2.5s infinite linear alternate-reverse;
            }

            .tearing {
                animation: css-tear 3.5s infinite step-end;
            }

            .flicker {
                animation: crt-flicker 0.12s infinite;
            }

            @keyframes glitch-anim-1 {
                0% { clip: rect(10px, 9999px, 52px, 0); }
                20% { clip: rect(33px, 9999px, 14px, 0); }
                40% { clip: rect(78px, 9999px, 86px, 0); }
                60% { clip: rect(12px, 9999px, 8px, 0); }
                80% { clip: rect(68px, 9999px, 34px, 0); }
                100% { clip: rect(45px, 9999px, 78px, 0); }
            }
            
            @keyframes glitch-anim-2 {
                0% { clip: rect(29px, 9999px, 83px, 0); }
                20% { clip: rect(67px, 9999px, 20px, 0); }
                40% { clip: rect(15px, 9999px, 58px, 0); }
                60% { clip: rect(88px, 9999px, 32px, 0); }
                80% { clip: rect(4px, 9999px, 91px, 0); }
                100% { clip: rect(52px, 9999px, 11px, 0); }
            }

            @keyframes css-tear {
                0% { transform: translateX(0); }
                2% { transform: translateX(15px) skewX(10deg); filter: hue-rotate(90deg); }
                4% { transform: translateX(-15px) skewX(-10deg); filter: invert(100%); }
                6% { transform: translateX(0); filter: none; }
                100% { transform: translateX(0); }
            }

            @keyframes crt-flicker {
                0% { opacity: 0.95; }
                50% { opacity: 1; }
                100% { opacity: 0.9; }
            }

            @keyframes bounce-eq {
                0% { transform: scaleY(0.1); background-color: #00FFFF; }
                50% { background-color: #FF00FF; }
                100% { transform: scaleY(1); background-color: #00FFFF; }
            }

            input[type=range] {
                -webkit-appearance: none;
                background: transparent;
                width: 100%;
            }
            input[type=range]::-webkit-slider-thumb {
                -webkit-appearance: none;
                height: 24px;
                width: 14px;
                background: #FF00FF;
                cursor: pointer;
                border: 2px solid #00FFFF;
                transform: translateY(-8px);
            }
            input[type=range]::-webkit-slider-runnable-track {
                width: 100%;
                height: 8px;
                cursor: pointer;
                background: #111;
                border: 2px solid #00FFFF;
            }
        `}</style>
        
        <div className="static-noise"></div>

        <audio 
            ref={audioRef} 
            src={PLAYLIST[currentTrackIndex].src} 
            onEnded={nextTrack}
            preload="auto"
            crossOrigin="anonymous"
        />

        <div className="z-10 flex flex-col xl:flex-row gap-16 items-center xl:items-start justify-center max-w-[1200px] w-full p-4 md:p-12 flicker">
            
            {/* LEFT: SYSTEM.SNAKE */}
            <div className="flex-1 w-full max-w-[550px] brutal-border bg-[#050505] p-6 relative group/game tearing">
                <div className="absolute top-0 right-0 bg-[#00FFFF] text-black px-2 py-1 text-sm">PID: 9021</div>
                
                <div className="border-b-4 border-[#FF00FF] pb-4 mb-6 flex justify-between items-end">
                    <div>
                        <div className="flex items-center gap-2 text-[#00FFFF] mb-1">
                            <TerminalSquare className="w-5 h-5" />
                            <span className="text-sm tracking-widest">ROOT@SYS:~$</span>
                        </div>
                        <h1 className="text-5xl font-bold text-[#FF00FF] glitch-text leading-none mt-2" data-text="SYS.ORG.$SNAKE">SYS.ORG.$SNAKE</h1>
                    </div>
                </div>

                <div className="flex justify-between items-center mb-6 text-xl">
                    <div className="border-2 border-[#00FFFF] px-4 py-2 bg-black">
                        <span className="text-[#00FFFF]">DATA_COLLECTED: </span>
                        <span className="text-[#FF00FF]">{score.toString().padStart(4, '0')}</span>
                    </div>
                    <div className="border-2 border-[#FF00FF] px-4 py-2 bg-black">
                        <span className="text-[#FF00FF]">MAX_CAPACITY: </span>
                        <span className="text-[#00FFFF]">{highScore.toString().padStart(4, '0')}</span>
                    </div>
                </div>

                <div className="w-full flex justify-center mb-4">
                    <div className="relative border-4 border-[#00FFFF] p-1 bg-black shadow-[inset_0_0_20px_rgba(255,0,255,0.2)]">
                        <canvas 
                            ref={canvasRef}
                            width={CANVAS_SIZE}
                            height={CANVAS_SIZE}
                            className={`w-full max-w-[420px] aspect-square bg-black ${!isPlayingGame && !gameOver ? 'opacity-20' : ''}`}
                        />
                        
                        {!isPlayingGame && (
                            <div className="absolute inset-0 flex items-center justify-center flex-col gap-8 bg-black/80 backdrop-blur-sm z-20">
                                {gameOver && (
                                    <div className="flex flex-col items-center gap-2">
                                        <TriangleAlert className="w-12 h-12 text-[#FF00FF] mb-2 animate-pulse" />
                                        <div className="text-[#FF00FF] text-4xl glitch-text" data-text="ERR: FATAL_COLLISION">ERR: FATAL_COLLISION</div>
                                        <div className="text-[#00FFFF] text-xl">SYSTEM HALTED.</div>
                                    </div>
                                )}
                                <button 
                                    onClick={() => {
                                        setSnake([{ x: 10, y: 10 }]);
                                        directionRef.current = { x: 0, y: -1 };
                                        setScore(0);
                                        setGameOver(false);
                                        setIsPlayingGame(true);
                                        generateFood([{ x: 10, y: 10 }]);
                                        containerRef.current?.focus();
                                    }}
                                    className="px-8 py-4 glitch-btn text-2xl uppercase font-bold cursor-pointer flex items-center gap-2"
                                >
                                    <Cpu className="w-6 h-6" />
                                    {gameOver ? 'EXECUTE [REBOOT]' : 'EXECUTE [START]'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2 text-[#00FFFF] text-lg mt-6 bg-[#111] p-2 border-l-4 border-[#FF00FF]">
                    <span className="animate-pulse">_</span>
                    AWAITING DIRECTIONAL INPUT (ARROW KEYS)...
                </div>
            </div>

            {/* RIGHT: AUDIO STREAM */}
            <div className="w-full xl:w-[480px] shrink-0 brutal-border-magenta bg-[#050505] p-6 relative">
                 <div className="absolute top-0 right-0 bg-[#FF00FF] text-black px-2 py-1 text-sm">MEM: 0x9F2</div>
                
                <div className="border-b-4 border-[#00FFFF] pb-4 mb-8">
                    <div className="flex items-center gap-2 text-[#FF00FF] mb-2">
                        <Disc3 className={`w-6 h-6 ${isPlayingMusic ? 'animate-spin' : ''}`} style={{ animationDuration: '2s' }} />
                        <span className="text-xl">AUDIO_STREAM.WAV</span>
                    </div>
                </div>

                {/* Glitched Art Area */}
                <div className="w-full aspect-video bg-black border-4 border-[#00FFFF] mb-8 relative flex items-center justify-center p-4 overflow-hidden">
                    <div className={`absolute inset-0 bg-[#FF00FF] opacity-10 ${isPlayingMusic ? 'tearing' : ''}`}></div>
                    
                    <div className="z-10 flex flex-col items-center justify-center w-full text-center">
                        <div className="text-4xl text-[#00FFFF] mb-4 bg-black px-4 py-1 border-2 border-[#FF00FF]">
                            {isPlayingMusic ? 'TRANSMITTING...' : 'IDLE'}
                        </div>
                        <div className="text-3xl text-[#FF00FF] font-bold bg-black w-full overflow-hidden whitespace-nowrap">
                            {isPlayingMusic ? (
                                <marquee scrollamount="15">{PLAYLIST[currentTrackIndex].title} // {PLAYLIST[currentTrackIndex].title}</marquee>
                            ) : (
                                <span>{PLAYLIST[currentTrackIndex].title}</span>
                            )}
                        </div>
                    </div>

                    {/* EQ Bars */}
                    <div className={`absolute bottom-0 left-0 right-0 h-24 flex items-end justify-between gap-2 px-4 opacity-80 ${!isPlayingMusic ? 'hidden' : ''}`}>
                        {EQ_BARS.map((bar) => (
                            <div 
                                key={bar.id} 
                                className="flex-1 origin-bottom border-t-4 border-black"
                                style={{
                                    height: '100%',
                                    animation: `bounce-eq ${bar.duration}s infinite alternate step-end`,
                                    animationDelay: `${bar.delay}s`,
                                }}
                            />
                        ))}
                    </div>
                </div>

                <div className="space-y-8">
                    {/* Progress Bar (Fake binary load) */}
                    <div className="border-2 border-[#00FFFF] p-1 bg-black relative">
                        <div className={`h-6 bg-[#FF00FF] transition-all ${isPlayingMusic ? 'w-full duration-[400s] ease-linear' : 'w-0'}`}></div>
                        <div className="absolute inset-0 flex items-center justify-center text-black font-bold mix-blend-difference pointer-events-none text-xl">
                            {isPlayingMusic ? '01010100 01110010 01100001 01100011 01101011' : '00000000 00000000'}
                        </div>
                    </div>

                    {/* Controls */}
                    <div className="flex gap-4">
                        <button onClick={prevTrack} className="flex-1 py-4 glitch-btn-magenta text-2xl flex items-center justify-center cursor-pointer">
                            <SkipBack className="w-8 h-8" />
                        </button>
                        
                        <button onClick={toggleMusic} className="flex-[2] py-4 glitch-btn text-2xl flex items-center justify-center gap-2 cursor-pointer font-bold border-4">
                            {isPlayingMusic ? <Square className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current" />}
                            {isPlayingMusic ? 'HALT' : 'PLAY'}
                        </button>
                        
                        <button onClick={nextTrack} className="flex-1 py-4 glitch-btn-magenta text-2xl flex items-center justify-center cursor-pointer">
                            <SkipForward className="w-8 h-8" />
                        </button>
                    </div>

                    {/* Volume Control */}
                    <div className="bg-[#111] border-2 border-[#FF00FF] p-4 flex flex-col gap-4">
                        <div className="flex justify-between text-[#00FFFF] text-xl">
                            <span className="flex items-center gap-2"><Volume1 className="w-6 h-6"/> VOL</span>
                            <span>{Math.round(volume * 100)}%</span>
                        </div>
                        <input 
                            type="range" 
                            min="0" max="1" step="0.01" 
                            value={volume} 
                            onChange={(e) => setVolume(parseFloat(e.target.value))}
                        />
                    </div>
                </div>
            </div>
            
        </div>
    </div>
  );
}
