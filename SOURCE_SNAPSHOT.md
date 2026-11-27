# Source snapshot — 2026-11-19

This repository contains the current local project source as synchronized on 2026-11-19 (Asia/Shanghai). Existing repository visibility is preserved.

## Verification

Mini-program client tests: 38/38 passed. Updated mini-program API domain, privacy contact, packaging exclusions and matching proxy configuration are included.

The staged source was checked for common credential patterns and excluded private runtime artifacts. This automated scan is limited; it does not establish that all historical commits have been audited.

## Configuration and boundaries

Operator/user API keys, private .env files, databases, uploads, generated resume PDFs, audio, model caches, dependencies and build outputs are excluded. Copy .env.example where supplied and configure your own credentials. Deployment samples use placeholder environment variables; homepage fonts use a repository-relative mount.

This is a source synchronization, not a deployment or a formal WeChat release. Current production flows, real-device behavior, external model quality, platform review and public-platform configuration were not reverified in this synchronization.


## 2026-11-27 同步

黑色主题及统一黑白标志、简化设置与创作组件、登录/游客路径、票根预览等动效和源代码。微信源码同步不等于正式小程序发版。

同步范围为可维护源码、公共品牌资源、示例配置、合成测试与设计说明。排除真实环境配置、令牌、用户上传、数据库、生成PDF/音频、依赖、模型权重和构建缓存；保留可移植的既有部署示例。测试和限制详见项目说明；本次GitHub同步未部署网站或提交微信审核，也未改写历史。
