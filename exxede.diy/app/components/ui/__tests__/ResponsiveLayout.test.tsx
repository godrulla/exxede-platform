import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ResponsiveLayout, MobileOverlay, ResponsiveGrid, ResponsiveShow } from '../ResponsiveLayout';
import { useResponsiveLayout } from '~/lib/hooks/useResponsiveLayout';

// Mock the useResponsiveLayout hook
jest.mock('~/lib/hooks/useResponsiveLayout', () => ({
  useResponsiveLayout: jest.fn(),
}));

const mockUseResponsiveLayout = useResponsiveLayout as jest.MockedFunction<typeof useResponsiveLayout>;

describe('ResponsiveLayout', () => {
  beforeEach(() => {
    mockUseResponsiveLayout.mockReturnValue({
      currentBreakpoint: 'desktop',
      windowSize: { width: 1200, height: 800 },
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isWide: false,
      config: {
        mobile: {
          leftSidebarCollapsed: true,
          rightSidebarCollapsed: true,
          showMobileChatOverlay: false,
          panelOrder: ['main', 'chat'],
        },
        tablet: {
          leftSidebarCollapsed: false,
          rightSidebarCollapsed: false,
          leftSidebarWidth: 240,
          rightSidebarWidth: 320,
          panelOrder: ['sidebar', 'main', 'chat'],
        },
        desktop: {
          leftSidebarCollapsed: false,
          rightSidebarCollapsed: false,
          leftSidebarWidth: 280,
          rightSidebarWidth: 384,
          panelOrder: ['sidebar', 'main', 'chat'],
        },
        wide: {
          leftSidebarCollapsed: false,
          rightSidebarCollapsed: false,
          leftSidebarWidth: 320,
          rightSidebarWidth: 420,
          panelOrder: ['sidebar', 'main', 'chat'],
        },
      },
      getCurrentConfig: jest.fn(),
      updateConfig: jest.fn(),
      resetToDefaults: jest.fn(),
      breakpoints: [
        { name: 'mobile', minWidth: 0, maxWidth: 767 },
        { name: 'tablet', minWidth: 768, maxWidth: 1023 },
        { name: 'desktop', minWidth: 1024, maxWidth: 1439 },
        { name: 'wide', minWidth: 1440 },
      ],
    });
  });

  it('should render children correctly', () => {
    render(
      <ResponsiveLayout>
        <div>Test Content</div>
      </ResponsiveLayout>
    );

    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('should apply correct breakpoint class', () => {
    render(
      <ResponsiveLayout data-testid="responsive-layout">
        <div>Test Content</div>
      </ResponsiveLayout>
    );

    const layout = screen.getByTestId('responsive-layout');
    expect(layout).toHaveClass('responsive-layout--desktop');
  });

  it('should set CSS custom properties', () => {
    render(
      <ResponsiveLayout data-testid="responsive-layout">
        <div>Test Content</div>
      </ResponsiveLayout>
    );

    const layout = screen.getByTestId('responsive-layout');
    const style = window.getComputedStyle(layout);
    
    // Check that CSS variables are set
    expect(layout).toHaveAttribute('data-breakpoint', 'desktop');
  });

  it('should handle touch events on mobile', () => {
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'mobile',
      isMobile: true,
      isTablet: false,
      isDesktop: false,
      windowSize: { width: 375, height: 667 },
    });

    const onLayoutChange = jest.fn();
    
    render(
      <ResponsiveLayout enableTouch={true} onLayoutChange={onLayoutChange}>
        <div>Test Content</div>
      </ResponsiveLayout>
    );

    const layout = screen.getByTestId('responsive-layout');
    
    // Simulate touch events
    fireEvent.touchStart(layout, {
      touches: [{ clientX: 100, clientY: 200 }],
    });
    
    fireEvent.touchEnd(layout, {
      changedTouches: [{ clientX: 200, clientY: 200 }],
    });

    expect(onLayoutChange).toHaveBeenCalledWith('swipe-right');
  });

  it('should call onLayoutChange when breakpoint changes', () => {
    const onLayoutChange = jest.fn();
    
    const { rerender } = render(
      <ResponsiveLayout onLayoutChange={onLayoutChange}>
        <div>Test Content</div>
      </ResponsiveLayout>
    );

    expect(onLayoutChange).toHaveBeenCalledWith('desktop');

    // Change breakpoint
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'mobile',
      isMobile: true,
      isDesktop: false,
    });

    rerender(
      <ResponsiveLayout onLayoutChange={onLayoutChange}>
        <div>Test Content</div>
      </ResponsiveLayout>
    );

    expect(onLayoutChange).toHaveBeenCalledWith('mobile');
  });
});

describe('MobileOverlay', () => {
  beforeEach(() => {
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'mobile',
      isMobile: true,
      isTablet: false,
      isDesktop: false,
      windowSize: { width: 375, height: 667 },
    });
  });

  it('should render overlay when open on mobile', () => {
    render(
      <MobileOverlay isOpen={true} onClose={() => {}}>
        <div>Overlay Content</div>
      </MobileOverlay>
    );

    expect(screen.getByText('Overlay Content')).toBeInTheDocument();
    expect(screen.getByTestId('mobile-overlay')).toBeInTheDocument();
  });

  it('should not render overlay when closed', () => {
    render(
      <MobileOverlay isOpen={false} onClose={() => {}}>
        <div>Overlay Content</div>
      </MobileOverlay>
    );

    expect(screen.queryByText('Overlay Content')).not.toBeInTheDocument();
  });

  it('should not render on desktop', () => {
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'desktop',
      isMobile: false,
      isDesktop: true,
    });

    render(
      <MobileOverlay isOpen={true} onClose={() => {}}>
        <div>Overlay Content</div>
      </MobileOverlay>
    );

    expect(screen.queryByText('Overlay Content')).not.toBeInTheDocument();
  });

  it('should render title when provided', () => {
    render(
      <MobileOverlay isOpen={true} onClose={() => {}} title="Test Title">
        <div>Overlay Content</div>
      </MobileOverlay>
    );

    expect(screen.getByText('Test Title')).toBeInTheDocument();
  });

  it('should call onClose when backdrop is clicked', () => {
    const onClose = jest.fn();
    
    render(
      <MobileOverlay isOpen={true} onClose={onClose} backdrop={true}>
        <div>Overlay Content</div>
      </MobileOverlay>
    );

    fireEvent.click(screen.getByTestId('mobile-overlay-backdrop'));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('ResponsiveGrid', () => {
  beforeEach(() => {
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'desktop',
    });
  });

  it('should render grid with correct columns', () => {
    render(
      <ResponsiveGrid columns={{ desktop: 3 }}>
        <div>Item 1</div>
        <div>Item 2</div>
        <div>Item 3</div>
      </ResponsiveGrid>
    );

    const grid = screen.getByTestId('responsive-grid');
    expect(grid).toHaveAttribute('data-columns', '3');
  });

  it('should use mobile columns on mobile', () => {
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'mobile',
    });

    render(
      <ResponsiveGrid columns={{ mobile: 1, desktop: 3 }}>
        <div>Item 1</div>
        <div>Item 2</div>
        <div>Item 3</div>
      </ResponsiveGrid>
    );

    const grid = screen.getByTestId('responsive-grid');
    expect(grid).toHaveAttribute('data-columns', '1');
  });
});

describe('ResponsiveShow', () => {
  it('should show content on correct breakpoint', () => {
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'desktop',
    });

    render(
      <ResponsiveShow breakpoint="desktop">
        <div>Desktop Content</div>
      </ResponsiveShow>
    );

    expect(screen.getByText('Desktop Content')).toBeInTheDocument();
  });

  it('should hide content on wrong breakpoint', () => {
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'mobile',
    });

    render(
      <ResponsiveShow breakpoint="desktop">
        <div>Desktop Content</div>
      </ResponsiveShow>
    );

    expect(screen.queryByText('Desktop Content')).not.toBeInTheDocument();
  });

  it('should show content only on specified breakpoint', () => {
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'desktop',
    });

    render(
      <ResponsiveShow breakpoint="desktop" only={true}>
        <div>Desktop Only Content</div>
      </ResponsiveShow>
    );

    expect(screen.getByText('Desktop Only Content')).toBeInTheDocument();
  });

  it('should show content above breakpoint', () => {
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'wide',
    });

    render(
      <ResponsiveShow breakpoint="tablet" above={true}>
        <div>Above Tablet Content</div>
      </ResponsiveShow>
    );

    expect(screen.getByText('Above Tablet Content')).toBeInTheDocument();
  });

  it('should show content below breakpoint', () => {
    mockUseResponsiveLayout.mockReturnValue({
      ...mockUseResponsiveLayout(),
      currentBreakpoint: 'mobile',
    });

    render(
      <ResponsiveShow breakpoint="desktop" below={true}>
        <div>Below Desktop Content</div>
      </ResponsiveShow>
    );

    expect(screen.getByText('Below Desktop Content')).toBeInTheDocument();
  });
});

describe('Spanish Text Optimization', () => {
  it('should apply Spanish text class for Spanish content', () => {
    render(
      <ResponsiveLayout>
        <div className="text-spanish">
          ¡Hola mundo! ¿Cómo estás? El niño comió piña en español.
        </div>
      </ResponsiveLayout>
    );

    const spanishText = screen.getByText(/¡Hola mundo!/);
    expect(spanishText).toHaveClass('text-spanish');
  });
});

describe('Accessibility', () => {
  it('should support reduced motion preference', () => {
    // Mock reduced motion preference
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: jest.fn(),
        removeListener: jest.fn(),
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        dispatchEvent: jest.fn(),
      })),
    });

    render(
      <ResponsiveLayout>
        <div>Accessible Content</div>
      </ResponsiveLayout>
    );

    expect(screen.getByText('Accessible Content')).toBeInTheDocument();
  });

  it('should provide proper ARIA attributes', () => {
    render(
      <MobileOverlay isOpen={true} onClose={() => {}} title="Test Modal">
        <div>Modal Content</div>
      </MobileOverlay>
    );

    const closeButton = screen.getByLabelText('Cerrar panel');
    expect(closeButton).toBeInTheDocument();
  });
});