# trophies

A trophy for each number of the account, with its rank and what is left for the next one.

![Trophies](../../demo/trophies.svg)

## What it counts

| Trophy | What it is |
| --- | --- |
| Stars | Stars of every public repository the account owns |
| Commits | Commits in the last 365 days, plus the private contributions if the profile shows them |
| Followers, Issues, Pull requests | The total of each |
| Repositories | Public repositories the account owns, forks included |
| Reviews | Pull request reviews in the last 365 days |
| Experience | Days since the account, or its oldest repository, was created |

The ranks go from C to SSS and need [the same as in github-profile-trophy](../../cards/trophies.js). The secret ones only appear if you have them: 10 languages, 10 years, 2010 or before, 2008 or before, joined in 2020, 3 public organizations and every rank S.

## Options

| Option | What it does |
| --- | --- |
| `theme` | One of the names in [trophies.js](../../themes/trophies.js). Without it, the card follows the light or dark mode |
| `column`, `row` | How many at most, by default 8 and 3. `column=-1` puts them all in a row |
| `margin-w`, `margin-h` | Space between them |
| `no-bg`, `no-frame` | `true` or `false` |
| `title` | Only these, like `Stars,Followers`. With a dash, all but these: `-Stars` |
| `rank` | Only these ranks, like `S,AAA`. With a dash, all but these: `-C` |

On a phone, 8 in a row are very small. `column=4` makes them twice as big there.
