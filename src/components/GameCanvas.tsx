import React, { useRef, useEffect, useState } from "react";
import { LaundryItem, FlightStats, WindState } from "../types";
import { Zap, Wind, Navigation, HelpCircle, Activity } from "lucide-react";

interface GameCanvasProps {
  selectedLaundry: LaundryItem;
  wind: WindState;
  onFlightComplete: (stats: FlightStats) => void;
  playerName: string;
}

// Particle class for droplets/wind/dust lines
class GameParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;

  constructor(x: number, y: number, vx: number, vy: number, size: number, color: string, maxLife: number) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.size = size;
    this.color = color;
    this.alpha = 1.0;
    this.life = maxLife;
    this.maxLife = maxLife;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life--;
    this.alpha = Math.max(0, this.life / this.maxLife);
  }

  draw(ctx: CanvasRenderingContext2D, cameraX: number) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x - cameraX, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export default function GameCanvas({ selectedLaundry, wind, onFlightComplete, playerName }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // States
  const [phase, setPhase] = useState<"spinning" | "flying">("spinning");
  const [spinSpeed, setSpinSpeed] = useState<number>(0); // rotational speed (rad/s)
  const [spinCount, setSpinCount] = useState<number>(0);
  const [maxVelocityReached, setMaxVelocityReached] = useState<number>(0);
  const [flapsLeft, setFlapsLeft] = useState<number>(3); // limited flaps per flight
  const [lastFlapped, setLastFlapped] = useState<boolean>(false);
  const [moisture, setMoisture] = useState<number>(100);

  // Constants / Physics configurations
  const PIXEL_TO_METER = 12; // 12 pixels represent 1 meter in flight view
  const GROUND_Y = 420;
  const PIVOT_X = 200;
  const PIVOT_Y = 320;
  const ROPE_LENGTH = 65;

  // Refs for animation loop / mutable physical states
  const animationRef = useRef<number | null>(null);
  const angleRef = useRef<number>(0); // spinning angle in radians
  const moistureRef = useRef<number>(100);
  const physicsRef = useRef<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    maxHeight: number;
    time: number;
    complete: boolean;
    launchMoisture: number;
  }>({ x: 0, y: 0, vx: 0, vy: 0, maxHeight: 0, time: 0, complete: false, launchMoisture: 100 });

  const particlesRef = useRef<GameParticle[]>([]);
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Swing controls parameters
  // Mashing speeds up, friction slows down spinning
  const spinSpeedRef = useRef<number>(0);
  const totalSpinsRef = useRef<number>(0);

  // Set initial flaps based on laundry item characteristics
  useEffect(() => {
    if (selectedLaundry.id === "socks") setFlapsLeft(1); // Socks can't flap much!
    else if (selectedLaundry.id === "pants") setFlapsLeft(5); // Underwear has high lift!
    else setFlapsLeft(3);

    moistureRef.current = 100;
    setMoisture(100);
  }, [selectedLaundry]);

  // Clean-up animation on dismount
  useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  // Keyboard listen to support Space mashing
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && phase === "spinning") {
        e.preventDefault();
        triggerSpinAcceleration();
      } else if (e.code === "Space" && phase === "flying") {
        e.preventDefault();
        triggerFlightFlap();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [phase, spinSpeed, flapsLeft]);

  // Accelerate spinning speed on mash
  const triggerSpinAcceleration = () => {
    const maxSpin = 24; // theoretical max rad/s
    const acceleration = 1.3 / (selectedLaundry.weight * 0.7 + 0.3); // heavier is harder to spin
    spinSpeedRef.current = Math.min(maxSpin, spinSpeedRef.current + acceleration);
    setSpinSpeed(spinSpeedRef.current);
    if (spinSpeedRef.current > maxVelocityReached) {
      setMaxVelocityReached(spinSpeedRef.current);
    }

    // Spawn splashes of water droplets during acceleration based on dryness
    const rad = angleRef.current;
    const lx = PIVOT_X + ROPE_LENGTH * Math.cos(rad);
    const ly = PIVOT_Y + ROPE_LENGTH * Math.sin(rad);
    // velocity vector of laundry
    const lvx = -spinSpeedRef.current * Math.sin(rad) * 0.5;
    const lvy = spinSpeedRef.current * Math.cos(rad) * 0.5;

    if (moistureRef.current > 0) {
      const dropletCount = Math.max(1, Math.floor(3 * (moistureRef.current / 100)));
      for (let i = 0; i < dropletCount; i++) {
        particlesRef.current.push(
          new GameParticle(
            lx,
            ly,
            lvx + (Math.random() - 0.5) * 2,
            lvy + (Math.random() - 0.5) * 2,
            1.5 + Math.random() * 2,
            "rgba(147, 197, 253, 0.8)", // light blue water
            20 + Math.random() * 15
          )
        );
      }
    } else {
      // Spawn tiny dry lint fluffs when spun bone dry!
      for (let i = 0; i < 2; i++) {
        particlesRef.current.push(
          new GameParticle(
            lx,
            ly,
            lvx + (Math.random() - 0.5) * 1.5,
            lvy + (Math.random() - 0.5) * 1.5,
            1 + Math.random() * 1.5,
            "rgba(168, 162, 145, 0.6)", // Lint grey-beige color
            15 + Math.random() * 10
          )
        );
      }
    }
  };

  // Perform launch!
  const triggerLaunch = () => {
    if (phase !== "spinning") return;

    // Release characteristics based on the tangent vector of rotation
    const rad = angleRef.current;
    const speedCoeff = 3.2; // convert spin rad/s to flying m/s
    const actualSpeed = spinSpeedRef.current * speedCoeff;

    // Tangential direction
    // vx = -v * sin(theta), vy = v * cos(theta)
    let vx = -actualSpeed * Math.sin(rad);
    let vy = actualSpeed * Math.cos(rad);

    // Initial position
    const lx = PIVOT_X + ROPE_LENGTH * Math.cos(rad);
    const ly = PIVOT_Y + ROPE_LENGTH * Math.sin(rad);

    // Let's compute launch angle in degrees (facing up-right)
    // Canvas standard is Y pointing down. Let's convert to physical coordinates:
    // Physical vx is same. Physical vy is -vy.
    const physicalVy = -vy;
    let angleDeg = Math.atan2(physicalVy, vx) * (180 / Math.PI);
    if (angleDeg < 0) angleDeg += 360;

    physicsRef.current = {
      x: lx / PIXEL_TO_METER,
      y: (GROUND_Y - ly) / PIXEL_TO_METER,
      vx: vx,
      vy: physicalVy,
      maxHeight: (GROUND_Y - ly) / PIXEL_TO_METER,
      time: 0,
      complete: false,
      launchMoisture: moistureRef.current
    };

    setPhase("flying");

    // Spawn burst of launch particles
    for (let i = 0; i < 25; i++) {
      particlesRef.current.push(
        new GameParticle(
          lx,
          ly,
          (Math.random() - 0.3) * 12 + vx * 0.1,
          (Math.random() - 0.5) * 12 - Math.abs(vy) * 0.1,
          2 + Math.random() * 4,
          i % 2 === 0 ? "rgba(251, 146, 60, 0.9)" : "rgba(255, 255, 255, 0.9)", // orange/white smoke
          40 + Math.random() * 30
        )
      );
    }
  };

  // Flap during flight to gain thermal lift
  const triggerFlightFlap = () => {
    if (phase !== "flying" || flapsLeft <= 0 || physicsRef.current.complete) return;

    setFlapsLeft(prev => prev - 1);
    setLastFlapped(true);
    setTimeout(() => setLastFlapped(false), 200);

    // Physics push up (negative physical Y is up)
    // Underwear has high lift, Heavy jeans has low lift
    const liftBoost = 5.5 / (selectedLaundry.weight * 0.5 + 0.5);
    physicsRef.current.vy = Math.max(physicsRef.current.vy + liftBoost, 4); // positive upward velocity in physical vy

    // Spawn puff particles
    const cx = physicsRef.current.x * PIXEL_TO_METER;
    const cy = GROUND_Y - (physicsRef.current.y * PIXEL_TO_METER);

    for (let i = 0; i < 12; i++) {
      particlesRef.current.push(
        new GameParticle(
          cx,
          cy,
          (Math.random() - 0.5) * 4 - physicsRef.current.vx * 0.1,
          Math.sin(i) * 2 + 3, // clouds push downwards
          3 + Math.random() * 5,
          "rgba(255, 255, 255, 0.7)",
          30 + Math.random() * 20
        )
      );
    }
  };

  // The Main Loop inside Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let localAngle = angleRef.current;

    const gameLoop = () => {
      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (phase === "spinning") {
        // --- SPINNING PHASE WORKOUT ---
        // Rotate the angle based on speed
        localAngle += spinSpeedRef.current * 0.016;
        if (localAngle > Math.PI * 2) {
          localAngle -= Math.PI * 2;
          totalSpinsRef.current += 1;
          setSpinCount(totalSpinsRef.current);
        }
        angleRef.current = localAngle;

        // Apply friction to rot speed
        const spinFriction = 0.015 * selectedLaundry.weight; // heavier stops spinning faster
        spinSpeedRef.current = Math.max(0, spinSpeedRef.current - spinFriction);
        setSpinSpeed(spinSpeedRef.current);

        // Decay moisture based on spin speed and weight (towels dry slower than thin socks)
        if (spinSpeedRef.current > 0.1) {
          const dryingRate = 0.40 / (selectedLaundry.weight * 0.8 + 0.2); // socks dry fast, jackets dry slow
          moistureRef.current = Math.max(0, moistureRef.current - (spinSpeedRef.current * dryingRate * 0.016));
          setMoisture(Math.round(moistureRef.current));
        }

        // Draw sky
        drawSkyBackground(ctx, 0, canvas.width, canvas.height);

        // Draw static yard landmarks
        drawYardLandmarks(ctx, 0);

        // Draw player character mashing of spin
        drawCharacter(ctx, PIVOT_X, PIVOT_Y, localAngle, spinSpeedRef.current);

        // Draw rope & laundry
        const lx = PIVOT_X + ROPE_LENGTH * Math.cos(localAngle);
        const ly = PIVOT_Y + ROPE_LENGTH * Math.sin(localAngle);

        ctx.strokeStyle = "rgba(226, 232, 240, 0.9)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(PIVOT_X, PIVOT_Y - 15); // hands height approximate
        ctx.lineTo(lx, ly);
        ctx.stroke();

        // Draw laundry item itself
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(localAngle + Math.PI / 2);
        ctx.fillStyle = selectedLaundry.color;
        ctx.font = `${28 + selectedLaundry.weight * 3}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(selectedLaundry.emoji, 0, 0);
        ctx.restore();

        // Target timing indicator
        // Best launch quadrant is between 180 (PI) and 270 (1.5 PI) which aims 0 to 90 degrees up-right
        // Let's highlight this launch zone!
        ctx.strokeStyle = "rgba(16, 185, 129, 0.15)";
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(PIVOT_X, PIVOT_Y, ROPE_LENGTH, Math.PI, Math.PI * 1.55);
        ctx.stroke();

        ctx.strokeStyle = "rgba(16, 185, 129, 0.45)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(PIVOT_X, PIVOT_Y, ROPE_LENGTH, Math.PI, Math.PI * 1.55);
        ctx.stroke();

        // Draw rotating trajectory preview arrow
        if (spinSpeedRef.current > 0.5) {
          // Tangent vector
          const tvx = -Math.sin(localAngle);
          const tvy = Math.cos(localAngle);
          // If tangent points up-right (tvx > 0 and tvy < 0) draw a bright green arrow, otherwise gray
          const isOptimal = tvx > 0.1 && tvy < -0.1;
          ctx.strokeStyle = isOptimal ? "#10b981" : "rgba(148, 163, 184, 0.4)";
          ctx.lineWidth = isOptimal ? 3 : 1.5;
          ctx.setLineDash([4, 4]);

          ctx.beginPath();
          ctx.moveTo(lx, ly);
          ctx.lineTo(lx + tvx * 60, ly + tvy * 60);
          ctx.stroke();

          // Draw tiny arrow head
          const arrowX = lx + tvx * 60;
          const arrowY = ly + tvy * 60;
          const arrowRad = Math.atan2(tvy, tvx);

          ctx.fillStyle = isOptimal ? "#10b981" : "rgba(148, 163, 184, 0.4)";
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(arrowX, arrowY);
          ctx.lineTo(arrowX - 8 * Math.cos(arrowRad - 0.4), arrowY - 8 * Math.sin(arrowRad - 0.4));
          ctx.lineTo(arrowX - 8 * Math.cos(arrowRad + 0.4), arrowY - 8 * Math.sin(arrowRad + 0.4));
          ctx.closePath();
          ctx.fill();
        }

        // Spin Speed display in center
        ctx.fillStyle = "rgba(51, 65, 85, 0.8)";
        ctx.fillRect(PIVOT_X - 60, PIVOT_Y - 90, 120, 22);
        ctx.fillStyle = "#38bdf8";
        ctx.font = "bold 11px monospace";
        ctx.textAlign = "center";
        ctx.fillText(`POWER: ${(spinSpeedRef.current * 10).toFixed(0)}`, PIVOT_X, PIVOT_Y - 75);

        // Update & Draw particles
        particlesRef.current.forEach((p) => {
          p.update();
          p.draw(ctx, 0);
        });
        particlesRef.current = particlesRef.current.filter((p) => p.life > 0);

      } else if (phase === "flying") {
        // --- FLYING STATE PHYSICS ---
        const p = physicsRef.current;

        if (!p.complete) {
          const dt = 0.016; // fixed time step

          // Horizontal forces: Air resistance + Wind
          // Wind factor
          const wV = wind.direction === "tai" ? wind.speed : wind.direction === "head" ? -wind.speed : 0;
          const relativeVx = p.vx - wV;

          // If launched dry, it's super light (mass decreases) and fluffy (drag increases), causing it to stall!
          let dragFactor = 1.0;
          let massFactor = 1.0;
          
          if (p.launchMoisture < 45) {
            // How dry is it below 45%?
            const dryness = (45 - p.launchMoisture) / 45; // 0 (at 45%) to 1.0 (at 0%)
            // Drag coefficient increases up to 7x
            dragFactor = 1.0 + dryness * 6.0;
            // Mass/inertia decreases up to 55%
            massFactor = 1.0 - dryness * 0.55;
          }

          const dragCoeff = selectedLaundry.drag * dragFactor;
          const mass = selectedLaundry.weight * massFactor;
          const ax_drag = -0.5 * dragCoeff * relativeVx * Math.abs(relativeVx) / mass;

          // Vertical forces: Gravity + Vertical Air Resistance
          const g = 9.81; // standard gravity
          const ay_drag = -0.5 * dragCoeff * p.vy * Math.abs(p.vy) / mass;

          // Update velocities
          p.vx += ax_drag * dt;
          p.vy += (-g + ay_drag) * dt; // physical Y is UP, so gravity pull Y down (-)

          // Update positions
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          p.time += dt;

          if (p.y > p.maxHeight) {
            p.maxHeight = p.y;
          }

          // Check landing
          const laundryRadius = (selectedLaundry.weight * 0.15) + 0.2; // physical approximate
          if (p.y <= laundryRadius) {
            p.y = laundryRadius;
            p.vx = 0;
            p.vy = 0;
            p.complete = true;

            // Spawn dramatic touchdown particles
            const cx = p.x * PIXEL_TO_METER;
            if (p.launchMoisture > 50) {
              // Wet splat splash!
              for (let i = 0; i < 12; i++) {
                particlesRef.current.push(
                  new GameParticle(
                    cx,
                    GROUND_Y,
                    (Math.random() - 0.5) * 6,
                    -(Math.random() * 4 + 2),
                    2 + Math.random() * 3,
                    "rgba(147, 197, 253, 0.9)", // wet blue splash
                    25 + Math.random() * 15
                  )
                );
              }
            } else {
              // Dry touchdown dust puff
              for (let i = 0; i < 8; i++) {
                particlesRef.current.push(
                  new GameParticle(
                    cx,
                    GROUND_Y,
                    (Math.random() - 0.5) * 4,
                    -(Math.random() * 3 + 1),
                    1.5 + Math.random() * 2.5,
                    "#a8a291", // paper-earth color matching landscape
                    20 + Math.random() * 12
                  )
                );
              }
            }

            // Send completion signal after a short dramatic pause to enjoy the landing impact
            setTimeout(() => {
              onFlightComplete({
                laundryId: selectedLaundry.id,
                distance: p.x,
                maxHeight: p.maxHeight,
                initialSpeed: maxVelocityReached * 3.2,
                spinCount: spinCount,
                angle: p.vy, // unused
                timeInAir: p.time,
                flapsUsed: 3 - flapsLeft,
                launchMoisture: p.launchMoisture
              });
            }, 1200);
          }

          // Keep generating wind/speed line particles as laundry flies
          if (Math.random() < 0.3) {
            const lx = p.x * PIXEL_TO_METER;
            const ly = GROUND_Y - (p.y * PIXEL_TO_METER);
            particlesRef.current.push(
              new GameParticle(
                lx + (Math.random() - 0.8) * 10,
                ly + (Math.random() - 0.5) * 15,
                -p.vx * 0.2 + (Math.random() - 0.5) * 2,
                -p.vy * 0.2 + (Math.random() - 0.5) * 1,
                1 + Math.random() * 1.5,
                "rgba(255, 255, 255, 0.45)",
                15 + Math.random() * 10
              )
            );
          }
        }

        // Camera Tracking
        // Place the laundry at 1/3 viewport width (camera follow)
        const laundryPxX = p.x * PIXEL_TO_METER;
        const laundryPxY = GROUND_Y - (p.y * PIXEL_TO_METER);
        const cameraX = Math.max(0, laundryPxX - 180);

        // Draw sky transition based on camera height (Y)
        // Up is space (lower PX), down is blue sky
        drawSkyBackground(ctx, p.y, canvas.width, canvas.height);

        // Draw parallax background mountains/clouds
        drawParallaxLandscape(ctx, cameraX, p.y);

        // Draw landmarks on ground
        drawGroundAndLandmarks(ctx, cameraX);

        // Draw the trace trajectory trail line
        // Draw standard launch character standing back at X=200
        if (cameraX < 400) {
          drawCharacter(ctx, PIVOT_X, PIVOT_Y, 0, 0);
        }

        // Draw laundry item itself spinning in flight
        ctx.save();
        ctx.translate(laundryPxX - cameraX, laundryPxY);
        // Spin the laundry proportional to its speed in flight
        const flightTimeSpin = p.time * (p.vx > 0.1 ? 12 : 1);
        ctx.rotate(flightTimeSpin);
        ctx.fillStyle = selectedLaundry.color;
        ctx.font = `${30 + selectedLaundry.weight * 3}px Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(selectedLaundry.emoji, 0, 0);
        ctx.restore();

        // Update & Draw particles
        particlesRef.current.forEach((part) => {
          part.update();
          part.draw(ctx, cameraX);
        });
        particlesRef.current = particlesRef.current.filter((part) => part.life > 0);
      }

      animationRef.current = requestAnimationFrame(gameLoop);
    };

    animationRef.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [phase, selectedLaundry, wind, maxVelocityReached, spinCount, flapsLeft]);

  // Support drawing routines
  const drawSkyBackground = (ctx: CanvasRenderingContext2D, heightMeters: number, w: number, h: number) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);

    if (heightMeters < 100) {
      gradient.addColorStop(0, "#eef6fa"); // Soft morning custom sky
      gradient.addColorStop(1, "#faf8f2"); // Rich horizon parchment tone
    } else if (heightMeters < 500) {
      gradient.addColorStop(0, "#d8edf8"); // Balanced gentle blue sky
      gradient.addColorStop(1, "#f2eff7");
    } else if (heightMeters < 1500) {
      gradient.addColorStop(0, "#a0b4c8"); // Sage-indigo air gradient
      gradient.addColorStop(1, "#dbeaeb");
    } else {
      gradient.addColorStop(0, "#5a6878"); // Deep tropospheric ozone
      gradient.addColorStop(0.6, "#8092a4");
      gradient.addColorStop(1, "#f2ede2");
    }

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  };

  const drawYardLandmarks = (ctx: CanvasRenderingContext2D, cameraX: number) => {
    // Ground Grass Meadow Natural Field color
    ctx.fillStyle = "#f1f3e9";
    ctx.fillRect(0, GROUND_Y, ctx.canvas.width, ctx.canvas.height - GROUND_Y);

    ctx.fillStyle = "#e2e6d6"; // grass texture markings
    for (let i = 0; i < ctx.canvas.width; i += 40) {
      ctx.fillRect(i, GROUND_Y, 6, 26);
    }

    // Concrete patio
    ctx.fillStyle = "#e9e4d9";
    ctx.fillRect(80 - cameraX, GROUND_Y - 5, 250, 10);

    // Washing poles
    ctx.strokeStyle = "#a8a291";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(110 - cameraX, GROUND_Y);
    ctx.lineTo(110 - cameraX, GROUND_Y - 100);
    ctx.moveTo(310 - cameraX, GROUND_Y);
    ctx.lineTo(310 - cameraX, GROUND_Y - 100);
    ctx.stroke();

    // Connecting rope
    ctx.strokeStyle = "rgba(168, 162, 145, 0.6)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(110 - cameraX, GROUND_Y - 85);
    ctx.quadraticCurveTo(210 - cameraX, GROUND_Y - 70, 310 - cameraX, GROUND_Y - 85);
    ctx.stroke();

    // Towel drying
    ctx.fillStyle = "#d4a373";
    ctx.fillRect(170 - cameraX, GROUND_Y - 78, 18, 22);
    ctx.fillStyle = "#5A5A40";
    ctx.fillRect(230 - cameraX, GROUND_Y - 76, 22, 20);
  };

  const drawCharacter = (ctx: CanvasRenderingContext2D, px: number, py: number, angle: number, radSpeed: number) => {
    ctx.save();
    ctx.translate(px, py);

    const bodyTilt = Math.min(0.4, radSpeed * 0.02);
    ctx.rotate(angle * 0.02 - bodyTilt);

    // Charcoal stick style character draw
    ctx.fillStyle = "#faf6ed";
    ctx.strokeStyle = "#4a463f";
    ctx.lineWidth = 3.5;

    // Body
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -35);
    ctx.stroke();

    // Head
    ctx.beginPath();
    ctx.arc(0, -50, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Face
    ctx.fillStyle = "#4a463f";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    if (radSpeed > 15) {
      ctx.fillText(">_<", 0, -47);
    } else {
      ctx.fillText("ﾟ▽ ﾟ", 0, -47);
    }

    // Legs
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-12, 25);
    ctx.moveTo(0, 0);
    ctx.lineTo(12, 25);
    ctx.stroke();

    // Arms
    ctx.beginPath();
    ctx.moveTo(0, -20);
    const rx = 15 * Math.cos(angle);
    const ry = -20 + 15 * Math.sin(angle);
    ctx.lineTo(rx, ry);
    ctx.stroke();

    ctx.restore();
  };

  const drawParallaxLandscape = (ctx: CanvasRenderingContext2D, cameraX: number, pY: number) => {
    ctx.save();

    // Beautiful sienna terracotta styled mountains
    const mountX = 640 - (cameraX * 0.04);
    ctx.fillStyle = "rgba(226, 230, 214, 0.5)"; // Soft far background forest
    ctx.beginPath();
    ctx.moveTo(mountX + 200, GROUND_Y);
    ctx.lineTo(mountX + 320, GROUND_Y - 120);
    ctx.lineTo(mountX + 350, GROUND_Y - 120);
    ctx.lineTo(mountX + 470, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(212, 163, 115, 0.25)"; // Warm sienna hills
    ctx.beginPath();
    ctx.moveTo(mountX + 150, GROUND_Y);
    ctx.lineTo(mountX + 300, GROUND_Y - 95);
    ctx.lineTo(mountX + 370, GROUND_Y - 95);
    ctx.lineTo(mountX + 520, GROUND_Y);
    ctx.closePath();
    ctx.fill();

    // Natural paper-feel vapor clouds
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    for (let i = 0; i < 5; i++) {
      const cx = (i * 350) - (cameraX * 0.13) % 1800;
      const cy = 100 + Math.sin(i) * 40 - (pY * 0.1);
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 8, 22, 0, Math.PI * 2);
      ctx.arc(cx + 44, cy, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  const drawGroundAndLandmarks = (ctx: CanvasRenderingContext2D, cameraX: number) => {
    // Ground
    ctx.fillStyle = "#f1f3e9"; // Soft warm paper green/beige
    ctx.fillRect(0, GROUND_Y, ctx.canvas.width, ctx.canvas.height - GROUND_Y);

    // Clay/Soil base
    ctx.fillStyle = "#e9e4d9"; // sandbeige
    ctx.fillRect(0, GROUND_Y + 15, ctx.canvas.width, ctx.canvas.height - GROUND_Y - 15);

    // Landmarks indicators
    const landmarks = [
      { dm: 0, text: "0m: 庭の境界" },
      { dm: 15, text: "15m: 庭のウッドデッキ" },
      { dm: 30, text: "30m: Tanakaさんのバルコニー" },
      { dm: 80, text: "80m: 道路の電信柱" },
      { dm: 180, text: "180m: あおぞら中央公園" },
      { dm: 350, text: "350m: 駅前デパート特設看板" },
      { dm: 700, text: "700m: 富士のすその" },
      { dm: 1500, text: "1500m: 高山気象アンテナ" },
      { dm: 4000, text: "4000m: 宇宙の境界！" }
    ];

    landmarks.forEach((landmark) => {
      const lx = landmark.dm * PIXEL_TO_METER;
      const onscreenX = lx - cameraX;

      if (onscreenX >= -100 && onscreenX <= ctx.canvas.width + 100) {
        ctx.strokeStyle = "#a8a291";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(onscreenX, GROUND_Y);
        ctx.lineTo(onscreenX, GROUND_Y + 15);
        ctx.stroke();

        // Label Card (Natural Paper color style)
        ctx.fillStyle = "#fefcf9";
        ctx.strokeStyle = "#e9e4d9";
        ctx.lineWidth = 1;
        ctx.fillRect(onscreenX - 5, GROUND_Y + 15, 122, 20);
        ctx.strokeRect(onscreenX - 5, GROUND_Y + 15, 122, 20);

        ctx.fillStyle = "#4a463f";
        ctx.font = "bold 9px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(landmark.text, onscreenX + 2, GROUND_Y + 28);

        // Specific landscape accessories
        if (landmark.dm === 30) {
          ctx.fillStyle = "#5A5A40";
          ctx.fillRect(onscreenX - 15, GROUND_Y - 45, 45, 45);
          ctx.fillStyle = "#d4a373";
          ctx.fillRect(onscreenX - 10, GROUND_Y - 45, 4, 18);
        } else if (landmark.dm === 80) {
          ctx.strokeStyle = "#a8a291";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(onscreenX, GROUND_Y);
          ctx.lineTo(onscreenX, GROUND_Y - 140);
          ctx.stroke();

          ctx.strokeStyle = "#a8a291";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(onscreenX - 12, GROUND_Y - 128);
          ctx.lineTo(onscreenX + 12, GROUND_Y - 128);
          ctx.stroke();
        } else if (landmark.dm === 180) {
          ctx.fillStyle = "#5A5A40";
          ctx.beginPath();
          ctx.arc(onscreenX, GROUND_Y - 15, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#4a463f";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(onscreenX, GROUND_Y);
          ctx.lineTo(onscreenX, GROUND_Y - 15);
          ctx.stroke();
        }
      }
    });
  };

  // UI calculations
  const flightDistance = physicsRef.current.x;
  const flightHeight = physicsRef.current.y;
  const flightSpeed = Math.sqrt(physicsRef.current.vx ** 2 + physicsRef.current.vy ** 2);

  return (
    <div className="flex flex-col items-center">
      <div className="relative border-4 border-natural-border bg-[#fdfbf6] rounded-[32px] shadow-sm overflow-hidden w-full max-w-3xl h-[470px]">
        {/* Sky Indicators */}
        <canvas
          ref={canvasRef}
          width={760}
          height={460}
          className="block w-full h-full cursor-pointer touch-none"
          onClick={phase === "spinning" ? undefined : triggerFlightFlap}
        />

        {/* Floating heads-up layout displays */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center pointer-events-none">
          {/* Action and Wind state description */}
          <div className="bg-[#fcfbf9]/95 backdrop-blur px-3.5 py-2 rounded-2xl border border-natural-border flex flex-col gap-0.5 shadow-xs text-natural-text">
            <span className="text-[10px] text-natural-muted font-sans font-medium">風況 (WIND)</span>
            <div className="flex items-center gap-1.5">
              <Wind className={`w-4 h-4 ${wind.direction === "tai" ? "text-natural-accent animate-bounce" : wind.direction === "head" ? "text-natural-brand" : "text-natural-muted"}`} />
              <span className="text-xs font-extrabold font-sans">
                {wind.direction === "tai" ? `追い風: ${wind.speed}m/s` : wind.direction === "head" ? `向かい風: ${wind.speed}m/s` : "無風 0m/s"}
              </span>
            </div>
          </div>

          {/* Current Flight Info */}
          {phase === "flying" && (
            <div className="bg-[#fcfbf9]/95 backdrop-blur px-4 py-2 rounded-2xl border border-natural-border flex items-center gap-4 text-natural-text shadow-sm">
              <div className="flex flex-col">
                <span className="text-[9px] text-natural-muted font-sans font-medium">飛距離 (DISTANCE)</span>
                <span className="text-lg font-serif italic font-black text-natural-accent">{flightDistance.toFixed(2)}m</span>
              </div>
              <div className="h-6 w-[1px] bg-natural-border" />
              <div className="flex flex-col">
                <span className="text-[9px] text-natural-muted font-sans font-medium">高度 (HEIGHT)</span>
                <span className="text-sm font-sans font-extrabold text-natural-brand">{flightHeight.toFixed(2)}m</span>
              </div>
              <div className="h-6 w-[1px] bg-natural-border" />
              <div className="flex flex-col">
                <span className="text-[9px] text-natural-muted font-sans font-medium">速度 (SPEED)</span>
                <span className="text-sm font-sans font-extrabold text-[#6c584c]">{(flightSpeed * 3.6).toFixed(0)} km/h</span>
              </div>
            </div>
          )}
        </div>

        {/* Flap helper button during Flight */}
        {phase === "flying" && !physicsRef.current.complete && (
          <div className="absolute bottom-4 right-4 flex flex-col items-end gap-1.5">
            <button
              onClick={triggerFlightFlap}
              disabled={flapsLeft <= 0}
              id="flap-wing-btn"
              className={`px-4 py-2.5 rounded-2xl font-sans font-bold shadow-md flex items-center gap-1.5 transition-all text-xs active:scale-95 border-b-2 ${
                flapsLeft > 0
                  ? "bg-natural-accent hover:bg-natural-accent-hover text-white border-[#b57d4e] animate-pulse"
                  : "bg-natural-field text-natural-muted border-natural-field-border cursor-not-allowed"
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-yellow-300" />
              最後のあがき！ ({flapsLeft})
            </button>
            <span className="text-[10px] text-natural-text bg-[#fcfbf9]/80 px-2 py-0.5 rounded-lg border border-natural-border backdrop-blur font-sans">
              [SPACEキー] または画面タップ
            </span>
          </div>
        )}

        {/* Visual feedback of Flapping lift boost */}
        {lastFlapped && (
          <div className="absolute inset-0 bg-natural-accent/15 pointer-events-none transition-all duration-300 flex items-center justify-center animate-ping">
            <span className="text-natural-accent text-xl font-sans font-extrabold tracking-widest animate-pulse">FLAP! UP!</span>
          </div>
        )}

        {/* Launch controls underneath */}
        {phase === "spinning" && (
          <div className="absolute bottom-4 left-4 right-4 flex flex-col gap-3">
            {/* Energy and Moisture bars */}
            <div className="bg-[#fcfbf9]/95 border border-natural-border rounded-2xl p-3 flex flex-col gap-2 shadow-xs backdrop-blur">
              {/* Spin Charge */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-natural-text font-bold font-sans flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5 text-natural-accent animate-pulse" />
                    スピンチャージ: <span className="text-natural-accent font-extrabold font-sans">{(spinSpeed * 10).toFixed(0)} RPM</span>
                  </span>
                  <span className="text-[#a8a291] text-[10px] font-sans">振り回した回数: {spinCount}回</span>
                </div>
                <div className="w-full bg-natural-field border border-natural-field-border h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-[#d4a373] to-natural-brand h-full transition-all duration-75"
                    style={{ width: `${Math.min(100, (spinSpeed / 24) * 100)}%` }}
                  />
                </div>
              </div>

              {/* Moisture Level */}
              <div className="flex flex-col gap-1 border-t border-natural-border/50 pt-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-natural-text font-bold font-sans flex items-center gap-1">
                    <span className="text-sky-500 animate-bounce">💧</span>
                    水分量: <span className={`font-extrabold font-sans ${moisture <= 30 ? "text-red-500 animate-pulse" : "text-sky-600"}`}>{moisture}%</span>
                  </span>
                  <span className="text-[10px] font-sans">
                    {moisture === 0 ? (
                      <span className="text-red-500 font-extrabold">カラカラ！(飛距離ペナルティ)</span>
                    ) : moisture <= 30 ? (
                      <span className="text-orange-500 font-bold">乾きすぎ注意！</span>
                    ) : (
                      <span className="text-[#a8a291]">しっかり脱水中</span>
                    )}
                  </span>
                </div>
                <div className="w-full bg-natural-field border border-natural-field-border h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-75 ${
                      moisture <= 30 ? "bg-red-400 animate-pulse" : "bg-sky-400"
                    }`}
                    style={{ width: `${moisture}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              {/* Accelerate Spin Button */}
              <button
                onClick={triggerSpinAcceleration}
                id="accel-spin-btn"
                className="flex-1 bg-natural-brand hover:bg-[#4a463f] text-white font-sans font-extrabold text-lg py-4 rounded-2xl shadow-md border-b-4 border-[#3c3c2b] active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center gap-2 select-none"
              >
                <Zap className="w-5 h-5 text-white animate-bounce" />
                ぶん回す！ [SPACE連打]
              </button>

              {/* Angle Release Launch Button */}
              <button
                onClick={triggerLaunch}
                disabled={spinSpeed < 1.0}
                id="launch-throw-btn"
                className={`w-40 font-sans font-extrabold text-lg py-4 rounded-2xl shadow-md border-b-4 transition-all flex items-center justify-center gap-1.5 select-none ${
                  spinSpeed >= 1.0
                    ? "bg-natural-accent hover:bg-natural-accent-hover text-white border-[#b57d4e] active:border-b-0 active:translate-y-1"
                    : "bg-[#e9e4d9] text-[#a8a291] border-none cursor-not-allowed"
                }`}
              >
                <Navigation className="w-5 h-5 rotate-45" />
                投げる！
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white/90 border border-natural-border text-natural-text text-xs rounded-2xl p-4 mt-4 flex items-center gap-3.5 max-w-2xl shadow-2xs">
        <HelpCircle className="w-5 h-5 text-natural-accent shrink-0" />
        <p className="leading-relaxed font-sans font-medium text-natural-text/90">
          <strong className="text-natural-accent font-extrabold">遊び方:</strong> 「ぶん回す」を素早く連打（またはスペースキー連打）して、スピンゲージを最大までチャージしましょう！洗濯物が
          <strong className="text-natural-brand font-extrabold">左上（45度方向）</strong>を向いたその瞬間、狙い澄まして「投げる！」ボタンをクリック（タイミング重視）！
        </p>
      </div>
    </div>
  );
}
