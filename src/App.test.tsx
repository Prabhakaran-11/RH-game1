import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from './App';

function createMockContext2D(): CanvasRenderingContext2D {
  const gradient = { addColorStop: vi.fn() } as unknown as CanvasGradient;
  return {
    createLinearGradient: vi.fn(() => gradient),
    createRadialGradient: vi.fn(() => gradient),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    ellipse: vi.fn(),
    arc: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillStyle: '',
  } as unknown as CanvasRenderingContext2D;
}

describe('App', () => {
  it('renders a 1280x720 canvas that fits the window without stretching and draws the hearth', () => {
    const mockCtx = createMockContext2D();
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(mockCtx);

    render(<App />);

    const canvas = screen.getByLabelText('Ember Hypsometer game canvas') as HTMLCanvasElement;
    expect(canvas).toBeInTheDocument();
    expect(canvas.width).toBe(1280);
    expect(canvas.height).toBe(720);
    expect(canvas.className).toContain('aspect-video');
    expect(canvas.className).toContain('max-w-full');
    expect(canvas.className).toContain('max-h-full');

    expect(getContextSpy).toHaveBeenCalledWith('2d');
    expect(mockCtx.createRadialGradient).toHaveBeenCalled();
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 1280, 720);

    getContextSpy.mockRestore();
  });
});
