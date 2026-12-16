# Chalkboard Cannons

Open **index.html** in a modern browser. The game runs without a server. Google Fonts are optional.

Enter the right side of an equation, then press Enter or Fire. Try 0 for a flat line, 0.5x for a slope or 6sech((x-10)/2) for a bell. Clear every glitch to advance. Every fifth level is a boss fight.

## Ratings

Earn three stars by clearing the level within the displayed shot budget with all three hearts. Two stars require at most two extra shots. Every other clear earns one. Replay resets the current level score. Your best rating and campaign checkpoint are stored in this browser for this origin.

## Development

Use Node.js 22 or newer. No packages are needed.

    node game.test.mjs
    node build.mjs

Edit src, rebuild and reload. Commit the generated index.html alongside source changes. The build wraps each module in a private scope and supports named imports and single-name exported function or const declarations. Keep dependencies before their consumers in build.mjs.

- math.mjs parses equations and evaluates functions.
- physics.mjs samples paths and checks collisions between samples. Sampling is bounded, so extremely high frequencies can alias.
- levels.mjs defines lessons, boss encounters and seeded stages.
- ratings.mjs calculates stars and saves personal bests.
- audio.mjs synthesizes effects with Web Audio.
- game.mjs coordinates turns, input, drawing and campaign saves.
- page.html and style.css define the interface.

## Smoke test

On level 2, preview sin(90x) and check the wave reaches the right edge. Fire it to clear both targets. Replay, verify shots reset, and advance with 0. Refresh to check the saved level. Later practice levels intentionally shorten the aiming guide while shots retain full range.
