const express = require("express");
const router = express.Router();
const { compareModels } = require("../controllers/compareController");

router.post("/", compareModels);

module.exports = router;