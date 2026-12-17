# 开发与部署手册

项目根目录是 MilkyFrog-World。原始媒体保留在上一级。Node 22+，无运行时依赖和打包器。Windows PowerShell 遇到脚本执行限制可用 npm.cmd 代替 npm。

## 模块分工

- `web/world.js` 负责纯状态、数值、离线时间、行为决策、收获判定和导入清洗。所有时间从外部传入。测试可以模拟数小时。
- `web/app.js` 管理输入、弹窗、存档和主循环。点击、滑动、小游戏和闲置共用动作调度。页面进入后台保存进度，返回后再计算时间差。
- `web/actor.js` 只读取动作、时间、视线、目标位置和贴图。角色通过 trigger、draw、busy、pos、look、stroke、release、landing 接口与宿主交互。它混合上一个姿势和新动作，调度脚步、咬下和吞咽的声音，并在打断时清掉旧事件。
- `web/motion.js` 按进度采样关节、脸部、呼吸和道具状态。route 用目标距离和精力算出步数、步时，gait 让支撑脚在世界坐标中保持固定。以 400 个绘图单位为站立高度。
- `web/skin.js` 按三视图轮廓逐行计算身体的朝向、倾斜和局部形变。`web/limbs.js` 计算肩、肘、腕、脚掌、指尖和接地投影。`web/puppet.js` 负责遮挡顺序、五官与道具。新渲染器可以复用动作输入，不必读取存档。
- `web/atmosphere.js` 绘制光点和蝴蝶，并将风景、氛围、角色合成明信片。横竖屏更换同场景的两套构图。相机只合成游戏画布，不获取摄像头权限。
- `web/games.js` 负责两款小游戏的帧循环和退出清理。结算交回 act。扩展新游戏时应覆盖退出、重试、奖励和最高纪录。
- `web/chat.js` 的 converse 接受异步 adapter。未来接入模型应只传必要的、经用户选择的记忆摘要，不直接把 state 交给远端。模型返回的文本通过转义或 textContent 显示。当前没有联网对话、语音识别或语音克隆。
- `web/sound.js` 分离私用录音与合成声。新增语音时可在这一层加入暂停、打断与音量控制。

## 本地验证

1. 运行 `npm test`。干净检出无专属包时自动跳过需要 FFprobe 的私有媒体验证。
2. 运行 `npm start`。浏览器访问 http://127.0.0.1:4174 。双击启动脚本使用同一个地址，不对局域网开放。
3. 可选运行 `npm run test:ui`。该脚本依赖开发机另备的 Playwright 和 Microsoft Edge。环境变量 BROWSER_CHANNEL 可指定另一个已安装的 Chromium 通道。截图在 test-results 下，和角色包一样禁止上传。
4. 测试桌面、窄屏和横向小屏。确认场景标签可点、视频有声、小游戏可中断、聊天记忆跨刷新、相机可保存。再关闭声音确认不会自动恢复播放。
5. 若改动源代码，重新运行 `npm run offline` 更新本地单文件。它通过 data URL 封装原生 ES 模块，要求直接以相对路径命名导入，无循环依赖。HTML 可能被禁止本地脚本的查看器拦截。

## 检查新动作

先在 `tests/motion.test.mjs` 加入关键时刻的姿态断言。除了动作本身，还要检查左右方向、被打断时的过渡和音效触发次数。再从游戏的「玩耍 → 奶蛙小剧场」检查实际画面。实机测试请在行走时摸头、连点肚皮、把手指移出角色再松开，并检查低动态模式和切回前台时的表现。

以下命令只用于开发者本地审片，需要完整角色包和本机可解析的可选依赖 `@napi-rs/canvas`。日常游玩、测试和构建都不依赖该库。

- `node tests/poses.mjs` 生成常用姿势对照图。可指定动作和采样数量，例如 `node tests/poses.mjs milk 10` 或 `node tests/poses.mjs wander 15`，结果保存在 test-results。
- `node tools/reel.mjs` 还需要 FFmpeg。它用游戏的姿势和绘制函数生成一段有配乐的本地演示片，写到 local 下。已有同名文件时停止。预览片按固定顺序展示动作，实际游戏由输入和自主行为驱动。

## 公开构建与手机版

`tools/build.mjs` 按固定清单复制 26 个文件到 dist：公开入口、脚本、样式、PWA 清单、离线 Service Worker、隐私说明、场景与图标。遇到未知的目标文件、符号链接或大段内联媒体就停止。公开入口直接进入本地选择器，并在首次导入后把角色形象保存在本机 IndexedDB，设置中可更换。只把 dist 作为静态目录，并为 .js/.webp/.webmanifest 设置正确的内容类型。`check.yml` 执行校验与测试，`pages.yml` 把 dist 部署到 GitHub Pages，`mobile-android.yml` 用 Capacitor 构建 Android 包。手机发布细节见 [手机版发布手册](mobile.md)。

不要将 web 目录整体部署。不要使用 git add -f 加入被忽略内容。提交前查看 git diff --cached --stat 和 git ls-files。开发辅助截图、原版视频、原图、角色包、离线 HTML、用户导出的 JSON 与私有角色照片均不应入库。
