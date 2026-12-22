# NinjaSlice.io

A browser RPG prototype for NinjaSlice, a planned multiplayer gaming and Discord RPG platform.

## Run locally

Open `index.html` in a browser, or run a local server from the repository root:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000.

## Prototype features

- Create a local player and select a permanent starting village element.
- Choose a female guide and male fighter from three options each.
- Enter a turn-based wild battle, earn XP and track wins and levels.
- Claim daily, weekly, monthly and yearly XP rewards.
- View the player profile and return to the dashboard.

Village and character names and combat values are initial design choices. The browser stores one player in local storage. Clearing site data removes progress.

## Planned integrations

Real accounts, server-side persistence, multiplayer duels, secure rewards, additional element unlocks and Discord commands require a backend and are not implemented in this prototype. The local profile is not an authenticated account.

## Files

- `index.html` provides the page shell.
- `styles.css` provides responsive styling.
- `app.js` contains the prototype state, views and game logic.

## Check

```sh
node --check app.js
```
