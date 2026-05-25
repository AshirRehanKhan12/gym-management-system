const mongoose = require('mongoose');

const AttendanceSchema = new mongoose.Schema({
    member: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true },
    checkInAt: { type: Date, default: Date.now, index: true },
    notes: { type: String, trim: true, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Attendance', AttendanceSchema);
