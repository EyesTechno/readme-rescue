# wakatime

Replaces the WakaTime card of [GitHub Readme Stats](https://github.com/anuraghazra/github-readme-stats) with [wakatime](../cards/wakatime.md).

## Addresses

`/api/wakatime?username=…` in any server whose name has `github-readme-stats` or `github-stats-extended`. If `api_domain` says another server than WakaTime, the address is left alone, because the numbers are there.

## Options

All those [the card has](../cards/wakatime.md#options). `cache_seconds`, `disable_animations`, `count_private`, `show_icons`, `icon_color`, `range` and `v` go without notice: they did not change the picture.

The original shows every language if there is no `langs_count`. The new card shows 10. The bars have the colour of each language, not the one of the title.
