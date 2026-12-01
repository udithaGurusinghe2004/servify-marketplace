import Booking from '../models/Booking.js';
import User from '../models/User.js';

// @desc    Create a new service booking
// @route   POST /api/bookings
// @access  Private (Customer)
export const createBooking = async (req, res, next) => {
  try {
    const {
      providerId,
      categoryId,
      serviceName,
      description,
      street,
      city,
      landmark,
      contactPhone,
      bookingDate,
      timeSlot,
      estimatedPrice,
    } = req.body;

    const provider = await User.findOne({ _id: providerId, role: 'provider' });
    if (!provider) {
      return res.status(404).json({ success: false, message: 'Service provider not found' });
    }

    const booking = await Booking.create({
      customer: req.user.id,
      provider: providerId,
      category: categoryId || provider.providerProfile?.category,
      serviceName: serviceName || `${provider.providerProfile?.categoryName || 'Home'} Service`,
      description,
      serviceAddress: {
        street,
        city: city || req.user.city || 'Colombo',
        landmark: landmark || '',
        contactPhone: contactPhone || req.user.phone,
      },
      bookingDate: bookingDate || new Date(),
      timeSlot: timeSlot || 'Morning (09:00 AM - 12:00 PM)',
      estimatedPrice: Number(estimatedPrice) || provider.providerProfile?.hourlyRate || 30,
      status: 'pending',
    });

    const populated = await Booking.findById(booking._id)
      .populate('customer', 'name email phone avatar city')
      .populate('provider', 'name email phone avatar city providerProfile ratingAverage')
      .populate('category');

    res.status(201).json({
      success: true,
      message: 'Booking request sent successfully. You can call the provider to discuss details.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get bookings for currently logged-in user
// @route   GET /api/bookings/my-bookings
// @access  Private
export const getMyBookings = async (req, res, next) => {
  try {
    const query = {};
    if (req.user.role === 'customer') {
      query.customer = req.user.id;
    } else if (req.user.role === 'provider') {
      query.provider = req.user.id;
    }
    // Admin gets all if they call this route, or empty

    const { status } = req.query;
    if (status && status !== 'all') {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate('customer', 'name email phone avatar city')
      .populate('provider', 'name email phone avatar city providerProfile ratingAverage ratingCount')
      .populate('category')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single booking by ID
// @route   GET /api/bookings/:id
// @access  Private
export const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email phone avatar city')
      .populate('provider', 'name email phone avatar city providerProfile ratingAverage ratingCount')
      .populate('category');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Verify user is authorized to view this booking
    const isOwner =
      req.user.role === 'admin' ||
      booking.customer._id.toString() === req.user.id ||
      booking.provider._id.toString() === req.user.id;

    if (!isOwner) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this booking' });
    }

    res.status(200).json({
      success: true,
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update booking status (Accept, Start, Complete, Cancel)
// @route   PATCH /api/bookings/:id/status
// @access  Private
export const updateBookingStatus = async (req, res, next) => {
  try {
    const { status, cancellationReason, finalPrice } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Role check
    const isCustomer = booking.customer.toString() === req.user.id;
    const isProvider = booking.provider.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    if (!isCustomer && !isProvider && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    // Customers can cancel pending/confirmed bookings
    if (status === 'cancelled') {
      booking.status = 'cancelled';
      booking.cancellationReason = cancellationReason || 'Cancelled by user';
    } else if (isProvider || isAdmin) {
      // Providers or admins can advance status
      if (status) booking.status = status;
      if (finalPrice) booking.finalPrice = Number(finalPrice);

      // If marked completed, increment completed jobs count
      if (status === 'completed') {
        await User.findByIdAndUpdate(booking.provider, {
          $inc: { 'providerProfile.completedJobsCount': 1 },
        });
      }
    }

    await booking.save();

    const updated = await Booking.findById(booking._id)
      .populate('customer', 'name email phone avatar')
      .populate('provider', 'name email phone avatar providerProfile ratingAverage')
      .populate('category');

    res.status(200).json({
      success: true,
      message: `Booking status updated to ${booking.status}`,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Confirm work terms following a customer & provider phone/video call
// @route   POST /api/bookings/:id/call-confirm
// @access  Private (Customer or Provider)
export const confirmCallWork = async (req, res, next) => {
  try {
    const { notes, agreedPrice } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const isCustomer = booking.customer.toString() === req.user.id;
    const isProvider = booking.provider.toString() === req.user.id;

    if (!isCustomer && !isProvider && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to confirm this booking' });
    }

    booking.callConfirmed = true;
    booking.callConfirmedAt = new Date();
    booking.callConfirmationNotes = notes || 'Work scope and timing confirmed via direct call.';
    if (agreedPrice) {
      booking.estimatedPrice = Number(agreedPrice);
      booking.finalPrice = Number(agreedPrice);
    }
    // Advance status to confirmed if it was pending
    if (booking.status === 'pending') {
      booking.status = 'confirmed';
    }

    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Work successfully confirmed following call discussion!',
      data: booking,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Log a call history record between customer and provider
// @route   POST /api/bookings/:id/log-call
// @access  Private
export const logCallRecord = async (req, res, next) => {
  try {
    const { callType = 'audio', durationSeconds = 0, callStatus = 'completed' } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    booking.callHistory.push({
      caller: req.user.id,
      callType,
      durationSeconds: Number(durationSeconds),
      callStatus,
      startedAt: new Date(),
    });

    await booking.save();

    res.status(200).json({
      success: true,
      data: booking.callHistory,
    });
  } catch (error) {
    next(error);
  }
};
