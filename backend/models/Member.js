const mongoose = require('mongoose');

const MemberSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Other' },
    dob: { type: Date },
    address: { type: String, trim: true, default: '' },
    joinDate: { type: Date, default: Date.now },
    plan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    emergencyContact: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
}, { timestamps: true });

module.exports = mongoose.model('Member', MemberSchema);
