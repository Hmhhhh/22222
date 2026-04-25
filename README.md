# 地区治理问题反馈系统 - 简化版

这是一个基于Web的地区治理问题反馈系统，支持多地区问题提交、图片上传和数据分析统计。

## 🚀 快速部署

### Railway部署
1. 将此仓库导入Railway.app
2. Railway会自动检测Node.js项目
3. 点击Deploy开始部署
4. 获得公网访问地址

### 访问地址
- 用户反馈页面：https://您的项目名.up.railway.app/
- 管理员面板：https://您的项目名.up.railway.app/admin.html

## 📁 文件结构

```
deploy_simple/
├── backend/
│   ├── package.json    # 依赖配置
│   └── server.js       # 后端服务
├── frontend/
│   ├── index.html      # 用户反馈页面
│   └── admin.html      # 管理员面板
└── README.md          # 项目说明
```

## 🛠️ 技术栈

- 前端：HTML5 + CSS3 + JavaScript + Bootstrap 5
- 后端：Node.js + Express
- 存储：本地JSON文件

## 🎯 功能特点

- ✅ 三个地区选择（北京、上海、广州）
- ✅ 问题类型分类和详细描述
- ✅ 图片上传功能
- ✅ 实时数据统计
- ✅ 图表展示分析

## 📊 API接口

- `POST /api/submit` - 提交反馈
- `GET /api/data` - 获取所有数据
- `GET /api/stats` - 获取统计数据

## 🚨 注意事项

- 此版本为简化版，适合快速部署和演示
- 生产环境建议使用数据库和云存储
- Railway提供免费的持久化存储

---

**部署完成后，您就可以收集地区治理问题反馈了！** 🎉