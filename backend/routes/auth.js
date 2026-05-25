const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { JWT_SECRET, requireAuth } = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@gym.local').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

function createToken(payload) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });
}

router.post('/signup', async (req, res) => {
    try {
        const name = String(req.body.name || '').trim();
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '').trim();

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Name, email, and password are required' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        if (email === ADMIN_EMAIL) {
            return res.status(400).json({ message: 'This email is reserved' });
        }

        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(409).json({ message: 'Email already registered' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await User.create({
            name,
            email,
            passwordHash,
            role: 'user',
        });

        const token = createToken({
            userId: String(user._id),
            email: user.email,
            name: user.name,
            role: user.role,
        });

        res.status(201).json({
            token,
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                role: user.role,
            },
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: 'Email already registered' });
        }
        res.status(500).json({ message: err.message });
    }
});

router.post('/login', async (req, res) => {
    try {
        const email = String(req.body.email || '').trim().toLowerCase();
        const password = String(req.body.password || '').trim();

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        if (email === ADMIN_EMAIL) {
            if (password !== ADMIN_PASSWORD) {
                return res.status(401).json({ message: 'Invalid email or password' });
            }

            const token = createToken({
                userId: 'admin',
                email: ADMIN_EMAIL,
                name: 'Gym Admin',
                role: 'admin',
            });

            return res.json({
                token,
                user: {
                    id: 'admin',
                    email: ADMIN_EMAIL,
                    role: 'admin',
                    name: 'Gym Admin',
                },
            });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const token = createToken({
            userId: String(user._id),
            email: user.email,
            name: user.name,
            role: user.role,
        });

        res.json({
            token,
            user: {
                id: user._id,
                email: user.email,
                role: user.role,
                name: user.name,
            },
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.get('/me', requireAuth, (req, res) => {
    res.json({
        id: req.user.userId,
        email: req.user.email,
        role: req.user.role,
        name: req.user.name,
    });
});

module.exports = router;