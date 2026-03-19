# Rive Interactive Chart on tldraw — Progress

## How It Works (Simple Version)

This project puts animated Rive charts and widgets onto a digital whiteboard (tldraw). Everything is interactive, movable, and resizable — native board content, not embedded iframes.

### Water Bar Chart
1. **Drag the bars directly** — click and drag on any bar to change its value. The water level animates in real time.
2. **Click the percentage labels** — click any value label under a bar to type a new number directly.
3. **Edit the data table** — a table sits next to the chart with Label, Value, and draggable Progress columns. Double-click to edit. Changes sync bidirectionally with the chart.
4. **Paste external data** — a JSON data shape on the canvas accepts `{"values":[...],"labels":[...]}` and pushes parsed data to the chart.

### Sea Level Chart
- A single animated column (ship, seaweed, water fill) driven by a `level` input (0-100).
- Drag vertically to adjust, or edit the value in the companion data table with its own progress slider.
- Bidirectionally bound to its own data table via a `sea-level-feed` binding.

### Rive Widget (Generic)
- Drop any `.riv` file onto the canvas. Hover to reveal a settings gear button.
- Settings panel auto-discovers: available files (dynamically from `public/` folder), artboards, state machines, and all inputs.
- **Number inputs** → sliders, **Boolean inputs** → toggles, **Trigger inputs** → fire buttons.
- Rive hover/click interactivity works immediately (no selection required).

### Icon Picker
- Renders icons from `interactive_icon_set.riv` (42 animated icons).
- Click to toggle the icon animation. Double-click to open a grid picker and swap icons.

## Architecture

### Shape Types
| Shape | File | Purpose |
|---|---|---|
| `rive-chart` | `RiveChartShape.tsx` | 5-bar water chart with drag + click-to-edit |
| `data-table` | `DataTableShape.tsx` | Editable table with Label, Value, Progress columns |
| `json-data` | `JsonDataShape.tsx` | JSON textarea for external data injection |
| `sea-level-chart` | `SeaLevelChartShape.tsx` | Single Rive column chart (sea level) |
| `sea-level-table` | `SeaLevelTableShape.tsx` | Compact single-value data table with progress bar |
| `rive-widget` | `RiveWidgetShape.tsx` | Generic Rive file renderer with dynamic input controls |
| `rive-icon` | `RiveIconShape.tsx` | Icon picker for interactive_icon_set.riv |

### Bindings
| Binding | File | From → To |
|---|---|---|
| `data-feed` | `DataFeedBinding.tsx` | `data-table` ↔ `rive-chart` (bidirectional) |
| `json-data-feed` | `JsonDataBinding.tsx` | `json-data` → `rive-chart` (one-way) |
| `sea-level-feed` | `SeaLevelBinding.tsx` | `sea-level-table` ↔ `sea-level-chart` (bidirectional) |

### Infrastructure
- **`App.tsx`** — Registers all shape/binding utils, creates initial shapes on mount, toolbar buttons for adding widgets/icons.
- **`vite.config.ts`** — Vite plugin serving `GET /api/riv-files` (dynamic directory listing of `public/*.riv`).
- **Toolbar buttons** — "+ Rive Widget" and "+ Icon" in top-right corner.

## Rive Files in `public/`

The project includes 20+ `.riv` files. Key ones:
- `water_bar_demo_jamie.riv` — Water bar chart (5-bar, remixed from Rive community)
- `sea_level_bar_chart.riv` — Sea level column (artboard: `water-column-ship`, SM: `interactive`)
- `bee_baby.riv` — Interactive bee (mouse tracking + click)
- `bubble_button.riv` — Hover/click button animation
- `interactive_icon_set.riv` — 42 animated icons with Boolean toggle
- `15110-28480-chart-d6-challenge.riv` — Multi-input bar chart
- Plus: piano, pie chart, walk cycle, marshmallow game, timer, and more

New `.riv` files dropped into `tldraw-app/public/` appear automatically in the widget file picker.

## Key Decisions

| Decision | Choice | Reason |
|---|---|---|
| Rendering surface | tldraw custom shapes | Native board feel — select, move, resize, interact without iframe |
| Rive API | `@rive-app/canvas` (high-level) | Simpler than canvas-advanced; one instance per bar |
| Interaction model | Always interactive (no edit mode) | `canEdit: false`; pointer events go directly to Rive |
| Multi-bar approach | Separate Rive instances per bar | Own canvas + state machine input per bar |
| Data binding | tldraw BindingUtil | Bidirectional sync via shape prop changes |
| Progress bars | Pure React (not Rive) | Draggable horizontal bars matching water chart color theme |
| Dynamic file discovery | Vite middleware plugin | `GET /api/riv-files` scans public folder at runtime |
| Input discovery | Rive `contents` + `stateMachineInputs` API | Auto-generates sliders/toggles/buttons per input |

## Changes Log

### Session 1 — Initial build
- Explored Rive docs, Miro Lottie API, Miro embed options
- Built static HTML prototype with Bun server
- Pivoted to tldraw when iframe embed didn't feel native
- Implemented full tldraw custom shape with 5 interactive Rive bars

### Session 2 — Refinements
- Made bars interactive immediately on pointer enter
- Swapped to remixed Rive file (`water_bar_demo_jamie.riv`)
- Removed dark blue background, selection outline

### Session 3 — Canvas data sources
- Built DataTableShape, DataFeedBinding, ChartDataContext + ExternalDataPanel
- Bidirectional sync: table ↔ chart, external JSON → chart

### Session 4 — Editable value labels
- Click-to-edit percentage labels under each bar

### Session 5 — Progress bars in DataTable
- Added Rive progress bars (later replaced with pure-React draggable bars)
- Added "Progress" column to DataTable with horizontal fill bars matching water chart color

### Session 6 — Generic Rive Widget + Icon Picker
- Created `RiveWidgetShape` — generic shape rendering any `.riv` file
- Created `RiveIconShape` — icon picker for interactive_icon_set.riv (42 icons)
- Toolbar buttons for adding widgets and icons
- Dynamic file discovery via Vite middleware (`/api/riv-files`)
- Auto-discovery of artboards, state machines, and inputs
- Dynamic input controls: sliders (Number), toggles (Boolean), fire buttons (Trigger)
- Hover gear button for settings (no double-click required)

### Session 7 — Sea Level Chart + JSON on Canvas
- Imported `sea_level_bar_chart.riv` as permanent canvas shape
- Fixed artboard to `water-column-ship` with `interactive` state machine
- Created `SeaLevelChartShape` with drag-to-adjust and click-to-edit
- Created `SeaLevelTableShape` — compact single-value table with progress bar
- Created `SeaLevelBinding` — bidirectional value/label sync
- Moved External Data panel from floating overlay to canvas shape (`JsonDataShape`)
- Created `JsonDataBinding` — one-way push of parsed JSON to chart
- Removed `ChartDataContext.tsx` (all state now lives in shapes)
- Removed chart title/subtitle from water chart

### Session 8 — Rive file swap + sizing
- Replaced `4627-9367-sea-level-bar-chart.riv` with user-updated `sea_level_bar_chart.riv`
- Doubled default sea level chart size to 480×800 (from 240×400)
- Fixed extra `</div>` in App.tsx that caused white screen

### Session 9 — UI cleanup + interaction polish
- Replaced hover gear button with right-click to toggle settings panel on Rive Widgets
- Removed blue selection outline from all Rive shapes (indicator returns null)
- Hidden tldraw style panel (top-right) and menu panel (top-left, "Page 1")
- Hidden tldraw license watermark
- Removed "+ Icon" toolbar button (only "+ Rive Widget" remains)
- Hidden bounding box on Rive Widgets (selection bounds bg/fg hidden)
- Increased default Rive Widget size to 600×600 (3x original)
- Kept corner resize handles visible for scaling

## Running the App

```bash
cd tldraw-app
npx vite --port 4000
# Open http://localhost:4000/
```

## Adding New Rive Files

1. Drop a `.riv` file into `tldraw-app/public/`
2. Click "+ Rive Widget" on the canvas
3. Right-click the widget to open the settings panel
4. Select the new file from the dropdown
5. Artboards, state machines, and inputs are auto-discovered

## Editing Rive Files

The `.riv` format is export-only. To make design changes:
1. Open/remix the file at [rive.app](https://rive.app)
2. Edit the design
3. Download as `.riv`
4. Replace the file in `tldraw-app/public/`
5. Hard-refresh the browser
