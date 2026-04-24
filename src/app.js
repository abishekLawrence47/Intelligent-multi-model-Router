require("dotenv").config();

const express = require("express");
const cors = require("cors");
const compareRoutes = require("./routes/compareRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Compare Mode API running" });
});

app.use("/api/compare-models", compareRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});