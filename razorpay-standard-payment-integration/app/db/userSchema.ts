import mongoose, { mongo } from "mongoose";

const { Schema } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  phoneNumber: { type: String, required: true },
  planName: String,
});

const userModel = mongoose?.models?.User || mongoose?.model("User", userSchema);

export default userModel;
