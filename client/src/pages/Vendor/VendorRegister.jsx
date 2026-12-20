import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import API from "../../services/api";

const VendorRegister = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    city: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (
      !formData.name ||
      !formData.email ||
      !formData.phone ||
      !formData.city ||
      !formData.password
    ) {
      return alert("Please fill all required fields");
    }

    if (formData.password !== formData.confirmPassword) {
      return alert("Passwords do not match");
    }

    try {
      const res = await API.post(
        "/auth/vendor/register",
        {
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          city: formData.city,
          password: formData.password,
        }
      );

      alert(res.data.message);
      navigate("/vendor/auth");
    } catch (error) {
      alert(error.response?.data?.message || "Registration Failed");
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED] flex items-center justify-center px-4 py-10 font-body">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-xl p-8 border border-stone-200">
        <h1 className="text-3xl sm:text-4xl font-heading font-black text-center text-[#641B2E]">
          Join VivahMyntra as a Partner
        </h1>

        <p className="text-center text-stone-600 mt-2 mb-8 text-sm">
          Register your wedding business and connect with verified couples across India.
        </p>

        <form onSubmit={handleRegister} className="grid md:grid-cols-2 gap-5 text-xs">
          {/* Business Name */}
          <div>
            <label className="font-bold text-stone-700 block mb-1">Business Name</label>
            <input
              type="text"
              placeholder="e.g. Royal Decorators & Events"
              className="w-full border border-stone-200 rounded-xl p-3 focus:outline-none focus:border-[#641B2E]"
            />
          </div>

          {/* Owner Name */}
          <div>
            <label className="font-bold text-stone-700 block mb-1">Owner Name *</label>
            <input
              type="text"
              name="name"
              required
              value={formData.name}
              onChange={handleChange}
              placeholder="Your full name"
              className="w-full border border-stone-200 rounded-xl p-3 focus:outline-none focus:border-[#641B2E]"
            />
          </div>

          {/* Email */}
          <div>
            <label className="font-bold text-stone-700 block mb-1">Email Address *</label>
            <input
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="partner@business.com"
              className="w-full border border-stone-200 rounded-xl p-3 focus:outline-none focus:border-[#641B2E]"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="font-bold text-stone-700 block mb-1">Phone Number *</label>
            <input
              type="tel"
              name="phone"
              required
              value={formData.phone}
              onChange={handleChange}
              placeholder="10-digit mobile number"
              className="w-full border border-stone-200 rounded-xl p-3 focus:outline-none focus:border-[#641B2E]"
            />
          </div>

          {/* City */}
          <div>
            <label className="font-bold text-stone-700 block mb-1">City / Region *</label>
            <input
              type="text"
              name="city"
              required
              value={formData.city}
              onChange={handleChange}
              placeholder="e.g. Prayagraj, Varanasi, Lucknow"
              className="w-full border border-stone-200 rounded-xl p-3 focus:outline-none focus:border-[#641B2E]"
            />
          </div>

          {/* Category */}
          <div>
            <label className="font-bold text-stone-700 block mb-1">Primary Category</label>
            <select className="w-full border border-stone-200 rounded-xl p-3 focus:outline-none focus:border-[#641B2E] bg-white">
              <option>Wedding Photography & Cinema</option>
              <option>Banquet & Wedding Venues</option>
              <option>Bridal Makeup & Styling</option>
              <option>Catering & Food Services</option>
              <option>Wedding DJ & Live Sound</option>
              <option>Tent & Royal Decoration</option>
              <option>Luxury Wedding Cars</option>
              <option>Mehndi & Henna Artists</option>
            </select>
          </div>

          {/* Password */}
          <div>
            <label className="font-bold text-stone-700 block mb-1">Password *</label>
            <input
              type="password"
              name="password"
              required
              value={formData.password}
              onChange={handleChange}
              placeholder="Choose a strong password"
              className="w-full border border-stone-200 rounded-xl p-3 focus:outline-none focus:border-[#641B2E]"
            />
          </div>

          {/* Confirm Password */}
          <div>
            <label className="font-bold text-stone-700 block mb-1">Confirm Password *</label>
            <input
              type="password"
              name="confirmPassword"
              required
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Confirm your password"
              className="w-full border border-stone-200 rounded-xl p-3 focus:outline-none focus:border-[#641B2E]"
            />
          </div>

          {/* Terms */}
          <div className="md:col-span-2 flex items-center gap-2 mt-2">
            <input type="checkbox" required id="vendorTerms" className="accent-[#641B2E]" />
            <label htmlFor="vendorTerms" className="text-stone-700 cursor-pointer">
              I agree to the VivahMyntra Vendor Terms and Marketplace Service Agreement
            </label>
          </div>

          {/* Register Button */}
          <div className="md:col-span-2 mt-2">
            <button
              type="submit"
              className="w-full bg-[#641B2E] hover:bg-[#3B101D] text-white py-3.5 rounded-xl font-bold transition text-sm shadow-xs cursor-pointer"
            >
              Complete Vendor Registration
            </button>
          </div>
        </form>

        <p className="text-center mt-6 text-xs text-stone-600">
          Already registered as a partner?
          <Link
            to="/vendor/auth"
            className="text-[#641B2E] font-bold ml-1.5 hover:underline"
          >
            Vendor Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default VendorRegister;
