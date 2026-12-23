<p align="center">
  <img src="docs/icon-256.png" width="128" alt="Retrofy icon">
</p>

<h1 align="center">Retrofy</h1>

<p align="center">
  <b>Your Spotify, dressed up as the music players you grew up with.</b><br>
  A record crate · a Y2K tape rack · Frutiger Aero CDs · a 2004 PC desk · an iPod-era shelf
</p>

<p align="center">
  <a href="https://ad26u.github.io/retrofy/">Website</a> ·
  <a href="#get-started">Get started</a> ·
  <a href="#features">Features</a>
</p>

<p align="center">
  <img src="docs/screens/vinyls.jpg" alt="Retrofy in the Vinyls room" width="880">
</p>

Retrofy is a desktop app for macOS and Windows. Your Spotify songs stand on a real 3D shelf, as records, tapes, CDs or album covers. Scroll or use the arrow keys to flip through them, click any one to bring it forward, then click it again or pick it up and drop it onto the player yourself. The official Spotify app plays the song; Retrofy is the remote control and the show.

## Five rooms, five shelves, five players

Each era is a whole room with its own shelf, its own media and its own player. The players are real 3D objects (drawn with [three.js](https://threejs.org)) that you can feel the weight of: they lean toward your mouse, give a little when something lands, and put the song in by hand. The old record, tape or disc comes out first, then the new one goes in. They are original designs, inspired by an era, not copies of real products.

| | |
|---|---|
| <img src="docs/screens/vinyls.jpg" alt="Vinyls"> | <img src="docs/screens/y2k.jpg" alt="Y2K"> |
| **Vinyls**: an antique wooden crate of record sleeves and a walnut turntable whose arm finds the groove | **Y2K**: a glass shelf of cassette cases and a see-through violet tape deck with chrome keys |
| <img src="docs/screens/aero.jpg" alt="Aero"> | <img src="docs/screens/tokyo.jpg" alt="Tokyo"> |
| **Aero**: clear CD cases on a white shelf and an aqua portable CD player with earphones | **Tokyo**: MiniDiscs in clear cases on an ash shelf, and a brushed-silver MiniDisc deck |
| <img src="docs/screens/ipod.jpg" alt="iPod era"> | <img src="docs/screens/dig.jpg" alt="Dig"> |
| **iPod era**: glossy album blocks on a piano-black shelf and a speaker dock with a click-wheel player | **Dig**: flip fast, slow down, and pull a few random songs to play as a set |

Every room also has a **night** look. Press **D**, or let it follow your computer.

| | |
|---|---|
| <img src="docs/screens/vinyls-dark.jpg" alt="Vinyls at night"> | <img src="docs/screens/y2k-dark.jpg" alt="Y2K at night"> |

## Features

- **A shelf you touch.** It leans a little with your mouse, the one in front comes forward and opens, and a soft flick sounds as each one passes.
- **Pick it up yourself.** Drag the record, tape or CD onto the player, or click it and watch the player take it. Changing songs works like a hand would: the old one goes back toward the shelf while the new one passes it on the way in.
- **Crates for your playlists.** Under the shelf, every playlist and album has its own 3D crate (wooden record crates, jelly tape tubs, glass CD bins, MiniDisc boxes, white album boxes) with its covers standing inside. Click one, or carry it up to the shelf: its songs are lifted out together, set down on the shelf and spread along it, while the ones that were there go back to their own crate.
- **A volume knob for each era**, next to the player, with a lit ring for the level: drag it, scroll on it or use the arrow keys. In focus mode turn the player's own dial or click wheel, or scroll over the player.
- **Play the player itself.** In focus mode its own buttons, keys, lids and doors work: press PLAY on the tape deck, skip with the click wheel, lift the CD lid to pause.
- **Dig** (**G**): pull 1 to 5 random songs, swap any of them, and play them as a set.
- **Smooth, spring-based motion**, soft light from the window and dust, sparkles or bubbles floating in it.
- **Synced lyrics** from [LRCLIB](https://lrclib.net), on something from each era: a lyric sheet, a karaoke screen, a sheet of glass, the MiniDisc deck's display, or an iPod screen. The line being sung fills in as it goes. Click the player for **focus mode**: the shelf fades away and you sit with the player, the words beside it.
- **Mini player.** A small always-on-top window that floats over everything (**M**).
- **What you listened to.** Minutes, plays, top songs and artists, from Retrofy's own history or straight from Spotify (**S**).
- **Favourites**, era **sounds**, and **keyboard shortcuts** for everything (**?**).

<p align="center">
  <img src="docs/screens/focus.jpg" alt="Focus mode" width="49%">
  <img src="docs/screens/stats.jpg" alt="What you listened to" width="49%">
</p>
<p align="center">
  <img src="docs/screens/mini-aero.png" alt="Mini player, Aero" width="300">
  <img src="docs/screens/mini-ipod.png" alt="Mini player, dark click-wheel" width="300">
</p>

## Get started

### What you need

- **Spotify Premium**, with the **Spotify desktop app** installed
- **Node.js 20+**
- A free **Spotify developer app** (Retrofy uses your own key, so nothing goes through anyone else's server)

### 1. Make your Spotify key (one time, ~2 minutes)

1. Open the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and sign in.
2. Click **Create app**. Any name and description are fine.
3. Under **Redirect URIs**, add exactly: `http://127.0.0.1:43821/callback`
4. Tick **Web API**, then save.
5. Open the app's **Settings** and copy the **Client ID**.
6. Under **User Management**, add the email of your Spotify account.

### 2. Run it

```bash
git clone https://github.com/ad26u/retrofy.git
cd retrofy
npm install
npm start
```

Paste your Client ID when Retrofy asks, sign in to Spotify in the browser, and you're in.

### 3. Install it as a real app (macOS)

Double-click **`Build Retrofy.command`**. It builds Retrofy, puts it in **Applications**, and opens it. Then start it from Launchpad or the Dock like any other app.

> The build is signed only for your own Mac, not by Apple, so it's meant for your machine. On Windows you can run it with `npm start` for now.

## Keyboard shortcuts

| Key | Does |
|---|---|
| ← → | Flip through the shelf |
| Enter | Play the one in front |
| Space | Play / pause |
| N / P | Next / previous song |
| G | Dig |
| T / D | Change era / night look |
| F | Focus mode |
| M | Mini player |
| S | What you listened to |
| ? | Show all shortcuts |

## How it works

Retrofy is an [Electron](https://www.electronjs.org/) app. It talks to the [Spotify Web API](https://developer.spotify.com/documentation/web-api) with PKCE sign-in (no secret, no server), and tells the official Spotify app what to play. Your login is stored with the operating system's secure storage, and your listening history stays on your computer.

```bash
npm test   # 220+ tests (Vitest + jsdom)
```

## Notes

- Spotify's Development Mode lets one key be used by up to five Spotify accounts, so everyone uses their own key.
- Lyrics come from the community-run LRCLIB. Songs without lyrics there show a friendly note.

## Credits

Built by [@ad26u](https://github.com/ad26u) with Claude.
The players, the shelf, the crates and the buttons are modelled in code (`src/renderer/players3d`). Two earlier player bodies, made with [Sculta](https://github.com/wrong-nebula/sculta), are kept in [`models/`](models). 3D by [three.js](https://threejs.org) (MIT), bundled in `src/renderer/vendor/three`.
Retrofy is not affiliated with, endorsed by, or connected to Spotify, Sony, Microsoft or Apple. Spotify is a trademark of Spotify AB. All device designs in the app are original.

## License

[MIT](LICENSE)
