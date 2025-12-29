import mongoose, { mongo } from "mongoose";
import userSchema from "./userSchema";

const { Schema } = mongoose;

const paymentSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  razorpay_payment_id: { type: String, required: true },
  razorpay_order_id: { type: String, required: true },
  amount: { type: Number, required: true },
  paymentStatus: {
    type: String,
    default: "pending",
    enum: ["pending", "paid", "failed"],
  },
  method: String,
});

const paymentModel =
  mongoose?.models?.Payment || mongoose?.model("Payment", paymentSchema);

export default paymentModel;
