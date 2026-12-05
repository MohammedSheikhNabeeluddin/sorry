import { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, MailOpen } from 'lucide-react';
import { Bouquet3DViewport } from './components/Bouquet3DViewport';
import { FloatingPetals } from './components/FloatingPetals';
import { ApologyLetter, ForgivenessState } from './components/ApologyLetter';
import { FlowerNoteDrawer } from './components/FlowerNoteDrawer';
import {
  FLOWER_NOTES,
  SEQUENCE_CHAPTERS,
  SequenceStageId,
  TOTAL_BLOOM_DURATION_MS,
  ViewMode,
  computeBouquetMetrics,
  getTargetProgressForStage,
} from './utils/bloomSequence';

function readInitialAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function App() {
  const autostart = useMemo(() => readInitialAutostart() || prefersReducedMotion(), []);

  const [progress, setProgress] = useState<number>(() => (autostart ? 1 : 0));
  const [isPlaying, setIsPlaying] = useState<boolean>(() => !autostart);
  const [showLetter, setShowLetter] = useState<boolean>(false);
  const [selectedFlowerId, setSelectedFlowerId] = useState<string | null>(() =>
    autostart ? 'rose-1' : null,
  );
  const [forgivenessState, setForgivenessState] = useState<ForgivenessState>('pending');

  const progressRef = useRef<number>(progress);
  progressRef.current = progress;

  useEffect(() => {
    if (!isPlaying) return;

    let rafId = 0;
    let lastTimestamp: number | null = null;

    const tick = (timestamp: number) => {
      if (lastTimestamp === null) {
        lastTimestamp = timestamp;
      }
      const dt = Math.min(80, Math.max(0, timestamp - lastTimestamp));
      lastTimestamp = timestamp;

      const next = Math.min(1, progressRef.current + dt / TOTAL_BLOOM_DURATION_MS);
      setProgress(next);

      if (next < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setIsPlaying(false);
        setSelectedFlowerId((prev) => prev ?? 'rose-1');
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const metrics = useMemo(() => computeBouquetMetrics(progress), [progress]);
  const activeChapter = useMemo(
    () => SEQUENCE_CHAPTERS.find((c) => c.id === metrics.stage) ?? SEQUENCE_CHAPTERS[0],
    [metrics.stage],
  );
  const activeView: ViewMode = showLetter ? 'letter' : metrics.stage;
  const selectedNote = useMemo(
    () => FLOWER_NOTES.find((n) => n.id === selectedFlowerId) ?? null,
    [selectedFlowerId],
  );

  const handleReplay = () => {
    setShowLetter(false);
    setSelectedFlowerId(null);
    setProgress(0);
    setIsPlaying(true);
  };

  const handleTogglePlay = () => {
    if (progress >= 1 && !isPlaying) {
      handleReplay();
      return;
    }
    setIsPlaying((prev) => !prev);
  };

  const handleJumpStage = (stage: SequenceStageId) => {
    setShowLetter(false);
    setIsPlaying(false);
    const target = getTargetProgressForStage(stage);
    setProgress(target);
    if (stage === 'lilies') {
      setSelectedFlowerId('lily-1');
    } else if (stage === 'roses' || stage === 'apology') {
      setSelectedFlowerId('rose-1');
    } else {
      setSelectedFlowerId(null);
    }
  };

  const handleOpenLetter = () => {
    setIsPlaying(false);
    setProgress(1);
    setShowLetter(true);
    setSelectedFlowerId((prev) => prev ?? 'rose-1');
  };

  const bloomReady = progress >= 0.35;

  return (
    <div
      data-testid="apology-app"
      data-view={activeView}
      data-progress={progress.toFixed(2)}
      className="relative min-h-screen flex flex-col bg-[#140B0E] text-[#FAF5F0] overflow-x-hidden"
    >
      {/* Subtle warm radial vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 60% at 32% 45%, rgba(92, 24, 44, 0.28), transparent 70%), radial-gradient(ellipse 60% 55% at 78% 35%, rgba(184, 41, 74, 0.12), transparent 68%)',
        }}
      />

      <FloatingPetals
        active={metrics.floatingPetalsActive || forgivenessState === 'forgiven'}
        celebration={forgivenessState === 'forgiven'}
      />

      {/* Clean 3-Zone Top Bar */}
      <header className="relative z-10 border-b border-[#F5DDE3]/10">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleReplay();
            }}
            className="font-serif text-xl font-semibold tracking-tight text-[#FAF5F0] whitespace-nowrap shrink-0"
          >
            For Nidhi
          </a>

          <nav
            aria-label="Bloom sequence chapters"
            className="hidden md:flex items-center gap-6 text-sm text-[#D4C2C7]"
          >
            {SEQUENCE_CHAPTERS.map((chapter) => {
              const isActive = !showLetter && metrics.stage === chapter.id;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  onClick={() => handleJumpStage(chapter.id)}
                  className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                    isActive
                      ? 'text-[#FAF5F0] border-[#E892A2] font-medium'
                      : 'border-transparent hover:text-[#FAF5F0]'
                  }`}
                >
                  {chapter.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleOpenLetter}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
                showLetter
                  ? 'text-[#FAF5F0] border-[#E892A2] font-medium'
                  : 'border-transparent hover:text-[#FAF5F0]'
              }`}
            >
              My Letter
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5DDE3]/20 bg-white/5 hover:bg-white/10 px-4 py-2 text-xs font-medium text-[#FAF5F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E892A2]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Replay Bloom</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Sanctuary */}
      <main className="relative z-10 flex-1 flex items-center">
        <div className="w-full max-w-7xl mx-auto px-5 sm:px-6 py-5 sm:py-8 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-x-12 lg:gap-y-4 items-center">
          {/* Left Column Top: 3D Blooming Bouquet Focal Anchor */}
          <div className="lg:col-span-6 lg:col-start-1 lg:row-start-1 flex flex-col items-center">
            <p className="font-serif italic text-2xl sm:text-[1.95rem] font-medium text-[#F7DCE2] tracking-tight text-center leading-tight pointer-events-none -mb-6 sm:-mb-9 relative z-10">
              Sorryyyy myy wifeeeeyyy
            </p>
            <Bouquet3DViewport
              metrics={metrics}
              isPlaying={isPlaying}
              selectedFlowerId={selectedFlowerId}
              onSelectFlower={(id) => setSelectedFlowerId(id)}
              forgiven={forgivenessState === 'forgiven'}
            />
          </div>

          {/* Left Column Bottom on Desktop, Third on Mobile: Interactive Flower Notes */}
          <div className="order-3 lg:order-none lg:col-span-6 lg:col-start-1 lg:row-start-2 flex flex-col items-center">
            <div className="w-full max-w-[500px]">
              <FlowerNoteDrawer
                selectedNote={selectedNote}
                onSelectNote={(id) => setSelectedFlowerId(id)}
                bloomReady={bloomReady}
              />
            </div>
          </div>

          {/* Right Column on Desktop (Spanning Both Rows), Second on Mobile: Sequenced Poetic Apology / Letter */}
          <div className="order-2 lg:order-none lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:row-span-2 flex flex-col justify-center space-y-6">
            {showLetter ? (
              <ApologyLetter
                forgivenessState={forgivenessState}
                onSelectForgiveness={setForgivenessState}
                onBackToBouquet={() => handleJumpStage('apology')}
              />
            ) : (
              <section
                aria-live="polite"
                aria-label="Sequenced apology message"
                className="space-y-6 max-w-xl"
              >
                <div className="flex items-center gap-2 text-xs tracking-widest uppercase text-[#E8B4BE]">
                  <span>{activeChapter.stepNumber}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeChapter.label}</span>
                </div>

                <div className="space-y-4">
                  <p className="font-serif text-2xl sm:text-3xl italic text-[#F4C2CD] leading-snug">
                    {activeChapter.kicker}
                  </p>
                  <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] font-medium tracking-tight text-[#FAF5F0] leading-[1.08] text-balance">
                    {activeChapter.headline}
                  </h1>
                  <p className="text-base sm:text-[1.06rem] leading-relaxed text-[#DFCDD2] max-w-[54ch]">
                    {activeChapter.subline}
                  </p>
                </div>

                {/* Sequence Progress & Controls */}
                <div className="pt-2 space-y-4">
                  <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#E892A2] to-[#B8294A] transition-[width] duration-150 ease-out"
                      style={{ width: `${Math.round(progress * 100)}%` }}
                    />
                  </div>

                  {/* Mobile-friendly stage steps + desktop controls */}
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sequence steps">
                    {SEQUENCE_CHAPTERS.map((chapter) => {
                      const active = metrics.stage === chapter.id;
                      return (
                        <button
                          key={chapter.id}
                          type="button"
                          onClick={() => handleJumpStage(chapter.id)}
                          className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E892A2] ${
                            active
                              ? 'bg-white/15 text-[#FAF5F0] border border-[#E892A2]/50'
                              : 'bg-white/5 text-[#CBB7BD] border border-transparent hover:bg-white/10 hover:text-[#FAF5F0]'
                          }`}
                        >
                          {chapter.stepNumber}. {chapter.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleOpenLetter}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#B8294A] hover:bg-[#C93356] px-6 py-3 text-sm font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F3B7C5]"
                    >
                      <MailOpen className="w-4 h-4" aria-hidden="true" />
                      <span>Read My Letter</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleTogglePlay}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#F5DDE3]/20 bg-white/5 hover:bg-white/10 px-5 py-3 text-sm font-medium text-[#FAF5F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E892A2]"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="w-4 h-4" aria-hidden="true" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" aria-hidden="true" />
                          <span>{progress >= 1 ? 'Replay Sequence' : 'Resume'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Quiet summary of all endearments once full bouquet arrives */}
                {metrics.stage === 'apology' && (
                  <div className="pt-4 border-t border-[#F5DDE3]/12 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#D4BFC5]">
                    <span>Nidhi</span>
                    <span aria-hidden="true">·</span>
                    <span>Meri pyari wifeeyeyyy jii</span>
                    <span aria-hidden="true">·</span>
                    <span>mere bacheee</span>
                    <span aria-hidden="true">·</span>
                    <span>myy babyyy</span>
                    <span aria-hidden="true">·</span>
                    <span>love of my life</span>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
