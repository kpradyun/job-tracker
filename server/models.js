import mongoose from 'mongoose';
export const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

export const User = mongoose.model('User', new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true }
}, { timestamps: true }));

export const Job = mongoose.model('Job', new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  company: { type: String, required: true, trim: true },
  role: { type: String, required: true, trim: true },
  status: { type: String, enum: STATUSES, default: 'Applied' },
  interviewDate: {
    type: String,
    validate: {
      // Empty is allowed; otherwise it must be a real calendar date in YYYY-MM-DD form
      validator: v => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v)),
      message: 'Use a valid date'
    }
  },
  notes: String
}, { timestamps: true }));
