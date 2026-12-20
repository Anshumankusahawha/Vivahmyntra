import React from "react";
import { Link } from "react-router-dom";
import { FaExclamationTriangle, FaRedo, FaHome } from "react-icons/fa";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an unhandled React error:", error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFF8ED]/50 flex flex-col items-center justify-center p-4 sm:p-6 text-center font-body">
          <div className="max-w-md w-full bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 md:p-10 shadow-xl border border-[#E8D5B5] space-y-4 sm:space-y-5">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center text-xl sm:text-2xl mx-auto shadow-xs">
              <FaExclamationTriangle />
            </div>

            <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#3B101D]">
              Something Went Wrong
            </h2>

            <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">
              We encountered an unexpected display error while loading this page. Please try reloading or return to the services directory.
            </p>

            {this.state.error?.message && (
              <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-100 text-[11px] text-rose-800 font-mono text-left break-words">
                {this.state.error.message}
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full min-h-[44px] bg-[#641B2E] hover:bg-[#3B101D] text-[#C9A45C] border border-[#C9A45C]/40 font-bold py-2.5 px-4 rounded-xl text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <FaRedo /> Reload Page
              </button>

              <Link
                to="/services"
                className="w-full min-h-[44px] bg-[#FFF8ED] hover:bg-[#E8D5B5]/50 text-[#641B2E] border border-[#E8D5B5] font-bold py-2.5 px-4 rounded-xl text-xs transition flex items-center justify-center gap-2"
              >
                <FaHome /> Browse Services
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
