<div align="center">

<img src="public/icons/icon128.png" alt="Smart Autofill Logo" width="80" />

# Smart Application Autofill

**An intelligent, privacy-first Chrome extension that fills job and application forms for you — with zero cloud, zero tracking, and military-grade local encryption.**

[![Manifest V3](https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/mv3/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)](LICENSE)
[![Privacy: 100% Local](https://img.shields.io/badge/Privacy-100%25%20Local-8b5cf6?style=for-the-badge&logo=shieldsdotio&logoColor=white)]()

</div>

---

## 📖 What Is This?

**Smart Application Autofill** saves you hours of repetitive typing when applying for jobs, internships, or university programs. It intelligently detects form fields on any web page and fills them using your securely stored profile — **everything stays on your device, encrypted, always**.

- 🔐 **No account required** — no sign-up, no cloud sync
- 🚫 **No tracking** — zero analytics, zero network requests
- 💾 **Your data never leaves your browser** — AES-256-GCM encrypted local storage
- ⚡ **Works on any form** — job boards, portals, university applications, and more

---

## ✨ Features

### 🔐 Military-Grade Local Security
- All personal data encrypted with **AES-256-GCM (256-bit)**
- Encryption key derived from your master password using **PBKDF2 (600,000 iterations + SHA-256)**
- Derived key lives only in **session memory** (`chrome.storage.session`) — auto-wiped when the browser closes
- Content script **never touches** the encryption key or raw profile data (isolated trusted context architecture)

### 🧠 Smart Heuristic Matching Engine
- Analyzes field **IDs, names, placeholders, labels, aria-attributes, and surrounding DOM text**
- Confidence scoring (0–99%) — each match shows exactly *why* it was chosen
- Handles **React, Vue, Angular, Svelte** SPAs via native property setter bypass
- Smart array indexing — detects "second degree", "previous employer" and maps to the right profile entry
- **Exclusion guards** — prevents filling "Father's Name" with your own name

### 👤 Multiple Profiles
- Create, clone, rename, and switch between unlimited profiles (e.g. *Personal*, *Work*, *Academic*)
- Auto-derives First / Last Name from Full Name — no duplicate entry needed

### ➕ Custom Fields
- Add any field with your own matching aliases — extend the engine without touching code
- e.g. Add "LinkedIn URL" with aliases `linkedin`, `profile url`, `social`

### 📋 Preview Before You Fill
- See every matched field, its confidence score, and how it was matched before committing
- Toggle individual fields on/off — full control over what gets filled

### 📦 Encrypted Backup & Restore
- Export your entire profile as a **password-encrypted JSON** backup
- Restore on any machine — decrypt with your backup password

### ⌨️ Keyboard Shortcuts
| Shortcut | Action |
|---|---|
| `Ctrl + Shift + Y` | Scan and fill the current page |
| `Ctrl + Shift + X` | Clear all autofilled fields |

### 🌐 Localization
- Built-in support for **English** and **اردو (Urdu)**

---

## 🏗️ Architecture

```
Browser Extension (Manifest V3)
│
├── background.js          ← Service Worker (TRUSTED)
│   Holds session key · Runs matching logic · Handles shortcuts
│
├── popup.js               ← Popup UI (TRUSTED)
│   Decrypts profile · Runs matching · Sends matches to tab
│
├── content.js             ← Content Script (UNTRUSTED — web page context)
│   Scans DOM metadata only · Injects values only
│   ⚠️ Never touches storage or encryption keys
│
└── settings.js            ← Settings Dashboard (TRUSTED)
    Profile management · Backup/restore · Password change
```

**Security data flow:**
```
Content Script          Popup / Background (Trusted)
     │                          │
     │──── SCAN_DOM ──────────▶ │
     │    (DOM metadata only)   │ decrypt profile
     │                          │ run heuristic match
     │◀─── FILL_FORM ────────── │
     │  (sanitized values only) │
     │                          │
```

---

## 📁 Project Structure

```
smart-application-autofill/
├── public/
│   ├── _locales/
│   │   ├── en/messages.json        # English strings
│   │   └── ur/messages.json        # Urdu strings
│   ├── icons/                      # Extension icons (16,32,48,128px)
│   └── manifest.json               # Chrome Extension Manifest V3
├── src/
│   ├── background.ts               # Service worker
│   ├── content.ts                  # Content script (DOM-only)
│   ├── index.css                   # Global styles
│   ├── types/
│   │   └── index.ts                # Shared TypeScript interfaces
│   ├── content/
│   │   ├── detector.ts             # DOM scanner + heuristic matcher
│   │   └── filler.ts               # Value injection engine
│   ├── popup/
│   │   ├── index.tsx               # Popup entry point
│   │   └── Popup.tsx               # Popup UI (setup/lock/main/preview)
│   ├── settings/
│   │   ├── index.tsx               # Settings entry point
│   │   ├── Settings.tsx            # Settings shell & routing
│   │   └── components/
│   │       ├── PersonalInfoTab.tsx
│   │       ├── AddressDetailsTab.tsx
│   │       ├── EducationHistoryTab.tsx
│   │       ├── WorkExperienceTab.tsx
│   │       ├── SkillsTab.tsx
│   │       ├── CustomFieldsTab.tsx
│   │       └── BackupTab.tsx
│   ├── storage/
│   │   ├── crypto.ts               # AES-GCM + PBKDF2 cryptography
│   │   └── db.ts                   # Encrypted profile storage layer
│   └── utils/
│       ├── i18n.ts                 # Localization helper
│       └── pathUtils.ts            # Zero-dependency path resolver
├── .env.example                    # Environment variable template
├── .gitignore
├── LICENSE
├── package.json
├── popup.html
├── resize_icons.ps1                # Icon generation utility
├── settings.html
├── tailwind.config.js
├── test-form.html                  # Local test form for development
├── tsconfig.json
└── vite.config.ts
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or higher
- Google Chrome (or any Chromium-based browser)

### 1. Clone the repository
```bash
git clone https://github.com/DaniyalSardarofficial/smart-autofill-extension.git
cd smart-autofill-extension
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment (optional)
```bash
cp .env.example .env
```
> The extension works without any environment changes. The `.env` file only controls optional developer settings — see [`.env.example`](.env.example) for details.

### 4. Build the extension
```bash
npm run build
```
This runs TypeScript type-checking, bundles the React UI with Vite, and compiles the content/background scripts with esbuild into the `dist/` folder.

### 5. Load into Chrome
1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer Mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `dist/` folder from this project

### Development mode
```bash
npm run dev
```
Launches a Vite dev server for the popup/settings UI. Note: extension-specific APIs (tabs, storage, scripting) require loading as an unpacked extension.

---

## 📖 Usage Guide

### First-time setup
1. Click the extension icon in Chrome's toolbar
2. Create a **Master Password** — this encrypts all your data locally
3. Open **Settings** (gear icon) and fill in your profile:
   - Personal info (name, email, phone, ID)
   - Address details
   - Education history (supports multiple degrees)
   - Work experience (supports multiple jobs)
   - Skills
   - Custom fields with your own aliases

### Autofilling a form
**Quick fill:**
- Press `Ctrl+Shift+Y` or click **Fill Current Page** in the popup

**Reviewed fill:**
1. Click **Preview Matches** in the popup
2. Review each detected field and its confidence score
3. Uncheck any fields you don't want filled
4. Click **Confirm & Fill**

**Clear a form:**
- Press `Ctrl+Shift+X` or click **Clear Form** in the popup

---

## 🔒 Security Model

| Layer | Detail |
|---|---|
| **Encryption** | AES-256-GCM |
| **Key derivation** | PBKDF2 · SHA-256 · 600,000 iterations · 16-byte random salt |
| **Key storage** | `chrome.storage.session` (memory-only, cleared on browser close) |
| **Key access scope** | Trusted extension contexts only (popup, settings, background) |
| **Content script** | Zero access to keys or decrypted data — DOM metadata only |
| **Data at rest** | `chrome.storage.local` — AES-GCM ciphertext only |
| **Network** | None — fully offline |
| **Backups** | Separately password-encrypted with PBKDF2 + AES-GCM |

---

## 🧪 Testing

Open `test-form.html` in Chrome (via the extension's local server or directly) to test autofill against a realistic mock job application form without needing a live website.

---

## 🤝 Contributing

Contributions are welcome! If you find a bug or want to suggest a feature:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push to your branch: `git push origin feature/your-feature`
5. Open a Pull Request

Please make sure `npm run build` passes before submitting.

---

## 📜 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">

Built with 💙 by **[Daniyal Sardar](https://github.com/DaniyalSardarofficial)**

*If this project helped you, consider giving it a ⭐ on GitHub!*

</div>
