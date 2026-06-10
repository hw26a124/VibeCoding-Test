import React, { useEffect, useState } from "react";
import { FlightStats, LaundryItem, WindState, HighScoreEntry } from "../types";
import { getLandingZone } from "../data/laundry";
import { Sparkles, RefreshCw, Trophy, Ruler, Navigation, Zap, AlertCircle } from "lucide-react";

interface ResultsModalProps {
  stats: FlightStats;
  selectedLaundry: LaundryItem;
  wind: WindState;
  playerName: string;
  onRetry: () => void;
  onRegisterScore: (entry: HighScoreEntry) => void;
}

export default function ResultsModal({
  stats,
  selectedLaundry,
  wind,
  playerName,
  onRetry,
  onRegisterScore
}: ResultsModalProps) {
  const [commentary, setCommentary] = useState<string>("");
  const [loadingCommentary, setLoadingCommentary] = useState<boolean>(true);
  const [errorCommentary, setErrorCommentary] = useState<boolean>(false);
  const [typedCommentary, setTypedCommentary] = useState<string>("");
  const [registered, setRegistered] = useState<boolean>(false);

  const landingInfo = getLandingZone(stats.distance);

  // Fetch commentary from Express api /api/commentary
  useEffect(() => {
    let active = true;
    const fetchCommentary = async () => {
      try {
        setLoadingCommentary(true);
        setErrorCommentary(false);

        const response = await fetch("/api/commentary", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            laundryType: selectedLaundry.name,
            distance: stats.distance,
            maxHeight: stats.maxHeight,
            initialSpeed: stats.initialSpeed,
            spinCount: stats.spinCount,
            landingType: landingInfo.zone + " - " + landingInfo.desc,
            windSpeed: wind.speed,
            windDirection: wind.direction,
            launchMoisture: stats.launchMoisture !== undefined ? stats.launchMoisture : 100
          })
        });

        const data = await response.json();
        if (active) {
          if (data && data.commentary) {
            setCommentary(data.commentary);
          } else {
            throw new Error("Invalid response content");
          }
        }
      } catch (err) {
        console.error("Failed to fetch commentary from server api", err);
        if (active) {
          setErrorCommentary(true);
          setCommentary(
            `【実況音声途絶】なんと！${playerName}が放った渾身の${selectedLaundry.name}は、驚異のスピードで大空へと舞い上がりました。時速 ${(stats.initialSpeed * 3.6).toFixed(0)}kmで突き進み、田中さんの妨害をかいくぐって「${landingInfo.zone}」へダイレクトイン！地元の物理学の常識を覆しました！記録は ${stats.distance.toFixed(2)}メートルです。`
          );
        }
      } finally {
        if (active) {
          setLoadingCommentary(false);
        }
      }
    };

    fetchCommentary();
    return () => {
      active = false;
    };
  }, [stats, selectedLaundry, wind]);

  // Typer effect for Commentary
  useEffect(() => {
    if (!commentary) return;
    let i = 0;
    setTypedCommentary("");
    const interval = setInterval(() => {
      setTypedCommentary((prev) => prev + (commentary[i] || ""));
      i++;
      if (i >= commentary.length) {
        clearInterval(interval);
      }
    }, 28); // vintage teletype speed

    return () => clearInterval(interval);
  }, [commentary]);

  // Handle Score Auto-Registration on load
  useEffect(() => {
    if (registered) return;

    const entry: HighScoreEntry = {
      id: Math.random().toString(36).substring(2, 9),
      playerName,
      laundryId: selectedLaundry.id,
      laundryName: selectedLaundry.name,
      laundryEmoji: selectedLaundry.emoji,
      distance: stats.distance,
      date: new Date().toLocaleDateString("ja-JP", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    };

    onRegisterScore(entry);
    setRegistered(true);
  }, [stats, selectedLaundry, playerName, registered, onRegisterScore]);

  return (
    <div className="bg-slate-900/60 backdrop-blur-md rounded-3xl border border-slate-700/50 p-6 md:p-8 shadow-2xl animate-fade-in text-slate-100 max-w-4xl w-full mx-auto grid grid-cols-1 md:grid-cols-12 gap-6">
      {/* Flight stats scorecard (Left side) */}
      <div className="md:col-span-5 space-y-4">
        <div className="bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl p-5 text-slate-950 shadow-lg text-center relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 text-8xl opacity-15 rotate-12 pointer-events-none select-none">
            🏆
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-950">最終公式記録 (OFFICIAL DISTANCE)</p>
          <h2 className="text-4xl md:text-5xl font-mono font-black my-1 select-all drop-shadow-sm">
            {stats.distance.toFixed(2)}
            <span className="text-2xl font-bold ml-1">m</span>
          </h2>
          <span className="text-[10px] bg-slate-950/20 px-2 py-0.5 rounded font-bold">
            {playerName}選手 ・ {selectedLaundry.name}
          </span>
        </div>

        {/* Breakdown Stats */}
        <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-3">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-1.5 flex items-center gap-1.5">
            <Ruler className="w-3.5 h-3.5" />
            飛行ログデータ (FLIGHT LOG)
          </h4>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-900/50 p-2.5 rounded-xl border border-slate-850">
              <span className="text-slate-500 block text-[9px] font-bold">最高高度 (ALTITUDE)</span>
              <span className="font-mono text-base font-bold text-sky-400">{stats.maxHeight.toFixed(2)}m</span>
            </div>
            <div className="bg-slate-900/50 p-2.5 rounded-xl border border-slate-850">
              <span className="text-slate-500 block text-[9px] font-bold">投げ出し初速 (INITIAL SPEED)</span>
              <span className="font-mono text-base font-bold text-emerald-400">
                {(stats.initialSpeed * 3.6).toFixed(0)} <span className="text-[10px]">km/h</span>
              </span>
            </div>
            <div className="bg-slate-900/50 p-2.5 rounded-xl border border-slate-850">
              <span className="text-slate-500 block text-[9px] font-bold">チャージ回転数 (SPIN COUNT)</span>
              <span className="font-mono text-base font-bold text-amber-400">{stats.spinCount} 回転</span>
            </div>
            <div className="bg-slate-900/50 p-2.5 rounded-xl border border-slate-850">
              <span className="text-slate-500 block text-[9px] font-bold">空中大あがき (FLAPS GUST)</span>
              <span className="font-mono text-base font-bold text-indigo-400">{stats.flapsUsed} 回</span>
            </div>
            <div className="bg-slate-900/50 p-2.5 rounded-xl border border-slate-850 col-span-2">
              <span className="text-slate-500 block text-[9px] font-bold">投擲時の水分量 (LAUNCH MOISTURE)</span>
              <span className={`font-mono text-xs font-bold flex items-center gap-1.5 ${stats.launchMoisture !== undefined && stats.launchMoisture <= 30 ? "text-red-400 font-extrabold" : "text-sky-400"}`}>
                <span>💧</span>
                {stats.launchMoisture !== undefined ? `${stats.launchMoisture}%` : "100%"}
                {stats.launchMoisture !== undefined && stats.launchMoisture === 0 && " (カラカラに乾ききり・大失速！)"}
                {stats.launchMoisture !== undefined && stats.launchMoisture > 0 && stats.launchMoisture <= 30 && " (乾きすぎ・飛距離ダウン)"}
                {(stats.launchMoisture === undefined || stats.launchMoisture > 30) && " (グッドコンディション！)"}
              </span>
            </div>
          </div>
        </div>

        {/* Landing Spot Detail */}
        <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 text-xs">
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest border-b border-slate-800 pb-1.5 flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5" />
            最終着地場所 (LANDING SPOT)
          </h4>
          <div className="mt-2.5 space-y-1.5">
            <div className="text-sm font-extrabold text-amber-400">{landingInfo.zone}</div>
            <div className="text-slate-200 font-bold">{landingInfo.desc}</div>
            <p className="text-[11px] text-slate-400 leading-relaxed italic">{landingInfo.detail}</p>
          </div>
        </div>
      </div>

      {/* AI commentators booth (Right side) */}
      <div className="md:col-span-7 flex flex-col justify-between space-y-4">
        <div className="bg-gradient-to-b from-slate-950/80 to-slate-950 rounded-2xl border border-slate-800/80 p-5 flex-1 flex flex-col justify-between relative overflow-hidden min-h-[220px]">
          {/* Subtle sparkles background icon */}
          <div className="absolute right-3 top-3 text-emerald-500/10 pointer-events-none select-none">
            <Sparkles className="w-20 h-20" />
          </div>

          <div>
            <div className="flex justify-between items-center border-b border-slate-850 pb-2 mb-4">
              <span className="text-xs font-sans font-extrabold text-emerald-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 animate-spin" />
                AI放送席実況ブース (GEMINI COMMENTARY)
              </span>
              <span className="text-[9px] bg-slate-800/80 text-slate-400 border border-slate-750 px-1.5 py-0.5 rounded font-mono">
                Model: Gemini 3.5 Flash
              </span>
            </div>

            {loadingCommentary ? (
              <div className="py-8 flex flex-col items-center justify-center gap-3">
                <div className="w-10 h-10 border-t-3 border-emerald-400 border-r-3 border-transparent rounded-full animate-spin" />
                <p className="text-xs text-slate-400 font-sans italic animate-pulse">
                  Geminiが本日の神業投擲データを分析しています...
                </p>
              </div>
            ) : (
              <div className="text-sm text-slate-200 leading-relaxed font-sans pr-1 max-h-52 overflow-y-auto min-h-[100px]">
                {typedCommentary}
                {/* Visual cursor blinking */}
                {typedCommentary.length < commentary.length && (
                  <span className="inline-block w-2.5 h-4 bg-emerald-400 ml-1 animate-pulse" />
                )}
              </div>
            )}
          </div>

          {errorCommentary && !loadingCommentary && (
            <div className="mt-3 bg-red-950/30 border border-red-900/50 text-red-300 p-2 rounded-xl text-[10px] flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>AIサーバーオフラインのため、バックアップ実況を送信しました。</span>
            </div>
          )}

          <div className="text-[10px] text-slate-500 text-center mt-3 border-t border-slate-900/50 pt-2 font-mono">
            *洗濯物は回収員（お母さん）が美味しく、ではなく、きれいに折りたたんで回収しました。
          </div>
        </div>

        {/* BIG RETRY ACTION */}
        <button
          onClick={onRetry}
          id="retry-match-btn"
          className="w-full bg-gradient-to-r from-teal-400 to-emerald-500 hover:from-teal-500 hover:to-emerald-600 text-slate-950 font-sans font-black text-lg py-3.5 rounded-2xl shadow-xl flex items-center justify-center gap-2 transition-all active:scale-98 border-b-4 border-teal-700 active:border-b-0 select-none hover:shadow-teal-500/20"
        >
          <RefreshCw className="w-4.5 h-4.5" />
          もう一度洗濯して投げる！
        </button>
      </div>
    </div>
  );
}
