# Ember Hypsometer — Player Guide (v1.0.0)

**Ember Hypsometer** is a 2D mountain-surveying game where you determine the elevation of two alpine camps (**Foothill Forge** and **High Ridge Hearth**) by boiling water, calibrating your hypsometer probe, and converting boiling temperature into atmospheric pressure and elevation.

## Controls
- **Walk**: `A` / `D` or `Left` / `Right` Arrow keys
- **Jump**: `Space`
- **Use Nearest Station**: `E` (action prompt appears beside the surveyor when in range)
- **Close Panel**: `Escape` or click **Close (Esc)**
- **Pause**: Automatically pauses when the window loses focus; click **Resume** to continue

## Camp 1: Foothill Forge (50 Tasks)
1. **Survey Desk & Fuel (Tasks 1–5)**: Visit the Survey Desk, read the assignment, inspect the Hearth, locate the Charcoal Bin (`100` units), and collect charcoal into your leather field bag (`20` starting units).
2. **Hearth & Bellows (Tasks 6–13)**: Load the `40`-unit hopper, light the Hearth, pump the Bellows, and tune airflow (`Low` / `Medium` / `High`) to hold the dial needle inside the `240–320°C` target band for `10` seconds.
   - *Recovery*: If overheating (`≥ 360°C`), use **Vent Heat** or **Low** airflow. If out of fuel, refill your bag at the Charcoal Bin, reload the hopper, and relight.
3. **4-Slot Gear Bench (Tasks 14–21)**: Fit a `12T` driver → `24T` middle → empty optional slot → `36T` output gear and connect the pump wire to achieve **`20 RPM CW`**.
4. **Water Tank & Three Boiling Tubes (Tasks 22–27)**: Open fill valves to pump from the `3000 mL` tank into the three vented tubes and wait for boiling to stabilize near **`97.8°C`** (`93.65 kPa`) before recording readings.
5. **Thermometer Calibration (Tasks 28–35)**: Test the delayed probe in the **Ice Bath (`0.0°C`)** and **Hot Reference (`100.0°C`)**, adjusting **Zero** and **Scale** until both corrected readings are within **`±0.3°C`**.
6. **Survey Notebook & Practical Exam (Tasks 36–50)**: Collect three stable readings, calculate their mean, convert to pressure via the Antoine equation, estimate elevation (~`659 m`) via the ISA standard atmosphere formula, and pass all six Practical Exam checks to unlock **High Ridge Hearth**.

## Camp 2: High Ridge Hearth (60 Tasks)
1. **Wind & Movable Shield (Tasks 1–10)**: Explore the snowy 10-station ridge workshop, read wind direction at the **Wind Gauge**, and position the **Movable Wind Shield** into the wind to drop cooling from `-26°C/s` (exposed) to `-8°C/s` (shielded).
2. **Two-Gust Challenge (Tasks 11–20)**: Review the approaching gust forecast (`Gust 1: West`, `Gust 2: East`), save the pre-challenge checkpoint, ration limited charcoal, and hold steady heat through both gusts. Use **Retry Checkpoint** to recover if the hopper runs empty.
3. **6-Slot Compound Gear Bench (Tasks 21–30)**: Link Stage 1 (`24T → 36T`) to Stage 2 (`24T → 60T`) on the shared shaft (`60 RPM → 16 RPM CW`), apply cold-weather oil, inspect **speed**, **torque**, and **lubrication**, and start the Ridge Pump.
4. **Cold Probe & High-Altitude Boiling (Tasks 31–45)**: Warm the cold drifting probe until the stability indicator shows `0.00°C` drift, calibrate within `±0.3°C`, boil three water samples near **`90.0°C`** (`70.1 kPa`, ~`3,001 m`), compare both camps side by side, and explain why lower atmospheric pressure lowers the boiling point.
5. **Final Expedition (Tasks 46–60)**: Certify all expedition checks with minimal hints to generate the dual-camp **Final Survey Report**, reveal the measured height difference (~`+2,342 m`) on the Survey Map, and earn your **Mastery Title**.

## Data, CSV Export, Settings & Saving
- Progress, supplies, equipment, notebook entries, stars, unlocks, and **30 achievements** save automatically to your browser after each milestone (**Continue** appears on the title screen).
- Open **Data & Achievements** from the map or camp to view the temperature graph, fuel comparison, elevation table, CSV export, and achievement gallery.
- Open **Settings** to adjust **Volume**, **Mute**, **Reduced Motion**, and **Temperature Units (`°C`/`°F`)**.
