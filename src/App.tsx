import React, { useState, useEffect, useCallback } from "react";
import { GamePhase, LaundryItem, FlightStats, WindState, HighScoreEntry } from "./types";
import TitleScreen from "./components/TitleScreen";
import GameCanvas from "./components/GameCanvas";
import ResultsModal from "./components/ResultsModal";
import Leaderboard from "./components/Leaderboard";
import { ShieldAlert, Award, AlertCircle, Sparkles } from "lucide-react";

export default function App() {
  // Game state coordination
  const [phase, setPhase] = useState<GamePhase>(GamePhase.TITLE);
  const [playerName, setPlayerName] = useState<string>("ゲスト");
  const [selectedLaundry, setSelectedLaundry] = useState<LaundryItem | null>(null);
  const [currentWind, setCurrentWind] = useState<WindState>({ speed: 4, direction: "tai" });
  const [flightStats, setFlightStats] = useState<FlightStats | null>(null);

  // Leaderboard data persistence
  const [highScores, setHighScores] = useState<HighScoreEntry[]>([]);

  // Load high scores on mount
  useEffect(() => {
    const saved = localStorage.getItem("laundry-toss-highscores");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as HighScoreEntry[];
        // sort by distance descending
        parsed.sort((a, b) => b.distance - a.distance);
        setHighScores(parsed);
      } catch (e) {
        console.error("Failed to load local highscores", e);
      }
    }
  }, []);

  // Save new scoreboard result
  const handleRegisterScore = useCallback((entry: HighScoreEntry) => {
    setHighScores((prev) => {
      // Prevent double registering of same random entry ID
      if (prev.some((e) => e.id === entry.id)) return prev;

      const updated = [...prev, entry].sort((a, b) => b.distance - a.distance);
      localStorage.setItem("laundry-toss-highscores", JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Clear scoreboard records
  const handleClearScores = useCallback(() => {
    localStorage.removeItem("laundry-toss-highscores");
    setHighScores([]);
  }, []);

  // Trigger game start
  const handleStartGame = (item: LaundryItem, windConfig: WindState, player: string) => {
    setSelectedLaundry(item);
    setCurrentWind(windConfig);
    setPlayerName(player);
    setFlightStats(null);
    setPhase(GamePhase.SPINNING);
  };

  // Simulation completed successfully
  const handleFlightComplete = (stats: FlightStats) => {
    setFlightStats(stats);
    setPhase(GamePhase.RESULTS);
  };

  // Exit back to Title
  const handleRetry = () => {
    setPhase(GamePhase.TITLE);
    setFlightStats(null);
  };

  return (
    <div className="min-h-screen bg-natural-bg text-natural-text flex flex-col justify-between font-sans selection:bg-natural-accent/30 selection:text-natural-brand">
      {/* Decorative Natural organic background details */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-natural-field via-[#fcfbf9] to-natural-bg opacity-100 pointer-events-none overflow-hidden h-full z-0">
        <div className="absolute top-12 left-[15%] w-96 h-96 bg-natural-accent/5 rounded-full blur-3xl" />
        <div className="absolute bottom-[20%] right-[10%] w-80 h-80 bg-natural-brand/5 rounded-full blur-3xl" />
      </div>

      {/* Global Navigation Header in Natural Tones theme */}
      <header className="relative z-10 border-b border-natural-border bg-natural-bg/90 backdrop-blur-md px-6 py-4 sm:py-5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl select-none leading-none animate-bounce">🧺</span>
            <div>
              <h1 className="text-2xl sm:text-3xl font-serif font-bold tracking-tight text-natural-brand flex items-center gap-2">
                AOZORA <span className="font-light italic text-natural-accent">遠投グランプリ</span>
                <span className="text-[10px] uppercase tracking-widest bg-natural-brand/10 text-natural-brand px-2.5 py-0.5 rounded-full font-sans font-bold ml-1">
                  OFFICIAL GP
                </span>
              </h1>
            </div>
          </div>
          <div className="text-[11px] font-sans uppercase tracking-wider text-natural-muted flex items-center gap-3">
            <span>LOCATION: AOZORA FIELD</span>
            <span className="text-natural-border">|</span>
            <span className="text-natural-accent font-bold flex items-center gap-1">
              <span className="w-2 h-2 bg-emerald-500 rounded-full inline-block animate-pulse"></span>
              LIVE STATION
            </span>
          </div>
        </div>
      </header>

      {/* Primary Workstation */}
      <main className="relative z-10 flex-1 px-4 py-6 md:py-10 max-w-7xl mx-auto w-full flex flex-col justify-center">
        {phase === GamePhase.TITLE && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8">
              <TitleScreen
                onStartGame={handleStartGame}
                playerName={playerName}
                setPlayerName={setPlayerName}
              />
            </div>
            <div className="lg:col-span-4 h-full">
              <Leaderboard highScores={highScores} onClear={handleClearScores} />
            </div>
          </div>
        )}

        {phase === GamePhase.SPINNING && selectedLaundry && (
          <div className="w-full max-w-3xl mx-auto">
            <div className="text-center mb-5 bg-natural-field/80 backdrop-blur-sm border border-natural-border px-4 py-2 rounded-2xl max-w-lg mx-auto shadow-sm">
              <h3 className="text-sm font-sans font-extrabold text-natural-text">
                投擲手: <span className="text-natural-accent font-serif tracking-wide">{playerName} 選手</span> &nbsp;🛸&nbsp; 競技用衣類:{" "}
                <span className="text-natural-brand font-bold">
                  {selectedLaundry.emoji} {selectedLaundry.name}
                </span>
              </h3>
            </div>
            <GameCanvas
              selectedLaundry={selectedLaundry}
              wind={currentWind}
              onFlightComplete={handleFlightComplete}
              playerName={playerName}
            />
          </div>
        )}

        {phase === GamePhase.RESULTS && selectedLaundry && flightStats && (
          <div className="w-full max-w-4xl mx-auto space-y-8">
            <ResultsModal
              stats={flightStats}
              selectedLaundry={selectedLaundry}
              wind={currentWind}
              playerName={playerName}
              onRetry={handleRetry}
              onRegisterScore={handleRegisterScore}
            />
            
            {/* Embedded Leaderboard to show their registered record instantly */}
            <div className="max-w-2xl mx-auto">
              <Leaderboard highScores={highScores} onClear={handleClearScores} />
            </div>
          </div>
        )}
      </main>

      {/* Informative Footer */}
      <footer className="relative z-10 border-t border-natural-border bg-natural-field px-6 py-5 sm:py-6 text-center text-natural-muted text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="font-sans">© 2026 Aozora Laundry Toss Association (ALTA). All clean & fresh rights reserved.</p>
          <div className="flex gap-4 items-center text-[11px] text-natural-text font-medium font-sans">
            <span className="hover:text-natural-brand transition-colors pointer-events-none">
              AOZORA WIND TUNNEL v2.0
            </span>
            <span className="text-natural-border">|</span>
            <span className="hover:text-natural-accent transition-colors pointer-events-none">
              Gemini-Powered Live Commentary
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
