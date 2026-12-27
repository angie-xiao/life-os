# Life OS

My personal life dashboard – habits & health first, then to-dos, goals → roadmap, finances, Airbnb and career.

- **App:** https://angie-xiao.github.io/life-os/ (a single `index.html`, no build step)
- **Data:** lives in the private `life-os-data` repo. This repo holds code only.
- **Phone sync:** see [SHORTCUT.md](SHORTCUT.md)

On first open on each device, paste a fine-grained token that can read and write `life-os-data`. It's kept in that browser only.
- **Finance:** the page reads `data/finance.json` from the data repo. A daily job in the data repo (or Claude, when asked) writes that file; the app never talks to a bank. The plan and keep/cut choices are saved in `settings.json` under `fin`.
