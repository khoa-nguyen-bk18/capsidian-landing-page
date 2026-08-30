# Capsidian Landing Page

Marketing site for [Capsidian](https://capsidian.app/) — a local-first Android companion for [Obsidian](https://obsidian.md/) vaults. The page covers capture (OCR, YouTube metadata, voice-to-vault), home screen widgets, privacy, and FAQ.

Live: [capsidian.app](https://capsidian.app/) · App: [Google Play](https://play.google.com/store/apps/details?id=com.devindie.keepsidian)

## Stack

- [Vite](https://vite.dev/) 8
- Vanilla HTML, CSS, and JavaScript (no framework)

## Setup

Requires Node.js and npm.

```bash
npm install
npm run dev
```

The dev server prints a local URL (typically `http://localhost:5173`).

| Script | Command | Purpose |
| --- | --- | --- |
| `dev` | `npm run dev` | Start the Vite dev server |
| `build` | `npm run build` | Production build into `dist/` |
| `preview` | `npm run preview` | Serve the production build locally |
| `tunnel` | `npm run tunnel` | Expose `localhost:5173` via ngrok |

### Share localhost (ngrok)

Requires a free [ngrok](https://ngrok.com/) account and the agent (`brew install ngrok`).

1. Copy your authtoken from [the ngrok dashboard](https://dashboard.ngrok.com/get-started/your-authtoken) and save it once:

   ```bash
   ngrok config add-authtoken YOUR_TOKEN
   ```

2. Start the site, then the tunnel (two terminals):

   ```bash
   npm run dev
   npm run tunnel
   ```

3. Open the `Forwarding` HTTPS URL ngrok prints (typically `https://….ngrok-free.app`).

To share a production build instead: `npm run preview`, then `ngrok http 4173`.

## Layout

```
├── index.html          # Page markup and meta tags
├── public/             # Static assets copied as-is
└── src/
    ├── main.js         # Scroll, FAQ accordion, hero tilt
    ├── style.css       # Design tokens and styles
    └── assets/         # Images used by the page
```

## License

Private project. Capsidian is not affiliated with Obsidian.md.
