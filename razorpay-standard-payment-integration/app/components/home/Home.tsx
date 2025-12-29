"use client";

import { useState, useEffect, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import type { Rule } from "antd/es/form";
import Plans from "./Plans";

import { message, Form, Button } from "antd";

const Home = (): React.ReactNode => {
  const router = useRouter();

  const [form] = Form?.useForm();

  const [loading, setLoading] = useState(false);

  const [razorpayLoaded, setRazorpayLoaded] = useState(false);

  const [currStep, setCurrStep] = useState(1);

  const [formData, setFormData] = useState({});

  const [orderDetails, setOrderDetails] = useState({
    orderId: "",
    orderAmount: "",
    key_id: "",
    name: "",
    email: "",
    phoneNumber: "",
  });

  const handleBack = () => {
    // 3 --> 2 --> 1

    setCurrStep((prev) => prev - 1);
  };

  const handlePayNow = async () => {
    if (!(window as any).Razorpay) {
      message.error("Payment gateway is loading. Please wait...");
      return;
    }

    if (!orderDetails?.orderId || !orderDetails?.orderAmount) {
      message.error("Order details are missing. Please try again.");
      return;
    }

    console.log("Order Details--> ", orderDetails);

    const options = {
      key: orderDetails?.key_id,
      amount: Number(orderDetails?.orderAmount) * 100, // Convert to paise
      currency: "INR",
      name: "Priyanshu Soni",
      description: "Purchase membership",
      order_id: orderDetails?.orderId,
      prefill: {
        name: orderDetails?.name,
        email: orderDetails?.email,
        contact: orderDetails?.phoneNumber,
      },
      theme: {
        color: "#ffffff",
        backdrop_color: "#0958d9",
      },
      handler: function (response: any) {
        console.log("Payment success Response ", response);
        // Payment success handler
        // This function will give you razorpay payment id which you will use to verify the payment , razorpay_order_id is the order id of the payment and razorpay signature is the signature of the payment.

        verifyPayment(
          response.razorpay_payment_id,
          response.razorpay_order_id,
          response.razorpay_signature
        );
      },
      modal: {
        ondismiss: function () {
          // User closed the payment modal
          console.log("Payment modal closed");
        },
      },
    };

    try {
      const paymentObject = new (window as any).Razorpay(options as any);
      paymentObject.on("payment.failed", function (response: any) {
        message.error("Payment failed. Please try again.");
        console.error("Payment failed:", response.error);
      });
      paymentObject.open();
    } catch (error) {
      console.error("Error opening Razorpay:", error);
      message.error("Failed to open payment gateway. Please try again.");
    }
  };

  const createRazorpayOrder = async ({ amount, planName }: any) => {
    try {
      setLoading(true);
      const res = await fetch("/api/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          ...formData,
          amount,
          planName,
        }),
      });

      const ApiResponse = await res?.json();

      if (res?.statusText === "OK" || res?.status === 201) {
        setCurrStep(3);
        setOrderDetails({
          ...orderDetails,
          orderId: ApiResponse?.orderId,
          orderAmount: ApiResponse?.orderAmount,
          key_id: ApiResponse?.key_id,
          name: ApiResponse?.name,
          email: ApiResponse?.email,
          phoneNumber: ApiResponse?.phoneNumber,
        });
      } else {
        message?.error("Something went wrong");
      }
    } catch (error) {
      console.log("Error in creating order", error);
      message?.error("Some Error occured in creating order");
    } finally {
      setLoading(false);
    }
  };

  const verifyPayment = async (
    paymentId: any,
    orderId: any,
    signature: any
  ) => {
    try {
      const response = await fetch("/api/verify-payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          razorpay_payment_id: paymentId,
          razorpay_order_id: orderId,
          razorpay_signature: signature,
          orderId: orderDetails?.orderId,
        }),
      });

      if (response?.ok || response?.status === 200) {
        const data = await response?.json();
        console.log("Payment verification successful:", data);
        message.success("Payment successful and verified!");
        router.push("/checkout");
        setCurrStep(1);
      } else {
        console.error("Payment verification failed");
        message.error("Payment verification failed. Please try again.");
      }
    } catch (error) {
      console.error("Error while verifying payment--> ", error);
    }
  };

  const data: { placeholder: string; name: string; rules: Rule[] }[] = [
    {
      placeholder: "Enter name..",
      name: "name",
      rules: [{ required: true, message: "Please enter your name" }],
    },
    {
      placeholder: "Enter email address..",
      name: "email",
      rules: [
        { required: true, message: "Please enter your email" },
        // Now TypeScript knows this "email" is the specific literal required by Antd
        { type: "email", message: "Please enter a valid email" },
      ],
    },
    {
      placeholder: "Enter phone number ...",
      name: "phoneNumber",
      rules: [
        { required: true, message: "Please enter your phone number" },
        {
          pattern: /^[0-9]{10}$/,
          message: "Please enter a valid 10-digit phone number",
          max: 10,
        },
      ],
    },
  ];

  useEffect(() => {
    const checkRazorpay = () => {
      if ((window as any).Razorpay) {
        setRazorpayLoaded(true);
      }
    };

    checkRazorpay();
  }, []);

  return currStep === 1 ? (
    <div className="flex flex-col gap-8 max-w-2xl mx-auto ">
      <Form
        initialValues={{
          name: "",
          email: "",
          phoneNumber: "",
        }}
        form={form}
        onFinish={() => {
          setFormData(form?.getFieldsValue());

          setCurrStep(2);
        }}
      >
        {data?.map((input, indx) => (
          <Form.Item
            name={input?.name}
            key={indx}
            rules={input?.rules}
            className=""
          >
            <input
              className="border border-black rounded-lg p-2 placeholder:text-black text-black focus:border-blue-400 w-full "
              placeholder={input?.placeholder}
            />
          </Form.Item>
        ))}

        <Form.Item>
          <button
            type="submit"
            className="bg-blue-500 text-white p-3  w-fit rounded-lg hover:bg-blue-600 transition"
          >
            Next
          </button>
        </Form.Item>
      </Form>
    </div>
  ) : currStep === 2 ? (
    <div className="flex flex-col gap-5 items-center">
      <span
        onClick={handleBack}
        className="mb-5 bg-blue-500 text-white text-center w-fit p-2 rounded-md cursor-pointer"
      >
        Go Back
      </span>
      <Plans
        loading={loading}
        price={499}
        name="Silver"
        benefits={[
          "24*7 customer support",
          "free access to all web dev modules",
        ]}
        onCreateOrder={createRazorpayOrder}
      />
      <Plans
        loading={loading}
        price={999}
        name="Gold"
        benefits={[
          "24*7 customer support",
          "free access to all web dev modules",
          "Free DSA classes for interview prep",
        ]}
        onCreateOrder={createRazorpayOrder}
      />
    </div>
  ) : (
    <div className="flex flex-col gap-5 items-center">
      <span
        className="mb-5 bg-blue-500 text-white text-center w-fit p-2 rounded-md cursor-pointer"
        onClick={handleBack}
      >
        Go Back
      </span>

      <button
        className="cursor-pointer  bg-linear-to-r from-blue-600 via-blue-400 to to-blue-300 p-2 text-white mt-5 rounded-lg"
        onClick={handlePayNow}
      >
        Pay Now
      </button>
    </div>
  );
};

export default Home;
