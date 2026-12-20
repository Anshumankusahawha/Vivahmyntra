import React, { useState } from "react";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import OrnamentalDivider from "../components/OrnamentalDivider";
import { FaMapMarkerAlt, FaPhoneAlt, FaEnvelope, FaClock, FaCheckCircle } from "react-icons/fa";
import { useToast } from "../context/ToastContext";

const ContactUs = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    showToast("Thank you! Your message has been received. Our wedding concierge will contact you shortly.", "success");
    setFormData({ name: "", email: "", phone: "", subject: "", message: "" });
  };

  return (
    <div className="min-h-screen bg-white text-[#252126] font-body flex flex-col">
      <Navbar />

      {/* Header Banner */}
      <section className="bg-[#3B101D] text-white py-12 sm:py-16 px-4 sm:px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#C9A45C_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-4xl mx-auto relative z-10">
          <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C] block mb-2">
            We Are Here To Assist
          </span>
          <h1 className="font-heading text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white mb-3">
            Contact VivahMyntra Concierge
          </h1>
          <OrnamentalDivider color="#C9A45C" />
          <p className="text-[#E8D5B5]/90 text-xs sm:text-sm md:text-base max-w-xl mx-auto leading-relaxed">
            Have questions about booking a vendor, checking date availability, or joining as a verified partner? Our dedicated wedding support team is at your service.
          </p>
        </div>
      </section>

      {/* Main Content Form & Contact Info */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-20 w-full flex-grow">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Left: Contact Info */}
          <div className="lg:col-span-5 bg-[#FFF8ED] rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-[#E8D5B5] shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#641B2E] block mb-1">
                Headquarters
              </span>
              <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#252126] mb-6">
                Connect Directly
              </h3>

              <div className="space-y-5 sm:space-y-6 text-xs sm:text-sm">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center shrink-0 shadow-xs">
                    <FaMapMarkerAlt />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#252126] mb-0.5">Corporate Office</h4>
                    <p className="text-gray-600 leading-relaxed">
                      Civil Lines, Prayagraj, Uttar Pradesh 211001, India
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center shrink-0 shadow-xs">
                    <FaPhoneAlt />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#252126] mb-0.5">Customer Support Hotline</h4>
                    <p className="text-gray-600">+91 98765 43210</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">Mon - Sat: 9:00 AM - 8:00 PM IST</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center shrink-0 shadow-xs">
                    <FaEnvelope />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#252126] mb-0.5">Official Inquiries</h4>
                    <p className="text-gray-600 break-all">support@vivahmyntra.com</p>
                    <p className="text-gray-600 break-all">partners@vivahmyntra.com</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center shrink-0 shadow-xs">
                    <FaClock />
                  </div>
                  <div>
                    <h4 className="font-bold text-[#252126] mb-0.5">Average Response Time</h4>
                    <p className="text-gray-600">Within 2 to 4 business hours</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E8D5B5] text-xs text-gray-500">
              <p className="font-semibold text-[#641B2E]">✦ Dedicated Grievance Officer</p>
              <p className="mt-1 break-all">For escalation or contract assistance, email: grievance@vivahmyntra.com</p>
            </div>
          </div>

          {/* Right: Interactive Message Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-[#E8D5B5] shadow-xs">
            <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#252126] mb-2">
              Send an Official Inquiry
            </h3>
            <p className="text-gray-500 text-xs sm:text-sm mb-6">
              Fill in your details below and our wedding concierge will respond promptly.
            </p>

            {submitted ? (
              <div className="bg-[#FFF8ED] border border-[#C9A45C] rounded-2xl p-6 sm:p-8 text-center my-6 sm:my-8">
                <FaCheckCircle className="text-4xl text-[#641B2E] mx-auto mb-3" />
                <h4 className="font-heading text-lg sm:text-xl font-bold text-[#641B2E] mb-2">Message Dispatched</h4>
                <p className="text-xs sm:text-sm text-gray-700 max-w-md mx-auto">
                  Thank you for reaching out to VivahMyntra. Your inquiry has been routed to our wedding concierge team. We will contact you at your provided details shortly.
                </p>
                <button
                  onClick={() => setSubmitted(false)}
                  className="mt-6 bg-[#641B2E] text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-[#3B101D] transition min-h-[44px] cursor-pointer"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Anand Sharma"
                      className="w-full bg-[#FFF8ED]/40 border border-[#E8D5B5] rounded-xl px-3.5 py-3 text-xs sm:text-sm focus:outline-none focus:border-[#C9A45C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full bg-[#FFF8ED]/40 border border-[#E8D5B5] rounded-xl px-3.5 py-3 text-xs sm:text-sm focus:outline-none focus:border-[#C9A45C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="anand@example.com"
                      className="w-full bg-[#FFF8ED]/40 border border-[#E8D5B5] rounded-xl px-3.5 py-3 text-xs sm:text-sm focus:outline-none focus:border-[#C9A45C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                      Topic / Subject *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="e.g. Venue Inquiry, Vendor Partnership"
                      className="w-full bg-[#FFF8ED]/40 border border-[#E8D5B5] rounded-xl px-3.5 py-3 text-xs sm:text-sm focus:outline-none focus:border-[#C9A45C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-1">
                    Your Message / Requirements *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Tell us about your event date, required services, or any questions..."
                    className="w-full bg-[#FFF8ED]/40 border border-[#E8D5B5] rounded-xl px-3.5 py-3 text-xs sm:text-sm focus:outline-none focus:border-[#C9A45C]"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto min-h-[44px] flex items-center justify-center bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold py-3 px-8 rounded-xl text-xs sm:text-sm transition-colors border border-[#C9A45C]/30 shadow-xs cursor-pointer"
                >
                  Submit Inquiry
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default ContactUs;
