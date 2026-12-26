# stats

Stars, commits, pull requests, issues and repositories contributed to, with the rank of github-readme-stats.

![Stats](../../demo/stats.svg)

## What it counts

| Number | What it is |
| --- | --- |
| Total stars | Stars of every public repository the account owns, forks included |
| Commits, last year | Commits that count as contributions in the last 365 days: those in the default branch, not in forks |
| Total commits | The same, added up year by year. Only with `include_all_commits` |
| Pull requests, Issues | Every one opened, in any state, in public repositories |
| Contributed to, last year | Repositories of other people with a commit, an issue or a pull request in the last year |

Private repositories are not counted.

The total of commits can be lower than in the original card. That one used GitHub's search, which also counts the copies of a commit in other repositories.

The rank uses the [formula of github-readme-stats](../../src/rank.js), so it does not change. It says how the numbers compare with some fixed values, not with real people.

## Options

| Option | What it does |
| --- | --- |
| `theme` | One of the names in [readme-stats.js](../../themes/readme-stats.js). Without it, the card follows the light or dark mode |
| `title_color`, `text_color`, `icon_color`, `border_color`, `ring_color`, `bg_color` | Colours, without `#`. `bg_color` can be a gradient, like `35,4158d0,c850c0` |
| `hide` | Numbers to leave out: `stars`, `commits`, `prs`, `issues`, `contribs` |
| `show` | Numbers to add: `reviews`, `prs_merged`, `prs_merged_percentage`, `discussions_started`, `discussions_answered` |
| `include_all_commits`, `commits_year` | Count the commits of every year, or of one |
| `exclude_repo` | Repositories whose stars are not counted, separated by commas |
| `show_icons`, `hide_rank`, `hide_title`, `hide_border` | `true` or `false` |
| `rank_icon` | `percentile` to show "Top 25.0%" in the ring and not the letter. It comes from the same formula: it is not a real position among people |
| `custom_title` | Another title |
| `number_format` | `long` for 12,345 and not 12.3k |
| `number_precision` | `0`, `1` or `2` digits after the point in the short numbers: 12k, 12.3k or 12.34k. Those under 1,000 stay whole |
| `locale` | `es` for Spanish, `pt` for Portuguese. With another one the card is in English, and the page says so |
| `text_bold`, `line_height`, `card_width`, `border_radius` | How it looks |

Not available: `rank_icon=github`, which put GitHub's logo in the ring: the letter stays.
