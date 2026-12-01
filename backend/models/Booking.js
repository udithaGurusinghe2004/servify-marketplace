import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
    },
    serviceName: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide issue or service details'],
    },
    serviceAddress: {
      street: { type: String, required: true },
      city: { type: String, default: 'Colombo' },
      landmark: { type: String, default: '' },
      contactPhone: { type: String, required: true },
    },
    bookingDate: {
      type: Date,
      required: true,
    },
    timeSlot: {
      type: String,
      default: 'Morning (09:00 AM - 12:00 PM)',
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'],
      default: 'pending',
    },
    // Work Call & Confirmation tracking
    callConfirmed: {
      type: Boolean,
      default: false,
    },
    callConfirmedAt: {
      type: Date,
    },
    callConfirmationNotes: {
      type: String,
      default: '',
    },
    callHistory: [
      {
        caller: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        callType: { type: String, enum: ['audio', 'video'], default: 'audio' },
        startedAt: { type: Date, default: Date.now },
        durationSeconds: { type: Number, default: 0 },
        callStatus: { type: String, enum: ['completed', 'missed', 'declined'], default: 'completed' },
      },
    ],
    estimatedPrice: {
      type: Number,
      default: 0,
    },
    finalPrice: {
      type: Number,
      default: 0,
    },
    hasReview: {
      type: Boolean,
      default: false,
    },
    cancellationReason: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
