import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
    scale: vi.fn(),
    fillText: vi.fn(),
    fillStyle: '',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
  } as unknown as CanvasRenderingContext2D;
}

describe('App menu navigation and scenes', () => {
  let mockCtx: CanvasRenderingContext2D;

  beforeEach(() => {
    mockCtx = createMockContext2D();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(mockCtx);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the title screen with brass instrument canvas, surveyor letter, and menu buttons', () => {
    render(<App />);

    const canvas = screen.getByLabelText('Ember Hypsometer game canvas') as HTMLCanvasElement;
    expect(canvas).toBeInTheDocument();
    expect(canvas.width).toBe(1280);
    expect(canvas.height).toBe(720);
    expect(canvas.className).toContain('aspect-video');
    expect(canvas.className).toContain('max-w-full');
    expect(canvas.className).toContain('max-h-full');

    expect(screen.getByRole('heading', { name: 'Ember Hypsometer' })).toBeInTheDocument();

    const letter = screen.getByLabelText('Surveyor Dispatch Letter');
    expect(letter).toHaveTextContent(/measure the height of two mountain camps/i);
    expect(letter).toHaveTextContent(/Foothill Forge/i);
    expect(letter).toHaveTextContent(/High Ridge Hearth/i);

    expect(screen.getByRole('button', { name: 'Start Survey' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'How to Play' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument();
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 1280, 720);
  });

  it('opens the survey map with Foothill Forge available, High Ridge Hearth locked, and Back returning to title', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Survey' }));
    expect(screen.getByLabelText('Survey Map')).toBeInTheDocument();

    const foothillBtn = screen.getByRole('button', { name: /^Foothill Forge/i });
    const highRidgeBtn = screen.getByRole('button', { name: /^High Ridge Hearth/i });

    expect(foothillBtn).toBeEnabled();
    expect(foothillBtn).toHaveTextContent(/Available/i);
    expect(highRidgeBtn).toBeDisabled();
    expect(highRidgeBtn).toHaveTextContent(/Locked/i);

    // Clicking locked camp keeps user on the map
    fireEvent.click(highRidgeBtn);
    expect(screen.getByLabelText('Survey Map')).toBeInTheDocument();

    // Back returns to title
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('Title Screen')).toBeInTheDocument();
  });

  it('opens the Foothill Forge camp scene with the glowing hearth and allows returning to the map', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Survey' }));
    fireEvent.click(screen.getByRole('button', { name: /^Foothill Forge/i }));

    expect(screen.getByLabelText('Camp Scene')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Foothill Forge' })).toBeInTheDocument();
    expect(mockCtx.createRadialGradient).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Back to Map' }));
    expect(screen.getByLabelText('Survey Map')).toBeInTheDocument();
  });

  it('opens How to Play and returns to the title screen with Back', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'How to Play' }));
    expect(screen.getByLabelText('How to Play')).toBeInTheDocument();
    expect(screen.getByText(/read the thermometer/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('Title Screen')).toBeInTheDocument();
  });

  it('opens Settings, toggles options, and returns to the title screen with Back', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByLabelText('Settings')).toBeInTheDocument();

    const unitBtn = screen.getByRole('button', { name: 'Celsius (°C)' });
    fireEvent.click(unitBtn);
    expect(screen.getByRole('button', { name: 'Fahrenheit (°F)' })).toBeInTheDocument();

    const soundBtn = screen.getByRole('button', { name: 'On' });
    fireEvent.click(soundBtn);
    expect(screen.getAllByRole('button', { name: 'Off' }).length).toBe(2);

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByLabelText('Title Screen')).toBeInTheDocument();
  });

  it('opens the nearest station panel with E and closes it with Escape in the camp scene', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Survey' }));
    fireEvent.click(screen.getByRole('button', { name: /^Foothill Forge/i }));

    // Surveyor starts in range of Gear Bench; pressing E opens its panel
    fireEvent.keyDown(window, { key: 'e' });
    expect(screen.getByRole('dialog', { name: 'Gear Bench Panel' })).toBeInTheDocument();

    // Pressing Escape closes the station panel
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Gear Bench Panel' })).not.toBeInTheDocument();
  });

  it('shows the task card, field note, and initial bin and bag charcoal counts in camp', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Survey' }));
    fireEvent.click(screen.getByRole('button', { name: /^Foothill Forge/i }));

    const taskCard = screen.getByLabelText('Task Card');
    expect(taskCard).toHaveTextContent(/1\. Visit the Survey Desk/i);
    expect(taskCard).toHaveTextContent(/5\. Collect Charcoal/i);
    expect(taskCard).toHaveTextContent(/6\. Load charcoal into Hopper/i);
    expect(taskCard).toHaveTextContent(/12\. Hold needle in band \(10s\)/i);
    expect(taskCard).toHaveTextContent(/13\. Confirm steady hearth/i);

    expect(screen.getByLabelText('Field Note')).toBeInTheDocument();
    expect(screen.getByLabelText('Hearth Heat Dial')).toBeInTheDocument();

    const counts = screen.getByLabelText('Charcoal Counts');
    expect(counts).toHaveTextContent(/Bin:\s*100/i);
    expect(counts).toHaveTextContent(/Bag:\s*20/i);
  });
});
