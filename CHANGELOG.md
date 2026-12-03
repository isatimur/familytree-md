# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-03

First release.

### Added

- Agent skill `familytree-md` for Claude Code, Cursor, Codex and other agents. The skill collects family facts, writes a people file, validates it, shows theme previews and renders the chart.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `convert`, `pdf` and `themes`.
- Four layouts: descendant chart (top to bottom or left to right, whichever prints larger), pedigree chart (3 to 7 generations), fan chart with text on arcs, and family group sheet.
- Deterministic layout with no overlapping boxes, tested up to 150 people. Several marriages, half-siblings, unknown parents and partners, adopted children, and people who appear twice.
- Input as people JSON or GEDCOM 5.5.1. Unknown GEDCOM tags are skipped.
- A privacy option that hides dates, places and notes of living people.
- Print-ready HTML for A4, A3, A2 and 24 by 36 inches, one page each, plus a web version with pan, zoom and search in plain JavaScript.
- Five themes: `heirloom`, `minimal`, `botanical`, `folk` and `branches`.
- English, Portuguese and Arabic fixed words. Right-to-left charts are mirrored. All user text is escaped.
- Six fictional example families, including Portuguese, Arabic and remarriages, and a GEDCOM example.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/familytree-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/familytree-md/releases/tag/v0.1.0
