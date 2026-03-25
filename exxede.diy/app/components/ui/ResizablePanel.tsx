import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { ResizeHandle } from './ResizeHandle';
import { useResponsiveLayout } from '~/lib/hooks/useResponsiveLayout';

export interface PanelConfig {
  id: string;
  minSize: number;
  maxSize?: number;
  defaultSize: number;
  collapsible?: boolean;
  collapsedSize?: number;
  priority?: number; // Higher priority panels get space first
  responsive?: {
    mobile?: Partial<PanelConfig>;
    tablet?: Partial<PanelConfig>;
    desktop?: Partial<PanelConfig>;
    wide?: Partial<PanelConfig>;
  };
  persistKey?: string;
}

export interface ResizablePanelProps {
  id: string;
  children: React.ReactNode;
  direction: 'horizontal' | 'vertical';
  size: number;
  minSize?: number;
  maxSize?: number;
  collapsible?: boolean;
  collapsed?: boolean;
  onResize?: (size: number) => void;
  onCollapse?: (collapsed: boolean) => void;
  className?: string;
  resizeHandleClassName?: string;
  showResizeHandle?: boolean;
  disabled?: boolean;
  config?: PanelConfig;
  persistSizes?: boolean;
  ariaLabel?: string;
  role?: string;
}

export function ResizablePanel({
  id,
  children,
  direction,
  size,
  minSize = 200,
  maxSize,
  collapsible = false,
  collapsed = false,
  onResize,
  onCollapse,
  className = '',
  resizeHandleClassName = '',
  showResizeHandle = true,
  disabled = false,
  config,
  persistSizes = false,
  ariaLabel,
  role = 'region',
}: ResizablePanelProps) {
  const [isDragging, setIsDragging] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const { currentBreakpoint, isMobile, isTablet } = useResponsiveLayout();

  // Apply responsive configuration
  const getResponsiveConfig = useCallback(() => {
    if (!config?.responsive) {
      return { minSize, maxSize };
    }

    const breakpointConfig = config.responsive[currentBreakpoint as keyof typeof config.responsive];

    return {
      minSize: breakpointConfig?.minSize ?? minSize,
      maxSize: breakpointConfig?.maxSize ?? maxSize,
    };
  }, [config, currentBreakpoint, minSize, maxSize]);

  const { minSize: responsiveMinSize, maxSize: responsiveMaxSize } = getResponsiveConfig();
  const actualSize = collapsed ? (collapsible ? 0 : responsiveMinSize) : size;

  const handleResize = useCallback(
    (delta: number) => {
      if (disabled || collapsed) {
        return;
      }

      const newSize = Math.max(responsiveMinSize, Math.min(responsiveMaxSize || Infinity, size + delta));

      if (newSize !== size) {
        onResize?.(newSize);
      }
    },
    [size, responsiveMinSize, responsiveMaxSize, onResize, disabled, collapsed],
  );

  const handleDoubleClick = useCallback(() => {
    if (!collapsible || disabled) {
      return;
    }

    onCollapse?.(!collapsed);
  }, [collapsible, collapsed, onCollapse, disabled]);

  const style =
    direction === 'horizontal'
      ? { width: actualSize, minWidth: collapsed ? 0 : responsiveMinSize }
      : { height: actualSize, minHeight: collapsed ? 0 : responsiveMinSize };

  return (
    <div
      ref={panelRef}
      className={`relative flex-shrink-0 ${className}`}
      style={style}
      data-panel-id={id}
      role={role}
      aria-label={ariaLabel || `${id} panel`}
      aria-expanded={!collapsed}
      aria-hidden={collapsed}
    >
      <motion.div
        className="h-full w-full overflow-hidden"
        animate={{
          opacity: collapsed ? 0 : 1,
          scale: collapsed ? 0.95 : 1,
        }}
        transition={{ duration: 0.2 }}
      >
        {!collapsed && children}
      </motion.div>

      {showResizeHandle && !disabled && (
        <div
          className={`absolute ${direction === 'horizontal' ? 'right-0 top-0 h-full' : 'bottom-0 left-0 w-full'}`}
          onDoubleClick={handleDoubleClick}
        >
          <ResizeHandle
            direction={direction}
            onResize={handleResize}
            className={resizeHandleClassName}
            disabled={disabled || collapsed}
          />
        </div>
      )}
    </div>
  );
}

export interface PanelGroupProps {
  direction: 'horizontal' | 'vertical';
  children: React.ReactNode;
  className?: string;
  onLayoutChange?: (layout: Record<string, number>) => void;
}

export function PanelGroup({ direction, children, className = '', onLayoutChange }: PanelGroupProps) {
  const [layout, setLayout] = useState<Record<string, number>>({});

  const handlePanelResize = useCallback(
    (panelId: string, size: number) => {
      const newLayout = { ...layout, [panelId]: size };
      setLayout(newLayout);
      onLayoutChange?.(newLayout);
    },
    [layout, onLayoutChange],
  );

  const enhancedChildren = React.Children.map(children, (child) => {
    if (React.isValidElement(child) && child.type === ResizablePanel) {
      return React.cloneElement(child as React.ReactElement<ResizablePanelProps>, {
        onResize: (size: number) => {
          handlePanelResize(child.props.id, size);
          child.props.onResize?.(size);
        },
      });
    }

    return child;
  });

  return (
    <div className={`flex ${direction === 'horizontal' ? 'flex-row' : 'flex-col'} ${className}`}>
      {enhancedChildren}
    </div>
  );
}
