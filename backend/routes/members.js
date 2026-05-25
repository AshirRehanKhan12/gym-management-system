const express = require('express');
const router = express.Router();
const Member = require('../models/Member');
const Plan = require('../models/Plan');
const Attendance = require('../models/Attendance');
const { requireAdmin } = require('../middleware/auth');

// Get all members
router.get('/', async (req, res) => {
    try {
        const { q, status, plan } = req.query;
        const filter = {};

        if (status) filter.status = status;
        if (plan) filter.plan = plan;
        if (q) {
            const query = new RegExp(q, 'i');
            filter.$or = [
                { name: query },
                { email: query },
                { phone: query },
            ];
        }

        const members = await Member.find(filter).populate('plan').sort({ createdAt: -1 });
        res.json(members);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get a single member
router.get('/:id', async (req, res) => {
    try {
        const member = await Member.findById(req.params.id).populate('plan');
        if (!member) {
            return res.status(404).json({ message: 'Member not found' });
        }

        res.json(member);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Create a member
router.post('/', requireAdmin, async (req, res) => {
    try {
        if (req.body.plan) {
            const planExists = await Plan.findById(req.body.plan);
            if (!planExists) {
                return res.status(400).json({ message: 'Selected plan does not exist' });
            }
        }

        const member = new Member(req.body);
        const newMember = await member.save();
        const populatedMember = await Member.findById(newMember._id).populate('plan');
        res.status(201).json(populatedMember);
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: 'Email already exists' });
        }
        res.status(400).json({ message: err.message });
    }
});

// Update a member
router.put('/:id', requireAdmin, async (req, res) => {
    try {
        if (req.body.plan) {
            const planExists = await Plan.findById(req.body.plan);
            if (!planExists) {
                return res.status(400).json({ message: 'Selected plan does not exist' });
            }
        }

        const updatedMember = await Member.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        ).populate('plan');

        if (!updatedMember) {
            return res.status(404).json({ message: 'Member not found' });
        }

        res.json(updatedMember);
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: 'Email already exists' });
        }
        res.status(400).json({ message: err.message });
    }
});

// Delete a member
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const deleted = await Member.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: 'Member not found' });
        }

        await Attendance.deleteMany({ member: req.params.id });
        res.json({ message: 'Member deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
