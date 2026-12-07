# 植物大战僵尸本地塔防原型 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在现有小游戏集中新增一款使用本地《植物大战僵尸》真实角色皮肤的经典塔防网页游戏，并保持现有游戏可用。

**Architecture:** 新游戏放在 `games/plants-vs-zombies/`，使用原生 HTML、CSS 和 ES modules，不引入构建工具或依赖。游戏状态由 `game.js` 管理，实体规则由 `entities.js` 管理，Canvas 渲染与 DOM HUD 分离；素材由 `assets.js` 统一加载并从本地 `assets/` 读取。

**Tech Stack:** HTML5、CSS、JavaScript ES modules、Canvas 2D、Python 3 本地 HTTP 服务。

**Spec:** `docs/superpowers/specs/2026-12-07-plants-vs-zombies-design.md`

## Global Constraints

- 第一版包含 5 行 × 9 列草坪、阳光资源、植物卡牌、植物冷却、分路普通僵尸、豌豆攻击、波次推进和胜负结算。
- 包含向日葵、豌豆射手、坚果墙三种植物；包含普通僵尸和豌豆子弹。
- 默认支持鼠标和触屏，不实现摄像头手势控制或联网能力。
- 角色图片必须来自本地 `games/plants-vs-zombies/assets/`，不得用 emoji 替代角色。
- 原版角色素材仅用于本地个人原型；未确认授权时不得宣称可公开再分发或商业使用。
- 不新增前端依赖、不引入构建步骤、不修改泡泡小怪兽内部逻辑。
- 所有文件使用现有项目的中文界面和相对路径风格。

## File Map

- Create: `games/plants-vs-zombies/index.html` — 页面结构、HUD、卡牌和结果屏幕。
- Create: `games/plants-vs-zombies/style.css` — 游戏页面、卡牌、草坪和响应式布局。
- Create: `games/plants-vs-zombies/src/main.js` — 初始化、事件绑定和 DOM 状态切换。
- Create: `games/plants-vs-zombies/src/config.js` — 网格尺寸、植物数据、波次和时间参数。
- Create: `games/plants-vs-zombies/src/assets.js` — 素材清单、加载函数和加载失败状态。
- Create: `games/plants-vs-zombies/src/entities.js` — 植物、僵尸、子弹、阳光实体及更新规则。
- Create: `games/plants-vs-zombies/src/game.js` — 游戏状态、主循环、碰撞、波次和胜负。
- Create: `games/plants-vs-zombies/assets/README.md` — 每个素材的来源、文件名和本地原型权利说明。
- Create: `games/plants-vs-zombies/assets/peashooter.png` — 豌豆射手真实角色图。
- Create: `games/plants-vs-zombies/assets/sunflower.png` — 向日葵真实角色图。
- Create: `games/plants-vs-zombies/assets/wall-nut.png` — 坚果墙真实角色图。
- Create: `games/plants-vs-zombies/assets/zombie.png` — 普通僵尸真实角色图。
- Create: `games/plants-vs-zombies/assets/pea.png` — 豌豆子弹素材。
- Modify: `index.html` — 增加第二张游戏卡片。
- Modify: `README.md` — 增加新游戏入口、玩法和本地素材限制说明。
- Modify: `docs/index.md` — 增加新游戏设计文档链接。

### Task 1: Prepare Traceable Character Assets

**Files:**
- Create: `games/plants-vs-zombies/assets/README.md`
- Create: `games/plants-vs-zombies/assets/peashooter.png`
- Create: `games/plants-vs-zombies/assets/sunflower.png`
- Create: `games/plants-vs-zombies/assets/wall-nut.png`
- Create: `games/plants-vs-zombies/assets/zombie.png`
- Create: `games/plants-vs-zombies/assets/pea.png`

**Interfaces:**
- Produces exact relative asset URLs consumed by `src/assets.js`.
- Produces a source table naming each file, source page, retrieval date, and local-only usage limitation.

- [ ] **Step 1: Create the asset directory and source manifest.**

```bash
mkdir -p games/plants-vs-zombies/assets
```

Write `assets/README.md` with one row for each required image. Record only sources actually inspected; do not invent licensing claims.

- [ ] **Step 2: Obtain each image from a traceable source.**

Save the five files with the exact names above. Prefer transparent PNGs. If a result is only a screenshot, crop only the character and document that it is a locally retrieved reference image. Do not silently replace missing assets with CSS drawings or emoji.

- [ ] **Step 3: Verify asset files.**

Run:

```bash
file games/plants-vs-zombies/assets/*.png
```

Expected: all five files are readable image files with non-zero dimensions.

### Task 2: Build the Static Game Shell

**Files:**
- Create: `games/plants-vs-zombies/index.html`
- Create: `games/plants-vs-zombies/style.css`
- Create: `games/plants-vs-zombies/src/main.js`

**Interfaces:**
- `index.html` exposes `#game-canvas`, `#sun-count`, `#wave-label`, `#pause-button`, `#restart-button`, `#plant-cards`, `#message`, and screen sections `#screen-title`, `#screen-game`, `#screen-result`.
- `main.js` exports `boot()` and binds game callbacks to these DOM elements.

- [ ] **Step 1: Write the static page.**

Include a title screen, game screen, result screen, HUD, three card buttons with `data-plant`, a canvas, pause/restart controls, and a return link to `../../index.html`. Load `style.css` and `src/main.js` as a module.

- [ ] **Step 2: Add the responsive visual shell.**

Style the game card rail, lawn canvas container, HUD, buttons and result states. Keep the canvas horizontally usable on narrow screens with `overflow-x: auto`; do not make the board too small to click.

- [ ] **Step 3: Add a boot placeholder and verify module loading.**

Implement `boot()` to reveal the title screen and bind the start button. Run:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/games/plants-vs-zombies/` and verify the page renders without a module error.

### Task 3: Add Configuration and Asset Loading

**Files:**
- Create: `games/plants-vs-zombies/src/config.js`
- Create: `games/plants-vs-zombies/src/assets.js`

**Interfaces:**
- `GRID = { rows: 5, cols: 9, cellWidth: 92, cellHeight: 104 }`.
- `PLANTS` contains `sunflower`, `peashooter`, and `wallNut`, each with `cost`, `cooldown`, `maxHealth`, and `asset`.
- `loadAssets()` returns `Promise<Record<string, HTMLImageElement>>` and rejects when a required local image cannot load.

- [ ] **Step 1: Define the exact gameplay constants and plant data.**

Keep all costs, cooldowns, damage, movement speed, wave count, and spawn intervals in `config.js`, not scattered through the loop.

- [ ] **Step 2: Implement `loadAssets()`.**

Create image elements from `../assets/*.png`, resolve after every image has loaded, and reject with the failed filename on error.

- [ ] **Step 3: Verify each configured path.**

Open the game page with DevTools and confirm all five image requests return 200 and no image-load rejection appears.

### Task 4: Implement Pure Entity Rules

**Files:**
- Create: `games/plants-vs-zombies/src/entities.js`

**Interfaces:**
- `createPlant(type, row, col, now)` returns a plant object with `type`, `row`, `col`, `x`, `y`, `health`, `lastActionAt`, and `cooldownUntil`.
- `createZombie(row, now)` returns a zombie object with `row`, `x`, `health`, `speed`, `damage`, and `attackCooldownUntil`.
- `createProjectile(row, x, damage)` returns a projectile object.
- `createSun(x, y, value)` returns a collectible sun object.
- `updateZombie(zombie, delta, blocker)` moves or attacks based on the blocker.
- `updateProjectile(projectile, delta)` advances a projectile.

- [ ] **Step 1: Write a browser-runnable rule check.**

Use a small exported `runEntityChecks()` function with assertions for plant costs, zombie movement, blocker damage, projectile advancement, and sun collection state. Keep checks independent from DOM rendering.

- [ ] **Step 2: Implement the entity constructors and update functions.**

Use plain objects and deterministic arguments. A sunflower emits a sun only after its configured interval; a peashooter emits a projectile only when a same-row zombie exists and its cooldown has elapsed.

- [ ] **Step 3: Run the rule check from the browser console.**

Call `runEntityChecks()` after loading the module. Expected: no assertion failure.

### Task 5: Implement Game State and Canvas Loop

**Files:**
- Create: `games/plants-vs-zombies/src/game.js`
- Modify: `games/plants-vs-zombies/src/main.js`

**Interfaces:**
- `createGame({ canvas, assets, onStateChange, onMessage })` returns `{ start(), pause(), restart(), selectPlant(type), handleBoardClick(x, y), collectSun(id), getState(), destroy() }`.
- `getState()` returns `{ phase, sun, wave, plants, zombies, projectiles, suns, selectedPlant, paused }`.

- [ ] **Step 1: Implement the initial state and board coordinate helpers.**

Initialize 50 empty cells, 150 sun, wave 0, and no entities. Convert pointer coordinates into row and column using the canvas bounding rectangle and `GRID` dimensions.

- [ ] **Step 2: Implement card selection and planting rules.**

Reject occupied cells, insufficient sun, and cooling cards without changing state. On success subtract cost, create the plant, and set its cooldown.

- [ ] **Step 3: Implement sunlight, zombie waves, entity updates, collision, and win/lose conditions.**

Spawn timed suns and zombies. Update plant actions, zombie movement, projectile hits, blocker attacks, and sun pickup. End in `won` after all configured waves are cleared; end in `lost` when a zombie crosses the left edge.

- [ ] **Step 4: Implement Canvas rendering.**

Draw the lawn grid, plants, zombies, projectiles, and suns using loaded images. Draw a visual selected-cell/card state and avoid emoji or placeholder character glyphs.

- [ ] **Step 5: Connect main.js controls and DOM updates.**

Bind card buttons, canvas pointer clicks, sun collection, pause, restart, start, and result actions. Update sun count, wave label, card disabled/cooldown states, message text, and result screen from `onStateChange`.

- [ ] **Step 6: Exercise the golden path manually.**

Start the game, collect a sun, plant a sunflower and peashooter, observe a projectile hit, pause and resume, then restart. Confirm no console errors.

### Task 6: Integrate the Game into the Collection and Docs

**Files:**
- Modify: `index.html`
- Modify: `README.md`
- Modify: `docs/index.md`

**Interfaces:**
- Root entry links to `games/plants-vs-zombies/index.html` using the same relative link convention as the existing card.
- Docs mention local-only original-art asset limitations and the new game’s basic controls.

- [ ] **Step 1: Add the second game card.**

Update the count from 01 to 02 and add a card with title, short description, tags, and a working “开始游戏” link.

- [ ] **Step 2: Update running and project-structure documentation.**

Document the new URL, classic tower-defense controls, board scope, and that the original character images are local prototype assets whose redistribution rights are not asserted.

- [ ] **Step 3: Verify both entries.**

Open the root page and click both game links. Expected: both pages load, and the original bubble game remains unchanged.

### Task 7: End-to-End Verification and Completion Audit

**Files:**
- Verify all files listed above; modify only if a verification defect is found.

- [ ] **Step 1: Run a static path and syntax check.**

```bash
find games/plants-vs-zombies -type f -maxdepth 3 -print
```

Confirm every file in the File Map exists and asset paths match the manifest.

- [ ] **Step 2: Run the local server and inspect the golden path.**

```bash
./start.sh 8000
```

Verify root entry, game start, card selection, planting, sun collection, projectile collision, wave progression, win/lose, pause, restart, and return link.

- [ ] **Step 3: Inspect narrow-screen behavior.**

Use a narrow browser viewport and touch emulation. Confirm card buttons and board cells remain clickable and the board can scroll horizontally.

- [ ] **Step 4: Perform the prompt-to-artifact audit.**

Check that the final state contains: a second playable game; a classic tower-defense loop; local real character images for every required role; a documented local-only asset boundary; root navigation; preserved existing game; and evidence from manual browser verification. Do not mark complete if any item is missing or only inferred.
