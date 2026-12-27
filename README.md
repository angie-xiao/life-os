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
- **Stages:** a long project can have `sg` (stages with `from`, `to` and sleeping to-dos in `it`). Only the open stage's to-dos are on the board; moving a stage's dates moves the ones after it. A project with `ar:'biz'` owns every Airbnb to-do.
- **Import:** `data/inbox.json` in the data repo (`{id, proj, todos}`) is taken in once per `id`. Private content goes there, never in this repo.

### The task board
The next seven days by real date, then everything else as one row of names (one opens at a time, remembered per device in `lily-shelf`). A task whose `due` falls in the next seven days shows on that day even without a day of its own (`dueAt`). `mvOpen`/`mvTo` move a task from a card, the phone or the task window; `srOpen` finds days for tasks whose day has passed (`sugD`: work on workdays, three a day; the rest two a day).
