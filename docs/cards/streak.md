# streak

Total contributions, the current streak and the longest one.

![Contribution streak](../../demo/streak.svg)

## What it counts

The contributions of GitHub's calendar, in every year of the account. If the profile shows private contributions, they are in the calendar and count.

The current streak is still alive if today has no contributions yet. Days end at midnight UTC, unless `timezone` says another place.

## Options

| Option | What it does |
| --- | --- |
| `theme` | One of the names in [streak.js](../../themes/streak.js). Without it, the card follows the light or dark mode |
| `background`, `border`, `stroke`, `ring`, `fire`, `currStreakNum`, `sideNums`, `currStreakLabel`, `sideLabels`, `dates` | Colours in hexadecimal, without `#`, or by their name in CSS, like `red`. `background` can be a gradient. `0000` hides that part |
| `mode` | `weekly` to count weeks, from Sunday to Saturday |
| `exclude_days` | Days that do not break the streak, like `Sat,Sun` |
| `date_format` | Like `M j[, Y]`. What is in brackets is left out in the current year |
| `timezone` | Like `Europe/Madrid` |
| `starting_year` | Do not count the years before |
| `hide_total_contributions`, `hide_current_streak`, `hide_longest_streak`, `hide_border` | `true` or `false` |
| `locale` | `es` for Spanish, `pt` for Portuguese. With another one the card is in English, and the page says so |
| `short_numbers`, `card_width`, `card_height`, `border_radius` | How it looks |

`card_height` is 195, and at least 170.
