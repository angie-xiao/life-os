# Life OS

My personal life dashboard – habits & health first, then to-dos, goals → roadmap, finances, Airbnb and career.

- **App:** https://angie-xiao.github.io/life-os/ (a single `index.html`, no build step)
- **Data:** lives in the private `life-os-data` repo. This repo holds code only.
- **Phone sync:** see [SHORTCUT.md](SHORTCUT.md)

On first open on each device, paste a fine-grained token that can read and write `life-os-data`. It's kept in that browser only.
- **Finance:** the page reads `data/finance.json` from the data repo. A daily job in the data repo (or Claude, when asked) writes that file; the app never talks to a bank. The plan and keep/cut choices are saved in `settings.json` under `fin`.
- **Start small:** `todo.starts` holds points for starting (`{day: points}`, once a day per task), `todo.steps` the steps you wrote, and `todo.ss` a 10 or 15 minute start under way.
- **Short names:** Today shows a one-line name worked out from the title (`shT`); `todo.short` overrides it. The full title is never changed.
- **One board:** Task tracker holds every to-do. A side project is a place a to-do can belong (`todo.pj`), shown under Projects. Links typed into a title move to its details (`todo.notes`); `todo.steps` can carry help (`x`) and a page (`u`).
