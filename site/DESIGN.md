# envyak site design note: alpine expedition

The page is an expedition. Your configuration is the cargo, every environment
variable is a checkpoint on the trail, and the yak gets everything to the summit.
Light mode is a bright day on the glacier. Dark mode is a starry night at the mountain camp.

## Type

- Display: **Big Shoulders Display** (800 and 900), set in caps with open tracking,
  like the condensed lettering on trail signs and old park posters.
- Text: **Figtree** (400 to 700). It is warm and round, and easy to read at small sizes.
- Mono: **DM Mono** for code, coordinates, altitudes and trail markers.
- Japanese falls back to the system gothic and drops the caps and tracking.

## Palette

| Role | Day (light) | Camp (dark) |
| --- | --- | --- |
| Ground and paper | snow paper `#f4efe4` | night `#0a1220` |
| Ink | granite `#1d2629` | frost `#eef2f6` |
| Signal | ochre `#c8742b`, rust `#b23a24` | campfire `#ffab4c`, ember `#ff7a4d` |
| Cold accent | glacier `#2f7fa3` | ice `#8fd3ee` |
| Life | pine `#2f5d4a` | lichen `#7fc8a0` |
| Ridges, far to near | `#b9d3e3` `#8fb2c6` `#5f8a83` `#3d5f4f` | `#23345a` `#1b2a4a` `#142039` `#0d172b` |

Every color is a `color-mix` driven by Monsoon's `--mode`. The theme switch, the
system setting and forced dark browsers all resolve to the same values.

## Grid and texture

- Content sits on a 12 column grid inside 78rem.
- Sections are not boxed cards. They are camps on the way up, separated by ridge
  silhouettes, with a contour map texture on the bands.
- Code windows are map cases: a paper or slate sheet with a header strip that shows
  the file name and its line count, with no fake window buttons.

## Hero concept

A full bleed mountain range in four parallax layers: far glaciers, a snowy middle
range, a pine ridge and the trail in front. The yak walks the front ridge with its
labeled crates.
- **Day:** sun, drifting clouds and a blue sky.
- **Night:** the same scene turns into a starry camp with a moon and a campfire glow.

The headline is set like a trail sign. The install command is an expedition permit
with a perforated stub you tear off (copy). Stats stand on the ridge as trail
marker posts.

## Motion

- The ridges move at different speeds on scroll and follow the pointer slightly.
- Clouds drift by day. Stars twinkle and the campfire flickers at night.
- Benchmark peaks rise when they enter the view.
- Checkpoint flags wave.
- Everything stops under prefers-reduced-motion.

## Signature interactions

1. **Live trail map.** In the playground, the route has one checkpoint per variable.
   As you edit the .env, each checkpoint turns green, amber (missing) or red
   (invalid), and the summit flag goes up only when the whole route is clear.
   Selecting a checkpoint shows its log entry.
2. **Altimeter rail.** On wide screens, a fixed altitude gauge on the left marks each
   section as a camp. A small yak climbs it as you scroll, and every camp is a link.
3. **Badges earned.** Features are embroidered expedition patches with stitched
   borders. They tilt and catch the light on hover.

Benchmarks are drawn as an elevation profile, where taller peaks are faster.
Bundle size is pack weight. The comparison table is a gear checklist.
