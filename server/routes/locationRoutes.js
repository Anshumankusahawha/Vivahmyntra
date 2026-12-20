import express from "express";
import { fetchStates, fetchDistricts, fetchCities } from "../controllers/locationController.js";

const router = express.Router();

router.get("/states", fetchStates);
router.get("/districts", fetchDistricts);
router.get("/cities", fetchCities);

export default router;
