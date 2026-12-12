import mongoose from 'mongoose'
import { INITIAL_STATUS, ISSUE_STATUSES } from '../domain/issueLifecycle.js'

const issueSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  project: { type: String, required: true, trim: true, maxlength: 80 },
  stepsToReproduce: { type: String, trim: true, maxlength: 3000, default: '' },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: true,
    default: 'medium',
  },
  status: { type: String, enum: ISSUE_STATUSES, required: true, default: INITIAL_STATUS },
  resolvedAt: {
    type: Date,
    default: null,
    required: function () { return this.status === 'resolved' },
    validate: {
      validator(value) { return value == null || this.status === 'resolved' },
      message: 'Only resolved issues can have a resolution timestamp',
    },
  },
}, { timestamps: true })

export default mongoose.model('Issue', issueSchema)
