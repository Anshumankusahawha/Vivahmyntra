import Review from "../models/Review.js";
import Service from "../models/Service.js";
import Booking from "../models/Booking.js";

// Helper function to update service average rating
const updateServiceRating = async (serviceId) => {
  const reviews = await Review.find({ service: serviceId });
  const numReviews = reviews.length;
  const averageRating = numReviews > 0
    ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / numReviews).toFixed(1))
    : 0;

  await Service.findByIdAndUpdate(serviceId, {
    averageRating,
    numReviews,
  });
};

export const createReview = async (req, res) => {
  try {
    const { serviceId, rating, comment } = req.body;
    const userId = req.user.id;

    if (!rating || !comment || !serviceId) {
      return res.status(400).json({
        success: false,
        message: "Service ID, rating (1-5), and comment are required.",
      });
    }

    // Verify customer has booked this service
    const existingBooking = await Booking.findOne({
      service: serviceId,
      customer: userId,
    });

    if (!existingBooking) {
      return res.status(403).json({
        success: false,
        message: "You can only review services that you have booked.",
      });
    }

    // Check if user has already reviewed
    const existingReview = await Review.findOne({ service: serviceId, user: userId });

    if (existingReview) {
      existingReview.rating = Number(rating);
      existingReview.comment = comment;
      await existingReview.save();
      await updateServiceRating(serviceId);

      return res.json({
        success: true,
        message: "Review updated successfully",
        review: existingReview,
      });
    }

    const review = await Review.create({
      service: serviceId,
      user: userId,
      rating: Number(rating),
      comment,
    });

    await updateServiceRating(serviceId);

    res.status(201).json({
      success: true,
      message: "Review submitted successfully",
      review,
    });
  } catch (error) {
    console.error("Create Review Error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Server Error",
    });
  }
};

export const getServiceReviews = async (req, res) => {
  try {
    const { serviceId } = req.params;
    const reviews = await Review.find({ service: serviceId })
      .populate("user", "name profileImage")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      reviews,
    });
  } catch (error) {
    console.error("Get Reviews Error:", error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

export const checkReviewEligibility = async (req, res) => {
  try {
    const { serviceId } = req.params;
    const userId = req.user.id;

    const hasBooking = await Booking.exists({
      service: serviceId,
      customer: userId,
    });

    const existingReview = await Review.findOne({ service: serviceId, user: userId });

    res.json({
      success: true,
      canReview: Boolean(hasBooking),
      hasReviewed: Boolean(existingReview),
      review: existingReview || null,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
