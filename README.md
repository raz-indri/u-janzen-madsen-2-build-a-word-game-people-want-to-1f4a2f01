# u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/raz-indri/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/raz-indri/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

## THREADWORDS — Weave words. Knot combos.

A small, complete, original word game: trace words on a 6×6 letter board
in 120 seconds and reach 150 points. The twist: every word you play leaves
a **coloured thread** on the board, and crossing an old thread ties a
**knot** — each knot doubles that word's points. One **golden letter** per
round doubles any word holding it. Stack knots and golden letters for huge
scores.

**How to play:** drag across touching letters (diagonals count) or click
them one by one, then Enter / SUBMIT. Words are 3–8 letters. Esc clears,
Backspace undoes a letter, M mutes, R restarts, ? reopens the how-to panel.

## Run it

```sh
# serve game/ with any static server, then open index.html
python3 -m http.server --directory game 8080
```

No install, no network: every script, style and sound is a file under
`game/` (sounds are synthesized with WebAudio). Source is split one job per
file under `game/src/` (`config`, `words`, `grid`, `input`, `render`,
`sound`, `shots`, `main`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
