// Indian Hierarchical Location Dataset (State -> District)

export const LOCATION_DATA = [
  {
    state: "Uttar Pradesh",
    code: "UP",
    districts: [
      { name: "Prayagraj", code: "PRG" },
      { name: "Lucknow", code: "LKO" },
      { name: "Varanasi", code: "VNS" },
      { name: "Agra", code: "AGR" },
      { name: "Kanpur Nagar", code: "KNP" },
      { name: "Noida / Gautam Buddha Nagar", code: "GBN" },
      { name: "Ayodhya", code: "AYD" },
      { name: "Gorakhpur", code: "GKP" },
      { name: "Ghaziabad", code: "GZB" },
      { name: "Bareilly", code: "BRL" },
      { name: "Meerut", code: "MRT" },
      { name: "Mathura", code: "MTR" },
      { name: "Jhansi", code: "JHS" },
      { name: "Aligarh", code: "ALG" },
      { name: "Moradabad", code: "MBD" }
    ]
  },
  {
    state: "Maharashtra",
    code: "MH",
    districts: [
      { name: "Mumbai Suburban", code: "MUM-SUB" },
      { name: "Mumbai City", code: "MUM-CTY" },
      { name: "Pune", code: "PUN" },
      { name: "Thane", code: "THN" },
      { name: "Nagpur", code: "NGP" },
      { name: "Nashik", code: "NSK" },
      { name: "Aurangabad (Chhatrapati Sambhajinagar)", code: "AUR" },
      { name: "Solapur", code: "SLP" }
    ]
  },
  {
    state: "Delhi",
    code: "DL",
    districts: [
      { name: "South Delhi", code: "DL-S" },
      { name: "Central Delhi", code: "DL-C" },
      { name: "North Delhi", code: "DL-N" },
      { name: "East Delhi", code: "DL-E" },
      { name: "West Delhi", code: "DL-W" },
      { name: "New Delhi", code: "DL-ND" }
    ]
  },
  {
    state: "Rajasthan",
    code: "RJ",
    districts: [
      { name: "Jaipur", code: "JPR" },
      { name: "Udaipur", code: "UDP" },
      { name: "Jodhpur", code: "JDH" },
      { name: "Kota", code: "KTA" },
      { name: "Ajmer", code: "AJM" },
      { name: "Bikaner", code: "BKN" }
    ]
  },
  {
    state: "Karnataka",
    code: "KA",
    districts: [
      { name: "Bengaluru Urban", code: "BLR" },
      { name: "Mysuru", code: "MYS" },
      { name: "Mangaluru (Dakshina Kannada)", code: "DK" },
      { name: "Hubballi-Dharwad", code: "DHD" }
    ]
  },
  {
    state: "Gujarat",
    code: "GJ",
    districts: [
      { name: "Ahmedabad", code: "AMD" },
      { name: "Surat", code: "SRT" },
      { name: "Vadodara", code: "VDR" },
      { name: "Rajkot", code: "RJK" },
      { name: "Gandhinagar", code: "GND" }
    ]
  },
  {
    state: "Madhya Pradesh",
    code: "MP",
    districts: [
      { name: "Indore", code: "IDR" },
      { name: "Bhopal", code: "BPL" },
      { name: "Gwalior", code: "GWL" },
      { name: "Jabalpur", code: "JBP" },
      { name: "Ujjain", code: "UJN" }
    ]
  },
  {
    state: "West Bengal",
    code: "WB",
    districts: [
      { name: "Kolkata", code: "KOL" },
      { name: "Howrah", code: "HWH" },
      { name: "North 24 Parganas", code: "N24P" },
      { name: "South 24 Parganas", code: "S24P" },
      { name: "Darjeeling", code: "DJL" }
    ]
  },
  {
    state: "Punjab",
    code: "PB",
    districts: [
      { name: "Ludhiana", code: "LDH" },
      { name: "Amritsar", code: "ASR" },
      { name: "Jalandhar", code: "JLD" },
      { name: "Patiala", code: "PTL" },
      { name: "Mohali (SAS Nagar)", code: "MHL" }
    ]
  },
  {
    state: "Bihar",
    code: "BR",
    districts: [
      { name: "Patna", code: "PAT" },
      { name: "Gaya", code: "GYA" },
      { name: "Muzaffarpur", code: "MZP" },
      { name: "Bhagalpur", code: "BGP" },
      { name: "Darbhanga", code: "DBG" }
    ]
  },
  {
    state: "Haryana",
    code: "HR",
    districts: [
      { name: "Gurugram", code: "GGM" },
      { name: "Faridabad", code: "FBD" },
      { name: "Panchkula", code: "PKL" },
      { name: "Ambala", code: "AMB" },
      { name: "Karnal", code: "KNL" }
    ]
  },
  {
    state: "Uttarakhand",
    code: "UK",
    districts: [
      { name: "Dehradun", code: "DDN" },
      { name: "Haridwar", code: "HDW" },
      { name: "Nainital", code: "NTL" },
      { name: "Udham Singh Nagar", code: "USN" }
    ]
  }
];

// Utility functions to query location hierarchy easily
export const getStates = () => LOCATION_DATA.map((s) => ({ name: s.state, code: s.code }));

export const getDistricts = (stateName) => {
  if (!stateName) return [];
  const st = LOCATION_DATA.find((s) => s.state.toLowerCase() === stateName.toLowerCase());
  return st ? st.districts.map((d) => ({ name: d.name, code: d.code })) : [];
};

export const getCities = () => [];
