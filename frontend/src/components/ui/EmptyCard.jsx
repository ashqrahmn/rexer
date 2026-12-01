import React from "react";

const EmptyCard = ({ imgSrc, message }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-48 sm:w-60 aspect-[4/3] flex items-center justify-center">
        <img
          src={imgSrc}
          alt="No items found"
          width={240}
          height={180}
          className="w-full h-full object-contain"
        />
      </div>
      <p className="max-w-[65ch] text-sm sm:text-base font-medium text-content-secondary leading-relaxed mt-5">
        {message}
      </p>
    </div>
  );
};

export default EmptyCard;