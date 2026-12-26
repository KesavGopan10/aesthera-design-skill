# What was tested, and what was not

## Versions 1.1.0 and 1.1.1, 26 December 2026

The first person who tried a redesign found it plainer than their old page, and the ideas they got on a second try average. This version was made to fix that.

| Check | Result |
|---|---|
| Automatic tests | All pass |
| All 23 example movements, filmed | Each one moves, and none travels for people who switch motion off (four were filmed that way) |
| One redesign request for an invented app, done by a separate agent | Three clearly different, moving mock-ups. It stopped for a choice and changed none of the project's files |
| The chosen mock-up built into that app by the same agent, then checked separately | 30 of 30 checks passed: data saved by the old version, all the main actions, seven screen widths, damaged data. It looks like the mock-up |

That is **one trial on one small app**, and the author of the skill also wrote the request and the checks. The mock-ups took about 24 minutes and 280,000 tokens, the build 33 minutes and 175,000. The build also showed five weak spots in the skill, which version 1.1.1 fixes; no second app has been built since. The figures below come from version 1.0.0 and were not measured again.

## Version 1.0.0

Tested on 25 December 2026, on one Windows 11 computer with Node 22 and Chrome.

| Check | Result |
|---|---|
| Automatic tests (`npm test`) | All pass |
| Ten design requests, each done by a separate agent with the skill | 62 of 63 pass conditions met |
| Three of them repeated without the skill | 19 of 21 met, against 21 of 21 with it |
| Blind comparison of those three pairs by two AI judges | The page made with the skill preferred in 5 of 6 verdicts |
| Choosing the skill from its description, 20 requests | 20 of 20 as intended, in a simulation |
| Installer for all four agents, in temporary folders | Works, including removal |
| Inside Claude Code | Installed and listed. No full job run that way yet |
| Inside Codex, Cursor and Antigravity | **Not tested.** The folder layouts follow their documentation |

Read these numbers with care. The author of the skill also wrote the requests and the pass conditions, and each case ran once, so luck plays a part.

## With and without the skill

| Average of three cases | With | Without |
|---|---|---|
| Tokens | 228,000 | 145,000 |
| Time | 24 min | 7 min |
| Originality, out of 10 | 8.7 | 6.8 |
| Hierarchy, out of 10 | 7.5 | 8.5 |

The skill makes pages more particular to their subject, for about 1.6 times the tokens. **The agent without it is already good**, and the judges found its pages clearer at first glance. The skill has since gained a rule for that. One case was repeated with the new rule, and two new AI judges slightly preferred the result. That shows that the rule can work, not that it always does.

The clearest gains are in redesigns, in removing claims that nobody can vouch for, and in the checks.

## Known failure

When the keyboard reaches the selected bean in the [shop example](../examples/README.md), a large picture hides the ring that shows where you are. The check that finds this was added afterwards.

## Safety

- The helper has no packages to install, so there are none that can go out of date.
- Pages you look at open in a clean browser profile. They cannot save files to your computer, or read hidden files such as `.env` and `.git` from the folder being shown.
- Files built to make the scanner hang are read in under a second.
- Text from a page cannot send commands to your terminal.

These points have automatic tests, except the block on saving files, which was tried by hand. If you run the helper as root on Linux, the browser has to work without its own protection, so open only pages you trust there.

## Not tested

- macOS and Linux
- Real phones, Safari, Firefox and screen readers
- Real people using the finished sites
- Models other than the one that ran the cases (Claude Opus 5.6)
