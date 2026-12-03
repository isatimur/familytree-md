# Family JSON

One file is one JSON object. The JSON Schema is in [../schema.json](../schema.json). Any unknown top-level field is an error; an unknown field inside a person or a family is a warning and is ignored.

## Top level

| Field | Required | Type | What it holds |
| --- | --- | --- | --- |
| `title` | yes | text, 120 characters | The heading of the chart. |
| `people` | yes | list, 1 to 500 | The people. |
| `families` | no | list | The couples and their children. |
| `subtitle` | no | text, 160 | Replaces the default line under the title. |
| `footer` | no | text, 160 | One line at the foot of the sheet. |
| `lang` | no | language tag | Default `en`. `pt` and `ar` have their own fixed words. `ar`, `he`, `fa` and `ur` read right to left and mirror the chart. |
| `layout` | no | `descendant`, `pedigree`, `fan`, `group` | Default `descendant`. |
| `theme` | no | `heirloom`, `minimal`, `botanical`, `folk`, `branches` | Default `heirloom`. See [themes.md](themes.md). |
| `paper` | no | `a4`, `a3`, `a2`, `24x36` | Default `a3`. `24x36` is 24 by 36 inches. |
| `orientation` | no | `auto`, `portrait`, `landscape` | Default `auto`: the one that prints larger. |
| `root` | no | person id | Where the chart starts. Default: the person with the most descendants (descendant chart) or the most known ancestors (pedigree, fan). |
| `generations` | no | whole number | Descendant: 2 to 10, default 6. Pedigree and fan: 3 to 7, default 5. |
| `family` | no | family id | The family a group sheet shows. Default: the root's first family, or the largest. |
| `details` | no | `dates`, `places`, `none` | What a box shows under the name. Default `dates`. |
| `privacy` | no | `public`, `hide-living` | `hide-living` hides dates, places and notes of living people. |
| `$schema` | no | URL | Lets editors check the file. |

## People

| Field | Type | What it holds |
| --- | --- | --- |
| `id` | text, required, unique | Any short text without spaces, such as `p1` or `jo`. |
| `name` | text, 120 | The full name as shown. Or give `given` and `surname`. |
| `sex` | `M`, `F` or `U` | Default `U`. Sets the box shape in some themes and the order of partners. |
| `born`, `died` | text, 40 | Free text: `1931`, `12 May 1931`, `ABT 1890`, `BEF 1900`. |
| `bornPlace`, `diedPlace` | text, 120 | Places. |
| `living` | true or false | Overrides the guess below. |
| `note` | text, 300 | A short note. Shown on the group sheet. |

**Who is living?** `living` wins when set. Otherwise a person with a death date is not living, and a person with no death date who was born in the last 110 years is. Anyone else is not.

## Families

| Field | Type | What it holds |
| --- | --- | --- |
| `id` | text, required, unique | |
| `partners` | list of 1 or 2 person ids, required | One id means the other partner is not known. |
| `children` | list of person ids | Birth children. |
| `adopted` | list of person ids | Adopted children. They show with a dashed line and the word "adopted". |
| `married`, `marriedPlace` | text | The marriage. |
| `divorced` | date text or `true` | The marriage ended. |
| `note` | text, 300 | A note, shown on the group sheet. |

Several marriages are several families. Half-siblings are children of different families that share one partner. A child is a birth child in one family and may be adopted in another.

## GEDCOM

`render`, `validate` and `convert` read GEDCOM 5.5.1 (`.ged`, UTF-8 or UTF-16). The engine reads INDI (NAME, SEX, BIRT, DEAT, NOTE, FAMS, FAMC with PEDI, ADOP) and FAM (HUSB, WIFE, CHIL, MARR, DIV). It skips every other tag and says how many lines it could not read.
