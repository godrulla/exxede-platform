import React, { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useResponsiveLayout } from '~/lib/hooks/useResponsiveLayout';

export interface ResponsiveLayoutProps {
  children: React.ReactNode;
  className?: string;
  enableMobileOverlays?: boolean;
  enableTouch?: boolean;
  enableAnimation?: boolean;
  persistLayout?: boolean;
  onLayoutChange?: (layout: string) => void;
}

export function ResponsiveLayout({
  children,
  className = '',
  enableMobileOverlays = true,
  enableTouch = true,
  enableAnimation = true,
  persistLayout = true,
  onLayoutChange,
}: ResponsiveLayoutProps) {
  const { currentBreakpoint, isMobile, isTablet, windowSize } = useResponsiveLayout();
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);

  // Handle touch gestures for mobile navigation
  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (!enableTouch || !isMobile) return;
      
      const touch = e.touches[0];
      setTouchStartX(touch.clientX);
      setTouchStartY(touch.clientY);
    },
    [enableTouch, isMobile]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!enableTouch || !isMobile || touchStartX === null || touchStartY === null) return;
      
      const touch = e.touches[0];
      const deltaX = touch.clientX - touchStartX;
      const deltaY = touch.clientY - touchStartY;
      
      // Prevent default scrolling if horizontal swipe is detected
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
        e.preventDefault();
      }
    },
    [enableTouch, isMobile, touchStartX, touchStartY]
  );

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!enableTouch || !isMobile || touchStartX === null || touchStartY === null) return;
      
      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartX;
      const deltaY = touch.clientY - touchStartY;
      
      // Horizontal swipe detection
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
        if (deltaX > 0) {
          // Swipe right - could open left panel
          onLayoutChange?.('swipe-right');
        } else {
          // Swipe left - could open right panel
          onLayoutChange?.('swipe-left');
        }
      }
      
      setTouchStartX(null);
      setTouchStartY(null);
    },
    [enableTouch, isMobile, touchStartX, touchStartY, onLayoutChange]
  );

  // Layout animations
  const layoutVariants = {
    mobile: {
      transition: { duration: 0.3, ease: 'easeInOut' },
    },
    tablet: {
      transition: { duration: 0.3, ease: 'easeInOut' },
    },
    desktop: {
      transition: { duration: 0.2, ease: 'easeOut' },
    },
    wide: {
      transition: { duration: 0.2, ease: 'easeOut' },
    },
  };

  // Responsive container classes
  const containerClasses = [
    'responsive-layout',
    `responsive-layout--${currentBreakpoint}`,
    isMobile && 'responsive-layout--mobile',
    isTablet && 'responsive-layout--tablet',
    enableMobileOverlays && 'responsive-layout--overlays',
    enableTouch && 'responsive-layout--touch',
    className,
  ].filter(Boolean).join(' ');

  // CSS custom properties for responsive values
  const cssVariables = {
    '--responsive-width': `${windowSize.width}px`,
    '--responsive-height': `${windowSize.height}px`,
    '--responsive-breakpoint': currentBreakpoint,
    '--responsive-mobile-padding': isMobile ? '1rem' : '1.5rem',
    '--responsive-tablet-padding': isTablet ? '1.5rem' : '2rem',
    '--responsive-desktop-padding': '2rem',
  } as React.CSSProperties;

  useEffect(() => {
    onLayoutChange?.(currentBreakpoint);
  }, [currentBreakpoint, onLayoutChange]);

  return (
    <motion.div
      className={containerClasses}
      style={cssVariables}
      variants={enableAnimation ? layoutVariants : undefined}
      animate={enableAnimation ? currentBreakpoint : undefined}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      data-testid="responsive-layout"
      data-breakpoint={currentBreakpoint}
    >
      {children}
    </motion.div>
  );
}

export interface MobileOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  position?: 'left' | 'right' | 'bottom' | 'top';
  className?: string;
  backdrop?: boolean;
  swipeToClose?: boolean;
}

export function MobileOverlay({
  isOpen,
  onClose,
  children,
  title,
  position = 'right',
  className = '',
  backdrop = true,
  swipeToClose = true,
}: MobileOverlayProps) {
  const { isMobile } = useResponsiveLayout();

  const overlayVariants = {
    left: {
      initial: { x: '-100%' },
      animate: { x: 0 },
      exit: { x: '-100%' },
    },
    right: {
      initial: { x: '100%' },
      animate: { x: 0 },
      exit: { x: '100%' },
    },
    bottom: {
      initial: { y: '100%' },
      animate: { y: 0 },
      exit: { y: '100%' },
    },
    top: {
      initial: { y: '-100%' },
      animate: { y: 0 },
      exit: { y: '-100%' },
    },
  };

  const backdropVariants = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
  };

  if (!isMobile) {
    return null;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {backdrop && (
            <motion.div
              className="fixed inset-0 bg-black/50 z-40"
              variants={backdropVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={onClose}
              data-testid="mobile-overlay-backdrop"
            />
          )}
          <motion.div
            className={`fixed z-50 bg-white dark:bg-gray-900 shadow-lg ${
              position === 'left' || position === 'right' 
                ? 'top-0 bottom-0 w-80 max-w-[90vw]' 
                : 'left-0 right-0 h-80 max-h-[90vh]'
            } ${
              position === 'left' ? 'left-0' :
              position === 'right' ? 'right-0' :
              position === 'bottom' ? 'bottom-0' :
              'top-0'
            } ${className}`}
            variants={overlayVariants[position]}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            data-testid="mobile-overlay"
          >
            {title && (
              <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  {title}
                </h2>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                  aria-label="Cerrar panel"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}
            <div className="flex-1 overflow-y-auto">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export interface ResponsiveGridProps {
  children: React.ReactNode;
  className?: string;
  columns?: {
    mobile?: number;
    tablet?: number;
    desktop?: number;
    wide?: number;
  };
  gap?: {
    mobile?: string;
    tablet?: string;
    desktop?: string;
    wide?: string;
  };
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'evenly';
}

export function ResponsiveGrid({
  children,
  className = '',
  columns = { mobile: 1, tablet: 2, desktop: 3, wide: 4 },
  gap = { mobile: '1rem', tablet: '1.5rem', desktop: '2rem', wide: '2rem' },
  align = 'stretch',
  justify = 'start',
}: ResponsiveGridProps) {
  const { currentBreakpoint } = useResponsiveLayout();
  
  const currentColumns = columns[currentBreakpoint as keyof typeof columns] || columns.desktop || 3;
  const currentGap = gap[currentBreakpoint as keyof typeof gap] || gap.desktop || '2rem';
  
  const gridStyle = {
    display: 'grid',
    gridTemplateColumns: `repeat(${currentColumns}, 1fr)`,
    gap: currentGap,
    alignItems: align,
    justifyContent: justify,
  };

  return (
    <div 
      className={`responsive-grid ${className}`}
      style={gridStyle}
      data-testid="responsive-grid"
      data-columns={currentColumns}
    >
      {children}
    </div>
  );
}

export interface ResponsiveShowProps {
  children: React.ReactNode;
  breakpoint: 'mobile' | 'tablet' | 'desktop' | 'wide';
  only?: boolean;
  above?: boolean;
  below?: boolean;
}

export function ResponsiveShow({
  children,
  breakpoint,
  only = false,
  above = false,
  below = false,
}: ResponsiveShowProps) {
  const { currentBreakpoint } = useResponsiveLayout();
  
  const breakpointOrder = ['mobile', 'tablet', 'desktop', 'wide'];
  const currentIndex = breakpointOrder.indexOf(currentBreakpoint);
  const targetIndex = breakpointOrder.indexOf(breakpoint);
  
  let shouldShow = false;
  
  if (only) {
    shouldShow = currentBreakpoint === breakpoint;
  } else if (above) {
    shouldShow = currentIndex > targetIndex;
  } else if (below) {
    shouldShow = currentIndex < targetIndex;
  } else {
    shouldShow = currentIndex >= targetIndex;
  }
  
  return shouldShow ? <>{children}</> : null;
}