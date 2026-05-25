const express = require('express');
const router = express.Router();
const Member = require('../models/Member');
const Plan = require('../models/Plan');
const Attendance = require('../models/Attendance');

router.get('/overview', async (req, res) => {
    try {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);

        const [
            totalMembers,
            activeMembers,
            inactiveMembers,
            totalPlans,
            activePlans,
            checkInsToday,
            checkInsThisMonth,
            recentMembers,
            planUsage,
        ] = await Promise.all([
            Member.countDocuments(),
            Member.countDocuments({ status: 'Active' }),
            Member.countDocuments({ status: 'Inactive' }),
            Plan.countDocuments(),
            Plan.countDocuments({ active: true }),
            Attendance.countDocuments({ checkInAt: { $gte: todayStart, $lte: todayEnd } }),
            Attendance.countDocuments({ checkInAt: { $gte: monthStart } }),
            Member.find().sort({ createdAt: -1 }).limit(5).populate('plan'),
            Member.aggregate([
                { $match: { plan: { $ne: null } } },
                { $group: { _id: '$plan', members: { $sum: 1 } } },
                { $sort: { members: -1 } },
                { $limit: 5 },
                {
                    $lookup: {
                        from: 'plans',
                        localField: '_id',
                        foreignField: '_id',
                        as: 'plan',
                    },
                },
                { $unwind: '$plan' },
                {
                    $project: {
                        _id: 0,
                        planId: '$plan._id',
                        planName: '$plan.name',
                        members: 1,
                    },
                },
            ]),
        ]);

        res.json({
            totalMembers,
            activeMembers,
            inactiveMembers,
            totalPlans,
            activePlans,
            checkInsToday,
            checkInsThisMonth,
            recentMembers,
            topPlans: planUsage,
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

router.patch('/members/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        if (!['Active', 'Inactive'].includes(status)) {
            return res.status(400).json({ message: 'status must be Active or Inactive' });
        }

        const member = await Member.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        ).populate('plan');

        if (!member) {
            return res.status(404).json({ message: 'Member not found' });
        }

        res.json(member);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

module.exports = router;