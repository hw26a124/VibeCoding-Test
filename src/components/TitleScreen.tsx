import React from "react";
import { LaundryItem, WindState } from "../types";
import { LAUNDRY_ITEMS } from "../data/laundry";
import { User, Wind, Play, Trophy, HelpCircle } from "lucide-react";

interface TitleScreenProps {
  onStartGame: (selectedItem: LaundryItem, windConfig: WindState, playerName: string) => void;
  playerName: string;
  setPlayerName: (name: string) => void;
}

export default function TitleScreen({ onStartGame, playerName, setPlayerName }: TitleScreenProps) {
  const [selectedItem, setSelectedItem] = React.useState<LaundryItem>(LAUNDRY_ITEMS[0]);
  const [windType, setWindType] = React.useState<"random" | "calm" | "heavy_tai" | "heavy_head">("random");

  const handleStart = () => {
    const finalName = playerName.trim() || "名無しのトッサー";

    // Build final wind strength
    let finalWind: WindState = { speed: 0, direction: "none" };
    if (windType === "random") {
      const isWindy = Math.random() < 0.7;
      if (isWindy) {
        const speed = Math.floor(Math.random() * 12) + 2;
        const dir = Math.random() < 0.5 ? "tai" : "head";
        finalWind = { speed, direction: dir };
      }
    } else if (windType === "heavy_tai") {
      finalWind = { speed: 17, direction: "tai" };
    } else if (windType === "heavy_head") {
      finalWind = { speed: 10, direction: "head" };
    }

    onStartGame(selectedItem, finalWind, finalName);
  };

  return (
    <div className="bg-white/90 backdrop-blur border border-natural-border rounded-[32px] p-6 md:p-8 shadow-sm">
      {/* Hero Header */}
      <div className="text-center mb-8 relative">
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 text-7xl select-none opacity-20 animate-pulse">
          🧺🌬️👕
        </div>
        <h1 className="text-3xl md:text-5xl font-serif font-black tracking-tight text-natural-brand mt-4">
          AOZORA <span className="font-light italic text-natural-accent">遠投グランプリ</span>
        </h1>
        <p className="text-sm text-natural-text font-serif italic mt-3 max-w-lg mx-auto leading-relaxed">
          脱水直後の水分を帯びた洗濯物を力いっぱいぶん回し、あおぞら大空へ向かって大遠投！大気の流れを捉えてどこまで飛ばせるか競い合おう。
        </p>
      </div>

      {/* Setup Options Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-8">
        <div className="md:col-span-4 space-y-5">
          {/* Player Identity Block */}
          <div className="bg-[#fcfbf9]/60 p-4.5 rounded-2xl border border-natural-border shadow-2xs">
            <label className="block text-xs font-bold uppercase tracking-widest text-[#a8a291] mb-2 flex items-center gap-1.5 font-sans">
              <User className="w-3.5 h-3.5 text-natural-accent" />
              トッサー登録名
            </label>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value.slice(0, 15))}
              placeholder="あなたの名前"
              id="player-name-input"
              className="w-full bg-[#fdfbf6] border border-natural-border text-natural-text placeholder-natural-muted rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-natural-accent font-sans font-medium transition-all"
            />
          </div>

          {/* Wind Options */}
          <div className="bg-[#fcfbf9]/60 p-4.5 rounded-2xl border border-natural-border shadow-2xs">
            <label className="block text-xs font-bold uppercase tracking-widest text-[#a8a291] mb-2 flex items-center gap-1.5 font-sans">
              <Wind className="w-3.5 h-3.5 text-natural-brand" />
              本日のお天気・風況
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={() => setWindType("random")}
                className={`py-2 px-3 rounded-xl border text-center transition-all ${
                  windType === "random"
                    ? "bg-natural-brand border-natural-brand text-white font-bold"
                    : "bg-[#fdfbf6] border-natural-border text-natural-text hover:bg-natural-field/80"
                }`}
                id="wind-random-btn"
              >
                ランダム風
              </button>
              <button
                onClick={() => setWindType("calm")}
                className={`py-2 px-3 rounded-xl border text-center transition-all ${
                  windType === "calm"
                    ? "bg-natural-brand border-natural-brand text-white font-bold"
                    : "bg-[#fdfbf6] border-natural-border text-natural-text hover:bg-natural-field/80"
                }`}
                id="wind-calm-btn"
              >
                無風 / 日本晴
              </button>
              <button
                onClick={() => setWindType("heavy_tai")}
                className={`py-2 px-3 rounded-xl border text-center transition-all col-span-2 ${
                  windType === "heavy_tai"
                    ? "bg-natural-accent border-natural-accent text-white font-bold"
                    : "bg-[#fdfbf6] border-natural-border text-natural-text hover:bg-natural-field/80"
                }`}
                id="wind-tailwind-btn"
              >
                超烈強風・追い風 (+17m/s)
              </button>
              <button
                onClick={() => setWindType("heavy_head")}
                className={`py-2 px-3 rounded-xl border text-center transition-all col-span-2 ${
                  windType === "heavy_head"
                    ? "bg-[#6c584c] border-[#6c584c] text-white font-bold"
                    : "bg-[#fdfbf6] border-natural-border text-natural-text hover:bg-natural-field/80"
                }`}
                id="wind-headwind-btn"
              >
                激しい吹雪・向かい風 (-10m/s)
              </button>
            </div>
          </div>
        </div>

        {/* Laundry Selection List */}
        <div className="md:col-span-8 flex flex-col justify-between">
          <div className="bg-[#fcfbf9]/60 p-4.5 rounded-2xl border border-natural-border h-full flex flex-col justify-between shadow-2xs">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-[#a8a291] mb-2.5 flex items-center gap-1.5 font-sans">
                👕 洗濯物を選択 (CHOOSE YOUR LAUNDRY)
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-4">
                {LAUNDRY_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => setSelectedItem(item)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border relative transition-all duration-200 hover:scale-105 ${
                      selectedItem.id === item.id
                        ? "bg-white border-2 border-natural-accent text-natural-brand shadow-sm"
                        : "bg-[#fdfbf6] border-natural-border text-natural-text hover:bg-[#f1f3e9]"
                    }`}
                    id={`laundry-select-${item.id}`}
                  >
                    <span className="text-3xl mb-1.5 select-none">{item.emoji}</span>
                    <span className="text-[10px] font-sans font-semibold leading-tight text-center truncate w-full">
                      {item.name.split("・")[0]}
                    </span>

                    {selectedItem.id === item.id && (
                      <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-natural-accent border-2 border-[#fdfbf7] text-white text-[10px] flex items-center justify-center font-bold shadow-sm">
                        ✓
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Selected Item Info and stats bars */}
            <div className="bg-natural-field p-4 rounded-xl border border-natural-field-border mt-2 grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-4 flex flex-col items-center justify-center border-b sm:border-b-0 sm:border-r border-natural-field-border pb-3 sm:pb-0 pr-0 sm:pr-4">
                <span className="text-5xl select-none animate-bounce mb-2">{selectedItem.emoji}</span>
                <h4 className="text-sm font-bold text-natural-brand text-center font-serif">{selectedItem.name}</h4>
                <div className="flex gap-1.5 mt-2">
                  <span className="text-[10px] bg-white border border-natural-field-border text-natural-text px-1.5 py-0.5 rounded font-sans font-medium">
                    重さ: {selectedItem.weight.toFixed(1)}kg
                  </span>
                  <span className="text-[10px] bg-white border border-natural-field-border text-natural-text px-1.5 py-0.5 rounded font-sans font-medium">
                    抵抗: {selectedItem.drag.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="sm:col-span-8 space-y-2">
                <p className="text-[11px] text-[#555] font-serif leading-relaxed italic mb-1.5 min-h-[44px]">
                  {selectedItem.description}
                </p>
                <div className="space-y-1.5 text-[10px]">
                  {selectedItem.strengthList.map((stat, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="text-natural-text/60 font-sans w-36 truncate">{stat.name}</span>
                      <div className="flex-1 bg-white/60 h-2 rounded-full overflow-hidden border border-natural-field-border">
                        <div
                          className="bg-natural-accent h-full rounded-full transition-all duration-300"
                          style={{ width: `${stat.value}%` }}
                        />
                      </div>
                      <span className="text-natural-brand font-sans w-6 text-right font-semibold">{stat.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BIG PLAY BUTTON */}
      <div className="text-center mt-4">
        <button
          onClick={handleStart}
          id="start-match-btn"
          className="bg-natural-accent hover:bg-natural-accent-hover text-white rounded-[20px] font-sans font-bold text-xl py-4 px-14 tracking-wide shadow-md hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:scale-95 transition-all border-b-4 border-[#c39262] active:border-b-0 inline-flex items-center gap-2"
        >
          <Play className="w-5 h-5 fill-white text-white" />
          遠投グランプリ、開始！
        </button>
      </div>
    </div>
  );
}

