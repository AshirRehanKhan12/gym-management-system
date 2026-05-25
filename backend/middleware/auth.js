const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

function getTokenFromHeader(req) {
    const header = req.headers.authorization || '';
    const [type, token] = header.split(' ');
    if (type !== 'Bearer' || !token) return null;
    return token;
}

function requireAuth(req, res, next) {
    try {
        const token = getTokenFromHeader(req);
        if (!token) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const payload = jwt.verify(token, JWT_SECRET);
        req.user = payload;
        next();
    } catch (err) {
        return res.status(401).json({ message: 'Invalid or expired token' });
    }
}

function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Admin access required' });
    }
    next();
}

function requireTrainer(req, res, next) {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'trainer')) {
        return res.status(403).json({ message: 'Trainer or admin access required' });
    }
    next();
}

module.exports = {
    JWT_SECRET,
    requireAuth,
    requireAdmin,
    requireTrainer,
};