import React, { useState, useEffect, useRef, useCallback } from 'react';

const ClockIntro = () => {
  const [phase, setPhase] = useState(0);
  const [revealedTicks, setRevealedTicks] = useState(new Set());
  const [currentTime, setCurrentTime] = useState({ h: 0, m: 0, s: 0 });
  const [isLive, setIsLive] = useState(false);
  
  const [angles, setAngles] = useState({
    minute: 0,
    hour: 0,
    second: 0
  });
  
  // NEW: Track minute hand length for growth animation
  const [minuteHandLength, setMinuteHandLength] = useState(0);
  
  const [handsVisible, setHandsVisible] = useState({
    minute: false,
    hour: false,
    second: false
  });
  
  const containerRef = useRef(null);
  const animationRef = useRef(null);
  const hasTriggered = useRef(false);

  const getTimeAngles = useCallback(() => {
    const now = new Date();
    const h = now.getHours() % 12;
    const m = now.getMinutes();
    const s = now.getSeconds();
    const ms = now.getMilliseconds();

    return {
      hour: h * 30 + m * 0.5 + s * (0.5 / 60),
      minute: m * 6 + s * 0.1,
      second: s * 6 + ms * 0.006,
      raw: { h, m, s }
    };
  }, []);

  const getClockwiseAngle = (from, to, minRotation = 0) => {
    from = ((from % 360) + 360) % 360;
    to = ((to % 360) + 360) % 360;
    
    let clockwiseDist = to - from;
    if (clockwiseDist <= 0) {
      clockwiseDist += 360;
    }
    
    if (clockwiseDist < minRotation) {
      clockwiseDist += 360;
    }
    
    return from + clockwiseDist;
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasTriggered.current) {
          hasTriggered.current = true;
          setTimeout(() => setPhase(1), 300);
        }
      },
      { threshold: 0.5 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  // UPDATED Phase 1: Minute hand grows from center to 12 o'clock
  useEffect(() => {
    if (phase !== 1) return;

    setHandsVisible(prev => ({ ...prev, minute: true }));
    setAngles(prev => ({ ...prev, minute: 0 }));
    
    const duration = 500;
    const startTime = performance.now();
    const fullLength = 100; // Target length
    
    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Smooth ease-out for satisfying growth
      const eased = 1 - Math.pow(1 - progress, 3);
      
      setMinuteHandLength(eased * fullLength);
      
      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setMinuteHandLength(fullLength);
        setTimeout(() => setPhase(2), 150);
      }
    };
    
    animationRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 2) return;

    const duration = 2400;
    const startTime = performance.now();

    const tickAngles = {
      0: 0, 1: 30, 2: 60, 3: 90,
      4: 120, 5: 150, 6: 180, 7: 210,
      8: 240, 9: 270, 10: 300, 11: 330
    };

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      const eased = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      const currentAngle = 360 * eased;
      setAngles(prev => ({ ...prev, minute: currentAngle }));

      Object.entries(tickAngles).forEach(([idx, angle]) => {
        if (currentAngle >= angle - 10) {
          setRevealedTicks(prev => new Set([...prev, parseInt(idx)]));
        }
      });

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        setAngles(prev => ({ ...prev, minute: 0 }));
        setTimeout(() => setPhase(3), 300);
      }
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 3) return;

    setHandsVisible({ minute: true, hour: true, second: true });

    const durations = {
      hour: 1000,
      minute: 1400,
      second: 1000
    };
    
    const maxDuration = Math.max(...Object.values(durations));
    const startDelay = 400;
    
    let animationStartTime = null;
    let targets = null;
    let liveSecondStarted = false;

    const animate = (now) => {
      if (animationStartTime === null) {
        animationStartTime = now;
      }
      
      const elapsed = now - animationStartTime - startDelay;
      
      if (elapsed < 0) {
        animationRef.current = requestAnimationFrame(animate);
        return;
      }
      
      if (targets === null) {
        const targetTime = getTimeAngles();
        
        const predictedSecondAngle = (targetTime.second + (durations.second / 1000) * 6) % 360;
        
        targets = {
          hour: getClockwiseAngle(0, targetTime.hour, 30),
          minute: getClockwiseAngle(0, targetTime.minute, 60),
          second: 360 + predictedSecondAngle
        };
      }

      const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
      
      const hourProgress = easeOutCubic(Math.min(elapsed / durations.hour, 1));
      const minuteProgress = easeOutCubic(Math.min(elapsed / durations.minute, 1));
      const secondProgress = easeOutCubic(Math.min(elapsed / durations.second, 1));

      if (secondProgress >= 1 && !liveSecondStarted) {
        liveSecondStarted = true;
      }

      const currentSecondAngle = liveSecondStarted 
        ? getTimeAngles().second 
        : targets.second * secondProgress;

      setAngles({
        hour: targets.hour * hourProgress,
        minute: targets.minute * minuteProgress,
        second: currentSecondAngle
      });

      if (elapsed >= maxDuration) {
        setCurrentTime(getTimeAngles().raw);
        setIsLive(true);
      } else {
        animationRef.current = requestAnimationFrame(animate);
      }
    };

    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [phase, getTimeAngles]);

  useEffect(() => {
    if (!isLive) return;

    let rafId;
    const tick = () => {
      const newAngles = getTimeAngles();
      setAngles({
        hour: newAngles.hour,
        minute: newAngles.minute,
        second: newAngles.second
      });
      setCurrentTime(newAngles.raw);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    
    return () => cancelAnimationFrame(rafId);
  }, [isLive, getTimeAngles]);

  const clockSize = 340;
  const center = clockSize / 2;
  const tickRadius = 150;
  
  const colors = {
    background: '#0a1210',
    tick: 'rgba(230, 235, 232, 0.85)',
    tickMuted: 'rgba(230, 235, 232, 0.4)',
    hand: 'rgba(230, 235, 232, 0.9)',
    secondHand: '#5b9ea6',
    pivot: 'rgba(230, 235, 232, 0.5)',
  };

  const isMajorTick = (index) => [0, 3, 6, 9].includes(index);
  
  const renderTick = (index, isRevealed) => {
    const angle = (index * 30 - 90) * (Math.PI / 180);
    const isMajor = isMajorTick(index);
    
    const tickLength = isMajor ? 18 : 10;
    const tickWidth = isMajor ? 2.5 : 1.5;
    const gap = isMajor ? 6 : 0;
    
    const outerRadius = tickRadius;
    const innerRadius = outerRadius - tickLength;
    
    const x1 = center + Math.cos(angle) * outerRadius;
    const y1 = center + Math.sin(angle) * outerRadius;
    const x2 = center + Math.cos(angle) * innerRadius;
    const y2 = center + Math.sin(angle) * innerRadius;
    
    if (isMajor) {
      const x1Inner = center + Math.cos(angle) * (innerRadius - gap - tickLength * 0.5);
      const y1Inner = center + Math.sin(angle) * (innerRadius - gap - tickLength * 0.5);
      const x2Inner = center + Math.cos(angle) * (innerRadius - gap);
      const y2Inner = center + Math.sin(angle) * (innerRadius - gap);
      
      return (
        <g key={index} style={{
          opacity: isRevealed ? 1 : 0,
          transition: 'opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
        }}>
          <line
            x1={x1} y1={y1} x2={x2} y2={y2}
            stroke={colors.tick}
            strokeWidth={tickWidth}
            strokeLinecap="round"
          />
          <line
            x1={x2Inner} y1={y2Inner} x2={x1Inner} y2={y1Inner}
            stroke={colors.tick}
            strokeWidth={tickWidth}
            strokeLinecap="round"
          />
        </g>
      );
    }
    
    return (
      <line
        key={index}
        x1={x1} y1={y1} x2={x2} y2={y2}
        stroke={colors.tickMuted}
        strokeWidth={tickWidth}
        strokeLinecap="round"
        style={{
          opacity: isRevealed ? 1 : 0,
          transition: 'opacity 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
        }}
      />
    );
  };

  const hands = {
    hour: { length: 65, width: 5, color: colors.hand },
    minute: { length: 100, width: 3, color: colors.hand },
    second: { length: 115, width: 1.5, tailLength: 28, color: colors.secondHand },
  };

  const styles = {
    container: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      background: colors.background,
      fontFamily: "'SF Pro Display', -apple-system, BlinkMacSystemFont, sans-serif",
    },
    clockWrapper: {
      position: 'relative',
    },
    svg: {
      width: clockSize,
      height: clockSize,
      overflow: 'visible',
    },
    handGroup: (angle, visible) => ({
      transform: `rotate(${angle}deg)`,
      transformOrigin: `${center}px ${center}px`,
      opacity: visible ? 1 : 0,
      transition: 'opacity 0.6s ease-out',
    }),
    timeDisplay: {
      position: 'absolute',
      bottom: '-55px',
      left: '50%',
      transform: 'translateX(-50%)',
      color: 'rgba(230, 235, 232, 0.25)',
      fontSize: '11px',
      fontWeight: '300',
      letterSpacing: '6px',
      fontFamily: "'SF Mono', 'Fira Code', monospace",
      opacity: isLive ? 1 : 0,
      transition: 'opacity 1s ease 0.3s',
    },
  };

  const formatTime = (h, m) => {
    const h12 = h === 0 ? 12 : h;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  return (
    <div ref={containerRef} style={styles.container}>
      <div style={styles.clockWrapper}>
        <svg style={styles.svg}>
          {/* Tick marks */}
          {Array.from({ length: 12 }, (_, i) => renderTick(i, revealedTicks.has(i)))}
          
          {/* Hour hand */}
          <g style={styles.handGroup(angles.hour, handsVisible.hour)}>
            <line
              x1={center}
              y1={center}
              x2={center}
              y2={center - hands.hour.length}
              stroke={hands.hour.color}
              strokeWidth={hands.hour.width}
              strokeLinecap="round"
            />
          </g>
          
          {/* UPDATED: Minute hand with dynamic length */}
          <g style={styles.handGroup(angles.minute, handsVisible.minute)}>
            <line
              x1={center}
              y1={center}
              x2={center}
              y2={center - minuteHandLength}
              stroke={hands.minute.color}
              strokeWidth={hands.minute.width}
              strokeLinecap="round"
            />
          </g>
          
          {/* Second hand with tail */}
          <g style={styles.handGroup(angles.second, handsVisible.second)}>
            <line
              x1={center}
              y1={center + hands.second.tailLength}
              x2={center}
              y2={center - hands.second.length}
              stroke={hands.second.color}
              strokeWidth={hands.second.width}
              strokeLinecap="round"
            />
          </g>
          
          {/* Center pivot - hollow circle */}
          <circle
            cx={center}
            cy={center}
            r={5}
            fill="none"
            stroke={colors.pivot}
            strokeWidth={1.5}
          />
        </svg>

        <div style={styles.timeDisplay}>
          {formatTime(currentTime.h, currentTime.m)}
        </div>
      </div>
    </div>
  );
};

export default ClockIntro;