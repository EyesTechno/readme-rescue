# contributed

The repositories where someone has commits, with how many and the stars of each one.

![Top contributed repositories](../../demo/contributed.svg)

## What it counts

| Number | What it is |
| --- | --- |
| Commits | Commits of the user in that repository that count as contributions: those in the default branch, not in forks. In the last 365 days, or in every year with `combine_all_yearly_contributions` |
| Star | People who have a star on the repository now |

Private repositories are not counted. Pull requests, issues and reviews are not counted either: a repository without commits of the user is not in the list.

Without `combine_all_yearly_contributions`, the repositories of the user are left out. With it, they are in. The original does the same.

GitHub gives up to 100 repositories for each question, so a year with more is asked for in up to 4 parts. If one of those parts still has more than 100, the rest are missing.

## Options

| Option | What it does |
| --- | --- |
| `combine_all_yearly_contributions` | `true` to count every year |
| `limit` | How many repositories, up to 50. Without it, 10 |
| `order_by` | `stars`, as usual, or `contributions` to put first those with more commits |
| `theme` | One of the names in [readme-stats.js](../../themes/readme-stats.js). Without it, the card follows the light or dark mode |
| `title_color`, `text_color`, `icon_color`, `border_color`, `bg_color` | Colours, without `#`. `bg_color` can be a gradient, like `35,4158d0,c850c0` |
| `hide_title`, `hide_border` | `true` or `false` |
| `custom_title` | Another title |
| `line_height`, `border_radius` | How it looks |

Not available: `hide`, `hide_contributor_rank` and `locale`. The original gives each repository a letter for its stars. This card shows the stars.
