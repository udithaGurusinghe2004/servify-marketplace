import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Category from '../models/Category.js';

// Helper to generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'servify_super_secret_jwt_key_2026', {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });
};

// @desc    Register a new user (Customer, Provider, or Admin)
// @route   POST /api/auth/register
// @access  Public
export const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      role = 'customer',
      phone,
      city,
      address,
      // Provider-specific fields
      skills,
      categoryId,
      categoryName,
      hourlyRate,
      experienceYears,
      bio,
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email address already exists.',
      });
    }

    // Role validation
    const validRoles = ['customer', 'provider', 'admin'];
    const assignedRole = validRoles.includes(role) ? role : 'customer';

    // Provider profile initialization
    let providerProfileData = {};
    let isVerified = false;

    if (assignedRole === 'provider') {
      let resolvedCategoryName = categoryName || '';
      if (categoryId) {
        const cat = await Category.findById(categoryId);
        if (cat) resolvedCategoryName = cat.name;
      }

      providerProfileData = {
        bio: bio || 'Professional service specialist ready to assist.',
        skills: Array.isArray(skills) ? skills : (skills ? skills.split(',').map(s => s.trim()) : ['General Handyman']),
        category: categoryId || undefined,
        categoryName: resolvedCategoryName,
        hourlyRate: Number(hourlyRate) || 30,
        experienceYears: Number(experienceYears) || 2,
        isAvailable: true,
        completedJobsCount: 0,
      };
      // For demo convenience, providers can be verified by default or pending
      isVerified = true;
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role: assignedRole,
      phone: phone || '',
      city: city || 'Colombo',
      address: {
        street: address?.street || '',
        city: address?.city || city || 'Colombo',
        postalCode: address?.postalCode || '',
      },
      isVerified: assignedRole === 'customer' || assignedRole === 'admin' ? true : isVerified,
      providerProfile: assignedRole === 'provider' ? providerProfileData : undefined,
    });

    // Generate token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: `Account created successfully as ${assignedRole}.`,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        city: user.city,
        avatar: user.avatar,
        isVerified: user.isVerified,
        providerProfile: user.providerProfile,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user & get JWT token
// @route   POST /api/auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    // Check user with password included
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User does not exist.',
      });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. Password incorrect.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is deactivated. Please contact support.',
      });
    }

    // Generate token
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        city: user.city,
        avatar: user.avatar,
        isVerified: user.isVerified,
        ratingAverage: user.ratingAverage,
        ratingCount: user.ratingCount,
        providerProfile: user.providerProfile,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get currently logged in user
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('providerProfile.category');
    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.name = req.body.name || user.name;
    user.phone = req.body.phone !== undefined ? req.body.phone : user.phone;
    user.city = req.body.city || user.city;
    user.avatar = req.body.avatar || user.avatar;

    if (req.body.address) {
      user.address = {
        street: req.body.address.street || user.address.street,
        city: req.body.address.city || user.address.city,
        postalCode: req.body.address.postalCode || user.address.postalCode,
      };
    }

    if (user.role === 'provider' && req.body.providerProfile) {
      user.providerProfile = {
        ...user.providerProfile.toObject(),
        ...req.body.providerProfile,
      };
    }

    if (req.body.password) {
      user.password = req.body.password;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        city: user.city,
        avatar: user.avatar,
        isVerified: user.isVerified,
        ratingAverage: user.ratingAverage,
        ratingCount: user.ratingCount,
        providerProfile: user.providerProfile,
      },
    });
  } catch (error) {
    next(error);
  }
};
