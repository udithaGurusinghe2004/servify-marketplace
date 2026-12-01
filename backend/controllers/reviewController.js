import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import { RatingCache } from '../config/redis.js';

// @desc    Submit a review and rating for a completed booking
// @route   POST /api/reviews
// @access  Private (Customer)
export const createReview = async (req, res, next) => {
  try {
    const { bookingId, rating, comment, serviceQuality, punctuality } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Verify user is the customer who made the booking
    if (booking.customer.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the customer can review this booking' });
    }

    if (booking.status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Can only review completed bookings' });
    }

    if (booking.hasReview) {
      return res.status(400).json({ success: false, message: 'Review has already been submitted for this booking' });
    }

    // Create review
    const review = await Review.create({
      booking: booking._id,
      customer: req.user.id,
      provider: booking.provider,
      rating: Number(rating),
      comment,
      serviceQuality: Number(serviceQuality) || Number(rating),
      punctuality: Number(punctuality) || Number(rating),
    });

    // Mark booking as reviewed
    booking.hasReview = true;
    await booking.save();

    // Recalculate provider's average rating in MongoDB
    const allReviews = await Review.find({ provider: booking.provider });
    const totalRating = allReviews.reduce((sum, rev) => sum + rev.rating, 0);
    const avgRating = Math.round((totalRating / allReviews.length) * 10) / 10;
    const count = allReviews.length;

    await User.findByIdAndUpdate(booking.provider, {
      ratingAverage: avgRating,
      ratingCount: count,
    });

    // CRITICAL REQUIREMENT: Sync with Upstash Redis Sorted Set Leaderboard!
    await RatingCache.updateProviderRating(booking.provider, avgRating, count);
    console.log(`[Upstash/Redis] Updated rating for Provider ${booking.provider}: Score ${avgRating} (${count} reviews)`);

    const populatedReview = await Review.findById(review._id).populate('customer', 'name avatar city');

    res.status(201).json({
      success: true,
      message: 'Review and rating submitted successfully and updated in Redis leaderboard!',
      data: populatedReview,
      newProviderRating: {
        average: avgRating,
        count,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for a specific provider
// @route   GET /api/reviews/provider/:providerId
// @access  Public
export const getProviderReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ provider: req.params.providerId })
      .populate('customer', 'name avatar city')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reviews.length,
      data: reviews,
    });
  } catch (error) {
    next(error);
  }
};
