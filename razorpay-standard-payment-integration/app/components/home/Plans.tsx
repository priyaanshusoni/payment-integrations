import React from "react";

type planProps = {
  name: "Gold" | "Silver";
  price: 499 | 999;
  benefits: string[];
  loading: boolean;
  onCreateOrder?: (data: { amount: number; planName: string }) => void;
};

const Plans = (props: planProps) => {
  return (
    <div className="border rounded-lg p-4  hover:scale-95  border-yellow-100 bg-linear-to-br from-blue-300 via-pink-200 to-purple-400 ">
      <h2 className="font-bold text-black">{props?.name}</h2>

      <div className="flex flex-col gap-4 text-black mt-4">
        {props?.benefits?.map((x, indx) => (
          <span key={indx}> ➡️ {x}</span>
        ))}
      </div>

      <button
        disabled={props?.loading}
        className={`  ${
          !props?.loading ? "cursor-pointer" : ""
        }   bg-linear-to-r from-blue-600 via-blue-400 to to-blue-300 p-2 text-white mt-5 rounded-lg`}
        onClick={() =>
          props.onCreateOrder?.({ amount: props.price, planName: props.name })
        }
      >
        Buy Now At {props?.price}Rs.
      </button>
    </div>
  );
};

export default Plans;
