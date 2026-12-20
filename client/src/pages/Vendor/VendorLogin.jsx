import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import API from "../../services/api";
import { useVendorAuth } from "../../context/VendorAuthContext";

const VendorLogin = () => {
  const navigate = useNavigate();
  const { loginVendor } = useVendorAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogin = async () => {
    try {
      const res = await API.post(
        "/auth/vendor/login",
        formData
      );

      loginVendor(res.data.vendor, res.data.token);
      alert(res.data.message);
      navigate("/vendor/dashboard");
    } catch (error) {
      alert(error.response?.data?.message || "Login Failed");
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED]/40 flex items-center justify-center px-4 font-body">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-xl shadow-[#3B101D]/5 border border-[#E8D5B5]/60 p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#641B2E] via-[#C9A45C] to-[#641B2E]" />

        <h1 className="text-3xl font-bold text-center text-[#3B101D] font-heading">
          Vendor Login
        </h1>

        <p className="text-center text-[#252126]/70 mt-2 mb-8 text-sm">
          Login to manage your wedding services and bookings
        </p>

        {/* Email */}
        <div className="mb-5">
          <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-2">
            Business Email
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter your email"
            className="w-full border border-[#E8D5B5] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
          />
        </div>

        {/* Password */}
        <div className="mb-3">
          <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-2">
            Password
          </label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Enter password"
            className="w-full border border-[#E8D5B5] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
          />
        </div>

        <div className="text-right mb-6">
          <Link
            to="/forgot-password"
            className="text-xs text-[#641B2E] hover:underline cursor-pointer"
          >
            Forgot Password?
          </Link>
        </div>

        <button
          onClick={handleLogin}
          className="w-full bg-[#641B2E] text-white font-semibold py-3.5 rounded-xl hover:bg-[#3B101D] transition-subtle shadow-md cursor-pointer"
        >
          Login
        </button>

        <p className="text-center text-xs text-[#252126]/70 mt-6">
          Don't have a Vendor Account?
          <Link
            to="/vendor/auth"
            className="text-[#641B2E] font-semibold ml-2 hover:underline"
          >
            Register
          </Link>
        </p>
      </div>
    </div>
  );
};

export default VendorLogin;
