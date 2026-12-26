# activity-graph

The contributions of the last days, as a line.

![Contribution graph](../../demo/activity-graph.svg)

## What it counts

The contributions of each day in GitHub's calendar, in UTC. If the profile shows private contributions, they count. Today is left out while it has none.

## Options

| Option | What it does |
| --- | --- |
| `theme` | One of the names in [activity-graph.js](../../themes/activity-graph.js). Without it, the card follows the light or dark mode |
| `bg_color`, `border_color`, `color`, `title_color`, `line`, `point`, `area_color` | Colours, without `#` |
| `days` | How many, up to 90. By default 31 |
| `from`, `to` | Two dates like `2026-03-01`, to always show the same days |
| `area` | `true` to fill under the line |
| `grid` | `false` to leave out the lines behind |
| `hide_title`, `hide_border` | `true` or `false` |
| `custom_title`, `height`, `radius` | How it looks |

Where the picture is less than 600 pixels wide, like on a phone, the texts are bigger and there are fewer dates.
