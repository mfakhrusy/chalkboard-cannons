# Chalkboard Cannons

[Play the game](https://chalkboard-cannons.fahru.me)

A graphing game I made for my kid. Type a function like `0.5x` or `4sin(x/3)` and press Enter to fire along its curve. Hit every pink glitch and avoid the rocks.

## Local development

Use Node.js 22 or newer with npm. The game, build and tests have no external dependencies.

```sh
npm run check
```

Open the generated `index.html` in a browser. It works offline. Google Fonts are optional.

Edit the template and CSS in `src/page.html` and `src/style.css`. The modules in `src/` handle math, physics, levels, ratings, audio and gameplay. Run `npm run build` after edits and refresh the page. Commit the source files only. The build replaces `index.html`.

Run `npm test` for the tests in `game.test.mjs`. To add a module, register it in `build.mjs` before its consumers. The bundler supports named imports and exported functions and constants.

## Cloudflare Workers

Use a POSIX shell. Sign in with `npx wrangler@4.173.1 login` if needed. The deployment script uses Wrangler on PATH or downloads the pinned fallback through npx.

```sh
npm run deploy -- --dry-run
npm run deploy
```

Both commands run tests and rebuild before staging only `index.html`. The first checks the upload locally. The second publishes to the production Worker `chalkboard-cannons`. Cloudflare manages the custom domain in the dashboard. Pushing to GitHub alone does not deploy.
