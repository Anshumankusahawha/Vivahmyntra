import { getStates, getDistricts, LOCATION_DATA } from "../data/locationData.js";

export const fetchStates = (req, res) => {
  try {
    const states = getStates();
    res.json({ success: true, states });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching states" });
  }
};

export const fetchDistricts = (req, res) => {
  try {
    const { state } = req.query;
    const districts = getDistricts(state);
    res.json({ success: true, districts });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching districts" });
  }
};

export const fetchCities = (req, res) => {
  res.json({ success: true, cities: [] });
};
