# icons/

The kit's icon set is all of [Lucide](https://lucide.dev) (about 2,500 icons,
ISC; the glyphs derived from Feather are MIT; both texts are in `LICENSE`),
as `lucide.svg`: the `sprite.svg` of `lucide-static` 1.92.0, unchanged.
`scripts/sprite.sh` (run by `scripts/build.sh`) turns it into `dist/icons.svg`
(the stroke attributes added to each symbol, the licences put in front).

To use an icon, find its name at https://lucide.dev/icons and use it:
`<svg class="icon" aria-hidden="true"><use href="/ui/0.7.3/icons.svg#rocket"/></svg>`.
There is nothing to add. `go test` fails if a page names one that is not there.

To update Lucide: copy `sprite.svg` and `LICENSE` from the new `lucide-static`
over `lucide.svg` and `LICENSE`, change the version in `scripts/sprite.sh`,
`NOTICE` and here, and run the build. Don't draw icons by hand and don't paste
SVG into pages.
