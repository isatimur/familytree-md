---
name: familytree-md
description: Turn what the user tells you about their family, or a GEDCOM file, into a family tree chart to print, frame or share. Draws a descendant chart, a pedigree chart, a fan chart or a family group sheet on A4, A3, A2 or 24 by 36 inch paper, in five themes, as one HTML file with an optional pan and zoom web version. Use when the user wants a family tree, an ancestor chart, a genealogy poster, a pedigree, a fan chart or a family group sheet, or has a .ged file.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/familytree-md/
  repository: https://github.com/isatimur/familytree-md
---

# familytree-md

Turn the user's family facts into one chart. The output is one HTML file. The user opens it and prints it, saves it as PDF, or shares the web version.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/familytree-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/familytree-md.mjs" help`. Keep the quotes. In a clone of the repository, `node cli/familytree-md.mjs` runs the same engine, and `npx github:isatimur/familytree-md <command>` runs it without a clone.

Below, `ENGINE` stands for the full path to `scripts/familytree-md.mjs`.

## Rules

- **Never invent facts.** Use only the names, dates and places the user gives. Leave a date out rather than guess it. Ask for what is missing.
- **Keep the user's files.** Do not overwrite or delete their GEDCOM or JSON.
- **People are private.** Ask whether the chart will be shared. If it will, add `"privacy": "hide-living"` or pass `--hide-living`. This hides dates, places and notes of living people.
- Write the chart in the user's language. Set `lang` so the fixed words match (English, Portuguese and Arabic have their own) and Arabic, Hebrew, Persian and Urdu read right to left.
- Spell names the way the user does. Do not translate or "correct" them.

## Workflow

### 1. Collect the facts

If the user has a GEDCOM file, skip to step 2 and use it as it is. Otherwise ask, in one message, for what you do not have yet:

- Who is the chart about, and which people are in it? Names, sex, birth and death years, birthplaces.
- Who are the couples? Marriage years and places. Any earlier or later marriages, divorces, adoptions or half-siblings?
- What kind of chart? Offer the four layouts below. Ask about paper only if the user cares (default A3).

If the user says "no questions", take the defaults: the descendant chart, the `heirloom` theme, A3, no privacy filter. Say which defaults you took.

| Layout | Shows | Best for |
| --- | --- | --- |
| `descendant` | A person or couple at the top, then all their descendants. | A grandparents' tree for a family reunion. |
| `pedigree` | The root and their ancestors, 3 to 7 generations (default 5). | Your own roots. |
| `fan` | The same ancestors in rings round the root. | A poster to frame. |
| `group` | One family: both partners, the marriage, a table of children. | A record for the archive. |

### 2. Write the JSON (or convert the GEDCOM)

Write `family.json` next to the user's notes. Every field is in [references/schema.md](references/schema.md). The shape in short:

```json
{
  "title": "The Oliveira family",
  "lang": "pt",
  "layout": "descendant",
  "root": "jo",
  "people": [
    { "id": "jo", "name": "Joaquim Oliveira", "sex": "M", "born": "1912", "died": "1988", "bornPlace": "Braga" },
    { "id": "am", "name": "Amélia Ferreira", "sex": "F", "born": "1915", "died": "1951" },
    { "id": "ma", "name": "Manuel Oliveira", "sex": "M", "born": "1937" }
  ],
  "families": [
    { "id": "f1", "partners": ["jo", "am"], "married": "1936", "children": ["ma"] }
  ]
}
```

Rules for the data:

- Every person has a unique `id`. Families join people: `partners` holds one or two ids, `children` the birth children, `adopted` the adopted ones.
- Several marriages are several families. Half-siblings are children of different families that share a partner.
- A partner nobody knows: list only the one partner. A parent nobody knows: leave them out.
- Dates are free text: `1931`, `12 May 1931`, `ABT 1890`.

For a GEDCOM file, read it as it is (`render` and `validate` accept `.ged`), or convert it to JSON first if you need to edit it:

```bash
node "ENGINE" convert family.ged --out family.json
```

### 3. Validate

```bash
node "ENGINE" validate family.json
```

Fix every error and run it again. Read the warnings with the user: they name people without a name and links that look wrong.

### 4. Show the themes

Skip this step when the user named a theme. Otherwise render three themes side by side and ask the user to pick one. All five are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview family.json --layout fan --out family-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows. Use `--themes all` to see all five.

### 5. Render and open

```bash
node "ENGINE" render family.json --layout descendant --theme botanical --paper a2 --out family.html
```

Useful options: `--root <id>`, `--generations <n>`, `--family <id>` (group sheet), `--details places`, `--hide-living`, `--orientation portrait`. Add `--web` to write the pan and zoom version (drag to move, wheel to zoom, type a name to find a person).

Open `family.html`. To print: margins "None", "Background graphics" on, scale 100%, the paper size the command reported. `node "ENGINE" pdf family.html --out family.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser instead.

## Report back

Tell the user the output path, the layout, theme and paper, how many people are on the chart, and any warnings. Keep it short.

## Troubleshooting

- **"the smallest text prints at N pt".** The chart is crowded for this paper. Use a larger paper (`--paper a2`), fewer `--generations`, or start from another person with `--root`.
- **"N people are not on this chart".** The chart shows one person's line. Use `--root` to start elsewhere, or render another layout.
- **A person shows twice, one box dashed.** They appear in two places (for example, cousins who married). The dashed box is a pointer to the full one.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.
