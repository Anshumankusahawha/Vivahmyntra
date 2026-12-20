import User from "../models/User.js";

export const toggleWishlist = async (req, res) => {
  try {
    const { serviceId } = req.params;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const index = user.wishlist.indexOf(serviceId);
    let isWishlisted = false;

    if (index > -1) {
      user.wishlist.splice(index, 1);
      isWishlisted = false;
    } else {
      user.wishlist.push(serviceId);
      isWishlisted = true;
    }

    await user.save();

    res.json({
      success: true,
      message: isWishlisted ? "Added to wishlist" : "Removed from wishlist",
      isWishlisted,
      wishlist: user.wishlist,
    });
  } catch (error) {
    console.error("Toggle Wishlist Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getWishlist = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate({
      path: "wishlist",
      populate: { path: "vendor", select: "name phone email" },
    });

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    res.json({
      success: true,
      wishlist: user.wishlist || [],
    });
  } catch (error) {
    console.error("Get Wishlist Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getWishlistIds = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).select("wishlist");

    res.json({
      success: true,
      wishlistIds: user ? user.wishlist : [],
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};
