const express = require('express');
const router = express.Router();
const Plan = require('../models/Plan');
const Member = require('../models/Member');
const { requireAdmin } = require('../middleware/auth');

// Get all plans
router.get('/', async (req, res) => {
    try {
        const { active } = req.query;
        const filter = {};

        if (active === 'true') filter.active = true;
        if (active === 'false') filter.active = false;

        const plans = await Plan.find(filter).sort({ createdAt: -1 });
        res.json(plans);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Get a single plan
router.get('/:id', async (req, res) => {
    try {
        const plan = await Plan.findById(req.params.id);
        if (!plan) {
            return res.status(404).json({ message: 'Plan not found' });
        }

        res.json(plan);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Create a plan
router.post('/', requireAdmin, async (req, res) => {
    try {
        const plan = new Plan(req.body);
        const newPlan = await plan.save();
        res.status(201).json(newPlan);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Update a plan
router.put('/:id', requireAdmin, async (req, res) => {
    try {
        const updatedPlan = await Plan.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!updatedPlan) {
            return res.status(404).json({ message: 'Plan not found' });
        }

        res.json(updatedPlan);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
});

// Delete a plan
router.delete('/:id', requireAdmin, async (req, res) => {
    try {
        const deleted = await Plan.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: 'Plan not found' });
        }

        await Member.updateMany({ plan: req.params.id }, { $unset: { plan: '' } });
        res.json({ message: 'Plan deleted' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;
