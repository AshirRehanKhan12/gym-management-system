const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Member = require('../models/Member');
const { requireAdmin, requireTrainer } = require('../middleware/auth');

// Get all attendance records
router.get('/', async (req, res) => {
    try {
        const { memberId, from, to } = req.query;
        const filter = {};

        if (memberId) {
            filter.member = memberId;
        }

        if (from || to) {
            filter.checkInAt = {};
            if (from) filter.checkInAt.$gte = new Date(from);
            if (to) filter.checkInAt.$lte = new Date(to);
        }

        const attendance = await Attendance.find(filter)
            .populate({ path: 'member', populate: { path: 'plan' } })
            .sort({ checkInAt: -1 });
        res.json(attendance);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get a single attendance record
router.get('/:id', async (req, res) => {
    try {
        const attendance = await Attendance.findById(req.params.id)
            .populate({ path: 'member', populate: { path: 'plan' } });

        if (!attendance) {
            return res.status(404).json({ message: 'Attendance record not found' });
        }

        res.json(attendance);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Log attendance (allowed for admin and trainer)
router.post('/', requireTrainer, async (req, res) => {
    try {
        const { memberId, notes = '' } = req.body;

        if (!memberId) {
            return res.status(400).json({ message: 'memberId is required' });
        }

        const member = await Member.findById(memberId);
        if (!member) {
            return res.status(404).json({ message: 'Member not found' });
        }

        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        const alreadyLogged = await Attendance.findOne({
            member: memberId,
            checkInAt: { $gte: todayStart, $lte: todayEnd },
        });

        if (alreadyLogged) {
            return res.status(409).json({ message: 'Attendance already logged for today' });
        }

        const attendance = new Attendance({
            member: memberId,
            notes,
        });

        const newAttendance = await attendance.save();
        const populatedAttendance = await Attendance.findById(newAttendance._id)
            .populate({ path: 'member', populate: { path: 'plan' } });
        res.status(201).json(populatedAttendance);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete attendance record
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const deleted = await Attendance.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: 'Attendance record not found' });
        }

        res.json({ message: 'Attendance record deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
