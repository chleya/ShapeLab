
# ShapeLab Pro - 重构到 TypeScript 产品需求文档

## Overview
- **Summary**: 将现有的 ShapeLab Pro 单页 HTML 应用重构为基于 TypeScript + Webpack 的现代化架构，完全参考 LibreDraft 的优秀设计模式，同时保留 shapelab-pro.html 的专业界面设计。
- **Purpose**: 解决现有单文件架构难以维护和扩展的问题，建立可维护、可扩展的专业 CAD 应用架构。
- **Target Users**: 需要使用专业 2D CAD 工具的设计师、工程师和爱好者。

## Goals
- 采用 TypeScript 强类型系统，提升代码质量和开发效率
- 完全参考 LibreDraft 的模块化架构设计
- 保留 shapelab-pro.html 的深色主题专业界面
- 整合用户已创建的 CAD 核心模块（命令系统、捕捉系统）
- 建立完整的项目构建和开发流程

## Non-Goals (Out of Scope)
- 不添加新的 CAD 功能（重构阶段专注于架构迁移）
- 不改变现有功能的用户交互逻辑
- 不涉及 3D 功能扩展
- 不实现多人协作功能

## Background &amp; Context
- **现有状态**: 有三个主要代码base：
  1. `shapelab-pro.html` - 功能完整的单页专业 CAD 应用（约 1472 行）
  2. `libredraft/` - 参考的优秀开源 TypeScript CAD 项目架构
  3. `src/cad/` - 用户已创建的 CAD 核心模块（命令系统、捕捉系统）
- **技术约束**: 采用 TypeScript + Webpack，使用 SVG 作为画布技术
- **用户选择**: 完全参考 LibreDraft 架构，混合界面设计，保留 ShapeLab Pro 名称

## Functional Requirements
- **FR-1**: 项目能够使用 `npm install` 和 `npm start` 正常启动
- **FR-2**: 所有现有 shapelab-pro.html 的功能都能正常工作
- **FR-3**: 采用模块化类设计，每个功能独立封装
- **FR-4**: 集中式状态管理，避免状态混乱
- **FR-5**: 整合用户已创建的命令系统和捕捉系统
- **FR-6**: 支持 Hot Module Replacement (HMR) 开发模式
- **FR-7**: 保留深色主题专业界面设计

## Non-Functional Requirements
- **NFR-1**: 编译时间 &lt; 5 秒（增量编译）
- **NFR-2**: 应用启动时间 &lt; 2 秒
- **NFR-3**: 代码可维护性：每个文件不超过 500 行
- **NFR-4**: 类型安全：所有代码使用 TypeScript 严格模式
- **NFR-5**: 性能：绘图操作响应时间 &lt; 16ms (60fps)

## Constraints
- **Technical**: TypeScript 5.4+, Webpack 5, 目标浏览器为现代浏览器
- **Business**: 保持与现有功能 100% 兼容
- **Dependencies**: 仅使用 LibreDraft 已有的依赖（无额外第三方库）

## Assumptions
- 用户会使用 npm 作为包管理器
- 开发环境有 Node.js 16+ 可用
- 保留的功能列表与 shapelab-pro.html 完全一致
- 用户已创建的 src/cad/ 模块质量良好，可以直接整合

## Acceptance Criteria

### AC-1: 项目可以正常构建和启动
- **Given**: 已完成项目重构
- **When**: 执行 `npm install` 然后 `npm start`
- **Then**: 项目成功编译，浏览器打开 http://localhost:3000 可以正常使用
- **Verification**: `programmatic`

### AC-2: 所有现有功能正常工作
- **Given**: 重构后的应用已启动
- **When**: 测试 shapelab-pro.html 中的所有功能（绘制、编辑、快捷键、捕捉、正交等）
- **Then**: 所有功能与原版本表现一致
- **Verification**: `human-judgment`

### AC-3: 采用模块化架构
- **Given**: 重构完成的代码库
- **When**: 检查项目目录结构
- **Then**: 目录结构与 LibreDraft 一致（canvas/、elements/、ui/、stateManager.ts 等）
- **Verification**: `programmatic`

### AC-4: 深色主题界面保留
- **Given**: 重构后的应用已启动
- **When**: 查看应用界面
- **Then**: 保持 shapelab-pro.html 的深色主题和专业布局
- **Verification**: `human-judgment`

### AC-5: CAD 核心模块已整合
- **Given**: 重构完成的代码库
- **When**: 检查 src/cad/ 模块是否被使用
- **Then**: 命令系统和捕捉系统已整合到应用中
- **Verification**: `programmatic`

### AC-6: TypeScript 严格模式启用
- **Given**: tsconfig.json 配置文件
- **When**: 检查 strict 配置项
- **Then**: "strict": true 已启用，所有代码无类型错误
- **Verification**: `programmatic`

## Open Questions
- [ ] 是否需要在重构过程中添加单元测试？
- [ ] 是否需要支持导出 SVG/DXF 功能（原 shapelab-pro.html 有 PNG 导出）？
- [ ] 快捷键系统是否需要完全保留？

