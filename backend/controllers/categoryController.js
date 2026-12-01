import Category from '../models/Category.js';
import { RatingCache } from '../config/redis.js';

// @desc    Get all service categories
// @route   GET /api/categories
// @access  Public
export const getCategories = async (req, res, next) => {
  try {
    // Check Redis cache first
    const cacheKey = 'categories:all';
    const cached = await RatingCache.getCached(cacheKey);
    if (cached) {
      return res.status(200).json({
        success: true,
        count: cached.length,
        fromCache: true,
        data: cached,
      });
    }

    const categories = await Category.find({ isActive: true }).sort({ name: 1 });

    // Cache in Redis for 10 minutes
    await RatingCache.setCached(cacheKey, categories, 600);

    res.status(200).json({
      success: true,
      count: categories.length,
      fromCache: false,
      data: categories,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single category by slug
// @route   GET /api/categories/:slug
// @access  Public
export const getCategoryBySlug = async (req, res, next) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug, isActive: true });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }
    res.status(200).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};
