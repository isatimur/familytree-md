# familytree-md

[![CI](https://github.com/isatimur/familytree-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/familytree-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/familytree-md)](https://github.com/isatimur/familytree-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-181614)](https://isatimur.github.io/familytree-md/)

Tell your agent about your family, get a family tree chart to print, frame or share.

![A fan chart of six generations in the folk theme: indigo ground, red, mustard and blue sectors, a stitched star border](site/shots/lindqvist-fan.jpg)

familytree-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/familytree-md/

## What it does

- Draws four charts: a descendant chart, a pedigree chart, a fan chart and a family group sheet.
- Reads people JSON or a GEDCOM 5.5.1 file.
- Handles several marriages, half-siblings, unknown parents and adopted children. Boxes never overlap.
- Hides dates and places of living people when you ask.
- Prints on one page of A4, A3, A2 or 24 by 36 inches. A web version lets you pan, zoom and search.
- Ships five themes, each with its own type and frame.
- Sets right-to-left charts for Arabic, Hebrew, Persian and Urdu, and escapes all user text.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/familytree-md
/plugin install familytree-md@familytree-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/familytree-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/familytree-md render family.json --out tree.html
```

## Ask your agent

> My grandparents José and Maria had three children. José married again after Maria died. Make a tree I can frame.

The skill will:

1. Ask for the facts it does not have yet, or read your GEDCOM file.
2. Write a small JSON file and validate it.
3. Show your family in three themes, so you can pick one.
4. Render the chart and open it for you to print.

The skill never invents dates or names.

## Themes

| | |
| --- | --- |
| ![Heirloom theme](site/shots/al-masri-pedigree.jpg) **heirloom**: engraved certificate | ![Minimal theme](site/shots/calloway-group.jpg) **minimal**: gallery print |
| ![Botanical theme](site/shots/oliveira-braga.jpg) **botanical**: herbarium page | ![Folk theme](site/shots/lindqvist-fan.jpg) **folk**: Scandinavian poster |
| ![Branches theme](site/shots/harrow-remarriages.jpg) **branches**: one colour per branch | |

More in [skills/familytree-md/references/themes.md](skills/familytree-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/familytree-md.mjs <command>`.

```text
familytree-md validate <family.json|family.ged>
familytree-md render   <family.json|family.ged> [--layout descendant|pedigree|fan|group]
                       [--theme heirloom|minimal|botanical|folk|branches]
                       [--paper a4|a3|a2|24x36] [--root <id>] [--generations <n>]
                       [--hide-living] [--web] [--out chart.html]
familytree-md preview  <family.json> [--themes a,b,c|all] [--out previews.html]
familytree-md convert  <family.ged> [--out family.json]
familytree-md pdf      <chart.html> [--out chart.pdf]    # only when Playwright is installed
familytree-md themes
```

The input format is in [skills/familytree-md/references/schema.md](skills/familytree-md/references/schema.md) and [schema/familytree-md.schema.json](schema/familytree-md.schema.json). The families in [examples/](examples/) are fictional.

## Develop

```bash
npm test             # engine, layout, GEDCOM, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper prints on one page, text inside its boxes (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
