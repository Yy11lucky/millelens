# Procedural organ studies · 三维资产说明

[返回项目](../README.md) · [场景着色器](../src/scene/studio.ts) · [交互](../src/scene/OrganView.tsx)

<p align="center">
<img width="31%" src="../src/models/heart.webp" alt="心脏示意">
<img width="31%" src="../src/models/kidney.webp" alt="肾脏示意">
<img width="31%" src="../src/models/brain.webp" alt="脑示意">
</p>

三套模型通过本目录中的数学造型代码生成。没有载入第三方网格、病人影像、扫描、贴图或预制器官模型。尺寸为造型单位，血管分支、脑沟、器官比例和配色都经过艺术化处理。仅为识别研究主题的视觉线索，不能作为解剖定位或病理判断依据。

本页说明的是“旋转 3D”中的实时场景。首页默认的[可放大仿真图](../docs/ATLAS.md)使用另一套独立制作的二维资产。它们没有投射到三维网格上。

## 从形体到浏览器

1. [sculpt.py](sculpt.py) 在规则网格上计算近似有符号距离场，用平滑并集、切面和变半径曲线构造表面。用 marching cubes 提取三角网格，按三个半径采样遮蔽，再把环境遮蔽强度写入顶点。
2. [heart.py](heart.py) 组合心体、主动脉弓、管口和表面血管。用沿路径运输的局部坐标系构造渐细的分支，将分支根部锚定在主干上。[kidney.py](kidney.py) 用内凹肾门、两条血管和输尿管区分轮廓。[brain.py](brain.py) 为两半球施加形变波场，并过滤离散小块。这些形状没有对应任何具体受试者。
3. [pack.mjs](pack.mjs) 简化三角面后重新排序、量化、压缩，生成 glTF 2.0 二进制模型。使用 `KHR_mesh_quantization` 和 `EXT_meshopt_compression`。顶点包含自定义 `_INK` 材料编号，色彩 alpha 通道存储遮蔽。通用查看器可能只显示基础材质。
4. 页面用正交相机和[自写 GLSL](../src/scene/atlas.frag.glsl) 表现边缘光、反射、沿模型表面的多尺度程序纹理和可切换的等高线。帧更新由交互和尺寸变化触发。独立海报从相同模型、相同姿势生成，供不支持 WebGL 2 的设备在三维模式下使用。

| 模型 | 顶点数 | 三角面数 | GLB 字节 |
| ---- | -----: | -------: | -------: |
| 心脏 | 70,146 |  140,000 |  717,424 |
| 肾脏 | 55,008 |  110,000 |  500,236 |
| 脑   | 55,006 |  110,000 |  617,668 |

## 在项目根目录重建

正常运行和构建网站不需要 Python。若要改造型，请在独立工作副本中运行下列步骤。输出会替换 `src/models` 中对应的资产。建议使用独立的 Python 环境，本次使用 Python 3.14。Python 依赖版本见 [requirements.txt](requirements.txt)。

```sh
npm ci
python -m pip install -r modeling/requirements.txt
python -B modeling/heart.py
python -B modeling/kidney.py
python -B modeling/brain.py
node modeling/pack.mjs heart kidney brain
npm run models:check
node modeling/posters.mjs
npm run build
```

中间网格写到被忽略的 `artifacts/`。几何运算会占用较多内存，建议逐个运行。只重建心脏时可在生成对应网格后运行 `node modeling/pack.mjs heart`。海报脚本需要浏览器和 WebGL 2，Windows 默认 Edge，其他平台可用 `npx playwright install chromium`。不同 GPU 和浏览器的光照及抗锯齿可能略有差别。

运行 `npm run dev` 后，打开[三模型工作台](http://127.0.0.1:5317/modeling/studio.html)或[带等高线的单模型](http://127.0.0.1:5317/modeling/studio.html?id=heart&yaw=0.5&lines)。`yaw` 和 `pitch` 是相对于初始姿态的弧度偏移。工作台仅供开发使用。

器官结构概念阅读可参考 [NHLBI 心脏结构](https://www.nhlbi.nih.gov/health/heart/anatomy)、[NIDDK 肾脏](https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work) 和 [Johns Hopkins 脑结构](https://www.hopkinsmedicine.org/health/conditions-and-diseases/anatomy-of-the-brain)。这些页面的图像没有打包进项目。
