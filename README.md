# Chalkboard Cannons

Open **index.html** in a modern browser. The game runs without a server. Google Fonts are optional.

Enter the right side of an equation, then press Enter or Fire. Wide starts at (−60, 0) and runs to x = 60 with y from −48 to 48. Try 0 for a flat line, 0.5(x+60) for a slope or sech(x+40)30 for a bell at (−40, 30). Switch to Classic to start at (0, 0) with the original lessons. The scale is saved in this browser. Clear every glitch to advance. Every fifth level is a boss fight.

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

On level 2 in Classic, preview sin(90x) and check the wave reaches the right edge. Fire it to clear both targets. Replay, verify shots reset, and advance with 0. Refresh to check the saved level. Later practice levels intentionally shorten the aiming guide while shots retain full range.

## Obstacles

A red guide warns of a collision within the visible aiming range. Hitting terrain cancels the entire shot, including earlier hits. Ordinary rocks chip away. Locked rocks and walls stay intact. Each impact removes one point from a numbered wall, and the shot that breaks it still stops. Restarting restores the terrain.

- Level 1 introduces a locked rock below the launch path.
- Level 7 introduces one-hit walls. Two-hit walls appear at 11 and three-hit walls at 26.
- Level 15 introduces locked walls. From levels 21 and 36, stages can include up to two and three walls respectively. Placement reserves space for enemies and boss moves.
