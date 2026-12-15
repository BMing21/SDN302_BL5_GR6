const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const { connectDb } = require('./DAL/database');
const { notFound, errorHandler } = require('./middlewares/error.middleware');

const app = express();
// CLIENT_URL có thể là nhiều domain, cách nhau bởi dấu phẩy (vd: localhost + domain Vercel)
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim().replace(/\/$/, ''))
    .filter(Boolean);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

app.get('/api', async (req, resp, next) => {
    try {
        resp.status(200).json({ message: 'Welcome Library Management API' });
    } catch (error) {
        next(error);
    }
});

app.use('/api', require('./routes'));

// Bắt lỗi 404 + lỗi chung (luôn đặt cuối cùng)
app.use(notFound);
app.use(errorHandler);

(async () => {
    try {
        await connectDb();
        const port = process.env.PORT || 5000;
        app.listen(port, () => {
            console.log(`API chạy tại http://localhost:${port}/api`);
        });
    } catch (error) {
        console.error('Không khởi động được server: ', error.message);
        process.exit(1);
    }
})();
