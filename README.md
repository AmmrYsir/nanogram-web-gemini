# 🧩 NanoLogic - Web Nonogram Logic Game

A premium, highly polished, and feature-rich Nonogram (Nanogram) logic game built with **React, TypeScript, Vite, and Bun**. 

This project was created entirely by **Gemini 3.5 Flash**, an advanced AI coding assistant.

---

## ✨ Features

- **🧠 Guaranteed Solvable Procedural Levels**: Includes a custom **Dynamic Programming (DP) Nonogram Solver** that verifies the mathematical solvability of every generated puzzle. Puzzles are guaranteed to be uniquely solvable by pure logic alone (no guessing required!).
- **🎨 Generative Level Styles**:
  - **Symmetric**: Creates pixel-art silhouettes like shields, faces, or characters.
  - **Organic Blobs**: Employs Cellular Automata (cave-smoothing) to generate connected blobs.
  - **Geometric**: Creates frame borders, checkerboards, or stripes.
  - **Pure Random**: Standard randomly distributed cells.
- **📚 Handcrafted Level Campaign**: Features a library of 10 beautiful, custom-designed levels (like a Space Invader, Mushroom, Heart, Sword) that reveal fully colored pixel art when completed.
- **✏️ Interactive Pixel Art Creator**:
  - Paint on a blank 5x5, 10x10, or 15x15 canvas.
  - Check logical solvability in real-time.
  - Get a compressed Base64 level code and shareable URL. Opening the URL instantly loads and plays the custom level!
- **🎛️ Premium UX & Controls**:
  - **Straight-Line Drag Paint**: Dragging locks to a horizontal/vertical axis to prevent diagonal jitters.
  - **Row/Column Guides**: Highlights the hovered tracks and associated clue labels.
  - **Auto-Cross Completed Lines**: Automatically fills in crossed/empty indicators when clues are completed.
  - **Manual Clue Crossing**: Click numbers in clue bars to cross them off.
  - **Undo/Redo & Hints**: Full action stacks and smart hint revealers.
- **🎨 Glassmorphic Aesthetic & Curated Themes**:
  - **Midnight Neon (Default Dark)**: Glowing purples/neon cells.
  - **Cyberpunk**: Glowing green matrix grids with hot pink details.
  - **Forest Hearth**: Deep moss green and warm woods.
  - **Sunset Glow**: Warm twilight magenta and glowing gold.
  - **Slate Light**: High-contrast slate grey newspaper layout.
- **🔊 Web Audio API Retro Synth**: Plays synthesized sound effects (plop fills, click crosses, completion chimes, victory fanfare) dynamically in the browser without any asset dependencies.

---

## 🚀 Getting Started

### Prerequisites

You will need **[Bun](https://bun.sh/)** installed on your system.

### Running the App

1. **Install dependencies**:
   ```bash
   bun install
   ```

2. **Run the development server**:
   ```bash
   bun run dev
   ```

3. **Open your browser** to the port printed in the console (usually `http://localhost:5173`).

---

## 🛠️ Build & Verification

- **Build for production**:
  ```bash
  bun run build
  ```
- **Lint check**:
  ```bash
  bun run lint
  ```

All files are verified to build and lint with **zero compilation warnings or errors**!
