const express = require('express');
const router = express.Router();
const Member = require('../models/Member');
const Plan = require('../models/Plan');
const Attendance = require('../models/Attendance');

router.get('/stats', async (req, res) => {
    try {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        const [memberCount, activeMembers, inactiveMembers, planCount, attendanceToday, recentAttendance] = await Promise.all([
            Member.countDocuments(),
            Member.countDocuments({ status: 'Active' }),
            Member.countDocuments({ status: 'Inactive' }),
            Plan.countDocuments(),
            Attendance.countDocuments({ checkInAt: { $gte: todayStart, $lte: todayEnd } }),
            Attendance.find()
                .populate({ path: 'member', populate: { path: 'plan' } })
                .sort({ checkInAt: -1 })
                .limit(5),
        ]);

        res.json({
            memberCount,
            activeMembers,
            inactiveMembers,
            planCount,
            attendanceToday,
            recentAttendance,
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;