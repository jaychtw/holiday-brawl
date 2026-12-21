# Holiday Brawl

Who's the merrier!

A holiday fighting game for one or two players. Eight winter legends square off on a parade route and in a torchlit snow arena. English and Traditional Chinese are available from the character screen.

## Play

Open `index.html` in a modern browser with the assets directory alongside it. For an offline copy that travels as a single file, run `node build.cjs` and open `Holiday-Brawl.html`. No package installation or account is needed.

Select a portrait or use the arrow keys. Select the large character at either side or press **Q** to change who you are choosing. **V** cycles colors, **R** picks a random fighter, **H** shows controls and **Enter** starts the match. Click the mode selector at the top left for the other modes.

- **VS CPU** and Arcade share the same difficulty setting. Easy gives you time to learn the controls. Normal leaves openings after attacks. Hard reacts quickly and strings together longer combos. The setting changes how the CPU plays. Both sides keep the same health and damage rules.
- **Local VS** supports two players on the same screen.
- **Practice** keeps your meter full and gives you an untimed match against a stationary opponent.
- **Arcade** pits you against the other seven fighters, starting with your chosen rival. The stage alternates after wins. A loss lets you retry the current opponent.

The first player to win two rounds takes the match. Each round starts at 90 on the clock. At zero, the fighter with more health wins. Drawn rounds are replayed.

| Action | Solo / Arcade | Local P1 | Local P2 | Standard gamepad |
| --- | --- | --- | --- | --- |
| Move | A / D or ← / → | A / D | ← / → | D-pad or left stick |
| Jump / crouch | W / S or ↑ / ↓ | W / S | ↑ / ↓ | Up / down |
| Light | J | F | J | A |
| Heavy | K | G | K | B |
| Special | L | H | L | Y |
| Guard | I | T | I | X or right trigger |
| Pause | Esc | Esc | Esc | Start |

On a touchscreen, play in landscape. Drag on the directional pad and tap **L** for light, **H** for heavy, **S** for special and **G** for guard. Both players get a pad in Local VS.

## Fighting tips

- Double-tap left or right to dash. Hold back or press Guard to block.
- Crouch and press Heavy to sweep. Block low attacks while crouching. Stand to block jumping attacks.
- Try **Light → Light → Heavy → Special** at close range. Input the next move as the hit lands. A missed blow must recover.
- Build three segments to automatically power up your next special. Unspent meter carries between rounds.

| Fighter | Special | Tactic |
| --- | --- | --- |
| Santa Claus | Merry Burst | Rush into a flurry of punches |
| The Goblin | Gob-Smash | Vault over a low guard |
| Krampus | Hellsleigh | Absorb a hit and launch the opponent |
| Jack Frost | Ice Lance | Send a fast ice bolt across the stage |
| Nutcracker | Saber Rush | Step in with successive thrusts |
| Yule Cat | Midnight Claw | Close the gap with a lunging slash |
| Befana | Witchfire | Catch jumpers with an arcing spell |
| Snow Queen | Glacial Tide | Force a low block with a ground wave |

## Development

`combat.js` runs a fixed 60 Hz simulation independent of rendering. Its seed controls CPU plans. `battle.js` and `effects.js` render the game with Canvas 2D. The atlas has 24 illustrated poses per fighter. `sound.js` synthesizes music and effects with Web Audio after the first interaction. Preferences stay on the device. Reduced motion is available in Controls.

Run `node --test tests/*.test.cjs` with a recent version of Node.js. The tests cover combat rules, 192 CPU matchups, menu navigation, simultaneous input, practice and arcade progression. The UI tests stub browser services and do not measure hardware performance. `node tests/duel-bench.cjs` and `node tests/play-pace.cjs` run additional balancing simulations.

Art was made with built-in image generation using the two supplied Holiday Brawl mockups. [Art prompts](ART.md) document the asset set. IBM Plex Sans Condensed Bold is included under the [SIL Open Font License](assets/OFL.txt). Traditional Chinese uses the device's available fonts.
