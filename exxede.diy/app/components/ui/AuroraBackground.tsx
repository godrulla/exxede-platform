import React, { useEffect, useState } from 'react';
import type { LinksFunction } from '@remix-run/cloudflare';
import auroraStyles from './AuroraBackground.scss?url';

export const links: LinksFunction = () => {
  return [{ rel: 'stylesheet', href: auroraStyles }];
};
interface AuroraBackgroundProps {
  intensity?: 'low' | 'medium' | 'high';
  showShootingStars?: boolean;
  className?: string;
}

interface Star {
  id: number;
  x: number;
  y: number;
  size: number;
  delay: number;
  brightness: number;
  type: 'normal' | 'constellation' | 'binary';
}

export function AuroraBackground({
  intensity = 'medium',
  showShootingStars = true,
  className = '',
}: AuroraBackgroundProps) {
  const [stars, setStars] = useState<Star[]>([]);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [constellationLines, setConstellationLines] = useState<
    Array<{
      from: { x: number; y: number };
      to: { x: number; y: number };
      opacity: number;
    }>
  >([]);

  // Generate random stars on mount
  useEffect(() => {
    const generateStars = () => {
      const baseStarCount = intensity === 'low' ? 150 : intensity === 'medium' ? 250 : 400;

      // Constellation patterns (Big Dipper, Orion, Cassiopeia)
      const constellations = [
        // Big Dipper
        [
          { x: 15, y: 25 },
          { x: 18, y: 28 },
          { x: 22, y: 30 },
          { x: 26, y: 32 },
          { x: 30, y: 30 },
          { x: 28, y: 35 },
          { x: 25, y: 38 },
        ],

        // Orion's Belt
        [
          { x: 65, y: 45 },
          { x: 68, y: 47 },
          { x: 71, y: 49 },
        ],

        // Cassiopeia (W shape)
        [
          { x: 80, y: 20 },
          { x: 83, y: 18 },
          { x: 86, y: 20 },
          { x: 89, y: 18 },
          { x: 92, y: 20 },
        ],
      ];

      const newStars: Star[] = [];
      let starId = 0;

      // Add constellation stars first
      constellations.forEach((constellation) => {
        constellation.forEach((pos) => {
          newStars.push({
            id: starId++,
            x: pos.x,
            y: pos.y,
            size: Math.random() * 2 + 2, // Constellation stars are brighter
            delay: Math.random() * 3,
            brightness: 0.9 + Math.random() * 0.1,
            type: 'constellation',
          });
        });
      });

      // Add random background stars with parallax depth
      for (let i = starId; i < baseStarCount; i++) {
        const starType = Math.random() < 0.05 ? 'binary' : 'normal';
        const isNearStar = Math.random() < 0.3; // 30% of stars are "nearer"

        newStars.push({
          id: i,
          x: Math.random() * 100,
          y: Math.random() * 100,
          size: isNearStar ? Math.random() * 2.5 + 0.8 : Math.random() * 1.8 + 0.3, // Nearer stars larger
          delay: Math.random() * 8,
          brightness: isNearStar ? Math.random() * 0.6 + 0.4 : Math.random() * 0.5 + 0.2, // Nearer stars brighter
          type: starType,
        });
      }

      setStars(newStars);
    };

    generateStars();
  }, [intensity]);

  // Handle mouse movement for constellation effects
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const rect = e.currentTarget as Element;
      const bounds = rect.getBoundingClientRect();
      const x = ((e.clientX - bounds.left) / bounds.width) * 100;
      const y = ((e.clientY - bounds.top) / bounds.height) * 100;
      setMousePos({ x, y });

      // Find nearby stars and create constellation lines
      const hoverRadius = 15; // Radius in percentage
      const nearbyStars = stars.filter((star) => {
        const distance = Math.sqrt(Math.pow(star.x - x, 2) + Math.pow(star.y - y, 2));
        return distance <= hoverRadius;
      });

      // Create lines between nearby stars
      const lines: Array<{
        from: { x: number; y: number };
        to: { x: number; y: number };
        opacity: number;
      }> = [];

      for (let i = 0; i < nearbyStars.length; i++) {
        for (let j = i + 1; j < nearbyStars.length; j++) {
          const star1 = nearbyStars[i];
          const star2 = nearbyStars[j];
          const distance = Math.sqrt(Math.pow(star1.x - star2.x, 2) + Math.pow(star1.y - star2.y, 2));

          // Only connect stars that are close enough
          if (distance <= 12) {
            const opacity = Math.max(0.1, 1 - distance / 12);
            lines.push({
              from: { x: star1.x, y: star1.y },
              to: { x: star2.x, y: star2.y },
              opacity,
            });
          }
        }
      }

      setConstellationLines(lines);
    };

    const container = document.querySelector('.aurora-background');

    if (container) {
      container.addEventListener('mousemove', handleMouseMove as any);
      return () => container.removeEventListener('mousemove', handleMouseMove as any);
    }
  }, [stars]);

  return (
    <div
      className={`aurora-background ${className}`}
      data-intensity={intensity}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        zIndex: -1,
        pointerEvents: 'none',
        background:
          'linear-gradient(180deg, var(--aurora-sky-top, #0a0a1a) 0%, var(--aurora-sky-middle, #1a1a2e) 50%, var(--aurora-sky-bottom, #16213e) 100%)',
      }}
    >
      {/* Sky Gradient Base */}
      <div
        className="sky-gradient"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background:
            'linear-gradient(180deg, var(--aurora-sky-top, #0a0a1a) 0%, var(--aurora-sky-middle, #1a1a2e) 50%, var(--aurora-sky-bottom, #16213e) 100%)',
          transition: 'background 0.5s ease',
        }}
      />

      {/* Rotating Sky Container */}
      <div
        className="sky-rotation"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '120%',
          height: '100%',
          animation: 'skyDrift 180s linear infinite',
        }}
      >
        {/* Star Field */}
        <div className="star-field">
          {stars.map((star) => (
            <div
              key={star.id}
              className={`star star-${star.type}`}
              style={{
                position: 'absolute',
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                background: 'var(--aurora-star-color, #ffffff)',
                borderRadius: '50%',
                opacity: star.brightness,
                animation:
                  star.type === 'binary'
                    ? `binaryStarPulse 2s ease-in-out infinite`
                    : star.type === 'constellation'
                      ? `constellationTwinkle 4s ease-in-out infinite`
                      : `starTwinkle 3s ease-in-out infinite`,
                animationDelay: `${star.delay}s`,
                boxShadow:
                  star.type === 'constellation'
                    ? `0 0 12px var(--aurora-star-glow, rgba(255, 255, 255, 0.9))`
                    : `0 0 6px var(--aurora-star-glow, rgba(255, 255, 255, 0.8))`,
              }}
            />
          ))}
        </div>

        {/* Dynamic Constellation Lines */}
        <svg
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        >
          {constellationLines.map((line, index) => (
            <line
              key={index}
              x1={`${line.from.x}%`}
              y1={`${line.from.y}%`}
              x2={`${line.to.x}%`}
              y2={`${line.to.y}%`}
              stroke="rgba(255, 255, 255, 0.6)"
              strokeWidth="1"
              opacity={line.opacity}
              style={{
                transition: 'opacity 0.3s ease',
                filter: 'drop-shadow(0 0 2px rgba(255, 255, 255, 0.3))',
              }}
            />
          ))}
        </svg>
      </div>

      {/* Atmospheric Effects */}
      <div className="atmosphere-glow" />
      <div className="cosmic-dust" />
    </div>
  );
}
