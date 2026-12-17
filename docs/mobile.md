# 手机版发布手册

奶蛙乐园提供两条手机发布路径：**可安装的网页应用（PWA）**，以及 **Android 安装包 / AAB**。二者使用同一份 `dist` 公开构建，不含角色形象、原声或影片；玩家导入自己有权使用的素材。代码和场景仍保持零依赖、单页静态结构。

## 一、手机网页版（PWA）

`web/manifest.webmanifest`、`web/sw.js` 和 `web/art/icon-*.png` 让公开构建可以安装到主屏幕并离线打开。`sw.js` 只缓存公开界面和场景，不会缓存 `private/` 下的角色包。

### 部署到 GitHub Pages

仓库已经带有 `.github/workflows/pages.yml`。第一次使用：

1. 打开仓库 **Settings → Pages**，把 **Source** 设为 **GitHub Actions**。
2. 推送 `main` 分支，或在 **Actions → Deploy phone web (PWA)** 手动运行。
3. 部署地址为 `https://laveysanghviir599-sys.github.io/MilkyFrog-World/`。
4. 隐私说明地址为 `https://laveysanghviir599-sys.github.io/MilkyFrog-World/privacy.html`，可填进应用商店。

工作流会先运行测试，再构建 `dist` 并发布。工作流里的 `enablement: true` 会尝试自动开启 Pages；若仓库权限或套餐不允许，按第 1 步手动开启即可。

### 安装到手机

- **iPhone / iPad Safari**：分享按钮 → 添加到主屏幕。
- **Android Chrome**：菜单 → 安装应用 / 添加到主屏幕。
- 桌面 Chrome / Edge：地址栏右侧的安装按钮。

安装后以独立窗口运行，带安全区适配、竖横屏、离线界面缓存和顶部主题色。手机浏览器首次打开仍需联网加载静态文件，之后可离线进入；导入的角色形象只存在本机。

### 更新与缓存

修改 `web/` 后，把 `web/sw.js` 里的 `VERSION` 加一（例如 `mfw-shell-0.2.2`），让手机上的旧缓存被替换。页面导航始终优先取新版本，静态资源走缓存并在后台更新。

## 二、Android 安装包与 AAB

`mobile/` 是独立的 Capacitor 包装层，根目录游戏仍不引入任何运行时依赖。包装层会：

- 使用 `tools/mobile.mjs` 把公开 `dist` 复制到 `mobile/www`；
- 用 `mobile/assets/` 的图标和启动图生成 Android 资源；
- 把根目录 `package.json` 的版本号写入 Android `versionName` 和 `versionCode`；
- 调试构建产出 APK，配置签名后产出可上传 Google Play 的 AAB。

### 通过 GitHub Actions 构建

到 **Actions → Build Android app → Run workflow** 手动运行，或推送 `v*` 标签（例如 `git tag v0.2.1 && git push origin v0.2.1`）。

- 没有签名密钥时：上传 `milkyfrog-android-debug-apk` 构建产物，可直接侧载到 Android 手机测试。
- 配置了签名密钥时：上传 `milkyfrog-android-release-aab`，用于 Google Play Console。

### 配置发布签名

在仓库 **Settings → Secrets and variables → Actions** 新增：

| Secret | 内容 |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | `.jks` / `.keystore` 文件的 Base64 文本 |
| `ANDROID_KEYSTORE_PASSWORD` | 密钥库密码 |
| `ANDROID_KEY_ALIAS` | 密钥别名 |
| `ANDROID_KEY_PASSWORD` | 密钥密码 |

生成密钥（需要本机 JDK）：

```sh
keytool -genkeypair -v -keystore milkyfrog-release.jks -alias milkyfrog -keyalg RSA -keysize 2048 -validity 10000
```

在 PowerShell 读取 Base64：

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("milkyfrog-release.jks"))
```

`.jks` 文件本身已被 `mobile/.gitignore` 忽略，不要提交或上传到公开位置。妥善备份：丢失签名密钥后无法给同一个应用发布更新。

工作流会把密钥解码到 `mobile/android/app/release.keystore`，由 `mobile/scripts/configure-android.mjs` 注入 Gradle 签名配置，再执行 `bundleRelease`。

### 在电脑上本地构建

需要 Node 22+、JDK 21 和 Android SDK（含对应的 platform 与 build-tools）。在仓库根目录执行：

```sh
npm run mobile:web
cd mobile
npm install
npx cap add android
npx cap sync android
npx capacitor-assets generate --android --iconBackgroundColor '#a9e08b' --splashBackgroundColor '#addc94'
node scripts/configure-android.mjs
cd android
```

- Windows 用 `gradlew.bat assembleDebug`，macOS / Linux 用 `./gradlew assembleDebug`。
- 已有签名密钥时放到 `mobile/android/app/release.keystore`，并设置 `KEYSTORE_PASSWORD`、`KEY_ALIAS`、`KEY_PASSWORD` 环境变量，再运行 `./gradlew bundleRelease`。
- 也可以直接用 Android Studio 打开 `mobile/android`，在 **Build → Generate Signed App Bundle / APK** 中按向导签名。`android/` 目录是生成物，不进入版本库。

### 打包自己的角色（私用构建）

公开构建默认进入角色选择页。如果角色形象是自有的且允许随安装包分发，可在本地先准备好 `web/private/frog.mfw`，然后：

```sh
npm run mobile:web -- --with-pack
```

它会把角色包放入 `mobile/www/private/` 并把入口切到完整版。**这个安装包只能自己使用或在你拥有分发权的范围内使用**；不要把它提交进仓库，也不要上传到公开的 Actions 产物或应用商店。`web/private/` 与 `mobile/www/` 均已被忽略。

## 三、Google Play 上架清单

1. 在 Play Console 创建应用，应用名「奶蛙乐园」，包名与 `mobile/capacitor.config.json` 的 `appId` 一致：`com.milkyfrog.world`。首次上架后包名不可更改。
2. 上传签名后的 AAB（`milkyfrog-android-release-aab` 产物）。
3. 填写**数据安全**表单：本应用不收集、不分享用户数据；导入的图片、存档和聊天记录只存于本机。可对照 [隐私说明](privacy.html) 填写。
4. 隐私政策网址填部署后的 `privacy.html` 地址。
5. 完成内容分级与目标受众问卷（无广告、无用户间交流、无外部 AI 服务）。
6. 提供应用截图、图标（`mobile/assets/icon.png`）、简短说明与版本说明。
7. 审核备注建议写明：进入后点击「选择角色包或透明全身图」，选择任意一张透明背景 PNG / WebP 即可游玩；无需账号或额外权限。若审核环境无法提供角色图，可在地性说明应用支持导入自己的素材。

> 公开仓库和默认工作流不会附带角色、原声或影片。若你计划在商店发行版本中内置形象，请先确认对这些素材的发行授权。

## 四、iOS

当前已通过 PWA 支持 iPhone / iPad（添加到主屏幕，可离线运行）。原生 iOS 安装包需要 macOS、Xcode 和 Apple Developer 账号，GitHub 的免费 runner 无法完成签名构建。需要原生包装时，可在 Mac 上给 `mobile/` 安装 `@capacitor/ios` 后执行 `npx cap add ios`，再在 Xcode 归档；商店上架前同样需要准备隐私政策、截图和 App Privacy 问卷。
