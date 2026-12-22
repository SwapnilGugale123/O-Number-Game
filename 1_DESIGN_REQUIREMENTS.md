# Number Garage: design requirements

Document 1 of 2. Use this one in Claude Design. When the designs are approved, `2_TECHNICAL_REQUIREMENTS.md` goes to Claude Code together with the exported designs.

## 1. What we are designing

A mobile game with four number board games for a six-year-old who loves cars. Working title: Number Garage. He plays on a phone held upright, and sometimes on an iPad or a laptop.

He cannot read instructions yet, so pictures and voice do that job. He is learning three things:

- After 59 comes 60, not 50
- What comes just before and just after a number
- Which number is bigger

**The main design problem:** earlier games were dropped after one or two plays because they looked like a quiz with car stickers on it. This must look like a game he would pick by himself on a phone.

## 2. Design rules

1. **Never a quiz.** No question text, no A/B/C answer buttons, no form or worksheet layout.
2. **One thing at a time.** During his turn the board is the brightest thing on screen, and the scenery is calm and still. The big effects come after his move.
3. **Up means bigger.** Whenever numbers are stacked or stepped, the bigger one is higher.
4. **Wrong is gentle.** A small wobble. No red crosses, sad faces or "Game over".
5. **Almost no words.** Icons and pictures first. The only text he sees is numbers and the game's name.
6. **Big targets.** Buttons at least 48 px and tiles at least 40 px, made for a child's finger.
7. **Original art.** No real car brands and no characters from films or cartoons.

## 3. Step one: pick the look

Design **the same screen (Game 1, section 5.2) in three different looks** before anything else:

| Look | Idea |
|---|---|
| A. Racing track | Asphalt board, red and white kerb frame, glossy tiles, sunny circuit behind |
| B. Toy cars | Playroom floor, chunky plastic tiles, die-cast toy cars, soft light |
| C. Night race | Dark city, headlights and glowing tiles, neon road signs |

Show all three to the child and ask which one he wants to play. Design everything else in the look he picks.

## 4. Shared parts

### Number tile

- Glossy, rounded and slightly 3D, like a sweet or a toy block. Number as large as the tile allows.
- Rounded, friendly digits. 6 and 9, and 1 and 7, must be impossible to confuse.
- **Colour shows the ten:** all 50s share one colour and all 60s another, so 59 to 60 is a visible change. Use the colours in section 4.1.
- States to draw: normal, touched, part of a line, hint glow, wrong wobble, bursting.
- One extra version in a single neutral colour, used on harder levels.
- **Bomb tile:** same size, clearly exciting, not frightening.

### 4.1 Colour

Bright, rich and full of contrast, like sweets under a shop light. No pastels, no beige, no grey-blue. If it looks calm in a screenshot, it is not bright enough.

| Tiles | Colour | Code | Digits |
|---|---|---|---|
| 10s | Violet | #7B2FF7 | White |
| 20s | Sunshine yellow | #FFD400 | Dark (#1A1030) |
| 30s | Royal blue | #1557FF | White |
| 40s | Orange | #FF8A00 | Dark (#1A1030) |
| 50s | Deep teal | #007C89 | White |
| 60s | Hot red | #E3142D | White |
| 70s | Lime | #A8E10C | Dark (#1A1030) |
| 80s | Magenta | #D6128B | White |
| 90s | Sky blue | #35C8FF | Dark (#1A1030) |
| 100 | Gold | #FFB800 | Dark (#1A1030) |

- Neighbouring tens are always strongly different, so 59 next to 60 stands out.
- The three looks may shift the shades to suit their scene. Keep the big jump between neighbouring tens and keep the digits this readable.
- Each tile has a lighter top edge, a darker bottom edge and one shine spot, so it looks solid enough to pick up.
- The board behind the tiles is dark, which makes the tiles glow. The scenery is colourful but softer than the tiles, so the board always wins.
- Each game has its own main colour for its button, frame and scenery, so he knows the game by colour.

### Sticks and bundles

- One loose stick, and one bundle of ten sticks held by a band. He must see at once that the bundle is ten of the same stick.
- They must stay clear when small, under a number card.

### Cars

The cars are his prizes, so they need the most care of any artwork. Each one must look like a different toy he wants to own. Original designs only.

| Car | Shape and character | Colours | Special detail that moves | Scene behind it |
|---|---|---|---|---|
| Starter | Small, round and friendly, big headlights | Yellow, white roof | Bouncy aerial | Quiet street, morning |
| 1. Sports car | Low, long nose, wide back, rear wing | Hot red, white stripe | Wing rises | Racetrack stands |
| 2. Police car | Tough and square, push bar at the front | Black and white, blue stripe | Roof lights turn | City at dusk |
| 3. Monster truck | Tiny body on huge wheels, big springs | Lime with purple flames | Body bounces on its springs | Dirt arena with ramps |
| 4. Racing car | Open wheels, front and back wings, driver's helmet visible | Royal blue and orange | Wheels spin, flame from the exhaust | Finish line, flags |
| 5. Fire engine | Long and tall, ladder on top | Red and gold, chrome | Ladder lifts, water sprays | City street, daytime |
| 6. Supercar | Sharp and futuristic, doors open upwards | Magenta fading to violet | Doors open, glowing wheels | Night city, neon |

- Large wheels, slightly oversized headlights, clear shine and shadow. No faces on the cars.
- Every car must be recognisable from its dark outline alone.
- Draw each one in side view, plus one full 4:3 scene that gets cut into jigsaw pieces: 16 for cars 1 and 2, 20 for cars 3 and 4, 30 for cars 5 and 6. Fill the scene well, so that no piece is plain sky.
- Keep wheels, lights and the moving detail as separate layers, so they can be animated.
- Each also needs the dark outline version for the garage.

### Buttons and icons

Play, back, sound on and off, speaker (repeat the instruction), finish flag, next, again, lock, star (empty and won).

## 5. Screens

Design at 390 by 844 (phone, upright). Use exactly the numbers given here; they have been checked.

### 5.0 Score display (on every game screen)

He should always see how well he is doing, at a glance and without reading. One bar at the top with four things, and nothing more:

| Shows | How it looks |
|---|---|
| Runs left | A big number that counts down, beside a row of lights that switch on |
| Score | Large rolling digits, like a car's distance meter |
| Streak | A speedometer needle that climbs with each correct answer in a row and drops back gently after a mistake |
| Stars | Three stars that fill up |

- It changes only after his move, then goes still.
- The win screen repeats them large: score counting up, best streak, stars, and a "new best" badge when he beats his record.

### 5.1 Home

- An illustrated road scene with his chosen car, large
- Four large picture buttons, one per game. Each shows what he does in that game, not only a name: draw a line, tiles falling, two tiles swapping, a car made of puzzle pieces
- A way into the garage
- A small, quiet grown-ups button

### 5.2 Game 1: Line Up

He draws a straight line through three or more numbers in order, and they burst. Nothing falls.

- Top: the score display (4 lines to find, 1 done; score 120; streak 2), plus back, speaker and sound buttons
- Middle: the numbers he has picked so far, as steps climbing up: 58, 59, 60
- Main area: this 6 by 6 board

| | A | B | C | D | E | F |
|---|---|---|---|---|---|---|
| **1** | 58 | 59 | 60 | 59 | 57 | 59 |
| **2** | 58 | 56 | 58 | 60 | 58 | 61 |
| **3** | 56 | 59 | 59 | 61 | 59 | 60 |
| **4** | 60 | 59 | 58 | 58 | 61 | 59 |
| **5** | 62 | 58 | 59 | 60 | 57 | 50 |
| **6** | 50 | 61 | 58 | 59 | 60 | 61 |

- Show his finger's line passing through **58, 59, 60 (tiles A1, B1, C1)**
- Second state: the same board just after the burst, with empty spaces where the three tiles were

### 5.3 Game 2: Drop and Pop

Same board and same line drawing, but after a burst the tiles above fall and new ones drop in.

- Show the moment of falling: gaps closing, new tiles coming in from the top
- Include one bomb tile on the board
- It must be easy to tell apart from Game 1 at a glance, through the scenery or the board frame

### 5.4 Game 3: Swap It

He swipes one tile to swap it with its neighbour. Three in order burst.

| | A | B | C | D | E | F |
|---|---|---|---|---|---|---|
| **1** | 60 | 61 | 56 | 56 | 61 | 60 |
| **2** | 58 | 61 | 58 | 62 | 59 | 60 |
| **3** | 58 | 61 | 50 | 59 | 50 | 60 |
| **4** | 57 | 58 | 57 | 56 | 58 | 59 |
| **5** | 57 | 62 | 62 | 58 | 57 | 60 |
| **6** | 60 | 58 | 61 | 61 | 58 | 59 |

- Show the swap in progress: **58 at C2 changes places with 62 at D2, which makes 58, 59, 60 in D2, E2, F2**
- Second state: that run of three glowing just before it bursts

### 5.5 Game 4: Build a Car

He puts three number cards in order and wins a puzzle piece.

- Top: a 4 by 4 jigsaw board with 6 of 16 pieces placed, so the car is only partly visible
- Middle: three empty slots, like steps going up from left to right
- Bottom: three jumbled cards, 60, 58 and 59. Each shows bundles and loose sticks under its number; 58 is 5 bundles and 8 sticks
- Second state: the cards joined into one wide card, half-way through flipping over to show the jigsaw piece
- Third state: the finished car, driving out of the picture

### 5.6 Level map

A road with 10 stops. Levels 1 to 3 done with stars, level 4 open, the rest locked. His car is parked at level 4.

### 5.7 Win screen

His car drives across, stars land one by one, then two buttons: next and again.

### 5.8 Garage

Six bays: two finished cars, one part-built, three dark outlines. The chosen car is clearly marked.

### 5.9 Grown-ups page

For the parent, so words are fine. A clean, colourful dashboard that answers one question: is he getting better?

- **Top line:** his strongest skill and the one that needs practice, in plain words
- **Key figures:** correct at first try (%), time played this week, days played this week, levels finished
- **Four skills:** inside a ten, crossing a ten, counting down, bigger and smaller. Each with its % correct and an arrow against last week
- **Progress chart:** % correct by week, with crossing a ten highlighted
- **Mistake to watch:** how many times he went from a 9 back to the same ten (59 to 50), this week and last week
- **Trickiest numbers:** the five he gets wrong most often
- Below: a switch to open all levels, the board size choice, and a reset button
- Mark all sample figures clearly as samples

## 6. The 59 to 60 animation

This is the most important moment in the game. It explains the thing he finds hardest. Draw it as five frames:

1. A large 59, with the 5 and the 9 on separate flip panels. Below: 5 bundles and 9 loose sticks.
2. One more stick flies in. Now there are ten loose sticks.
3. The ten sticks snap together with a flash.
4. They become a sixth bundle. **At the same moment** the 5 flips to 6 and the 9 flips to 0.
5. A large 60, with 6 bundles and no loose sticks.

It lasts about three seconds and fills the screen while the board waits behind it, dimmed. The eye must go to the 5 turning into 6.

## 7. Micro-interactions, animation and celebrations

Everything he touches must answer at once. This is what makes it feel like a game and not a quiz.

**The balance:** touch responses are instant and small. Celebrations are big, but they play only after his move and never cover the board while he is thinking. Any celebration longer than one second can be skipped with a tap.

### 7.1 Touch responses (instant, under 0.2 seconds)

| He does this | It responds like this |
|---|---|
| Touches a tile | Tile lifts, grows a little and lights up, with a soft tick |
| Drags across tiles | A glowing road rolls out under his finger. Each tile hops as it joins, and each tick is higher in pitch than the last (lower on counting-down levels) |
| Drags back | The last tile drops off the line, and the pitch steps back |
| Starts a swipe in Swap It | Both tiles lean towards each other before they change places |
| Picks up a card in Build a Car | Card tilts and follows his finger with a slight swing. The slot under it glows |
| Drops a card in a slot | It clicks in with a small bounce |
| Taps any button | It presses down and springs back |
| Taps his car on the home screen | It honks, bounces and flashes its headlights |

### 7.2 Correct answers (0.5 to 1.5 seconds)

1. The numbers light up one by one, in time with the voice.
2. Tiles squash, then burst into particles of their own colour.
3. Points fly up to the progress bar, and the next progress light switches on with a pop.

The reaction grows with the achievement, so he wants to beat his last one:

| He makes | Celebration |
|---|---|
| A run of 3 | Normal burst |
| A run of 4 | Bigger burst, and a bomb drops onto the board (Games 2 and 3) |
| A run of 5 or more | Sparks along the whole line, and the board bounces |
| 3 correct in a row with no mistake | His car zooms across the top of the screen |
| 5 correct in a row | The car zooms with flames behind it, and a horn tune plays |
| A run that crosses a ten | The tens digit jumps up with a gold flash |

Design at least 4 versions of the normal burst (for example sparks, tyre smoke, stars, nuts and bolts), used in turn so it does not get stale.

### 7.3 Mistakes (0.5 seconds)

Tiles wobble like jelly and settle, with a soft honk. It must never be funnier or more exciting than being right, or he will make mistakes on purpose.

### 7.4 When he pauses

- After the level's waiting time, the hint tiles glow slowly, like breathing.
- Nothing else moves. No blinking buttons, no bouncing characters.

### 7.5 Big celebrations

| Moment | What happens |
|---|---|
| Puzzle piece won | Three cards slide together, flip with a shine, fly in a curve and click into the picture. The pieces around it ripple |
| Every 4th puzzle piece | A part of the car comes alive for a second: a wheel spins, a headlight flashes |
| Car completed (4 to 5 seconds) | Puzzle lines melt away, headlights switch on, the engine revs, and the car drives out of the picture under confetti. The garage door opens and it parks |
| Level won (3 seconds) | His car crosses a finish line, the flag waves, and stars slam down one by one, each louder than the last |
| 3 stars | A spin or wheelie by his car, and gold confetti |
| New level opens | The lock breaks off, and his car drives along the map to the next stop |
| Bomb | Fuse sparks, a quick flash, tiles tumble away, a small shake of the board |

### 7.6 How to deliver it

- In Claude Design, make short working animations of these five: dragging a line, a run bursting, the puzzle card flipping and flying, a car being completed, and a level win.
- For the rest, note the start state, end state, length in seconds and sound beside the screen.
- No flashing faster than 3 times a second, anywhere.
- Give a calmer version for devices set to "reduce motion".

## 8. Board sizes, iPad and laptop

Boards grow as he moves up, and they depend on the screen, because a child's finger needs a tile of about 40 px:

| Screen | Starts at | Grows to |
|---|---|---|
| Phone | 6 by 6 | 7 by 7, then 8 by 8 |
| iPad and laptop | 10 by 10 | 12 by 12, 14 by 14, then 16 by 16 |
| Giant board, 25 by 25 (all screens) | Unlocked after level 10 | The screen shows one part at a time and glides to the next part when he clears it |

Design these as well:

- Home and Game 1 on an iPad, both 1024 by 768 and 768 by 1024. Use the 10 by 10 board below, with the line through **58, 59, 60 (tiles D5, E6, F7)**
- Game 1 at 16 by 16 on the iPad, to prove the tiles are still clear. Any numbers from the same set will do
- Game 1 at 8 by 8 on the phone, for the same reason
- The giant board, half-way through gliding to a new part, with a small map in the corner showing where he is

| | A | B | C | D | E | F | G | H | I | J |
|---|---|---|---|---|---|---|---|---|---|---|
| **1** | 60 | 50 | 50 | 58 | 57 | 61 | 62 | 60 | 60 | 61 |
| **2** | 58 | 57 | 56 | 58 | 60 | 56 | 61 | 58 | 60 | 59 |
| **3** | 59 | 56 | 60 | 59 | 60 | 61 | 60 | 61 | 57 | 61 |
| **4** | 58 | 61 | 56 | 60 | 60 | 60 | 56 | 50 | 60 | 50 |
| **5** | 58 | 60 | 59 | 58 | 57 | 59 | 57 | 56 | 61 | 62 |
| **6** | 58 | 56 | 60 | 58 | 59 | 56 | 58 | 59 | 58 | 61 |
| **7** | 50 | 58 | 59 | 50 | 59 | 60 | 59 | 59 | 59 | 61 |
| **8** | 56 | 62 | 57 | 50 | 58 | 57 | 61 | 62 | 60 | 59 |
| **9** | 50 | 59 | 58 | 57 | 57 | 61 | 59 | 60 | 59 | 60 |
| **10** | 59 | 59 | 59 | 50 | 50 | 58 | 50 | 57 | 61 | 61 |

The board stays centred and the scenery widens. Never stretch the board. On bigger boards, drop the shine spot and thicken the digits, so numbers stay clear.

## 9. What to hand over

- [ ] The chosen look, with every screen and state in section 5, and the board sizes in section 8
- [ ] The five frames of the 59 to 60 animation
- [ ] The shared parts from section 4 on one sheet, with every state
- [ ] Final colour codes, typeface name and sizes, corner sizes and spacing, for each board size
- [ ] Seven cars in separate layers, six puzzle scenes and seven outlines
- [ ] App icon, 1024 by 1024
- [ ] Five working animations and the notes for all the others (section 7.6)

Put the exports in a folder called `design/` inside the project, for Claude Code to use.

## 10. Approve it when

- [ ] The child points at it and wants to play, without being asked to
- [ ] With all words hidden, he can guess what to do in each game
- [ ] From arm's length, every number is easy to read, including on the largest board for each screen
- [ ] The colours stand out next to other games on the same phone
- [ ] He can say which car he wants to win first
- [ ] The change from the 50s to the 60s is obvious
- [ ] Nothing in it looks like a school worksheet
- [ ] Every touch gets an instant response, and he wants to see the celebrations again
