export enum GamePhase {
  TITLE = "TITLE",
  SPINNING = "SPINNING",
  FLYING = "FLYING",
  RESULTS = "RESULTS"
}

export interface LaundryItem {
  id: string;
  name: string;
  emoji: string;
  color: string;
  weight: number; // Affects gravity acceleration and inertia
  drag: number; // Air resistance coefficient (cross-sectional area)
  bounce: number; // Elasticity on landing
  friction: number; // Deceleration during slide on ground
  description: string;
  strengthList: { name: string; value: number }[]; // For attribute radar/bar display
}

export interface FlightStats {
  laundryId: string;
  distance: number;
  maxHeight: number;
  initialSpeed: number;
  spinCount: number;
  angle: number; // in degrees
  timeInAir: number;
  flapsUsed: number;
  launchMoisture?: number;
}

export interface WindState {
  speed: number; // in m/s
  direction: "none" | "tai" | "head"; // tailwind (+) or headwind (-)
}

export interface HighScoreEntry {
  id: string;
  playerName: string;
  laundryId: string;
  laundryName: string;
  laundryEmoji: string;
  distance: number;
  date: string;
}
