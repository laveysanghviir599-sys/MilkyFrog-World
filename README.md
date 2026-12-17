# MilkyFrog World · 奶蛙乐园

[![构建与测试](https://github.com/laveysanghviir599-sys/MilkyFrog-World/actions/workflows/check.yml/badge.svg)](https://github.com/laveysanghviir599-sys/MilkyFrog-World/actions/workflows/check.yml) · [下载源码](https://github.com/laveysanghviir599-sys/MilkyFrog-World/archive/refs/heads/main.zip) · [开发路线](ROADMAP.md) · [参与贡献](CONTRIBUTING.md)

在湖边钓一条鱼，去小屋歇个午觉，或者什么也不做，等小伙伴自己转过去看风景。一个在浏览器里运行的 2D 陪伴游戏，包含两个场景、两款小游戏、养成、日记和本地对话。

> **第一次来？** 准备一张自己有权使用的透明背景 PNG 或 WebP 全身图就可以开始玩。公开仓库不含奶蛙角色包、原声、视频或私用离线文件。

**v0.2.1** · 单人 · 2D · 本地优先 · 原生 JavaScript / Canvas / Web Audio · 可安装到手机主屏幕

![晴光湖畔美术背景](web/art/pond.webp)

## 快速开始

安装 Node.js 22 或更新版本，无需安装项目依赖。Windows 用户可以[下载 ZIP](https://github.com/laveysanghviir599-sys/MilkyFrog-World/archive/refs/heads/main.zip)，解压后双击 `启动奶蛙乐园.cmd`，游玩时保留命令窗口。

也可以在终端运行以下命令。

```sh
git clone https://github.com/laveysanghviir599-sys/MilkyFrog-World.git
cd MilkyFrog-World
npm start
```

打开 [本机乐园](http://127.0.0.1:4174)，选择一张全身图或兼容的 `.mfw` 角色包。文件仅在本地读取，导入的图片或包会保存在这台设备上（IndexedDB），之后打开无需重复选择；可在设置里更换角色形象。游戏进度单独保存。

| 角色来源 | 体验 |
| --- | --- |
| 单张 PNG / WebP | 支持简化动作、合成提示音、场景探索、成长、小游戏和本地聊天。建议人物居中，宽高比约 3∶5，头顶与脚底少留白。 |
| 与三视图匹配的本地专属包 | 增加独立手脚与表情、转身、捧食、指尖蝴蝶、奶蛙小剧场和小屋放映机。详见[角色包说明](docs/media.md)。 |

如果已经在本地生成过完整离线版，也可用浏览器打开 `local/奶蛙乐园.html`。该文件仅供自己使用。

## 手机版
在线预览：https://laveysanghviir599-sys.github.io/MilkyFrog-World/
仓库已配置可安装的 PWA 与 Android 打包流程。推送 `main` 后，[Deploy phone web (PWA)](https://github.com/laveysanghviir599-sys/MilkyFrog-World/actions/workflows/pages.yml) 会把公开构建发布到 `https://laveysanghviir599-sys.github.io/MilkyFrog-World/`。在手机浏览器打开后：

- **iPhone / iPad Safari**：分享 → 添加到主屏幕。
- **Android Chrome**：菜单 → 安装应用 / 添加到主屏幕。

需要 APK 或上架 Google Play 时，在 **Actions → Build Android app** 手动运行或推送 `v*` 标签，即可得到调试 APK；配置签名密钥后得到签名 AAB。完整步骤、签名 Secrets、Play Console 清单与 iOS 说明见 [手机版发布手册](docs/mobile.md)。

## 第二版 · 会蹭手心的奶蛙

专属包沿用第一版的存档和素材格式。按住头顶，往左右慢慢滑，奶蛙会眯着眼往你的手心靠。它走路时两脚交替落地，抬手时蝴蝶能跟着指尖停下。等它转身去看湖时，也可以中途把它叫回来。

## 住在湖边的第一天

| 去哪里 | 试试看 |
| --- | --- |
| 草地 | 点空地让它走过去。点手碰爪，长按头顶再滑动，连戳三下肚皮看它笑。 |
| 头像 | 查看亲密度、饱腹、心情和精力。亲密度每 50 点升一级。 |
| 投喂 | 喂草莓、布丁看它捧起来吃，喂鲜奶看它仰头喝。草莓每 5 分钟补 1 颗到 6 颗，额外奖励可以超出这个数量。 |
| 聊天 | 试试“我叫小满”“我喜欢向日葵”“我喜欢什么”。说“忘记我”清除称呼和喜好。 |
| 玩耍 | 15 秒草莓雨，或在码头等浮标划入绿区提竿。金色中心有特别收获。 |
| 奶蛙小剧场 | 在「玩耍」中选动作。到湖边试试「蝴蝶停一停」，也可直接点飞过的蝴蝶。 |
| 小屋 | 床可以休息，电视里藏着一段课间故事。专属包支持短片。 |
| 湖畔 | 偶尔会冒出幸运草。捡起来，和鱼、贝壳一起放入背包。 |
| 相机和日记 | 拍一张不带界面的纪念照，或者回看陪伴小事。 |

## 数据与声音

- 对话由本地规则生成。没有连接外部模型、麦克风、分析服务或付费 API。
- 存档键为 `milkyfrog.world.1`。保留最近 80 条对话、180 条日记和养成数据。离开期间按时间差结算，单次最多折算 12 小时，长期离开也不会失去奶蛙。
- 导入的角色形象保存在本机 IndexedDB `milkyfrog.packs`，不上传到服务器；离线页面壳保存在 Cache Storage。清除站点数据或卸载应用会一并移除，可在设置里主动更换角色形象。
- 同一浏览器请只开一个游玩标签页。继续游玩请沿用上次的地址。localhost、127.0.0.1、不同浏览器、端口与离线文件之间不自动同步。浏览器可能限制直接打开的 HTML 存储。换设备、清理浏览器或移动文件前，先在设置里导出 JSON，到新设备再导入。存档是明文，含聊天内容。
- 第一次点击解锁声音。右上角可静音，设置可单独开启合成鸟鸣和琴音、调整音量、减少动态效果。
- 手机可用支持本地 HTML 执行的浏览器打开自己保管的离线文件。部分系统的文件预览器不会执行脚本。另一种方式是安装上面的 PWA 或 Android 应用，并选择自己合法持有的本地素材。电脑版地址只对当前电脑生效。
- 隐私说明见 [privacy.html](web/privacy.html)，部署后的公开地址为 `https://laveysanghviir599-sys.github.io/MilkyFrog-World/privacy.html`。

## 开发

| 命令 | 用途 |
| --- | --- |
| `npm start` | 仅在 127.0.0.1 启动开发服务。 |
| `npm test` | Node 内置测试，存在本地包时额外运行 FFprobe。 |
| `npm run assets` | 用 Node、FFmpeg 从匹配的授权输入生成本地角色包。已有包会中止。 |
| `npm run offline` | 将本地完整包和应用合并为私用 HTML。重新构建会更新生成文件。 |
| `npm run build` | 按白名单构建 26 个静态文件到 dist（含 PWA 清单、离线条和隐私页），不含角色及其衍生物。 |
| `npm run mobile:web` | 构建公开壳并暂存到 `mobile/www`；加 `-- --with-pack` 可打入自己的私用角色包。 |
| `npm run test:ui` | 可选。需要另行备好的 Playwright、Edge、开发服务和完整本地包。使用临时浏览器上下文。 |

只发布 `dist/` 里的静态代码、场景和公开图标。GitHub Actions 中 `check.yml` 负责校验与测试，`pages.yml` 负责部署手机网页版，`mobile-android.yml` 负责构建 Android 包。也可以使用任意支持 HTTPS 的静态托管服务，将发布目录设为 `dist`，构建命令为 `npm run build`。详细边界见 [开发和部署](docs/development.md) 与 [手机版发布手册](docs/mobile.md)。

[手机版发布](docs/mobile.md) · [素材处理与权利边界](docs/media.md) · [开发路线](ROADMAP.md) · [参与贡献](CONTRIBUTING.md) · [更新记录](CHANGELOG.md)

## 许可

程序代码采用 [MIT](LICENSE)。场景和图标由内置图像工具为本项目生成，来源与提示词保留在 [美术记录](docs/art.md)。本地角色形象、声音、视频及其衍生素材不在源码许可范围内，请勿随仓库、发行包、录屏或截图公开分发。
