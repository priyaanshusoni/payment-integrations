import { connectDB } from "@/app/db/connectDB";
import userModel from "@/app/db/userSchema";
import ordersModel from "@/app/db/ordersSchema";
import Razorpay from "razorpay";
import { NextResponse } from "next/server";
const rzp_key_id = process?.env?.RAZORPAY_KEY_ID;
const rzp_key_secret = process?.env?.RAZORPAY_KEY_SECRET;

const razorpay = new Razorpay({
  key_id: rzp_key_id,
  key_secret: rzp_key_secret,
});
export async function POST(request: Request) {
  try {
    await connectDB();

    const { name, email, phoneNumber, amount, planName } = await request.json();

    const order = await razorpay?.orders?.create({
      currency: "INR",
      amount: amount * 100,
      receipt: `${amount}`,
      notes: {
        name,
        email,
        amount,
      },
    });

    console.log("order created ", order);

    const user = await userModel?.create({
      name: name,
      email: email,
      phoneNumber: phoneNumber,
      planName: planName,
    });

    await ordersModel?.create({
      orderId: order?.id,
      amount: order?.amount,
      userId: user?._id,
      email: user?.email,
      orderStatus: "initiated",
    });

    return NextResponse?.json(
      {
        message: "Order Created Succesfully",
        orderId: order?.id,
        orderAmount: order?.amount,
        key_id: rzp_key_id,
        name: name,
        email: email,
        phoneNumber: phoneNumber,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error }, { status: 500 });
  }
}
