import React, { useState } from "react";
import AdminLayout from "../../components/Admin/AdminLayout";
import { FaCog, FaSave } from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const AdminSettings = () => {
  const [siteName, setSiteName] = useState("VivahMyntra");
  const [supportEmail, setSupportEmail] = useState("support@vivahmyntra.com");
  const [platformCommission, setPlatformCommission] = useState("5");
  const [advanceDepositPercentage, setAdvanceDepositPercentage] = useState("10");
  const { showToast } = useToast();

  const handleSave = (e) => {
    e.preventDefault();
    showToast("Admin platform settings saved successfully!", "success");
  };

  return (
    <AdminLayout title="Platform Configuration & Settings" subtitle="Marketplace preferences, fee configuration, and security rules">
      <div className="max-w-2xl bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 shadow-xs">
        <h3 className="text-sm font-extrabold text-slate-900 mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
          <FaCog className="text-[#641B2E]" /> Marketplace Parameters
        </h3>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Platform Brand Title</label>
            <input
              type="text"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] min-h-[40px]"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Official Support & Grievance Email</label>
            <input
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] min-h-[40px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Vendor Lead Commission (%)</label>
              <input
                type="number"
                value={platformCommission}
                onChange={(e) => setPlatformCommission(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] min-h-[40px]"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Standard Advance Deposit (%)</label>
              <input
                type="number"
                value={advanceDepositPercentage}
                onChange={(e) => setAdvanceDepositPercentage(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] min-h-[40px]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              className="w-full sm:w-auto justify-center bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5 min-h-[44px]"
            >
              <FaSave /> Save Changes
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
};

export default AdminSettings;
