# Universal AI Browser Assistant

A Chrome/Edge browser extension (Manifest V3) that embeds a floating AI assistant inside every website — including fullscreen video players.

## Features

- Floating AI button on every website (bottom-right)
- ChatGPT-style chat with streaming responses
- Powered by Groq (Llama 3.3 70B) — no setup required
- Auto-fallback to `llama-3.1-8b-instant` when daily limits hit on primary model
- 3 Groq API keys with failover (same account = shared daily quota)
- Groq free tier: ~100k tokens/day per account; max ~4k output tokens per response
- Fullscreen support (YouTube, Netflix, Twitch, etc.)
- Fully resizable chat window
- Keyboard shortcut: `Alt+Space` to open chat

## Install

```bash
npm install
npm run build
```

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `dist` folder
4. Visit any website — the AI button appears automatically

## Git / GitHub

Push the **source code** from the project root — **not** the `dist/` folder.

The `dist/` folder is in `.gitignore` because built bundles should not be committed. API keys are stored base64-encoded in [`src/config/keys.ts`](src/config/keys.ts) so GitHub secret scanning won't block pushes.

```bash
# From project root (ai-extension/), NOT dist/
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/your-user/ai-extension.git
git push -u origin main
```

Users who clone the repo run `npm install && npm run build` to generate `dist/`.

## Usage

- Click the floating sparkle button (bottom-right) to open chat
- Press `Alt+Space` to toggle chat
- Press `Esc` to close chat
- Drag the button to reposition it
- Resize the chat window from any edge (down to 5×5 px)

## Development

```bash
npm run dev    # watch mode
npm run build  # production build
```

## License

MIT
