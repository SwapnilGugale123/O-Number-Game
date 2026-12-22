# Number Garage: technical requirements

Document 2 of 2. Use this one in Claude Code, after the designs from `1_DESIGN_REQUIREMENTS.md` are approved and exported to `design/`.

- **Looks** (colours, art, layout, movement): the designs decide.
- **Behaviour** (rules, levels, saving): this document decides.
- If the two conflict, or a design is missing, ask before building.

Working title. Four number board games for one child in upper kindergarten (UKG), played on a phone, an iPad and a laptop from a GitHub Pages link.

## 1. Goal

The child can recite numbers but does not yet understand their order. The games must fix three specific problems:

| # | Problem today | What he should be able to do |
|---|---|---|
| P1 | After 59 he writes 50. He knows the ones go back to 0 but forgets that the tens go up. | Cross any ten correctly, forwards and backwards |
| P2 | To find what follows 59 he recounts from 51. | Continue from any number without recounting |
| P3 | He mixes up higher and lower, before and after. | Tell which number is bigger and count down as well as up |

Range: 11 to 100. He already knows 1, 2, 3, so there are no beginner levels.

**The game has to be worth playing.** Earlier games were dropped after one or two plays because they looked like a quiz. If a screen looks like a question with answer buttons, it is wrong.

### Not in this version

- Car racing game (planned later; it will use the cars earned here)
- Coins, shop, accounts, ads, analytics, any server
- Countdown timers

## 2. Rules for every game

1. **One thing at a time.** While he is thinking, nothing moves except a hint. Animation plays only after his move.
2. **Wrong is gentle.** Soft honk, small wobble, tiles return. No lost points, lives or "Game over".
3. **No reading needed.** Show every instruction with a picture and speak it. A speaker button repeats it.
4. **He makes the moves.** The game never solves a board for him. Only the first level of each game shows a demo hand, and it disappears at first touch.
5. **He is never stuck.** A valid move always exists. If none is left, the board refreshes with a short animation.
6. **Up means bigger.** Wherever numbers are stacked or stepped, the bigger one is higher.
7. **Numbers are spoken** when a run is correct: "fifty-eight, fifty-nine, sixty".

### The ten-crossing animation (most important feature)

This shows why 59 becomes 60. Build it once and use it in all four games.

1. Show 59 large, with the tens digit and ones digit as separate parts.
2. Below it, show 5 bundles of ten sticks and 9 loose sticks.
3. One more stick flies in. The ten loose sticks snap together into a sixth bundle.
4. At that same moment the tens digit pops from 5 to 6 and the ones digit rolls from 9 to 0.
5. Voice: "Fifty-nine, and one more. Sixty!"

- Length: about 3 seconds. A tap closes it.
- Backwards (60 to 59): one bundle opens into ten sticks and one leaves.
- 99 to 100: the tenth bundle forms and the number becomes 100.
- Play it at the first correct crossing in each level. Later crossings in that level show only the tens digit popping.
- **Always play it when he makes the 59-to-50 mistake** (any x9 followed by the x0 of the same ten).

### Tile colour

Tiles are coloured by their ten: all 50s one colour, all 60s another. Crossing a ten is then visible as a colour change. From level 8 all tiles use one colour, so he has to read the digits.

## 3. Levels (shared by games 1, 2 and 3)

"Decoy" is the x0 of the same ten, for example 50 on a board about 57 to 62. It is there to catch the 59-to-50 mistake.

| Level | Numbers on the board | Direction | Decoy | Hint after | Phone: board, runs needed | iPad and laptop: board, runs needed |
|---|---|---|---|---|---|---|
| 1 | 51 to 57 | Up | No | 5 s | 6 by 6, 3 | 10 by 10, 4 |
| 2 | 56 to 62 | Up | 50 | 5 s | 6 by 6, 4 | 10 by 10, 5 |
| 3 | Around 30 or 40 | Up | Yes | 7 s | 6 by 6, 5 | 10 by 10, 6 |
| 4 | Around any ten, 20 to 90 | Up | Yes | 10 s | 6 by 6, 5 | 12 by 12, 7 |
| 5 | 51 to 57 | Down | No | 7 s | 7 by 7, 5 | 12 by 12, 7 |
| 6 | Around any ten, 20 to 90 | Down | Yes | 10 s | 7 by 7, 6 | 12 by 12, 8 |
| 7 | 94 to 100 | Up | 90 | 15 s | 7 by 7, 6 | 14 by 14, 8 |
| 8 | Around any ten | Up | Yes | None | 8 by 8, 7 | 14 by 14, 9 |
| 9 | Around any ten | Down | Yes | None | 8 by 8, 7 | 16 by 16, 10 |
| 10 | Around any ten | Up and down both count | Yes | None | 8 by 8, 8 | 16 by 16, 10 |

### Board size rules

- Tiles must be at least 40 px for touch and 32 px for a mouse. If a board from the table would break this, use the largest size that fits, with the phone's runs needed at 8 by 8 or smaller.
- Choose the phone or iPad column by the space available for the board, not by device name.
- If the screen is turned or resized during a level, keep the board and rescale it. If tiles would become too small, show a "turn back" picture.
- The grown-ups page can set a fixed size: automatic (default), smaller or larger. "Larger" still obeys the minimum tile size.
- **Giant board, 25 by 25**, opens after level 10 in Games 1 and 2. The screen shows one part at a time, at normal tile size. When he finds 3 runs in a part, the view glides to the next. A small map shows the parts done. Runs count only if they fit inside the visible part. The board is finished when every part is done. Save after each part, so he can stop and return.
- Draw only the visible part of the giant board.

### Other level rules

- "Around a ten" means 4 numbers below it to 2 above. Around 30 is 26 to 32.
- Pick the ten at random each time, so a replay is a new board.
- At least half of the available runs must cross the ten on levels 2 to 4 and 6 to 10.
- A hint is a soft glow on one valid run.
- Finishing a level opens the next one. All four games are open from the start.
- **Stars:** 1 for reaching the target, 2 for one extra run, 3 for two extra runs.
- When the target is met, a large finish flag appears. He can tap it or keep going. At two extra runs the level ends by itself.
- Keep all level values in one data file, so they can be changed without touching game code.

## 4. The four games

Board sizes for games 1 to 3 are in section 3. A run is 3 or more numbers that go up by one, or down by one on "Down" levels.

### Game 1: Line Up (still board, draw lines)

- He drags a finger in a straight line across 3 or more tiles: horizontal, vertical or diagonal, in either screen direction.
- The order he traces matters. On "Up" levels he starts at the smallest; on "Down" levels at the largest.
- The line snaps to the 8 straight directions, so a shaky finger still works.
- As he drags, the numbers he has picked appear in large steps above the board, climbing or going down.
- Correct: tiles burst and leave empty spaces. Nothing falls. A counter shows how many lines are left.
- Lines cannot pass through empty spaces.
- Each board starts with plenty of possible runs: about 10 on 6 by 6, and at least 20 on 10 by 10 and larger. At least (target + 2) of them must not share tiles, so 3 stars are always possible.
- Leftover tiles at the end are fine.

### Game 2: Drop and Pop (draw lines, tiles fall)

- Same drawing as game 1. After a run bursts, tiles above fall and new ones drop in from the top.
- **Bomb:** a run of 4 or more leaves a bomb tile. Tapping it clears the 3 by 3 area around it. This gives points but does not count as a run.
- After every refill at least 2 runs must exist.

### Game 3: Swap It (match by swapping)

- He swipes a tile to swap it with the one next to it (left, right, up or down).
- If the swap makes a run of 3 or more in a row or column, it bursts, tiles fall and new ones drop in.
- Rows are read left to right. In columns the bigger number is on top.
- A swap that makes no run slides back with the soft honk.
- Bombs work as in game 2.
- Runs that form by themselves as tiles fall burst and give points, but do not count towards the target. He has to make those himself.
- The starting board has no ready-made runs and at least 3 possible swaps. After each refill at least 2 must exist.

### Game 4: Build a Car (order cards, win puzzle pieces)

- Top: an empty jigsaw board. Cars 1 and 2 have 16 pieces (4 by 4), cars 3 and 4 have 20 (5 across, 4 down), cars 5 and 6 have 30 (6 across, 5 down). Bottom: three jumbled number cards and three empty slots.
- The slots are steps going up on "Up" questions and down on "Down" questions.
- He drags each card into a slot. Tapping a card also sends it to the next free slot; tapping a placed card sends it back.
- The order is checked only when all three slots are full.
- **Correct:** the cards slide together into one wide card, it flips to show a jigsaw piece, and the piece flies to its place on the board.
- **Wrong:** only the misplaced cards return. After two wrong tries, the next correct card glows.
- One correct answer wins one piece. When all pieces are in, the picture is complete. The car starts up, drives off and parks in his garage.
- Each card shows its number with small bundles and loose sticks under it on cars 1 to 3. From car 4, number only.
- Pieces arrive in mixed order, so the car stays a surprise.
- Progress inside a car is saved after every piece.

| Car | Questions |
|---|---|
| 1 | First 5 inside one ten, the rest crossing a ten, up |
| 2 | Crossing any ten, up; a fourth decoy card on half of them |
| 3 | Counting down, half crossing a ten |
| 4 | Numbers that are not neighbours, such as 47, 62, 58: smallest to biggest |
| 5 | Not neighbours, biggest to smallest, including flipped pairs such as 36 and 63 |
| 6 | Mix of everything |

On decoy questions the voice asks: "Which three go one after another?" The extra card stays unused.

## 5. Screens

1. **Home:** illustrated road scene with his chosen car, four large picture buttons for the games, and a way to the garage.
2. **Level map:** a road with 10 stops showing stars and locks. Games 1 to 3 only.
3. **Game screen:** back button, progress, speaker and sound buttons, board. Nothing else.
4. **Win screen:** his chosen car drives across, stars land one by one, then "next" and "again".
5. **Garage:** six bays. Unfinished cars show as dark outlines. He taps a car to choose it.
6. **Grown-ups page:** opened by holding a button for 3 seconds. A dashboard, laid out as in section 5.9 of the design document, plus a switch to open all levels, board size, and a reset with confirmation.

He starts with one simple car, so the garage is never empty.

### Score display and measurements

**For him, during play:** runs left, score, streak and stars.

- Score: 10 per tile in a run, plus 10 for each tile beyond three, plus 20 for crossing a ten. A bomb gives 5 per tile, and so do runs that form by themselves. In Build a Car: 50 per correct order at first try, 30 after that.
- Streak: correct answers in a row. A mistake sets it to 0, and score never goes down.
- Save the best score and best streak for each level.

**For the parent:** save one small record per answer on the device: date and time, game, level, skill, numbers involved, right or wrong, first try or not, hint shown or not, and seconds taken.

- Skill is one of: inside a ten, crossing a ten, counting down, bigger and smaller. A run that counts down across a ten counts for both.
- Correct at first try (%) = answers right first time with no hint shown, divided by all answers.
- Time played counts only while the game is on screen and he has touched it in the last 60 seconds.
- Weeks start on Monday, in the device's local time.
- With fewer than 10 answers for a skill, show "not enough yet" instead of a percentage.
- Keep full records for 12 weeks, then only weekly totals.
- Everything stays on the device, and nothing is sent anywhere.

## 6. Using the designs

- Read everything in `design/` before writing any screen. Match it closely: it was chosen by the child who will play.
- Put colours, typeface, sizes and spacing in one theme file. No colour codes inside game code.
- Use the exported art. Do not replace it with simple shapes or emoji.
- After building each screen, take a screenshot at 390 by 844, compare it with the design and fix the differences.
- 60 frames per second on a mid-range Android phone. If an effect is too heavy, simplify the effect, not the tiles or numbers.
- Bundle the typeface with the app.
- Build every response, animation and celebration in section 7 of `1_DESIGN_REQUIREMENTS.md`, including the lengths and the growing celebrations. Keep them in one shared effects module.
- Touch responses start within 0.1 seconds. Never block his next touch for longer than the animation needs.
- Respect the device's "reduce motion" setting.
- Any downloaded sound or art must be free to use (CC0 preferred). List each source and licence in `CREDITS.md`.
- Sounds: engine rev, burst, soft honk, bundle snap, win tune.
- Voice: the browser's built-in speech, Indian English when available. If speech is missing, the game must still make sense.

## 7. Technical requirements

- **Phaser** (current stable release, exact version pinned) with **TypeScript** and **Vite**. Check the current Phaser documentation before coding.
- Static files only. No backend and no calls to other sites while playing.
- **Portrait first.** Works from 360 by 640 up to iPad and laptop. On wide screens, centre the game and extend the scenery. Mouse works the same as touch.
- Buttons at least 48 px. Tile sizes follow the board size rules in section 3.
- Turn off page scrolling, pinch zoom, text selection and long-press menus during play.
- iPhone and iPad allow sound only after a tap, so start audio and speech from the first "Play" tap.
- **Installable and offline:** web app manifest, icons and service worker, so "Add to Home Screen" opens full screen. A new version must load the next time he opens it online.
- Save to `localStorage`, with a version number so updates never wipe progress. The game must still run if storage is blocked. Progress stays on each device; it does not sync.
- Keep the number logic (board creation, finding runs, checking order, refills) in plain modules separate from Phaser, so it can be tested.

Suggested structure:

```
design/      approved designs and exports (input only)
src/
  logic/     board, runs, refill, order check (no Phaser)
  data/      levels, cars, theme
  scenes/    Home, LevelMap, LineUp, DropPop, SwapIt, BuildCar, Garage, Win, GrownUps
  shared/    ten-crossing animation, tiles, audio, speech, save
tests/
public/      art, sounds, icons, manifest
```

## 8. Hosting on GitHub Pages

- Deploy with a GitHub Actions workflow on every push to `main`: run tests, build, publish.
- Set Vite's `base` to the repository name, or the page will load blank.
- On a free GitHub account the repository must be public. Do not put the child's name, photo or any personal detail in the code, the commits or the game.
- `README.md` covers running locally, deploying and changing levels.

## 9. Build order

Stop after each step so it can be played on a real phone before continuing.

1. Check that `design/` is complete and list anything missing. Then project setup, number logic with tests, blank page live on GitHub Pages
2. Ten-crossing animation on its own test screen
3. Game 1, levels 1 to 3, with final-quality look and sound. **Let him play this before building further.**
4. Game 1 complete, plus home, level map, win screen and saving
5. Game 4 and the garage
6. Game 2
7. Game 3
8. Grown-ups dashboard, giant board, offline install, final checks

## 10. Done when

- [ ] Automated test: 1,000 generated boards for every level and board size always have the promised number of valid runs or swaps
- [ ] Automated test: 57, 58, 59, 60 is accepted; 58, 59, 50 is rejected and triggers the ten-crossing animation; 98, 99, 100 is accepted
- [ ] Automated test: on "Down" levels 61, 60, 59 is accepted and 59, 60, 61 is not
- [ ] No game can reach a state with no move
- [ ] Automated test: the dashboard figures match a hand-checked sample of 50 answers
- [ ] 16 by 16 boards run smoothly on an iPad, and 8 by 8 boards on a mid-range Android phone
- [ ] Every screen matches its approved design
- [ ] Every item in the design document's section 7 is present and works on a real phone
- [ ] Nothing distracting moves while he is thinking
- [ ] A child who cannot read can start and finish level 1 of every game without help
- [ ] Closing the browser in the middle of a car puzzle and reopening it keeps all pieces won
- [ ] Works on an Android phone, iPhone, iPad and laptop, including offline after the first visit
- [ ] Sound and voice work on iPhone and iPad

## 11. Later

Car race using the garage cars, more cars, new board themes, snakes and ladders on a 1 to 100 board.
