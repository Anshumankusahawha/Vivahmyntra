import React, { useState, useEffect } from "react";
import { getStates, getDistricts } from "../data/locationData";
import { FaMapMarkerAlt, FaBuilding, FaMapPin, FaHome, FaHashtag } from "react-icons/fa";

const LocationSelector = ({
  selectedState = "",
  selectedDistrict = "",
  selectedVillage = "",
  selectedCity = "",
  pincode = "",
  address = "",
  onChange,
  showAddressField = true,
  showPincodeField = true,
  theme = "maroon", // "maroon", "gold", "pink" or "amber"
}) => {
  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);

  const villageValue = selectedVillage || selectedCity || "";

  useEffect(() => {
    setStatesList(getStates());
  }, []);

  useEffect(() => {
    if (selectedState) {
      const dists = getDistricts(selectedState);
      setDistrictsList(dists);
    } else {
      setDistrictsList([]);
    }
  }, [selectedState]);

  const focusBorderColor =
    theme === "gold"
      ? "focus:border-[#C9A45C] focus:ring-1 focus:ring-[#C9A45C]"
      : theme === "pink"
      ? "focus:border-pink-500 focus:ring-1 focus:ring-pink-500"
      : theme === "amber"
      ? "focus:border-amber-500"
      : "focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]";

  const iconColor =
    theme === "gold"
      ? "text-[#C9A45C]"
      : theme === "pink"
      ? "text-pink-500"
      : theme === "amber"
      ? "text-amber-500"
      : "text-[#641B2E]";

  const isPincodeInvalid = pincode && !/^\d{6}$/.test(pincode);

  return (
    <div className="space-y-5">
      {/* Row 1: State & District (Desktop: 2 cols, Mobile: stacked) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* State Selection */}
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <FaMapMarkerAlt className={iconColor} /> State <span className="text-rose-500">*</span>
          </label>
          <select
            value={selectedState}
            onChange={(e) => {
              const val = e.target.value;
              onChange({
                stateName: val,
                districtName: "",
                village: "",
                cityName: "",
              });
            }}
            className={`w-full px-4 py-3 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none ${focusBorderColor}`}
          >
            <option value="">Select State</option>
            {statesList.map((st) => (
              <option key={st.code} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>

        {/* District Selection */}
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <FaBuilding className={iconColor} /> District <span className="text-rose-500">*</span>
          </label>
          <select
            value={selectedDistrict}
            disabled={!selectedState}
            onChange={(e) => {
              const val = e.target.value;
              onChange({
                districtName: val,
                village: "",
                cityName: "",
              });
            }}
            className={`w-full px-4 py-3 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none ${focusBorderColor} disabled:bg-gray-50 disabled:text-gray-400`}
          >
            <option value="">{selectedState ? "Select District" : "Select State First"}</option>
            {districtsList.map((dt) => (
              <option key={dt.code} value={dt.name}>
                {dt.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 2: Village / Locality */}
      <div>
        <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
          <FaMapPin className={iconColor} /> Village / Locality <span className="text-rose-500">*</span>
        </label>
        <input
          type="text"
          value={villageValue}
          disabled={!selectedDistrict}
          onChange={(e) => {
            const val = e.target.value;
            onChange({ village: val, cityName: val });
          }}
          placeholder={selectedDistrict ? "Enter village or locality name" : "Select District First"}
          className={`w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none ${focusBorderColor} disabled:bg-gray-50 disabled:text-gray-400`}
        />
      </div>

      {/* Row 3: Full Address */}
      {showAddressField && (
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <FaHome className={iconColor} /> Full Address <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows="2"
            value={address}
            onChange={(e) => onChange({ address: e.target.value })}
            placeholder="Enter complete service location/address"
            className={`w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none ${focusBorderColor}`}
          />
        </div>
      )}

      {/* Row 4: Pincode */}
      {showPincodeField && (
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <FaHashtag className={iconColor} /> Pincode <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={pincode}
            maxLength="6"
            onChange={(e) => {
              const cleaned = e.target.value.replace(/[^0-9]/g, "").slice(0, 6);
              onChange({ pincode: cleaned });
            }}
            placeholder="6 digit pincode"
            className={`w-full sm:w-1/2 px-4 py-3 border ${
              isPincodeInvalid ? "border-rose-500 bg-rose-50/30" : "border-gray-200"
            } rounded-xl text-sm focus:outline-none ${focusBorderColor}`}
          />
          {isPincodeInvalid && (
            <p className="text-[11px] font-bold text-rose-500 mt-1">
              Pincode must be exactly 6 digits (numbers only)
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default LocationSelector;
