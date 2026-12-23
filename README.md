<div align="center">

# 星阙 · GENESIS 2027

**《2027 跨年钟声与我的生日序章》**<br>
A midnight overture for **ChaoYuZhang** · 2027.01.01

[![在线游玩](./art/live.svg)](https://chaoyuzhang001.github.io/genesis-2027/)
[![影片](./art/film.svg)](./public/preview_web.mp4)
[![合成音轨](./art/music.svg)](./src/score.js)
[![静态部署](./art/pages.svg)](./.github/workflows/deploy.yml)

[**进入星阙 · Enter the city**](https://chaoyuzhang001.github.io/genesis-2027/)　·　[90 秒预览 · Watch](https://chaoyuzhang001.github.io/genesis-2027/preview_web.mp4)　·　[海报原图 · Poster](./poster_2027.png)

<a href="./poster_2027.png"><img src="./poster_2027.png" alt="星阙生日纪念海报，献给 ChaoYuZhang" width="290"></a>

</div>

钟楼在水面上方走完最后一分钟。第一声新年钟响，万千火花飞向江心，装配成一座能转动的生日八音盒。点亮五盏星灯，和好友一起许愿。

## 怎么玩 · Play

- **观看序章** 开启 90 秒实时演出。点右下角章节可直达零点、烛光或片尾。点一下画面隐藏或唤出控制栏。
- **自由漫游** 可随时接管导演镜头。拖动旋转、滚轮缩放、WASD 移动、Q/E 升降、Shift 加速。手机用单指、双指和左侧摇杆。地标菜单可以直接飞到钟楼、星盘、月桥、樱岸、星空和蛋糕。
- **寻星灯** 带你飞向下一颗金色四芒星。点星灯收集，集齐五盏解锁连环烟花。轻触天空指定烟花位置。
- **去许愿** 飞到蛋糕旁。点火焰或「吹蜡烛」熄灭，再点可复燃。点「吹气」并允许麦克风，等提示出现后对着麦克风吹气。
- **写祝福** 输入昵称和祝福。选择「邀请好友同游」后，将链接分享给朋友。收到邀请的朋友点「加入同游」，双方保持在线并关闭弹窗就能看到新祝福。后加入的人看不到更早的留言。
- **合影** 自动生成 1080 × 1920 纪念图。可以保留星辰头像，也可选两张本机照片。支持保存、长按、系统分享或复制图片。扫码可回到作品，当前房间的纪念图还会携带邀请链接。
- **快捷键** 空格暂停、继续或放烟花，M 控制声音，F 切换全屏，Esc 返回。首页按北京时间显示新年倒计时，影片使用独立的演出时钟。

Choose **观看序章** for the real-time film or **自由漫游** to explore. Drag to orbit, wheel or pinch to zoom, and use WASD or the touch stick to travel. Collect five golden stars, tap the candle to make a wish and open **合影** for a souvenir with two local portraits. **轻量影片** plays the optional 90-second H.264 preview.

## 运行与构建 · Run & build

使用 Node.js 22.12+ 或 24 LTS 和 npm。在仓库根目录执行以下命令。

```sh
npm ci
npm run build
npm test
```

- `npm run dev` 启动开发服务器。`npm run preview` 预览构建。
- 双击 `dist/index.html` 会转入内嵌脚本、字体和贴图的 `offline.html`。移动、祝福、点烛、合影可在不联网时使用。把 `preview_web.mp4` 与 `poster_2027.png` 放在 HTML 旁可保留影片和海报入口。
- 静态站点发布整个 `dist/`。所有资源按相对路径读取，主页先显示内联粒子与进度，再加载材质、几何和着色器。海报和影片按需读取。建议使用支持 WebGL 2 的近期 Chrome、Edge、Safari 或 Firefox。低性能设备可选「流畅」或播放轻量影片。

## 三行发布 · Deploy to Pages

已有这个工程的 `main` 分支、首个提交和已登录的 GitHub CLI 时，在个人账号下新建站点的三行命令如下。只在没有 `origin` 的新副本上执行。仓库已存在时，把第一行替换为 `git remote add origin https://github.com/OWNER/genesis-2027.git`，将 `OWNER` 改为自己的账号。

```sh
gh repo create genesis-2027 --public --source=. --remote=origin
gh api --method POST 'repos/{owner}/{repo}/pages' -f build_type=workflow
git push -u origin main
```

[工作流](./.github/workflows/deploy.yml)从锁文件安装、构建、验收并上传 `dist/`，由 `github-pages` 环境发布。已关联的站点以后只需推送 `main`。站点使用项目子路径。若自行更换域名，HTTPS 下的房间链接会跟随当前站点。另请将 [room.js](./src/room.js) 的 `cdn` 调整为自己的线上地址，用于本地文件版二维码。

参考 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)、[Pages API](https://docs.github.com/en/rest/pages/pages) 和 [Vite 静态部署](https://vite.dev/guide/static-deploy.html)。

## 导演时间表 · Cue sheet

| 片中时间 | 画面与声音 |
| --- | --- |
| 00:00–00:03 | 预演场景时钟 63.75–66.75 秒。火花聚拢，三层机械蛋糕亮起烛火。 |
| 00:03–00:50 | 低音钟过门，掠过江面，环绕悬浮钟楼，近看黄铜齿轮和擒纵结构。 |
| 00:50–01:00 | 十个立体倒计时数字依次落在表盘上。 |
| 01:00–01:05 | 零点钟响，楼窗波纹、烟花雨和水波扩散。逆平方引力牵引火花，机械底座和蛋糕分层装配。 |
| 01:05–01:16 | 烛芯点亮，八音盒奏起生日旋律，近景掠过果实、花瓣与金饰。 |
| 01:16–01:30 | 烛光飞向字面，汇成 HAPPY BIRTHDAY、ChaoYuZhang 与 2027.01.01。 |

## 录制和验收 · Capture & audit

准备好 Chromium 系浏览器、FFmpeg、ffprobe 和支持 libx264 的构建。可用 `CHROME_BIN` 指定浏览器。先构建，再依次运行下列命令。工作流只负责网站，重新渲染电影在本机完成。

```sh
npm run render
npm run encode
npm run build
npm test
npm run audit:film
npm run qa
```

- `render` 以 48 kHz 立体声程序合成完整音轨，逐帧计算频谱。无头浏览器以 3840 × 2160 内部缓冲、4× MSAA、每帧三个真实三维时刻的快门积分和 27 点景深采样输出 1920 × 1080。软件路径可设 `SOFTWARE_GL=1`。每帧通过本机回环连接送到 FFmpeg，编码器确认接收后才提交下一帧。无需磁盘序列帧。
- `_release_media/2027_Genesis_Birthday.mp4` 是本地高码率母版，连同 `.capture/` 和 `node_modules/` 一并忽略。只提交 `public/preview_web.mp4`，两遍编码为 960 × 540、30 fps 的小于 15 MB 版本。
- `audit:film` 核对全部时间戳、亮度、重复帧、三次切点与 AAC 瞬态。`qa` 在项目子路径实际打开页面，模拟弱网、触控、合影和麦克风，记录真实帧间隔、内存和控制台。`QA_RELAY=1` 额外测试两名访客在线互通。测试结果位于 `.capture/qa/result.json`。`LIVE_URL` 可指定已发布的 HTTPS 站点。
- `npm test` 不需要浏览器或 FFmpeg，检查三种比例的运镜、音轨触发、WebP、海报、相对路径与预览片体积。`GENESIS_BUDGET_ROOT` 可把录制的磁盘预算检查扩展到父工作区。

## 模块 · Inside the world

| 源码 | 职责 |
| --- | --- |
| `src/director.js` · `world.js` | 镜头分镜、交互控制、质量自适应与镜面反射渲染 |
| `src/tower*.js` · `district.js` · `skyline.js` | 天文钟楼、城阙、挑檐、桥与窗光 |
| `src/cake*.js` · `inscriptions.js` | 多层机械蛋糕、微雕珐琅、烛焰和挤出立体字 |
| `src/firmament.js` · `water.js` · `grade.js` | 星云天幕、体积光、水面反射、HDR 泛光、景深与调色 |
| `src/fireworks.js` · `lanterns.js` · `constellation.js` | 弹道烟花、轨道星尘、百万级汇聚粒子和光雕 |
| `src/score*.js` · `audio.js` | DSP 乐器、鼓点、谐波钟、多普勒烟花和生日旋律变奏 |
| `src/play.js` · `room.js` · `memento.js` | 收集、吹气、实时祝福与合影 |

内置生图工具制作了两张表面材质、[高潮概念图](./art/concept_65.png)和纪念海报。两张 WebP 从模型输出重采样至 2K，每张小于 800 KB。几何、粒子、动态倒影与相机都实时计算。[美术提示词和处理规格](./art/prompts.md)可供复核。字体来自 Cormorant Garamond 与 Noto Serif SC，使用精简字形。第三方版权和许可证见 [licenses](./licenses/)。

## 同游与隐私 · Privacy

照片只在本机画布合成。点「吹气」才请求麦克风，检测强度与频段，成功、取消、切出页面或 16 秒超时后释放。实际能否使用取决于浏览器权限和安全上下文。[媒体设备权限说明](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)

默认祝福只在本机显示。同游需要主动点击邀请或加入，使用浏览器内置 Web Crypto 的 AES-GCM 处理昵称和留言，经 [EMQX 公共 MQTT 服务](https://www.emqx.com/en/mqtt/public-mqtt5-broker) 的 WebSocket 连接中转。房间信息放在邀请链接的 `#room=` 片段。请只向愿意邀请的人分享带房间的链接和纪念图。中继能看到连接和流量元数据。服务或网络不可用时保留本机体验。请勿发送敏感内容。页面没有账号系统、访客数据库或相册上传接口。

Photos and microphone samples stay on the device. Live wishes are optional and ephemeral. The invitation and its QR code grant access to anyone who has them. Both guests need to join and remain online. Relay availability and frame rates depend on the network and device.
