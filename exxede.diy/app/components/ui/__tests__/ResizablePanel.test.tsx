import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import '@testing-library/jest-dom';
import { ResizablePanel, PanelGroup, type PanelConfig } from '../ResizablePanel';

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, animate, whileHover, ...props }: any) => (
      <div {...props} data-testid="motion-div">
        {children}
      </div>
    ),
  },
}));

// Mock ResizeHandle
vi.mock('../ResizeHandle', () => ({
  ResizeHandle: ({ onResize, disabled, direction, ...props }: any) => (
    <div
      {...props}
      data-testid="resize-handle"
      data-direction={direction}
      data-disabled={disabled}
      onMouseDown={(e) => {
        if (!disabled) {
          const mockEvent = { clientX: 100, clientY: 100 };
          onResize(10); // Simulate resize delta
        }
      }}
    />
  ),
}));

// Mock useResponsiveLayout hook
vi.mock('~/lib/hooks/useResponsiveLayout', () => ({
  useResponsiveLayout: () => ({
    currentBreakpoint: 'desktop',
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    isWide: false,
  }),
}));

describe('ResizablePanel', () => {
  const defaultProps = {
    id: 'test-panel',
    direction: 'horizontal' as const,
    size: 300,
    children: <div>Panel Content</div>,
  };

  beforeEach(() => {
    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: vi.fn(),
        setItem: vi.fn(),
        removeItem: vi.fn(),
      },
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders panel with correct basic props', () => {
    render(<ResizablePanel {...defaultProps} />);

    const panel = screen.getByLabelText('test-panel panel');
    expect(panel).toBeInTheDocument();
    expect(panel).toHaveAttribute('data-panel-id', 'test-panel');
    expect(panel).toHaveAttribute('role', 'region');
    expect(panel).toHaveAttribute('aria-expanded', 'true');
    expect(panel).not.toHaveAttribute('aria-hidden');
  });

  it('applies correct styles for horizontal direction', () => {
    render(<ResizablePanel {...defaultProps} direction="horizontal" size={250} />);

    const panel = screen.getByLabelText('test-panel panel');
    expect(panel).toHaveStyle({ width: '250px' });
  });

  it('applies correct styles for vertical direction', () => {
    render(<ResizablePanel {...defaultProps} direction="vertical" size={400} />);

    const panel = screen.getByLabelText('test-panel panel');
    expect(panel).toHaveStyle({ height: '400px' });
  });

  it('handles collapse functionality', () => {
    const onCollapse = vi.fn();
    render(<ResizablePanel {...defaultProps} collapsible collapsed={false} onCollapse={onCollapse} />);

    const panel = screen.getByLabelText('test-panel panel');
    expect(panel).toHaveAttribute('aria-expanded', 'true');
    expect(panel).not.toHaveAttribute('aria-hidden');
  });

  it('renders collapsed state correctly', () => {
    render(<ResizablePanel {...defaultProps} collapsible collapsed={true} minSize={200} />);

    const panel = screen.getByLabelText('test-panel panel');
    expect(panel).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveAttribute('aria-hidden', 'true');
    expect(panel).toHaveStyle({ width: '0px' });
  });

  it('shows resize handle by default', () => {
    render(<ResizablePanel {...defaultProps} />);

    const resizeHandle = screen.getByTestId('resize-handle');
    expect(resizeHandle).toBeInTheDocument();
  });

  it('hides resize handle when showResizeHandle is false', () => {
    render(<ResizablePanel {...defaultProps} showResizeHandle={false} />);

    const resizeHandle = screen.queryByTestId('resize-handle');
    expect(resizeHandle).not.toBeInTheDocument();
  });

  it('disables resize handle when disabled prop is true', () => {
    render(<ResizablePanel {...defaultProps} disabled />);

    const resizeHandle = screen.getByTestId('resize-handle');
    expect(resizeHandle).toHaveAttribute('data-disabled', 'true');
  });

  it('calls onResize when resize handle is used', () => {
    const onResize = vi.fn();
    render(<ResizablePanel {...defaultProps} onResize={onResize} />);

    const resizeHandle = screen.getByTestId('resize-handle');
    fireEvent.mouseDown(resizeHandle);

    expect(onResize).toHaveBeenCalledWith(310); // 300 + 10 delta
  });

  it('respects minSize constraint', () => {
    const onResize = vi.fn();
    render(<ResizablePanel {...defaultProps} size={200} minSize={150} onResize={onResize} />);

    const resizeHandle = screen.getByTestId('resize-handle');
    fireEvent.mouseDown(resizeHandle);

    // Should clamp to minSize
    expect(onResize).toHaveBeenCalledWith(210);
  });

  it('respects maxSize constraint', () => {
    const onResize = vi.fn();
    render(<ResizablePanel {...defaultProps} size={490} maxSize={500} onResize={onResize} />);

    const resizeHandle = screen.getByTestId('resize-handle');
    fireEvent.mouseDown(resizeHandle);

    // Should clamp to maxSize
    expect(onResize).toHaveBeenCalledWith(500);
  });

  it('applies responsive configuration correctly', () => {
    const responsiveConfig: PanelConfig = {
      id: 'test-panel',
      minSize: 200,
      maxSize: 800,
      defaultSize: 300,
      responsive: {
        desktop: {
          minSize: 250,
          maxSize: 600,
        },
        mobile: {
          minSize: 100,
          maxSize: 400,
        },
      },
    };

    render(<ResizablePanel {...defaultProps} config={responsiveConfig} size={100} />);

    const panel = screen.getByLabelText('test-panel panel');

    // Should use desktop responsive config (minSize: 250)
    expect(panel).toHaveStyle({ minWidth: '250px' });
  });

  it('supports custom aria-label', () => {
    render(<ResizablePanel {...defaultProps} ariaLabel="Custom sidebar panel" />);

    const panel = screen.getByLabelText('Custom sidebar panel');
    expect(panel).toBeInTheDocument();
  });

  it('supports custom role', () => {
    render(<ResizablePanel {...defaultProps} role="complementary" />);

    const panel = screen.getByRole('complementary');
    expect(panel).toBeInTheDocument();
  });

  it('handles double-click on resize handle for collapse', async () => {
    const onCollapse = vi.fn();
    render(<ResizablePanel {...defaultProps} collapsible onCollapse={onCollapse} />);

    const resizeHandle = screen.getByTestId('resize-handle');
    fireEvent.doubleClick(resizeHandle);

    await waitFor(() => {
      expect(onCollapse).toHaveBeenCalledWith(true);
    });
  });
});

describe('PanelGroup', () => {
  it('renders panel group with correct layout', () => {
    render(
      <PanelGroup direction="horizontal">
        <ResizablePanel id="panel1" direction="horizontal" size={300}>
          Panel 1
        </ResizablePanel>
        <ResizablePanel id="panel2" direction="horizontal" size={400}>
          Panel 2
        </ResizablePanel>
      </PanelGroup>,
    );

    const panel1 = screen.getByLabelText('panel1 panel');
    const panel2 = screen.getByLabelText('panel2 panel');

    expect(panel1).toBeInTheDocument();
    expect(panel2).toBeInTheDocument();
  });

  it('calls onLayoutChange when panel is resized', () => {
    const onLayoutChange = vi.fn();

    render(
      <PanelGroup direction="horizontal" onLayoutChange={onLayoutChange}>
        <ResizablePanel id="panel1" direction="horizontal" size={300}>
          Panel 1
        </ResizablePanel>
      </PanelGroup>,
    );

    const resizeHandle = screen.getByTestId('resize-handle');
    fireEvent.mouseDown(resizeHandle);

    expect(onLayoutChange).toHaveBeenCalledWith({ panel1: 310 });
  });

  it('applies correct flex direction for horizontal layout', () => {
    const { container } = render(
      <PanelGroup direction="horizontal">
        <div>Content</div>
      </PanelGroup>,
    );

    const group = container.firstChild as HTMLElement;
    expect(group).toHaveClass('flex-row');
  });

  it('applies correct flex direction for vertical layout', () => {
    const { container } = render(
      <PanelGroup direction="vertical">
        <div>Content</div>
      </PanelGroup>,
    );

    const group = container.firstChild as HTMLElement;
    expect(group).toHaveClass('flex-col');
  });
});
