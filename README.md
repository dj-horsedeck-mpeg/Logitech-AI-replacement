# 🤖 Logi AI Prompt Builder — Open-Source Replacement

**Keep your latest Logi Options+ app — no downgrade required. Choose the AI provider you want (including Google Gemini for free).**

After Logitech retired the built-in **Logi AI Prompt Builder**, many users faced a choice between losing the quick mouse-button AI popup or trying to downgrade and freeze an older version of Logi Options+.

This project brings back that compact popup workflow **without downgrading Logi Options+**: you stay on the current version of Logi Options+ on Windows and bind any mouse button to launch a lightweight, local Prompt Builder overlay powered by **your choice of AI**:

- **Google Gemini** — **FREE tier available right now** (no credit card required, recommended)
- **OpenAI (ChatGPT)** — Bring your own paid API key
- **Anthropic (Claude)** — Bring your own paid API key (via built-in local Node.js proxy)

![License](https://img.shields.io/badge/license-MIT-blue) ![Platform](https://img.shields.io/badge/platform-Windows%2010%2F11-0078D6) ![Logi Options+](https://img.shields.io/badge/Logi%20Options%2B-No%20Downgrade%20Needed-0dcfc0) ![Privacy](https://img.shields.io/badge/telemetry-none-green)

---

## ✨ Why Use This Instead of Downgrading Logi Options+?

| Feature | Downgrading Logi Options+ | This Replacement |
|---|---|---|
| **Logi Options+ version** | Stuck on an old build, risks auto-updating | **Stay on the latest Logi Options+** |
| **Mouse button trigger** | Built-in (until broken/removed) | **Works via Logi Options+ button mapping** |
| **AI provider choice** | Locked to Logi's integration | **Pick Gemini (free), OpenAI, or Claude** |
| **Highlight text → AI** | ✅ | ✅ (via AutoHotkey v2) |
| **Prompt recipes, tone & length** | ✅ | ✅ + custom recipes & inline editing |
| **Input + Output view** | ✅ | ✅ shows both input & output side-by-side vertically |
| **Privacy** | Routed through Logi services | **100% local** — calls go straight to your AI provider |

---

## 📋 Prerequisites

- **Windows 10 or Windows 11**
- **Logi Options+** (any current version — **do not downgrade**)
- **Google Chrome** or **Microsoft Edge** (used to render the clean compact popup window)
- **One of the following local runtimes** (needed for `start.bat` / AutoHotkey mode / Anthropic):
  - **Node.js** *(recommended — free at [nodejs.org](https://nodejs.org))* — supports all 3 AI providers (Gemini, OpenAI, and Anthropic)
  - **OR Python 3** *(free at [python.org](https://python.org))* — works for Gemini and OpenAI
  - *(Note: If you only use Option A with Gemini or OpenAI, `open-overlay.bat` can even open the popup directly without running `start.bat`.)*
- **AutoHotkey v2** *(optional — free at [autohotkey.com](https://www.autohotkey.com/))* — only needed for Option B (auto-copying highlighted text with your mouse button)

---

## 🚀 Step-by-Step Setup Guide

### Step 1: Download This Repository

**Option 1 — Download ZIP (Easiest):**
1. Click the green **`<> Code`** button at the top of this GitHub page and choose **Download ZIP**.
2. Right-click the downloaded `.zip` file → **Extract All…**
3. Place the extracted folder anywhere convenient on your PC (for example: `C:\Users\YourName\Desktop\Logitech-AI-replacement`).

**Option 2 — Clone with Git:**
```bash
git clone https://github.com/dj-horsedeck-mpeg/Logitech-AI-replacement.git
```

---

### Step 2: Pick Your AI Provider & Get an API Key

You can switch AI providers anytime inside **Settings**. At minimum, grab an API key from **one** provider below:

#### 🌟 Option 1: Google Gemini — **FREE Tier Available (Recommended)**
Google AI Studio currently provides a **Free Tier** with **no credit card or billing account required**:
1. Open **[Google AI Studio API Keys](https://aistudio.google.com/apikey)** and sign in with your Google account.
2. Click **"Create API key"** (create a key in a new or existing project).
3. Copy the key — newly created keys in Google AI Studio start with **`AQ`** (e.g., `AQ.…`; older legacy keys starting with `AIza…` also work).

> **How to be 100% sure you won't be charged in Google AI Studio:**
> - **Do not attach a Google Cloud Billing account** to your AI Studio project (it will stay labeled **Free tier**). Without billing linked, paid-only models simply return an error instead of charging you.
> - You can check your exact live per-project RPM/RPD caps at **[aistudio.google.com/rate-limit](https://aistudio.google.com/rate-limit)**.
> - **Privacy note on Free Tier:** Google notes that prompts/responses on the free tier may be used to improve Google products; attaching paid billing disables that and switches the entire project to pay-as-you-go rates.

##### Which Google Gemini Models Are Free vs. Paid? (Google AI Studio Guide)
Google AI Studio groups models into **Free of charge** (Free Tier) and **Not available on Free Tier** (Paid Only). You can also verify live limits for your project at **[aistudio.google.com/rate-limit](https://aistudio.google.com/rate-limit)** or **[ai.google.dev/gemini-api/docs/pricing](https://ai.google.dev/gemini-api/docs/pricing)**.

| Model in Settings | API Model ID | Tier | Best For |
|---|---|---|---|
| **Gemini 4 Hydrogen** *(Default)* | `gemini-4-hydrogen` | ✅ **Free Tier** | Best overall everyday prompts, writing & coding |
| **Gemini 3.8 Flash** | `gemini-3.8-flash` | ✅ **Free Tier** | Fast general tasks & multi-step prompts |
| **Gemini 3.5 Flash** | `gemini-3.5-flash` | ✅ **Free Tier** | Reliable, fast everyday tasks |
| **Gemini 3.5 Flash-Lite** | `gemini-3.5-flash-lite` | ✅ **Free Tier** | Ultra-fast, lightweight rewrites & summaries |
| **Gemini 3.1 Flash-Lite** | `gemini-3.1-flash-lite` | ✅ **Free Tier** | Lightweight, high-throughput tasks |
| **Gemini 4 Argon** | `gemini-4-argon` | 💳 **Paid Only** | Requires linked billing account in AI Studio |
| **Gemini 4 Carbon** | `gemini-4-carbon` | 💳 **Paid Only** | Heavy flagship reasoning (billing required) |
| **Gemini 4 Neon** | `gemini-4-neon` | 💳 **Paid Only** | Frontier end-to-end tasks (billing required) |

> **Important Notes on Google's Free Tier:**
> - **How to tell in AI Studio:** Any model marked **"Free of charge"** on the Free Tier row (Hydrogen, Flash, and Flash-Lite models) works for **$0**. Frontier/Pro models (`Gemini 4 Argon`, `Gemini 4 Carbon`, `Gemini 4 Neon`, `Gemini 3.1 Pro`) are **"Not available"** on the free tier and require linking a billing account.
> - **Retired models:** Older `gemini-1.5-*` and `gemini-2.0-*` models were shut down by Google and are auto-migrated in this app.

#### 💚 Option 2: OpenAI / ChatGPT *(Paid / Pay-Per-Use)*
1. Go to **[platform.openai.com/api-keys](https://platform.openai.com/api-keys)** and create a secret key (`sk-...`).
2. Requires a paid OpenAI API account with credits. Supported models in Settings:
   - **GPT-6 Luna** (`gpt-6-luna`) — Cheapest & fastest *(recommended replacement for retiring `gpt-4o-mini`)*
   - **GPT-6.1 Terra** (`gpt-6.1-terra`) — Balanced everyday writing
   - **GPT-6.2 Sol** (`gpt-6.2-sol`) — Strong reasoning & quality
   - **GPT-6.2 Astra** (`gpt-6.2-astra`) — Flagship
   - **GPT-4o Mini** (`gpt-4o-mini`) — Legacy *(scheduled for API retirement Jan 14, 2027)*

#### 🟠 Option 3: Anthropic / Claude *(Paid / Requires Node.js)*
1. Go to **[console.anthropic.com](https://console.anthropic.com/)** and create an API key (`sk-ant-...`).
2. Requires running **`start.bat` with Node.js installed** (`server.js` acts as the local CORS proxy for Anthropic's API). Supported models in Settings:
   - **Claude Sonnet 5.5** (`claude-sonnet-5-5`) — Best overall balance
   - **Claude Haiku 5.5** (`claude-haiku-5-5`) — Fast & lowest cost
   - **Claude Opus 5.5** (`claude-opus-5-5`) — Most powerful

---

### Step 3: Launch the App & Save Your API Key

1. Double-click **`start.bat`** inside the folder.
   - It starts a local server on `http://localhost:3000` (using Node.js if installed, or Python 3 as a fallback) and opens the full app in your browser.
   - Leave that minimized terminal window open while using the app (press any key in it when you want to stop the server).
2. Double-click **`open-overlay.bat`** to open the compact **AI Prompt Builder** popup window.
3. Click the **⚙️ (Settings)** icon in the **top-right corner of the popup window**.
   > **Important:** The popup window uses its own dedicated mini browser profile (`%TEMP%\logi-overlay-profile`) so Windows/Chrome remembers its compact popup size instead of opening full-screen. Entering your API key via the **⚙️** icon inside the popup ensures the popup immediately shares the exact same saved key and recipes!
4. In **Settings**:
   - Choose your AI provider card (**Google Gemini**, **OpenAI**, or **Anthropic**).
   - Paste your API key and select your model.
   - Click **💾 Save Settings** (and optionally **🔌 Test Connection** to verify it replies `OK`).
5. Close the Settings tab and return to the **AI Prompt Builder** popup:
   - Pick a recipe from the left sidebar (starter recipes like **Reply to Message**, **Summarize Text**, **Improve Writing**, **Translate to English**, **Explain This**, **Brainstorm Ideas**, **Explain Code**, and **Write Email** are built in).
   - Type or paste any text and click **▶** (or press **Ctrl + Enter**).
   - The result view displays both your **Input** and generated **Output** in matching dark boxes with **📋 Copy**, **✏️ Edit input**, and **🔄 Regenerate** controls.

---

### Step 4: Bind Your Logitech Mouse Button (Zero Downgrade Needed)

Keep **Logi Options+** on its latest version and pick **either** setup method below:

#### Method A — Simple Setup (Logi Options+ → `open-overlay.bat`, No Extra Software)
Best if you don't want to install AutoHotkey:
1. Open **Logi Options+** (current version).
2. Select your Logitech mouse (e.g., **MX Master 3S**, **MX Anywhere**, **MX Ergo**, etc.).
3. Click the mouse button you want to use (for example, **Scroll Wheel Click / Middle Button** or **Thumb Button**).
4. Set the button action to **Open Application** (or **Launch Application**).
5. Browse to and select **`open-overlay.bat`** inside your `Logitech-AI-replacement` folder.
6. Save! Pressing your mouse button now pops open the AI Prompt Builder window.
   - *Bonus:* If `start.bat` (`localhost:3000`) is running, `open-overlay.bat` connects to it automatically (enabling Anthropic too). If `start.bat` isn't running, `open-overlay.bat` falls back to opening `overlay.html` directly (Gemini & OpenAI still work; just make sure your key is saved via the popup's ⚙️ icon!).

#### Method B — Full "Highlight Text → Click Mouse Button" Setup (Recommended, with AutoHotkey v2)
Best if you want highlighted text anywhere in Windows to auto-paste into the popup — just like the original Logi AI Prompt Builder:

1. **Install AutoHotkey v2** (free): download and install from **[autohotkey.com](https://www.autohotkey.com/)** *(make sure it is **v2**, not v1)*.
2. **Start the local server**: double-click **`start.bat`** (needed because the AutoHotkey script opens `http://localhost:3000/overlay.html`).
3. **Map the button in Logi Options+**:
   - Open **Logi Options+** → select your mouse → click your desired button.
   - Set the action to **Keystroke** (Shortcut).
   - Record/enter: **`Ctrl + Shift + Alt + F12`**
   - Save. *(Want a different shortcut? Open the **Hotkeys** tab in the full app to generate a customized `.ahk` script.)*
4. **Activate the script**:
   - Double-click **`logi-ai-replacement.ahk`** in the folder.
   - A small icon appears in your Windows system tray (bottom-right) confirming it is active.
5. **Use it anywhere**:
   - Highlight text in any app (browser, email, Slack, Docs, Notepad, etc.).
   - Click your assigned Logitech mouse button.
   - The **AI Prompt Builder** pops up with your highlighted text pre-filled!

##### 💡 Optional: Auto-Start on Windows Login
1. Press **Win + R**, type `shell:startup`, and press **Enter**.
2. Create shortcuts in that Startup folder to:
   - `logi-ai-replacement.ahk` (so your mouse hotkey is always active)
   - `start.bat` (if using Method B / `localhost:3000`)

---

## 📁 Repository Structure

```text
Logitech-AI-replacement/
├── index.html               # Full web app (Library, Quick Run, History, Hotkeys, Settings)
├── overlay.html             # Compact Prompt Builder popup UI
├── start.bat                # Starts local server at http://localhost:3000 (Node.js or Python fallback)
├── open-overlay.bat         # Opens the compact popup (connects to localhost:3000 if running, else local file)
├── logi-ai-replacement.ahk  # AutoHotkey v2 script to capture highlighted text + launch popup
├── server.js                # Node.js static server + local Anthropic CORS proxy
├── server.py                # Standalone Python 3 HTTP server alternative
├── LICENSE                  # MIT License
├── README.md                # This guide
├── scripts/
│   ├── defaults.js          # Shared starter recipes, OpenAI payload helper & model migrations
│   ├── app.js               # Full app logic & streaming clients
│   ├── overlay.js           # Compact popup logic
│   └── hotkeys.js           # Custom AutoHotkey v2 script generator
└── styles/
    ├── app.css              # Full app styling
    └── overlay.css          # Compact popup styling
```

---

## 🛠️ Troubleshooting

| Problem | Fix |
|---|---|
| **Overlay says `No API key` even though I saved it in my main browser** | Click the **⚙️** icon inside the **popup window itself** and save your key there. The popup uses a separate mini browser profile (`%TEMP%\logi-overlay-profile`) to keep its compact window size. |
| **Model error / 404 or billing error with Gemini** | Switch to a Free Tier model (**`Gemini 4 Hydrogen`**, **`Gemini 3.8 Flash`**, **`Gemini 3.5 Flash`**, or **Flash-Lite**). `Gemini 4 Argon`/`Carbon`/`Neon` and `Pro` models require paid billing in Google AI Studio. |
| **Anthropic / Claude fails to connect** | Anthropic does not allow direct browser calls (CORS). Install **Node.js** and start the app using **`start.bat`** so `server.js` proxies Anthropic requests on port `3000`. |
| **Popup opens full-screen instead of compact** | Close the popup, delete `%TEMP%\logi-overlay-profile` (or `%TEMP%\logi-overlay-profile-edge`), then re-open via `open-overlay.bat`. |
| **Mouse button doesn't trigger Method B** | Confirm **Logi Options+** button action is set to exact Keystroke `Ctrl + Shift + Alt + F12`, **AutoHotkey v2** (not v1) is installed, `logi-ai-replacement.ahk` is running in your system tray, and **`start.bat`** is running on port `3000`. |
| **`start.bat` says port 3000 is already in use** | Another local server is already using port `3000`. Close it, or edit `PORT = 3000` in `server.js` (and matching references). |
| **Want to resize the popup window?** | Edit `WIN_SIZE=--window-size=800,736` in `open-overlay.bat`, `winArgs` in `logi-ai-replacement.ahk`, and `window.resizeTo(800, 736)` in `scripts/overlay.js`. |

---

## 💬 Disclaimer & Getting Help

If you get stuck, run into an unexpected Windows/browser setup error, or feel confused at any step, you can open this folder in **Antigravity** (Google Antigravity) and ask it to help troubleshoot, configure your shortcuts, or customize the app for your exact workflow.

> **Disclaimer:** This is an independent, community-built open-source replacement and is not affiliated with or endorsed by Logitech, Google, OpenAI, or Anthropic. Always verify your own API usage limits and billing settings directly inside your provider's dashboard.

---

## 🔒 Privacy & Security

- **No telemetry, analytics, or external backend.** Everything runs locally on your Windows PC.
- **API keys stay on your machine** in your browser's local storage and are sent only to the AI provider endpoint you selected (`generativelanguage.googleapis.com`, `api.openai.com`, or via your local `server.js` proxy to `api.anthropic.com`).
- **Never commit or share your API keys.**

---

## 📄 License

[MIT License](LICENSE) — free to use, modify, and share.
