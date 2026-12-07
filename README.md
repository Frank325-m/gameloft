# 泡泡小怪兽 · 手势射击

面向小朋友的本地网页游戏：用摄像头识别「手指枪」手势，打爆漂浮的泡泡怪兽。完整规则与架构见 [DESIGN.md](./DESIGN.md)。

## 运行

```bash
./start.sh          # 默认 http://localhost:8000，可传端口：./start.sh 9000
```

- 必须通过 `localhost` 访问（摄像头要求安全上下文），不能直接打开 `index.html`。
- 手势识别库与模型已放在 `vendor/`，**离线可用**；视频只在本机处理。
- 推荐 Chrome / Edge / Safari 新版本。首次访问需允许摄像头。
- 加 `?debug` 可显示帧率与手势数值，如 `http://localhost:8000/?debug`。

## 玩法

| 动作 | 手势 |
| --- | --- |
| 瞄准 | 食指指向屏幕，准星跟随指尖 |
| 发射 | 拇指向食指根部一扣（或拇指与食指捏合） |
| 点菜单按钮 | 准星停在按钮上约 1.2 秒，或直接「扣扳机」 |

玩法模式（首页切换）：手指枪 / 停一停就射（准星停在泡泡上自动发射）/ 鼠标触屏（无摄像头时自动启用）。

## 调参

所有数值（难度、泡泡概率、手势阈值、平滑等）都在 [src/config.js](./src/config.js)。
若发射过于灵敏或不灵敏，调整 `GESTURE.closeThumbGap` / `openThumbGap`（用 `?debug` 观察 thumb / pinch 数值）。
# gameloft
