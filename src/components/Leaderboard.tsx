import React from "react";
import { HighScoreEntry } from "../types";
import { Trophy, Clock, Trash2, Award } from "lucide-react";

interface LeaderboardProps {
  highScores: HighScoreEntry[];
  onClear: () => void;
}

export default function Leaderboard({ highScores, onClear }: LeaderboardProps) {
  return (
    <div className="bg-white/90 backdrop-blur border border-natural-border p-6 rounded-[32px] shadow-sm h-full flex flex-col">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-serif font-black flex items-center gap-2 text-natural-brand">
          <Trophy className="w-5 h-5 text-natural-accent animate-bounce" />
          あおぞら遠投番付 (RANKING)
        </h3>
        {highScores.length > 0 && (
          <button
            onClick={() => {
              if (confirm("全てのランキング記録を削除しますか？")) {
                onClear();
              }
            }}
            className="text-xs text-natural-muted hover:text-rose-600 flex items-center gap-1 transition-colors px-2 py-1 rounded-lg hover:bg-natural-field"
            id="clear-leaderboard-btn"
          >
            <Trash2 className="w-3.5 h-3.5" />
            リセット
          </button>
        )}
      </div>

      {highScores.length === 0 ? (
        <div className="text-center py-10 text-natural-muted border border-dashed border-natural-border rounded-2xl bg-natural-field/30 flex-1 flex flex-col justify-center items-center">
          <Award className="w-10 h-10 mx-auto text-natural-muted/60 mb-2" />
          <p className="text-sm font-serif italic">まだ番付データがありません。</p>
          <p className="text-xs text-[#a8a291] mt-1 font-sans">自慢の洗濯物を投げて歴史に名を刻もう！</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1 flex-1">
          {highScores.slice(0, 10).map((score, index) => {
            let rankColor = "text-natural-text bg-[#f5f5f0] border-natural-border";
            let rankBorder = "border-natural-border";
            let bgStyle = "bg-[#fcfbf9]/60 hover:bg-[#fcfbf9]";

            if (index === 0) {
              rankColor = "text-white bg-natural-accent";
              rankBorder = "border-[#d4a373]/30";
              bgStyle = "bg-[#d4a373]/5 hover:bg-[#d4a373]/10";
            } else if (index === 1) {
              rankColor = "text-white bg-natural-brand";
              rankBorder = "border-natural-brand/20";
              bgStyle = "bg-natural-brand/5 hover:bg-natural-brand/10";
            } else if (index === 2) {
              rankColor = "text-white bg-[#6c584c]";
              rankBorder = "border-[#6c584c]/20";
              bgStyle = "bg-[#6c584c]/5 hover:bg-[#6c584c]/10";
            }

            return (
              <div
                key={score.id}
                className={`flex items-center justify-between p-3.5 rounded-2xl border ${rankBorder} ${bgStyle} transition-all duration-200 shadow-3xs`}
              >
                <div className="flex items-center gap-3">
                  <span className={`w-6 h-6 flex items-center justify-center rounded-lg text-xs font-bold border ${rankColor}`}>
                    {index + 1}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-sans font-extrabold text-natural-text text-sm">{score.playerName}</span>
                      <span className="text-[10px] bg-white border border-natural-border text-natural-brand px-1.5 py-0.5 rounded-full flex items-center gap-1 font-medium font-sans">
                        <span>{score.laundryEmoji}</span>
                        <span>{score.laundryName.split("・")[0]}</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-natural-muted mt-1 font-sans">
                      <Clock className="w-2.5 h-2.5" />
                      <span>{score.date}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-serif italic text-lg font-black text-natural-brand">
                    {score.distance.toFixed(2)}
                  </span>
                  <span className="text-xs text-natural-muted ml-0.5 font-bold font-sans">m</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
