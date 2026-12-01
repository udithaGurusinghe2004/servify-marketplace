import User from '../models/User.js';
import Booking from '../models/Booking.js';
import Category from '../models/Category.js';
import Review from '../models/Review.js';

// @desc    Get overall admin dashboard statistics
// @route   GET /api/admin/stats
// @access  Private (Admin)
export const getAdminStats = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalCustomers = await User.countDocuments({ role: 'customer' });
    const totalProviders = await User.countDocuments({ role: 'provider' });
    const verifiedProviders = await User.countDocuments({ role: 'provider', isVerified: true });

    const totalBookings = await Booking.countDocuments();
    const completedBookings = await Booking.countDocuments({ status: 'completed' });
    const activeBookings = await Booking.countDocuments({ status: { $in: ['pending', 'confirmed', 'in_progress'] } });
    const cancelledBookings = await Booking.countDocuments({ status: 'cancelled' });
    const callConfirmedBookings = await Booking.countDocuments({ callConfirmed: true });

    // Calculate gross completed volume
    const completedJobs = await Booking.find({ status: 'completed' });
    const totalRevenue = completedJobs.reduce((sum, b) => sum + (b.finalPrice || b.estimatedPrice || 0), 0);

    // Recent 5 bookings
    const recentBookings = await Booking.find()
      .populate('customer', 'name email phone avatar')
      .populate('provider', 'name email phone avatar providerProfile')
      .sort({ createdAt: -1 })
      .limit(6);

    res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          customers: totalCustomers,
          providers: totalProviders,
          verifiedProviders,
        },
        bookings: {
          total: totalBookings,
          completed: completedBookings,
          active: activeBookings,
          cancelled: cancelledBookings,
          callConfirmed: callConfirmedBookings,
        },
        financials: {
          grossRevenue: totalRevenue,
          platformFeeEstimate: Math.round(totalRevenue * 0.1 * 100) / 100, // 10% marketplace fee
        },
        recentBookings,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users with filtering and role query
// @route   GET /api/admin/users
// @access  Private (Admin)
export const getAllUsers = async (req, res, next) => {
  try {
    const { role, search, isVerified } = req.query;
    const query = {};

    if (role && role !== 'all') {
      query.role = role;
    }

    if (isVerified !== undefined && isVerified !== 'all') {
      query.isVerified = isVerified === 'true';
    }

    if (search) {
      const regex = new RegExp(search, 'i');
      query.$or = [{ name: regex }, { email: regex }, { city: regex }];
    }

    const users = await User.find(query)
      .select('-password')
      .populate('providerProfile.category')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Verify or toggle approval of a service provider
// @route   PATCH /api/admin/users/:id/verify
// @access  Private (Admin)
export const toggleUserVerification = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isVerified = !user.isVerified;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User verification status updated to ${user.isVerified ? 'Verified' : 'Unverified'}`,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle user active/deactivated status
// @route   PATCH /api/admin/users/:id/status
// @access  Private (Admin)
export const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin' && user._id.toString() === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot deactivate your own admin account' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User account is now ${user.isActive ? 'Active' : 'Suspended'}`,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new service category
// @route   POST /api/admin/categories
// @access  Private (Admin)
export const createCategory = async (req, res, next) => {
  try {
    const { name, icon, description, baseStartingPrice, popularTags, image } = req.body;
    const category = await Category.create({
      name,
      icon: icon || 'Wrench',
      description,
      baseStartingPrice: Number(baseStartingPrice) || 25,
      popularTags: Array.isArray(popularTags) ? popularTags : (popularTags ? popularTags.split(',').map(t => t.trim()) : []),
      image: image || '',
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: category,
    });
  } catch (error) {
    next(error);
  }
};
