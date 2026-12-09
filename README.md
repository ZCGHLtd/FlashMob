# FlashMob

Claude Code 桌面应用的 mod 集合。

## prism-lite

参考 [obsidian-prism](https://github.com/RMvdesi/obsidian-prism) 的视觉风格，为 Claude 桌面应用做的主题与上下文容量瓶：

- **五套样式**：跟随系统、Obsidian（黑曜）、Warm Charcoal（暖炭）、Daylight Crystal（晨晶）、Warm Alabaster（米白），同时改 App 主题、面板配色与试管液体颜色。
- **容量瓶一行**：提示框上方显示玻璃胶囊进度、上下文占用百分比、token 数和 5 小时 / 周配额；显示哪些指标可在 ⚙ 设置里勾选（另有生成速率、首字延迟、缓存命中）。
- **详情面板**：鼠标悬停展开（或点 📌 固定 / 切到点击展开）。横排三列：带刻度和气泡的玻璃试管（可在「实体试管 / 极简长条」间切换）；上下文窗口概览（模型、估算费用、系统 / 工具 / 消息分组）与 **速率 / 首字 / 缓存**三格统计（输出 tok/s、首字延迟、本次与本会话累计的缓存命中）；配额进度与剩余时间、自动压缩。
- **⚙ 设置窗格**：点卡片上的「⚙ 设置」或输入 `/prism settings` 打开，可选自动压缩阈值、勾选提示框上方一行的指标、调整三个区块的显示顺序、配额展示（紧凑 / 5h + 每周）、试管、展开方式与样式，均跨会话保存。
- **自动压缩**：可选 75% / 80% / 85% / 90% 阈值（卡片上点阈值按钮循环切换，或在设置窗格里直接选），每轮结束时达到阈值自动压缩；也可点「轻量重开」立即压缩。
- 占用率超过 60% 液体变琥珀色，超过 85% 变红。

### 安装

```
/plugin install prism-lite --marketplace ZCGHLtd/FlashMob
```

提示添加 marketplace 时输入 `y`，再选择安装范围。

### 使用

| 命令 | 作用 |
| --- | --- |
| `/prism auto` / `obsidian` / `warm` / `crystal` / `alabaster` | 切换样式（跨会话保存） |
| `/prism hover` / `click` | 切换详情面板的展开方式 |
| `/prism tube` | 显示 / 隐藏面板里的试管列 |
| `/prism settings` | 打开设置窗格 |
| `/prism show` | 点过 ✕ 隐藏后重新显示容量瓶 |

速率与首字延迟只统计主对话的模型请求，不含子代理；会话费用为本地估算，以实际账单为准。

主题与面板只在 Claude 桌面应用（以及手机、编辑器）里绘制；终端里显示文字版容量瓶。

### 开发

```
claude plugin validate prism-lite
claude plugin test prism-lite
```

## 许可

[Apache License 2.0](LICENSE)
