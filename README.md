# Number Garage

A number game for a six-year-old, about counting on and back across tens (59 → 60, 60 → 59, 99 → 100).
It has four games and a garage of cars to collect:

- **Line Up**: draw a line through three or more numbers that count on by one.
- **Drop and Pop**: the same idea, but the tiles fall and bombs appear.
- **Swap It**: swap two tiles next to each other to make a line.
- **Build a Car**: put number cards in order to build a jigsaw car.

It runs in the browser on a phone, an iPad or a laptop, and can be added to the home screen. It also works offline.
Nothing is sent anywhere: progress is kept on the device only (in `localStorage`).

## Running it on your computer

You need [Node.js](https://nodejs.org) 20 or newer.

```sh
npm install
npm run dev        # opens a local copy that reloads as you edit
npm test           # runs the number-logic tests (the Swap tests take a minute or two)
npm run build      # makes the finished site in dist/
npm run preview    # serves dist/ at http://localhost:4173/O-Number-Game/
```

To try it on a phone on the same Wi-Fi, run `npm run dev -- --host` and open the address it prints.

## Putting it online (GitHub Pages)

1. Create a repository called `O-Number-Game` on GitHub and push this folder to its `main` branch.
2. In the repository, go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Each push to `main` runs the tests, builds the site and publishes it to
   `https://<your-user-name>.github.io/O-Number-Game/`.

If you choose a different repository name, change `REPO` in `vite.config.ts` to match.

## Changing levels

All the level settings are in [`src/data/levels.ts`](src/data/levels.ts):

- `LEVELS`: for each of the 10 levels, the numbers used, the direction (up, down or both), the board size and the number of lines to finish, for phones and for bigger screens.
- `GIANT`: the 25 × 25 board that opens after level 10 of Line Up and Drop and Pop.
- `BUILD_CARS`: the cars in Build a Car and how many puzzle pieces each one has.
- `SCORE` and `GEMS`: points and gems.

Colours are in [`src/data/theme.ts`](src/data/theme.ts). Run `npm test` after any change: the tests check that every level still makes playable boards.

## Testing the ten-crossing animation

Add `?tc=59` to the address to watch 59 → 60, `?tc=60-59` for 60 → 59 or `?tc=99` for 99 → 100.

## For grown-ups in the game

Hold the small button in the bottom-left corner of the home screen for 3 seconds. That page shows how he is doing this week, the mistake to watch for and the trickiest numbers. It also has settings: open all levels, board size, and reset.

## How it is built

TypeScript and Vite, drawn with HTML, SVG and CSS. No game engine is used, so the game matches the approved Claude Design prototypes.
The number logic (boards, lines, cards, stats) is in `src/logic` and is tested in `tests/`. Screens are in `src/scenes`, and shared parts (sound, voice, saving, effects) are in `src/shared`.
Sounds are made in the browser with Web Audio, and the voice uses the device's built-in speech.
