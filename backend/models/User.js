import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide your full name'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide an email address'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['customer', 'provider', 'admin'],
      default: 'customer',
    },
    phone: {
      type: String,
      default: '',
    },
    avatar: {
      type: String,
      default: '',
    },
    city: {
      type: String,
      default: 'Colombo',
    },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: 'Colombo' },
      postalCode: { type: String, default: '' },
    },
    isVerified: {
      type: Boolean,
      default: false, // For providers: requires admin approval or verification
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    ratingAverage: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      set: (val) => Math.round(val * 10) / 10,
    },
    ratingCount: {
      type: Number,
      default: 0,
    },
    providerProfile: {
      bio: { type: String, default: '' },
      skills: [{ type: String }],
      category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
      },
      categoryName: { type: String, default: '' },
      hourlyRate: { type: Number, default: 25 },
      experienceYears: { type: Number, default: 2 },
      isAvailable: { type: Boolean, default: true },
      completedJobsCount: { type: Number, default: 0 },
      certification: { type: String, default: '' },
    },
  },
  {
    timestamps: true,
  }
);

// Encrypt password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password helper
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
