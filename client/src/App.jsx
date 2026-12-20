import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import Services from "./pages/Services";
import ServiceDetails from "./pages/ServiceDetails";
import CustomerDashboard from "./pages/CustomerDashboard";
import MyBookings from "./pages/MyBookings";
import Profile from "./pages/Profile";
import Wishlist from "./pages/Wishlist";
import PaymentSuccess from "./pages/PaymentSuccess";
import PaymentFailure from "./pages/PaymentFailure";
import BookingPayment from "./pages/BookingPayment";
import AboutUs from "./pages/AboutUs";
import ContactUs from "./pages/ContactUs";

import VendorAuth from "./pages/Vendor/VendorAuth";
import VendorDashboard from "./pages/Vendor/VendorDashboard";
import EditVendorProfile from "./pages/Vendor/EditVendorProfile";
import AddService from "./pages/Vendor/AddService";
import EditService from "./pages/Vendor/EditService";
import MyServices from "./pages/Vendor/MyServices";
import BookingRequests from "./pages/Vendor/BookingRequests";

import AdminLogin from "./pages/Admin/AdminLogin";
import AdminDashboard from "./pages/Admin/AdminDashboard";
import ManageClients from "./pages/Admin/ManageClients";
import ManageVendors from "./pages/Admin/ManageVendors";
import ManageUsers from "./pages/Admin/ManageUsers";
import ManageServices from "./pages/Admin/ManageServices";
import ManageBookings from "./pages/Admin/ManageBookings";
import ManageCategories from "./pages/Admin/ManageCategories";
import ManagePayments from "./pages/Admin/ManagePayments";
import ManageCoupons from "./pages/Admin/ManageCoupons";
import ManageReviews from "./pages/Admin/ManageReviews";
import AdminReports from "./pages/Admin/AdminReports";
import AdminSettings from "./pages/Admin/AdminSettings";

import VendorProfile from "./pages/VendorProfile";
import ErrorBoundary from "./components/ErrorBoundary";

import ProtectedRoute from "./routes/ProtectedRoute";
import VendorProtectedRoute from "./routes/VendorProtectedRoute";
import AdminProtectedRoute from "./routes/AdminProtectedRoute";
import { ToastProvider } from "./context/ToastContext";

function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <ErrorBoundary>
          <Routes>
          {/* Public Customer Routes */}
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/services" element={<Services />} />
          <Route path="/service/:id" element={<ServiceDetails />} />
          <Route path="/service-details" element={<ServiceDetails />} />

          {/* Vendor Auth & Portal Routes (Specific literal sub-routes first) */}
          <Route path="/vendor/auth" element={<VendorAuth />} />
          <Route path="/vendor/login" element={<VendorAuth />} />
          <Route path="/vendor/register" element={<VendorAuth />} />
          <Route
            path="/vendor/dashboard"
            element={
              <VendorProtectedRoute>
                <VendorDashboard />
              </VendorProtectedRoute>
            }
          />
          <Route
            path="/vendor/edit-profile"
            element={
              <VendorProtectedRoute>
                <EditVendorProfile />
              </VendorProtectedRoute>
            }
          />
          <Route
            path="/vendor/add-service"
            element={
              <VendorProtectedRoute>
                <AddService />
              </VendorProtectedRoute>
            }
          />
          <Route
            path="/vendor/edit-service/:id"
            element={
              <VendorProtectedRoute>
                <EditService />
              </VendorProtectedRoute>
            }
          />
          <Route
            path="/vendor/services"
            element={
              <VendorProtectedRoute>
                <MyServices />
              </VendorProtectedRoute>
            }
          />
          <Route
            path="/vendor/bookings"
            element={
              <VendorProtectedRoute>
                <BookingRequests />
              </VendorProtectedRoute>
            }
          />

          {/* Dedicated Public Vendor Profile Routes */}
          <Route path="/vendor/:vendorId" element={<VendorProfile />} />
          <Route path="/vendor/:id" element={<VendorProfile />} />
          <Route path="/vendor-profile/:id" element={<VendorProfile />} />
          <Route path="/vendor-details/:id" element={<VendorProfile />} />

          {/* Customer Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <CustomerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <MyBookings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/wishlist"
            element={
              <ProtectedRoute>
                <Wishlist />
              </ProtectedRoute>
            }
          />

          {/* Payment Routes */}
          <Route
            path="/payment/:bookingId"
            element={
              <ProtectedRoute>
                <BookingPayment />
              </ProtectedRoute>
            }
          />
          <Route path="/payment-success" element={<PaymentSuccess />} />
          <Route path="/payment-failure" element={<PaymentFailure />} />

          {/* Admin Routes */}
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <AdminDashboard />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <AdminProtectedRoute>
                <AdminDashboard />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/clients"
            element={
              <AdminProtectedRoute>
                <ManageClients />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/vendors"
            element={
              <AdminProtectedRoute>
                <ManageVendors />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/vendor-verification"
            element={
              <AdminProtectedRoute>
                <ManageVendors />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <AdminProtectedRoute>
                <ManageCategories />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <AdminProtectedRoute>
                <ManageUsers />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/services"
            element={
              <AdminProtectedRoute>
                <ManageServices />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/bookings"
            element={
              <AdminProtectedRoute>
                <ManageBookings />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/payments"
            element={
              <AdminProtectedRoute>
                <ManagePayments />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/coupons"
            element={
              <AdminProtectedRoute>
                <ManageCoupons />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/reviews"
            element={
              <AdminProtectedRoute>
                <ManageReviews />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <AdminProtectedRoute>
                <AdminReports />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <AdminProtectedRoute>
                <AdminReports />
              </AdminProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <AdminProtectedRoute>
                <AdminSettings />
              </AdminProtectedRoute>
            }
          />

          {/* Fallback 404 Not Found Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ErrorBoundary>
    </BrowserRouter>
    </ToastProvider>
  );
}

export default App;