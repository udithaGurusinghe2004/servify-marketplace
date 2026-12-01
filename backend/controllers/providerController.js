import User from '../models/User.js';
import Review from '../models/Review.js';
import { RatingCache } from '../config/redis.js';

// @desc    Get all service providers with filters
// @route   GET /api/providers
// @access  Public
export const getProviders = async (req, res, next) => {
  try {
    const { category, city, search, minRating, maxPrice, availableOnly } = req.query;

    const query = {
      role: 'provider',
      isActive: true,
    };

    if (category) {
      query.$or = [
        { 'providerProfile.category': category },
        { 'providerProfile.categoryName': new RegExp(category, 'i') },
      ];
    }

    if (city) {
      query.city = new RegExp(city, 'i');
    }

    if (minRating) {
      query.ratingAverage = { $gte: Number(minRating) };
    }

    if (maxPrice) {
      query['providerProfile.hourlyRate'] = { $lte: Number(maxPrice) };
    }

    if (availableOnly === 'true') {
      query['providerProfile.isAvailable'] = true;
    }

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { name: searchRegex },
        { 'providerProfile.skills': searchRegex },
        { 'providerProfile.categoryName': searchRegex },
        { 'providerProfile.bio': searchRegex },
      ];
    }

    const providers = await User.find(query)
      .select('-password')
      .populate('providerProfile.category')
      .sort({ ratingAverage: -1, 'providerProfile.completedJobsCount': -1 });

    res.status(200).json({
      success: true,
      count: providers.length,
      data: providers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single provider profile and reviews
// @route   GET /api/providers/:id
// @access  Public
export const getProviderById = async (req, res, next) => {
  try {
    const provider = await User.findOne({ _id: req.params.id, role: 'provider' })
      .select('-password')
      .populate('providerProfile.category');

    if (!provider) {
      return res.status(404).json({ success: false, message: 'Service provider not found' });
    }

    // Get reviews for this provider
    const reviews = await Review.find({ provider: provider._id })
      .populate('customer', 'name avatar city')
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      data: {
        ...provider.toObject(),
        reviews,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get top rated service providers (Powered by Redis Leaderboard)
// @route   GET /api/providers/top-rated
// @access  Public
export const getTopRatedProviders = async (req, res, next) => {
  try {
    const limit = Number(req.query.limit) || 6;

    // 1. Try fetching ranked IDs from Redis Sorted Set Leaderboard
    const topIds = await RatingCache.getTopProviderIds(limit);

    let providers = [];
    if (topIds && topIds.length > 0) {
      providers = await User.find({ _id: { $in: topIds }, role: 'provider', isActive: true })
        .select('-password')
        .populate('providerProfile.category');

      // Preserve Redis leaderboard order
      providers.sort((a, b) => topIds.indexOf(a._id.toString()) - topIds.indexOf(b._id.toString()));
    }

    // Fallback if Redis has not been seeded yet: query MongoDB directly and populate Redis
    if (providers.length === 0) {
      providers = await User.find({ role: 'provider', isActive: true })
        .select('-password')
        .populate('providerProfile.category')
        .sort({ ratingAverage: -1, ratingCount: -1 })
        .limit(limit);

      // Hydrate Redis leaderboard
      for (const p of providers) {
        await RatingCache.updateProviderRating(p._id, p.ratingAverage || 0, p.ratingCount || 0);
      }
    }

    res.status(200).json({
      success: true,
      source: topIds.length > 0 ? 'redis-leaderboard' : 'database-fallback',
      count: providers.length,
      data: providers,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle availability for logged-in provider
// @route   PATCH /api/providers/toggle-availability
// @access  Private (Provider)
export const toggleAvailability = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user || user.role !== 'provider') {
      return res.status(403).json({ success: false, message: 'Only providers can change availability' });
    }

    user.providerProfile.isAvailable = !user.providerProfile.isAvailable;
    await user.save();

    res.status(200).json({
      success: true,
      message: `Availability is now ${user.providerProfile.isAvailable ? 'Online' : 'Offline'}`,
      isAvailable: user.providerProfile.isAvailable,
    });
  } catch (error) {
    next(error);
  }
};
