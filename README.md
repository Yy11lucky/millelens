<div align="center">

<img width="60" alt="" src="src/mark.svg">

# 千人镜 · MilleLens

**同样是 1,000 人，研究里的两组各发生了什么？**

**[下载离线应用](https://github.com/Yy11lucky/millelens/releases/download/v1.1.0/MilleLens.html) · [观看 71 秒演示](https://github.com/Yy11lucky/millelens/releases/download/v1.1.0/MilleLens-demo.mp4) · [查看仿真图](https://github.com/Yy11lucky/millelens/releases/download/v1.1.0/MilleLens-atlas-preview.png) · [全部下载](https://github.com/Yy11lucky/millelens/releases/tag/v1.1.0)**

[English](README.en.md)　·　[1.1 更新](CHANGELOG.md)　·　[核对原始数据](docs/EVIDENCE.md)　·　[核查器评测](docs/EVALUATION.md)　·　[重建三维模型](modeling/README.md)

</div>

![千人镜实拍。左侧展示 SELECT 主要心血管事件的观察比例差，右侧是可放大的心脏仿真图，下方是两组千人图和另一项安全性结局。](docs/images/study.png)

在 [SELECT 论文](https://pubmed.ncbi.nlm.nih.gov/37952131/)里，主要心血管事件的 HR 为 0.80。有人转述成“少了 20 个百分点”。怎么发现这个错误，又怎么把数字讲给家人听？

千人镜把这两个问题放在同一页。读者能找回原始的 701/8,801 和 569/8,803，把两组换算成每千人约 80 人和 65 人，再看同一研究因不良事件永久停药的人数。两种结局分别讨论，不做加减或打分。

**中英双语 · 本地运行 · 无账号和 API 密钥 · 支持单文件离线使用**

> 仅用于临床试验阅读、风险沟通和教学练习。内置数据来自论文公开的组别汇总。工具未经临床验证，无法预测个人风险或指导诊疗。请勿输入病历或个人身份信息。

## 近看器官结构

点开主图，选择局部，或用滚轮、双指和加减按钮放大。键盘可用方向键平移、Home 复位、Esc 关闭。要从不同角度看外形，选择 **旋转 3D**。三张 AI 仿真图和三套程序生成的立体示意独立制作，彼此不作空间配准。图中形态和细节未经逐项解剖校核，不能用来定位或测量。

| [心脏前面](src/atlas/heart.png) | [肾脏冠状切面](src/atlas/kidney.png) | [脑的外侧面](src/atlas/brain.png) |
| --- | --- | --- |
| 大血管、心表血管、心尖 | 皮质与髓质、肾盏与肾盂、肾门 | 脑沟与脑回、脑表血管、小脑与脑干 |

[查看放大界面](docs/images/atlas.png)　·　[图像制作与参考资料](docs/ATLAS.md)

## 用一张屏幕讲清楚

在试验解读页点击右上角的 **讲解模式**。按左右方向键依次讨论主要结局、安全性和读者关心的问题，按 Esc 返回原来的结局。手机上使用底部箭头。每组的点阵、记录人数和百分比会一起切换视角。

![讲解模式的第三步，分别呈现主要结局和安全性并邀请读者提问](docs/images/present.png)

## 先试一个具体问题

1. 打开 **试验解读 → 查看证据**。核对分子、分母、随访和原论文。切换到“未发生”，比较另一种讲法。
2. 打开 **表述核查**。点击“百分点”和“每千人差”，比较 HR、百分点和自然频数。再点“结局错配”，观察何时需要人工复核。
3. 回到 **复述练习**，用自己的话复述两种结局。选择想问医生的问题，导出 [一页沟通卡](docs/images/card.png)。练习里的个人文字不会写入图片。扫描卡上的二维码可联网打开该研究的论文页面。
4. 想读另一篇论文时，打开 **自建对照 → 从摘要提取人数 → 试用虚构示例**。主动指定 A、B，确认同一观察期、结局与分析人群，再生成千人图。

| 临床阅读中的易错点 | 可以现场验证的处理 |
| --- | --- |
| 用一个分母套所有结局 | [DAPA-CKD 表 2](https://www.nejm.org/doi/full/10.1056/NEJMoa2024816) 在主要结局和容量不足事件使用不同分母。切换结局，计算式一起变化。 |
| 两边取整后再相减 | [POINT](https://pubmed.ncbi.nlm.nih.gov/29766750/) 图中 65 和 50 相差 15。用原始比例计算的差约为 15.58，取整为 16。点开“计算过程”可复算。 |
| 复合结局被写成单一事件 | 将“主要心血管事件”替换成“死亡”，核查器要求人工复核。 |
| 摘要把干预组写在前面 | 提取器保留原句，手动分组。将 `18/200（9.0%）` 改为 `18/200（8.0%）` 可触发冲突。 |

![三项试验及心脏、肾脏和脑的 AI 仿真图](docs/images/library.png)

<details>
<summary><b>查看证据详情、核查、摘要提取和移动端</b></summary>

![在原始人数下独立列出原文 HR 与 95% 置信区间](docs/images/evidence.png)
![核查错误的百分点表述](docs/images/check.png)
![人工确认摘要中的两个组别](docs/images/extract.png)

<img src="docs/images/mobile.png" width="340" alt="移动端肾脏研究">

</details>

## 运行

已有 `MilleLens.html` 的读者，直接用现代浏览器打开。单文件包含字体、模型、图片、数据和代码，外部论文链接需要联网。WebGL 2 不可用时显示预渲染插图。

从源码开发需要 Node.js 22.18 或以上版本和 npm。推荐 Node.js 24。

```sh
npm ci
npm run dev
```

本地开发地址为 [127.0.0.1:5317](http://127.0.0.1:5317/)。端口忙时可用 `npm run dev -- --port 5318`。首次安装依赖需要网络。

```sh
npm run build
npm run preview
```

| 输出 | 用途 |
| --- | --- |
| `dist/MilleLens.html` | 双击运行，适合断网演示，无需本地服务器 |
| `dist/index.html` 与 `dist/assets/` | 一起部署到静态网站，支持仓库子路径，需通过 HTTP(S) 打开 |
| `dist/THIRD_PARTY.txt` | 发布网站时保留的依赖许可。单文件版也内嵌了完整声明 |

静态站点可打开 `#read/POINT/safety/en` 直达指定语言和结局。地址只包含页面、内置试验、结局与语言。部署只需上传构建产物，**不要把项目根目录、测试记录或本地草稿当作站点目录**。

## 验证

```sh
npm test
npm run evaluate
npm run models:check
npm run verify
```

完整验证会执行单元测试、人工编写的表述回归、glTF 校验、类型检查、双版本构建及 Playwright 浏览器测试。Windows 默认使用 Edge，其他平台先运行 `npx playwright install chromium`。可设置环境变量 `PW_CHANNEL=chromium` 选用 Playwright 的 Chromium。浏览器测试使用本机 5362 端口。`npm run screenshots` 会从已构建的单文件离线抓取本页截图。

表述核查使用字符片段检索、限定词表和数值规则。它不会调用大语言模型，也不会自动批准医疗内容。仓库提供 [64 条自编示例与外部模型评测接口](docs/EVALUATION.md)，结果只表示这批回归样例的行为。

## 项目地图

| 模块 | 位置 |
| --- | --- |
| 试验记录、口径、计算 | [数据](src/core/evidence.ts) · [计算](src/core/stats.ts) · [证据账本](docs/EVIDENCE.md) |
| 本地摘要提取、草稿 | [提取](src/core/extract.ts) · [草稿校验](src/core/custom.ts) |
| 表述检索与核对 | [检索](src/check/retrieve.ts) · [规则](src/check/audit.ts) · [回归集](evaluation/claims.ts) |
| 三维资产 | [程序化建模](modeling/README.md) · [Three.js 渲染](src/scene/studio.ts) |
| 图形与制卡 | [SVG 千人图](src/ui/Comparison.tsx) · [讲解模式](src/ui/Present.tsx) · [Canvas 制卡](src/ui/cardDrawing.ts) |
| 设计取舍与验证计划 | [产品说明](docs/PRODUCT.md) · [贡献指南](CONTRIBUTING.md) |

## 开源与归属

项目源代码、标志、建模脚本、程序生成的器官网格及其海报按 [MIT](LICENSE) 开放。项目贡献者对 [AI 仿真图](docs/ATLAS.md)享有的权利也按同一许可提供。使用的图标、字体和第三方库遵循各自的[许可与署名](THIRD_PARTY_NOTICES.md)。论文版权归原权利人，引用仅用于核对试验事实。`private: true` 用以避免误发到 npm，不影响代码公开。
