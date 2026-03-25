import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface ResizeHandleProps {
  direction: 'horizontal' | 'vertical';
  onResize: (delta: number) => void;
  className?: string;
  disabled?: boolean;
}

export function ResizeHandle({ direction, onResize, className = '', disabled = false }: ResizeHandleProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [startPosition, setStartPosition] = useState({ x: 0, y: 0 });
  const handleRef = useRef<HTMLDivElement>(null);

  const startDrag = useCallback(
    (clientX: number, clientY: number) => {
      if (disabled) {
        return;
      }

      setIsDragging(true);
      setStartPosition({ x: clientX, y: clientY });

      // Add cursor style to body
      document.body.style.cursor = direction === 'horizontal' ? 'col-resize' : 'row-resize';
      document.body.style.userSelect = 'none';
    },
    [direction, disabled],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (disabled) {
        return;
      }

      e.preventDefault();
      startDrag(e.clientX, e.clientY);
    },
    [startDrag, disabled],
  );

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (disabled) {
        return;
      }

      e.preventDefault();

      const touch = e.touches[0];
      startDrag(touch.clientX, touch.clientY);
    },
    [startDrag, disabled],
  );

  const handleMove = useCallback(
    (clientX: number, clientY: number) => {
      if (!isDragging) {
        return;
      }

      const delta = direction === 'horizontal' ? clientX - startPosition.x : clientY - startPosition.y;

      onResize(delta);
      setStartPosition({ x: clientX, y: clientY });
    },
    [isDragging, direction, startPosition, onResize],
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      handleMove(e.clientX, e.clientY);
    },
    [handleMove],
  );

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      if (!isDragging) {
        return;
      }

      e.preventDefault();

      const touch = e.touches[0];
      handleMove(touch.clientX, touch.clientY);
    },
    [handleMove, isDragging],
  );

  const endDrag = useCallback(() => {
    if (!isDragging) {
      return;
    }

    setIsDragging(false);

    // Reset cursor style
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    endDrag();
  }, [endDrag]);

  const handleTouchEnd = useCallback(() => {
    endDrag();
  }, [endDrag]);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.addEventListener('touchmove', handleTouchMove, { passive: false });
      document.addEventListener('touchend', handleTouchEnd);

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.removeEventListener('touchmove', handleTouchMove);
        document.removeEventListener('touchend', handleTouchEnd);
      };
    }
  }, [isDragging, handleMouseMove, handleMouseUp, handleTouchMove, handleTouchEnd]);

  const baseClasses =
    direction === 'horizontal'
      ? 'w-1 h-full cursor-col-resize hover:bg-purple-500/20 active:bg-purple-500/30 touch-none'
      : 'h-1 w-full cursor-row-resize hover:bg-purple-500/20 active:bg-purple-500/30 touch-none';

  const disabledClasses = disabled ? 'cursor-not-allowed opacity-50' : '';

  return (
    <motion.div
      ref={handleRef}
      className={`
        ${baseClasses}
        ${disabledClasses}
        ${className}
        transition-colors duration-150
        ${isDragging ? 'bg-purple-500/30' : 'bg-transparent'}
      `}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      role="separator"
      aria-orientation={direction === 'horizontal' ? 'vertical' : 'horizontal'}
      aria-label={`Resize ${direction === 'horizontal' ? 'width' : 'height'}`}
      tabIndex={disabled ? -1 : 0}
      whileHover={!disabled ? { backgroundColor: 'rgba(147, 51, 234, 0.1)' } : {}}
      animate={{
        backgroundColor: isDragging ? 'rgba(147, 51, 234, 0.3)' : 'transparent',
      }}
    />
  );
}
