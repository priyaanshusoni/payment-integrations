import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/db/connectDB";
import ordersModel from "@/app/db/ordersSchema";
import paymentModel from "@/app/db/paymentSchema";

const rzp_key_secret = process?.env?.RAZORPAY_KEY_SECRET;
import crypto from "crypto";

const generatedSignature = (razorpayPaymentId: any, razorpayOrderId: any) => {
  if (!rzp_key_secret) {
    throw new Error(
      "Razorpay key secret is not defined in environment variables."
    );
  }

  const sig = crypto
    .createHmac("sha256", rzp_key_secret)
    .update(razorpayOrderId + "|" + razorpayPaymentId)
    .digest("hex");

  return sig;
};

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const {
      razorpay_payment_id,
      razorpay_order_id,
      razorpay_signature,
      orderId,
    } = await request?.json();

    const signature = generatedSignature(
      razorpay_payment_id,
      razorpay_order_id
    );

    const order = await ordersModel?.findOne({
      orderId: razorpay_order_id,
    });

    if (signature !== razorpay_signature) {
      await order.updateOne({ orderStatus: "failed" });
      return NextResponse.json(
        { message: "payment verification failed", isOk: false },
        { status: 400 }
      );
    }

    const existingPayment = await paymentModel.findOne({
      razorpay_payment_id: razorpay_payment_id,
    });

    if (existingPayment) {
      console.log(
        "Payment verification: Payment already recorded via Webhook."
      );
      return NextResponse.json(
        {
          message: "Payment verified successfully",
          isOk: true,
          paymentDetails: existingPayment,
        },
        { status: 200 }
      );
    }

    // Optional: Update order status here if needed,
    // though Webhook usually handles this too.
    if (order) {
      await order.updateOne({ orderStatus: "paid" });
    }

    const payment = await paymentModel?.create({
      userId: order?.userId,
      razorpay_payment_id: razorpay_payment_id,
      razorpay_order_id: razorpay_order_id,
      amount: order?.amount / 100,
      paymentStatus: "paid",
    });

    return NextResponse.json(
      {
        message: "payment verified successfully",
        isOk: true,
        paymentDetails: {
          paymentId: payment?.razorpay_payment_id,
          orderId: payment?.razorpay_order_id,
          amount: payment?.amount,
          paymentStatus: payment?.paymentStatus,
        },
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error("Error while verifying payment--> ", error);
    return NextResponse.json(
      {
        message: "payment verification failed",
        error: error,
        isOk: false,
      },
      {
        status: 400,
      }
    );
  }
}
