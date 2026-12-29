import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { createInitialCampProgress } from './game/campProgress';
import { createInitialRidgeProgress } from './game/ridgeProgress';
import { SAVE_STORAGE_KEY, saveGameState } from './game/saveStorage';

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
    window.localStorage.clear();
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

  it('opens Settings, toggles volume, mute, units, and reduced motion, and returns to the title screen with Back', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    expect(screen.getByLabelText('Settings')).toBeInTheDocument();

    const volumeSlider = screen.getByLabelText('Volume');
    fireEvent.change(volumeSlider, { target: { value: '40' } });
    expect(screen.getByText(/Volume \(40%\)/i)).toBeInTheDocument();

    const muteBtn = screen.getByRole('button', { name: 'Unmuted' });
    fireEvent.click(muteBtn);
    expect(screen.getByRole('button', { name: 'Muted' })).toBeInTheDocument();

    const unitBtn = screen.getByRole('button', { name: 'Celsius (°C)' });
    fireEvent.click(unitBtn);
    expect(screen.getByRole('button', { name: 'Fahrenheit (°F)' })).toBeInTheDocument();

    const motionBtn = screen.getByRole('button', { name: 'Off' });
    fireEvent.click(motionBtn);
    expect(screen.getByRole('button', { name: 'On' })).toBeInTheDocument();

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

  it('saves mid-experiment progress locally and restores it via Continue after closing and reopening', () => {
    const firstSession = render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Survey' }));
    fireEvent.click(screen.getByRole('button', { name: /^Foothill Forge/i }));

    // Open Gear Bench (surveyor starts in range) and power the water pump mid-experiment
    fireEvent.keyDown(window, { key: 'e' });
    fireEvent.change(screen.getByLabelText('Slot 2 Middle'), { target: { value: '24' } });
    fireEvent.change(screen.getByLabelText('Slot 4 Output'), { target: { value: '36' } });
    fireEvent.click(screen.getByRole('button', { name: 'Connect Pump Wire' }));
    expect(screen.getByRole('status')).toHaveTextContent(/20 RPM/i);

    // Close the game (unmount)
    firstSession.unmount();

    // Reopen the game (fresh mount)
    render(<App />);
    const continueBtn = screen.getByRole('button', { name: 'Continue' });
    expect(continueBtn).toBeInTheDocument();
    fireEvent.click(continueBtn);

    // Verify restored mid-experiment tasks & equipment
    expect(screen.getByLabelText('Camp Scene')).toBeInTheDocument();
    expect(screen.getByLabelText('Task Card')).toHaveTextContent(/8\/50/);

    fireEvent.keyDown(window, { key: 'e' });
    expect(screen.getByRole('status')).toHaveTextContent(/20 RPM/i);
  });

  it('pauses the simulation when the window loses focus and resumes on click', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Survey' }));
    fireEvent.click(screen.getByRole('button', { name: /^Foothill Forge/i }));

    fireEvent.blur(window);
    expect(screen.getByRole('dialog', { name: 'Game Paused' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Resume' }));
    expect(screen.queryByRole('dialog', { name: 'Game Paused' })).not.toBeInTheDocument();
  });

  it('restarts a camp only after confirmation', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'Start Survey' }));
    fireEvent.click(screen.getByRole('button', { name: /^Foothill Forge/i }));

    // Complete Gear Bench visit tasks (2/50)
    fireEvent.keyDown(window, { key: 'e' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByLabelText('Task Card')).toHaveTextContent(/2\/50/);

    // Open Restart Camp and cancel -> progress remains
    fireEvent.click(screen.getByRole('button', { name: 'Restart Camp' }));
    expect(screen.getByRole('dialog', { name: 'Restart Camp Confirmation' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByLabelText('Task Card')).toHaveTextContent(/2\/50/);

    // Open Restart Camp and confirm -> progress resets to 0/50
    fireEvent.click(screen.getByRole('button', { name: 'Restart Camp' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Restart' }));
    expect(screen.getByLabelText('Task Card')).toHaveTextContent(/0\/50/);
  });

  it('recovers safely when a damaged save is in localStorage on startup', () => {
    window.localStorage.setItem(SAVE_STORAGE_KEY, '{damaged-save');
    render(<App />);

    expect(screen.getByLabelText('Title Screen')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue' })).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Damaged save detected/i);
  });

  it('opens unlocked High Ridge Hearth with its own supplies, ridge tasks 1-10, and exposed cooling status on heat dial', () => {
    saveGameState({
      selectedCamp: 'foothill-forge',
      highRidgeUnlocked: true,
      bestStars: { 'foothill-forge': 3, 'high-ridge-hearth': 0 },
      campProgress: createInitialCampProgress(),
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start Survey' }));
    const highRidgeBtn = screen.getByRole('button', { name: /^High Ridge Hearth/i });
    expect(highRidgeBtn).toBeEnabled();
    fireEvent.click(highRidgeBtn);

    expect(screen.getByRole('heading', { name: 'High Ridge Hearth' })).toBeInTheDocument();
    expect(screen.getByLabelText('Charcoal Counts')).toHaveTextContent(/Bin:\s*80/i);
    expect(screen.getByLabelText('Charcoal Counts')).toHaveTextContent(/Bag:\s*15/i);
    expect(screen.getByLabelText('Task Card')).toHaveTextContent(/0\/60/);
    expect(screen.getByLabelText('Gust Forecast Banner')).toBeInTheDocument();
    expect(screen.getByLabelText('Wind Shield Heat Status')).toHaveTextContent(
      /Exposed.*-26°C\/s/i
    );
  });

  it('reveals the measured height difference and mastery title on the map after final expedition certification', () => {
    const ridge = createInitialRidgeProgress();
    ridge.finalReport = {
      checks: [],
      failedChecks: [],
      allPassed: true,
      score: 96,
      masteryTitle: 'Grand Alpine Hypsometrist',
      foothillSummary: {
        campName: 'Foothill Forge',
        meanTempC: 97.81,
        pressureKpa: 93.65,
        elevationM: 659,
      },
      ridgeSummary: {
        campName: 'High Ridge Hearth',
        meanTempC: 90.03,
        pressureKpa: 70.1,
        elevationM: 3002,
      },
      measuredHeightDifferenceM: 2343,
    };

    saveGameState({
      selectedCamp: 'high-ridge-hearth',
      highRidgeUnlocked: true,
      bestStars: { 'foothill-forge': 3, 'high-ridge-hearth': 3 },
      campProgress: createInitialCampProgress(),
      ridgeProgress: ridge,
    });

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start Survey' }));
    const banner = screen.getByLabelText('Map Measured Height Difference');
    expect(banner).toHaveTextContent(/2,343 m/i);
    expect(banner).toHaveTextContent(/Grand Alpine Hypsometrist/i);
  });

  it('opens Data & Achievements modal with labeled graphs, empty-state CSV message, and 30 achievements', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Start Survey' }));
    fireEvent.click(screen.getByRole('button', { name: 'Data & Achievements' }));

    expect(
      screen.getByRole('dialog', { name: 'Survey Data and Achievements' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Temperature Over Time Graph')).toHaveTextContent(
      /No temperature readings recorded yet/i
    );
    expect(screen.getByLabelText('Fuel Use Comparison')).toHaveTextContent(
      /Charcoal Used \(units\)/i
    );
    expect(screen.getByLabelText('Measured Elevations Table')).toHaveTextContent(
      /No measured elevation readings exist yet/i
    );

    // Export CSV when no readings exist shows a helpful message
    fireEvent.click(screen.getByRole('button', { name: 'Export CSV' }));
    expect(screen.getByRole('status')).toHaveTextContent(
      /No measured elevation readings exist yet/i
    );

    // Switch to Achievements tab -> shows 0/30
    fireEvent.click(screen.getByRole('button', { name: /Achievements \(0\/30\)/i }));
    expect(screen.getByText('Desk Visitor')).toBeInTheDocument();
    expect(screen.getByText('Expedition Certified')).toBeInTheDocument();
  });
});
