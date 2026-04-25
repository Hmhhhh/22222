const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 确保必要的目录存在
const dataDir = path.join(__dirname, '../data');
const uploadsDir = path.join(__dirname, '../uploads');
const feedbackFile = path.join(dataDir, 'feedback.json');

fs.ensureDirSync(dataDir);
fs.ensureDirSync(uploadsDir);

// 如果反馈文件不存在，创建空文件
if (!fs.existsSync(feedbackFile)) {
    fs.writeJsonSync(feedbackFile, []);
}

// 配置multer用于处理文件上传
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 限制10MB
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('只支持图片文件'), false);
        }
    }
});

// 中间件
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 静态文件服务
app.use('/uploads', express.static(uploadsDir));
app.use('/', express.static('../frontend'));

// API路由

// 提交反馈
app.post('/api/submit', upload.array('images', 5), async (req, res) => {
    try {
        const { region, issueType, description, contactInfo, timestamp } = req.body;

        if (!region || !issueType || !description) {
            return res.status(400).json({
                success: false,
                message: '缺少必要字段'
            });
        }

        // 读取现有反馈数据
        let feedbacks = [];
        if (fs.existsSync(feedbackFile)) {
            feedbacks = fs.readJsonSync(feedbackFile);
        }

        // 处理图片上传
        let imageUrls = [];
        if (req.files && req.files.length > 0) {
            imageUrls = req.files.map(file => `/uploads/${file.filename}`);
        }

        // 创建新反馈记录
        const newFeedback = {
            id: Date.now().toString(),
            region,
            issueType,
            description,
            contactInfo: contactInfo || '',
            images: imageUrls,
            timestamp: timestamp || new Date().toISOString(),
            status: 'pending'
        };

        // 添加新反馈
        feedbacks.push(newFeedback);

        // 保存到文件
        fs.writeJsonSync(feedbackFile, feedbacks, { spaces: 2 });

        res.json({
            success: true,
            message: '反馈提交成功',
            data: newFeedback
        });

    } catch (error) {
        console.error('提交反馈错误:', error);
        res.status(500).json({
            success: false,
            message: '服务器错误: ' + error.message
        });
    }
});

// 获取所有数据
app.get('/api/data', async (req, res) => {
    try {
        let feedbacks = [];
        if (fs.existsSync(feedbackFile)) {
            feedbacks = fs.readJsonSync(feedbackFile);
        }

        // 计算统计数据
        const totalSubmissions = feedbacks.length;

        const regionStats = {
            beijing: feedbacks.filter(f => f.region === '北京').length,
            shanghai: feedbacks.filter(f => f.region === '上海').length,
            guangzhou: feedbacks.filter(f => f.region === '广州').length
        };

        const issueTypeStats = {};
        feedbacks.forEach(feedback => {
            const type = feedback.issueType;
            issueTypeStats[type] = (issueTypeStats[type] || 0) + 1;
        });

        // 按时间排序反馈（最新的在前）
        const sortedFeedbacks = feedbacks.sort((a, b) =>
            new Date(b.timestamp) - new Date(a.timestamp)
        );

        res.json({
            success: true,
            totalSubmissions,
            regionStats,
            issueTypeStats,
            feedbacks: sortedFeedbacks
        });

    } catch (error) {
        console.error('获取数据错误:', error);
        res.status(500).json({
            success: false,
            message: '服务器错误: ' + error.message
        });
    }
});

// 获取单个反馈
app.get('/api/feedback/:id', async (req, res) => {
    try {
        const { id } = req.params;
        let feedbacks = [];
        if (fs.existsSync(feedbackFile)) {
            feedbacks = fs.readJsonSync(feedbackFile);
        }

        const feedback = feedbacks.find(f => f.id === id);
        if (!feedback) {
            return res.status(404).json({
                success: false,
                message: '反馈不存在'
            });
        }

        res.json({
            success: true,
            data: feedback
        });

    } catch (error) {
        console.error('获取反馈错误:', error);
        res.status(500).json({
            success: false,
            message: '服务器错误: ' + error.message
        });
    }
});

// 更新反馈状态
app.put('/api/feedback/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!status) {
            return res.status(400).json({
                success: false,
                message: '状态不能为空'
            });
        }

        let feedbacks = [];
        if (fs.existsSync(feedbackFile)) {
            feedbacks = fs.readJsonSync(feedbackFile);
        }

        const feedbackIndex = feedbacks.findIndex(f => f.id === id);
        if (feedbackIndex === -1) {
            return res.status(404).json({
                success: false,
                message: '反馈不存在'
            });
        }

        feedbacks[feedbackIndex].status = status;
        fs.writeJsonSync(feedbackFile, feedbacks, { spaces: 2 });

        res.json({
            success: true,
            message: '状态更新成功',
            data: feedbacks[feedbackIndex]
        });

    } catch (error) {
        console.error('更新状态错误:', error);
        res.status(500).json({
            success: false,
            message: '服务器错误: ' + error.message
        });
    }
});

// 删除反馈
app.delete('/api/feedback/:id', async (req, res) => {
    try {
        const { id } = req.params;
        let feedbacks = [];
        if (fs.existsSync(feedbackFile)) {
            feedbacks = fs.readJsonSync(feedbackFile);
        }

        const feedbackIndex = feedbacks.findIndex(f => f.id === id);
        if (feedbackIndex === -1) {
            return res.status(404).json({
                success: false,
                message: '反馈不存在'
            });
        }

        // 删除相关图片文件
        const feedback = feedbacks[feedbackIndex];
        if (feedback.images && feedback.images.length > 0) {
            feedback.images.forEach(imageUrl => {
                const imagePath = path.join(__dirname, '..', imageUrl);
                if (fs.existsSync(imagePath)) {
                    fs.unlinkSync(imagePath);
                }
            });
        }

        // 删除反馈记录
        feedbacks.splice(feedbackIndex, 1);
        fs.writeJsonSync(feedbackFile, feedbacks, { spaces: 2 });

        res.json({
            success: true,
            message: '反馈删除成功'
        });

    } catch (error) {
        console.error('删除反馈错误:', error);
        res.status(500).json({
            success: false,
            message: '服务器错误: ' + error.message
        });
    }
});

// 获取统计数据（简化版，用于仪表板）
app.get('/api/stats', async (req, res) => {
    try {
        let feedbacks = [];
        if (fs.existsSync(feedbackFile)) {
            feedbacks = fs.readJsonSync(feedbackFile);
        }

        const stats = {
            total: feedbacks.length,
            byRegion: {
                beijing: feedbacks.filter(f => f.region === '北京').length,
                shanghai: feedbacks.filter(f => f.region === '上海').length,
                guangzhou: feedbacks.filter(f => f.region === '广州').length
            },
            byType: {},
            byStatus: {
                pending: feedbacks.filter(f => f.status === 'pending').length,
                processing: feedbacks.filter(f => f.status === 'processing').length,
                resolved: feedbacks.filter(f => f.status === 'resolved').length
            }
        };

        feedbacks.forEach(feedback => {
            const type = feedback.issueType;
            stats.byType[type] = (stats.byType[type] || 0) + 1;
        });

        res.json({
            success: true,
            data: stats
        });

    } catch (error) {
        console.error('获取统计数据错误:', error);
        res.status(500).json({
            success: false,
            message: '服务器错误: ' + error.message
        });
    }
});

// 404处理
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'API路由不存在'
    });
});

// 错误处理中间件
app.use((error, req, res, next) => {
    console.error('服务器错误:', error);
    res.status(500).json({
        success: false,
        message: '服务器内部错误: ' + error.message
    });
});

// 启动服务器
app.listen(PORT, () => {
    console.log(`服务器运行在端口 ${PORT}`);
    console.log(`前端页面: http://localhost:${PORT}`);
    console.log(`管理员面板: http://localhost:${PORT}/admin.html`);
    console.log(`API基础路径: http://localhost:${PORT}/api`);
});

module.exports = app;