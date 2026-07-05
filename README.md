# 日期天数计算器

`yuan-date-calculator` 是 Yuan Tools 的日期、天数、时间差计算小工具，面向需要快速确认考试倒计时、合同到期、项目截止、纪念日、两个日期之间相隔多少天等场景的用户。

## 功能范围

- 两个日期之间相差多少天。
- 可选择是否包含开始日、结束日，避免“算不算当天”的误差。
- 从今天到目标日期的倒计时。
- 工作日计算，自动排除周六、周日。
- 自定义节假日排除，适合粘贴公司假期、考试安排、项目休息日。
- 精确到分钟的时间差计算。
- 一键复制和下载文本结果。

## SEO 关键词

- 日期计算器
- 天数计算器
- 时间差计算器
- 两个日期之间多少天
- 倒计时计算器
- 工作日计算
- 节假日排除

## 技术栈

- Svelte + TypeScript + Vite
- Vitest
- Tauri v2 + Rust

## 目录结构

```text
src/          Web UI 和浏览器安全逻辑
src-tauri/    Windows 桌面壳
tests/        单元测试
release/html  Web 静态发布包
release/win   Windows 发布包
```

## 常用命令

```powershell
npm install
npm run test
npm run build
npm run release:web
npm run release:win
```

标准流水线验证：

```powershell
$env:PYTHONUTF8='1'; python D:\dev\yuan-tools\scripts\yuan_pipeline.py validate-tool --project yuan-date-calculator --slug date-calculator --name 日期天数计算器
```

## 发布说明

`README.md` 只保留在项目根目录，不复制到发布目录。`工具使用说明.md` 会复制到 Web 和 Windows 发布目录。Web 版构建使用相对资源路径，可嵌入到 `/app-static/date-calculator/` 这样的站点子路径。

## 隐私说明

日期、时间和节假日数据均在浏览器或桌面应用本地计算，不上传到服务器。

## 已知限制

- v0.1.0 不内置每年变化的中国法定节假日，避免旧数据误导用户；需要排除节假日时，请在输入框中粘贴实际日期。
- 工作日规则默认按周一到周五计算，暂不支持调休工作日。
