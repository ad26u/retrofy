<p align="center">
  <img src="docs/icon-256.png" width="128" alt="Retrofy icon">
</p>

<h1 align="center">Retrofy</h1>

<p align="center">
  <b>Your Spotify, dressed up as the music players you grew up with.</b><br>
  Frutiger Aero glass · a handheld game console · Windows XP · a click-wheel MP3 player · Y2K chrome
</p>

<p align="center">
  <a href="https://ad26u.github.io/retrofy/">Website</a> ·
  <a href="#get-started">Get started</a> ·
  <a href="#features">Features</a>
</p>

<p align="center">
  <img src="docs/screens/aero.jpg" alt="Retrofy in the Aero theme" width="880">
</p>

Retrofy is a desktop app for macOS and Windows. It shows your Spotify library as a pile of album cases. Flick through them, pick one, and watch the cover fly into a retro device while the official Spotify app plays the song. Retrofy is the remote control and the show; Spotify does the playing.

## Five eras, five devices

Each theme is a whole world, with its own case, disc and player. The devices are original designs, inspired by an era, not copies of real products.

| | |
|---|---|
| <img src="docs/screens/psp.jpg" alt="Handheld theme"> | <img src="docs/screens/xp.jpg" alt="XP theme"> |
| **PSP-style handheld**: the cover becomes a disc and slides into the console | **XP desktop**: a CD slides out of the jewel case into a desktop PC |
| <img src="docs/screens/ipod.jpg" alt="Click-wheel theme"> | <img src="docs/screens/y2k.jpg" alt="Y2K theme"> |
| **Click-wheel player**: cover flow, and the cover flies onto the screen | **Y2K**: chrome, glitter, and a portable CD player |

Every theme also has a **dark mode**. Press **D**, or let it follow your Mac.

| | |
|---|---|
| <img src="docs/screens/aero-dark.jpg" alt="Aero dark"> | <img src="docs/screens/ipod-dark.jpg" alt="Click-wheel dark"> |

## Features

- **Smooth, spring-based motion.** Cases glide with physics, buttons press and bounce back, and controls respond before Spotify does.
- **Synced lyrics**, styled per theme, from [LRCLIB](https://lrclib.net). Click the device for **focus mode**: song and controls on the left, lyrics on the right.
- **Mini player.** A small always-on-top window that floats over everything (**M**).
- **What you listened to.** Minutes, plays, top songs and artists, from Retrofy's own history or straight from Spotify (**S**).
- **Your cover as the background**, blurred or sharp, or your own image or video.
- **Favourites shelf**, retro **sounds**, **time-of-day** ambience, and **keyboard shortcuts** for everything (**?**).

<p align="center">
  <img src="docs/screens/focus-ipod.jpg" alt="Focus mode with lyrics" width="49%">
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
| Space | Play / pause |
| ← → | Previous / next song |
| ↑ ↓ | Flip through the cases |
| Enter | Play the selected song |
| T / D | Change theme / dark mode |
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
Retrofy is not affiliated with, endorsed by, or connected to Spotify, Sony, Microsoft or Apple. Spotify is a trademark of Spotify AB. All device designs in the app are original.

## License

[MIT](LICENSE)
