//API endpoint fro webhook Razorpay

import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/app/db/connectDB";
import paymentModel from "@/app/db/paymentSchema";
import ordersModel from "@/app/db/ordersSchema";
/* NODE SDK: https://github.com/razorpay/razorpay-node */
import { validateWebhookSignature } from "razorpay/dist/utils/razorpay-utils";
import orders from "razorpay/dist/types/orders";

export async function POST(request: NextRequest) {
  await connectDB();

  const incomingRequest = await request.json();
  const webHookSignature = request.headers.get("X-Razorpay-Signature");
  try {
    const isWebhookValid = validateWebhookSignature(
      JSON.stringify(incomingRequest),
      webHookSignature as any,
      process.env.RAZORPAY_WEBHOOK_SECRET as any
    );

    if (!isWebhookValid) {
      return NextResponse.json(
        { message: "Invalid webhook signature" },
        { status: 400 }
      );
    }

    const paymentDetail = incomingRequest?.payload?.payment?.entity;

    console.log("paymentDetail", paymentDetail);

    const paymentId = paymentDetail?.id;
    const orderId = paymentDetail?.order_id;
    const originalOrder = await ordersModel.findOneAndUpdate(
      {
        orderId: paymentDetail?.order_id,
      },
      {
        orderStatus: "paid",
      },
      {
        new: true,
      }
    );

    console.log("updated order ", originalOrder);

    if (!originalOrder) {
      return NextResponse.json(
        { message: "Order not found in DB" },
        { status: 404 }
      );
    }

    // 5. Check if Payment already exists (The Race Condition Fix)
    const existingPayment = await paymentModel.findOne({
      razorpay_payment_id: paymentId,
    });

    if (existingPayment) {
      // Scenario A: Frontend verification finished first.
      // Payment exists, just ensure status is updated.
      console.log("Payment already recorded via Frontend.");
      await existingPayment.updateOne({ paymentStatus: "paid" });
    } else {
      // Scenario B: Webhook arrived first OR Frontend failed.
      // We must CREATE the payment record here.
      console.log("Creating new payment record via Webhook.");

      await paymentModel.create({
        userId: originalOrder.userId, // Get userId from the Order model
        razorpay_payment_id: paymentId,
        razorpay_order_id: orderId,
        amount: paymentDetail.amount / 100, // Convert paise to currency
        paymentStatus: "paid",
        method: paymentDetail.method, // useful to store (card, upi, etc.)
      });
    }

    return NextResponse.json({ status: "ok" });
  } catch (error) {
    console.error("Error while webhook verification--> ", error);
    return NextResponse.json(
      { message: "Error processing webhook verification", error },
      { status: 500 }
    );
  }

  //   validateWebhookSignature(JSON.stringify(webhookBody), webhookSignature, webhookSecret)
}
