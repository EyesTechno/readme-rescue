# wakatime

Time in each language, from [WakaTime](https://wakatime.com).

## What it counts

The time that the WakaTime plugin of an editor measured, in the range chosen in the WakaTime profile: the last 7 days, the last year or all the time. The title says which.

- It reads what anyone can see in that profile, without a key. The languages have to be public: on WakaTime, that is an option of the profile.
- Languages with less than a minute are left out. "Other" is what WakaTime could not recognise. `hide=other` takes it away.
- The percentages are of the languages in the card, not of all.

The picture is in your repository, but the numbers come from WakaTime. If it does not answer, the last picture stays.

## Options

| Option | What it does |
| --- | --- |
| `username` | The name on WakaTime. Without it, the same as on GitHub |
| `layout` | `compact` for one bar and two columns |
| `langs_count` | How many languages, up to 50. Without it, 10 |
| `hide` | Languages to leave out, separated by commas |
| `display_format` | `percent` to show the percentage and not the time |
| `theme` | One of the names in [readme-stats.js](../../themes/readme-stats.js). Without it, the card follows the light or dark mode |
| `title_color`, `text_color`, `border_color`, `bg_color` | Colours, without `#`. `bg_color` can be a gradient, like `35,4158d0,c850c0` |
| `hide_progress`, `hide_title`, `hide_border` | `true` or `false` |
| `custom_title` | Another title |
| `card_width`, `line_height`, `border_radius` | How it looks |

Not available: `locale` and `api_domain`.
