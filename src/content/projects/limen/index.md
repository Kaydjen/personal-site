---
order: 2
surface: '#121316'
image: ./banner.svg
links:
  - { label: GitHub, url: https://github.com/Kaydjen/limen }
  - { label: Download, url: https://github.com/Kaydjen/limen/releases/latest/download/limen.exe }
---

<div align="center">

## See the timer? It's there.

It only shows up when you need it.

One file, no installer. Windows will warn about an unknown publisher: **More info**, then **Run anyway**.

---

Point at its spot on the edge of the screen and the timer slides out.<br>While you work, it stays hidden and keeps counting.

| ![An empty screen edge](./hidden.webp) | ![A small clock at the screen edge](./preview.webp) | ![The panel with reels, presets and the start button](./expanded.webp) |
|:---:|:---:|:---:|
| **Hidden** | **Preview** | **Expanded** |

| ![A ring with 24:36 left](./running.webp) | ![The small view with the time left](./counting.webp) | ![A red 0:00](./finished.webp) |
|:---:|:---:|:---:|
| **Running** | **Counting** | **Finished** |

Drag it to any edge of the screen, wherever suits you.

| ![Three round buttons for the sound](./sound.webp) | ![A small window that changes a preset](./presets.webp) |
|:---:|:---:|
| **Sound** | **Presets** |

Turn the wheel over a value to change it. Right-click a preset to edit it.

---

Runs in the background on 0.01% CPU and 3 MB of memory.

Never shows over a full-screen game, so it won't bother you or the anti-cheat.

It starts at the bottom right of the screen. <kbd>Insert</kbd> or the tray icon shows it; **Quit** is in the tray menu.

## Build

Windows, [Rust](https://rustup.rs) with the MSVC tools:

`cargo build --release`

## License

[MIT](https://github.com/Kaydjen/limen/blob/main/LICENSE)

</div>
