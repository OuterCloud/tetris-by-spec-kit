# Implementation Plan: 俄罗斯方块游戏

**Branch**: `001-tetris-game` | **Date**: 2025-10-21 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-tetris-game/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

实现一个经典的俄罗斯方块游戏，包含核心的方块下落、旋转、行消除机制，游戏状态管理，以及高级功能如预览和阴影提示。技术栈采用 JavaScript/HTML5 Canvas 构建单页面 Web 游戏，确保流畅的实时渲染和响应式用户交互。

## Technical Context

**Language/Version**: JavaScript ES2020+ / HTML5 / CSS3  
**Primary Dependencies**: 无外部框架依赖，使用原生 Web APIs (Canvas 2D, requestAnimationFrame, localStorage)  
**Storage**: localStorage（保存最高分和游戏设置）  
**Testing**: Jest + jsdom（单元测试），Puppeteer（集成测试）  
**Target Platform**: 现代 Web 浏览器（Chrome 80+, Firefox 75+, Safari 13+）
**Project Type**: single（单项目 Web 应用）  
**Performance Goals**: 60fps 流畅动画，<16ms 帧渲染时间，<50ms 输入响应延迟  
**Constraints**: 无网络依赖，<5MB 总资源大小，支持键盘控制  
**Scale/Scope**: 单用户游戏，<1000 行核心逻辑代码，基础 UI 界面

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

Constitution 文件未配置具体原则，跳过检查。项目采用简单直接的单页面应用架构，符合最小复杂度原则。

## Project Structure

### Documentation (this feature)

```
specs/001-tetris-game/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```
src/
├── models/
│   ├── tetromino.js     # 方块类定义
│   ├── board.js         # 游戏区域类
│   ├── game-state.js    # 游戏状态管理
│   └── score-system.js  # 分数计算系统
├── services/
│   ├── game-engine.js   # 核心游戏引擎
│   ├── renderer.js      # Canvas渲染服务
│   ├── input-handler.js # 键盘输入处理
│   └── storage.js       # 本地存储服务
├── ui/
│   ├── game-view.js     # 主游戏界面
│   ├── menu-view.js     # 菜单界面
│   └── hud.js           # 分数显示等UI元素
└── utils/
    ├── constants.js     # 游戏常量
    ├── helpers.js       # 工具函数
    └── animations.js    # 动画辅助

assets/
├── styles/
│   └── main.css         # 样式文件
└── sounds/              # 音效文件（可选）

tests/
├── unit/
│   ├── models/
│   ├── services/
│   └── utils/
└── integration/
    └── game-flow.test.js

index.html               # 主HTML文件
main.js                  # 应用入口点
```

**Structure Decision**: 选择单项目结构，因为这是一个独立的 Web 游戏应用。使用模块化的 JavaScript 文件组织，按照 MVC 模式分离模型、服务和 UI 层。Canvas 用于游戏渲染，确保高性能的图形更新。

## Complexity Tracking

_项目架构简单，无需复杂度追踪_
