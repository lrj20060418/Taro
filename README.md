# 作家塔罗
Vue 3 的 78 张文学塔罗。支持单张/三张互动选牌、正逆位、图标牌册与分享图。

## 开发
安装 Node.js 22.12+，执行：
npm install
npm run dev

## 构建与测试
npm run build
npm test

dist/ 为构建成品，可部署到任意静态网站目录。请通过 HTTP 服务访问。

手机局域网预览（PowerShell）：先运行 `npm run build`，再设置 `$env:HOST='0.0.0.0'` 并运行 `node scripts/serve-preview.cjs`。手机连接同一 Wi-Fi 后访问电脑局域网 IP 的 5182 端口。HTTP 预览支持选牌、翻牌和保存；设备倾斜感应需要浏览器安全上下文。
src/writers.mjs 是全牌组数据，文案按用户提供的版本录入，未独立核订原典。
src/assets/cards/ 保存拼贴牌面；src/meanings.mjs 保存正逆位简明牌意。牌面生成脚本为 scripts/render-cards.cjs。
洗牌使用平整牌面的 CSS 位移与旋转，散开运动后合拢、摊开。完整牌组分为六组，每组 13 张；选满后等大展示，由用户分别点击翻面，选择顺序直接用于结果。
开启倾斜互动后，设备角速度调节洗牌速度。动效支持减少动态效果设置；传感器已用模拟事件验证，尚未进行真实 iPhone/安卓设备测试。


## 重建牌面图片
日常运行和构建直接使用已提交的 WebP 图片，无需额外工具。只有修改拼贴来源或牌面排版时才需要运行 `node scripts/render-cards.cjs`；该脚本依赖 Playwright、sharp 和已安装的 Edge 浏览器。可设置 `TAROT_TOOL_MODULES` 指向包含这两个包的 node_modules 目录，不依赖协作者电脑的绝对路径。
