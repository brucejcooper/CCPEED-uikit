# icons/

The kit's icon set: [Lucide](https://lucide.dev) (ISC; some glyphs derived
from Feather, MIT; both in `LICENSE`), vendored from `lucide-static` 1.92.0.
One file per icon, 24px grid, strokes in `currentColor`. `scripts/sprite.sh`
(run by `scripts/build.sh`) assembles them into `dist/icons.svg`.

To add an icon: copy `icons/<name>.svg` from `lucide-static` (keep only the
shapes, as the others), run the build, commit both. Don't draw icons by hand
and don't paste SVG into pages.
