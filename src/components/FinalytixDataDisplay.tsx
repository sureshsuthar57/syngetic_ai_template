import React from "react";
import { useFinalytixData } from "../services/finalytixService";
import { useEffect } from "react";

interface FinalytixDataDisplayProps {
  className?: string;
}

const FinalytixDataDisplay: React.FC<FinalytixDataDisplayProps> = ({
  className = "",
}) => {
  const { data, loading, error, fetchData } = useFinalytixData();

  // Fetch data on component mount
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className={`flex items-center space-x-6 ${className}`}>
      {/* Today's Net Worth */}
      <div className="flex flex-col">
        <span className="text-sm text-gray-600 dark:text-gray-400">
          Today's Net Worth:
        </span>
        <span className="text-md font-semibold text-gray-900 dark:text-gray-100">
          {loading ? "..." : error ? "-" : data?.today || "$0"}
        </span>
      </div>

      {/* Separator */}
      <div className="w-px h-8 bg-gray-300 dark:bg-gray-600"></div>

      {/* Yesterday's Net Worth */}
      <div className="flex flex-col">
        <span className="text-sm text-gray-600 dark:text-gray-400">
          Yesterday's Net Worth:
        </span>
        <span className="text-md font-semibold text-gray-900 dark:text-gray-100">
          {loading ? "..." : error ? "-" : data?.yesterday || "$0"}
        </span>
      </div>

      {/* Separator */}
      <div className="w-px h-8 bg-gray-300 dark:bg-gray-600"></div>

      {/* Change Percentage */}
      <div className="flex flex-col">
        <span className="text-sm text-gray-600 dark:text-gray-400">
          Change (%):
        </span>
        <span
          className={`text-md font-semibold ${
            data?.change && data.change.startsWith("-")
              ? "text-red-600 dark:text-red-400"
              : "text-green-600 dark:text-green-400"
          }`}
        >
          {loading ? "..." : error ? "-" : data?.change || "0%"}
        </span>
      </div>
    </div>
  );
};

export default FinalytixDataDisplay;
