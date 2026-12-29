import { CampProgressState, isTaskCompleted } from './campProgress';
import { RidgeProgressState, isRidgeTaskCompleted } from './ridgeProgress';

export type AchievementCategory = 'exploration' | 'precision' | 'efficiency';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
}

export const ACHIEVEMENTS: readonly AchievementDefinition[] = [
  // Exploration (10)
  { id: 'exp-first-step', title: 'Desk Visitor', description: 'Visit the Foothill Survey Desk.', category: 'exploration' },
  { id: 'exp-read-dispatch', title: 'Commission Accepted', description: 'Read the Chief Cartographer assignment.', category: 'exploration' },
  { id: 'exp-hearth-scout', title: 'Hearth Inspector', description: 'Inspect the Foothill stone hearth.', category: 'exploration' },
  { id: 'exp-fuel-finder', title: 'Fuel Scout', description: 'Locate the Charcoal Bin.', category: 'exploration' },
  { id: 'exp-bellows-visit', title: 'Bellows Apprentice', description: 'Inspect the leather bellows.', category: 'exploration' },
  { id: 'exp-gear-inspector', title: 'Clockwork Eye', description: 'Inspect the 4-slot gear frame.', category: 'exploration' },
  { id: 'exp-tank-inspector', title: 'Meltwater Check', description: 'Inspect the 3000 mL Water Tank.', category: 'exploration' },
  { id: 'exp-ridge-arrival', title: 'Ridge Ascent', description: 'Unlock High Ridge Hearth on the map.', category: 'exploration' },
  { id: 'exp-wind-watcher', title: 'Wind Reader', description: 'Read wind direction at the Ridge Wind Gauge.', category: 'exploration' },
  { id: 'exp-ridge-explorer', title: 'Alpine Surveyor', description: 'Visit the Ridge Thermometer and Survey Desk.', category: 'exploration' },

  // Precision (10)
  { id: 'prec-steady-10s', title: 'Steady Hand', description: 'Hold Foothill hearth heat in band for 10 seconds.', category: 'precision' },
  { id: 'prec-20rpm-cw', title: 'Exact 20 RPM', description: 'Power the Foothill pump at 20 RPM CW.', category: 'precision' },
  { id: 'prec-calibrated-foothill', title: 'Zero & Scale', description: 'Calibrate the Foothill probe within ±0.3°C.', category: 'precision' },
  { id: 'prec-three-foothill-boils', title: 'Triple Boil', description: 'Record three stable Foothill boiling readings.', category: 'precision' },
  { id: 'prec-isa-foothill', title: 'Foothill Altitude', description: 'Estimate Foothill elevation with the ISA formula.', category: 'precision' },
  { id: 'prec-16rpm-cw', title: 'Compound Precision', description: 'Power the Ridge 6-slot pump at 16 RPM CW.', category: 'precision' },
  { id: 'prec-cold-probe-warm', title: 'Drift Cleared', description: 'Warm the cold ridge probe until drift reaches 0.00°C.', category: 'precision' },
  { id: 'prec-calibrated-ridge', title: 'Alpine Calibration', description: 'Calibrate the Ridge probe within ±0.3°C.', category: 'precision' },
  { id: 'prec-three-ridge-boils', title: '90-Degree Trio', description: 'Record three stable Ridge boiling readings (~90°C).', category: 'precision' },
  { id: 'prec-boiling-explained', title: 'Hypsometry Scholar', description: 'Explain why water boils lower at higher elevation.', category: 'precision' },

  // Efficiency (10)
  { id: 'eff-charcoal-collector', title: 'Packed Fuel', description: 'Collect charcoal into your leather field bag.', category: 'efficiency' },
  { id: 'eff-hopper-loader', title: 'Hopper Ready', description: 'Load charcoal into the Foothill hearth hopper.', category: 'efficiency' },
  { id: 'eff-no-overheat-foothill', title: 'Cool Under Pressure', description: 'Pass the Foothill Practical Exam without overheating.', category: 'efficiency' },
  { id: 'eff-three-stars-foothill', title: 'Three-Star Surveyor', description: 'Earn 3 stars on the Foothill Practical Exam.', category: 'efficiency' },
  { id: 'eff-shield-master', title: 'Windbreaker', description: 'Position the movable Wind Shield into the gale.', category: 'efficiency' },
  { id: 'eff-gust-1-survivor', title: 'West Gale Rider', description: 'Maintain steady heat through Gust 1.', category: 'efficiency' },
  { id: 'eff-gust-2-survivor', title: 'East Gale Rider', description: 'Maintain steady heat through Gust 2.', category: 'efficiency' },
  { id: 'eff-fuel-conserver', title: 'Ration Master', description: 'Finish the two-gust challenge with charcoal remaining.', category: 'efficiency' },
  { id: 'eff-cold-oil', title: 'Smooth Bearings', description: 'Lubricate the cold-weather Ridge gear train (95% eff.).', category: 'efficiency' },
  { id: 'eff-grand-expedition', title: 'Expedition Certified', description: 'Certify the dual-camp Final Expedition survey report.', category: 'efficiency' },
] as const;

export interface AchievementEvaluation {
  unlockedIds: string[];
  newlyUnlocked: AchievementDefinition[];
}

export function evaluateAchievements(
  alreadyUnlocked: readonly string[],
  foothill: CampProgressState,
  ridge: RidgeProgressState,
  highRidgeUnlocked: boolean
): AchievementEvaluation {
  const existingSet = new Set(alreadyUnlocked);
  const earnedChecks: Record<string, boolean> = {
    // Exploration
    'exp-first-step': isTaskCompleted(foothill, 'visit-desk'),
    'exp-read-dispatch': isTaskCompleted(foothill, 'read-assignment'),
    'exp-hearth-scout': isTaskCompleted(foothill, 'inspect-hearth'),
    'exp-fuel-finder': isTaskCompleted(foothill, 'find-fuel-bin'),
    'exp-bellows-visit': isTaskCompleted(foothill, 'visit-bellows'),
    'exp-gear-inspector': isTaskCompleted(foothill, 'inspect-gear-frame'),
    'exp-tank-inspector': isTaskCompleted(foothill, 'inspect-water-tank'),
    'exp-ridge-arrival': highRidgeUnlocked,
    'exp-wind-watcher': isRidgeTaskCompleted(ridge, 'ridge-read-wind'),
    'exp-ridge-explorer':
      isRidgeTaskCompleted(ridge, 'ridge-visit-thermometer') &&
      isRidgeTaskCompleted(ridge, 'ridge-visit-desk'),

    // Precision
    'prec-steady-10s': isTaskCompleted(foothill, 'hold-band-10s'),
    'prec-20rpm-cw': isTaskCompleted(foothill, 'power-water-pump'),
    'prec-calibrated-foothill': isTaskCompleted(foothill, 'accept-calibration'),
    'prec-three-foothill-boils': isTaskCompleted(foothill, 'collect-reading-3'),
    'prec-isa-foothill': isTaskCompleted(foothill, 'estimate-isa-elevation'),
    'prec-16rpm-cw': isRidgeTaskCompleted(ridge, 'ridge-start-pump'),
    'prec-cold-probe-warm': isRidgeTaskCompleted(ridge, 'ridge-warm-probe'),
    'prec-calibrated-ridge': isRidgeTaskCompleted(ridge, 'ridge-accept-calibration'),
    'prec-three-ridge-boils': isRidgeTaskCompleted(ridge, 'ridge-record-sample-3'),
    'prec-boiling-explained': isRidgeTaskCompleted(ridge, 'ridge-explain-boiling-point'),

    // Efficiency
    'eff-charcoal-collector': isTaskCompleted(foothill, 'collect-charcoal'),
    'eff-hopper-loader': isTaskCompleted(foothill, 'load-hopper'),
    'eff-no-overheat-foothill':
      Boolean(foothill.examReport?.allPassed) && !foothill.overheated,
    'eff-three-stars-foothill': (foothill.examReport?.stars ?? 0) === 3,
    'eff-shield-master': isRidgeTaskCompleted(ridge, 'ridge-position-shield'),
    'eff-gust-1-survivor': isRidgeTaskCompleted(ridge, 'ridge-survive-gust-1'),
    'eff-gust-2-survivor': isRidgeTaskCompleted(ridge, 'ridge-survive-gust-2'),
    'eff-fuel-conserver': isRidgeTaskCompleted(ridge, 'ridge-conserve-fuel'),
    'eff-cold-oil': isRidgeTaskCompleted(ridge, 'ridge-lubricate-gears'),
    'eff-grand-expedition': Boolean(ridge.finalReport?.allPassed),
  };

  const newlyUnlocked: AchievementDefinition[] = [];
  const nextSet = new Set(existingSet);

  for (const def of ACHIEVEMENTS) {
    if (earnedChecks[def.id] && !existingSet.has(def.id)) {
      nextSet.add(def.id);
      newlyUnlocked.push(def);
    }
  }

  return {
    unlockedIds: Array.from(nextSet),
    newlyUnlocked,
  };
}
