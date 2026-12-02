# 作家塔罗
Vue 3 + Three.js 的 78 张文学塔罗。支持单张/三张抽牌、正逆位、牌册搜索与分享图。

## 开发
安装 Node.js 22.12+，执行：
npm install
npm run dev

## 构建与测试
npm run build
npm test

dist/ 为构建成品，可部署到任意静态网站目录。请通过 HTTP 服务访问。
src/writers.mjs 是全牌组数据及 SVG 牌面来源，文案按用户提供的版本录入，未独立核订原典。
首页与抽牌结果不常驻 WebGL；抽牌时按需加载单环 3D 牌阵，关闭时释放资源。
动效支持减少动态效果设置。尚未进行真实 iPhone/安卓设备帧率测试。
