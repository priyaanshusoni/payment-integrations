import mongoose from "mongoose";

const { Schema } = mongoose;

const ordersSchema = new Schema({
  amount: { type: Number, required: true },
  orderId: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  email: { type: String, ref: "User", required: true },
  orderStatus: {
    type: String,
    default: "initiated",
    enum: ["initiated", "paid", "failed"],
  },
});

const ordersModel =
  mongoose?.models?.Orders || mongoose?.model("Orders", ordersSchema);

export default ordersModel;
