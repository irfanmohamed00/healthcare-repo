const mongoose = require("mongoose");

const uri =
"mongodb+srv://mufarish88_db_user:YOUR_PASSWORD@healthcare-cluster.ylxio2l.mongodb.net/healthcare_business_db?retryWrites=true&w=majority&appName=healthcare-cluster";

mongoose
  .connect(uri)
  .then(() => {
    console.log("✅ Connected Successfully");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });