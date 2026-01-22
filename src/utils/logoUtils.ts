import CynthetixLogo from "../assets/Finalytix_powered_by_Cynthetix_logo.svg";
import CynthetixDarkLogo from "../assets/Finalytix_powered_by_Cynthetix_dark_logo.svg";
import FinalytixDarkLogo from "../assets/Finalytix_powered_by_Cynthetix_logo.svg";
import FinalytixLogo from "../assets/Finalytix_powered_by_Cynthetix_dark_logo.svg";
import excelDark from "../assets/file-excel-dark.svg";
import excelLight from "../assets/file-excel-light.svg";
import pdfDark from "../assets/file-pdf-dark.svg";
import pdfLight from "../assets/file-pdf-light.svg";

import ttsDark from "../assets/tts-dark.svg";
import ttsLight from "../assets/tts-light.svg";

import ttsPauseDark from "../assets/pause-dark.svg";
import ttsPauseLight from "../assets/pause-light.svg";
import trash from "../assets/trash.svg";

// Export the logo imports for direct use in components
export { CynthetixLogo, CynthetixDarkLogo, FinalytixLogo, FinalytixDarkLogo };

/**
 * Determines if the current theme is dark mode
 */
export const isDarkMode = (): boolean => {
  if (typeof window === "undefined") return false;

  // Check for dark class on html element
  const htmlElement = document.documentElement;
  if (htmlElement.classList.contains("dark")) {
    return true;
  }

  // Check for dark class on body element
  const bodyElement = document.body;
  if (bodyElement.classList.contains("dark")) {
    return true;
  }

  // Check system preference
  if (
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches
  ) {
    return true;
  }

  return false;
};

/**
 * Gets the appropriate Syngentix logo based on theme
 * Dark mode: CynthetixLogo (regular logo)
 * Light mode: CynthetixDarkLogo (dark logo)
 */
export const getCynthetixLogo = (): string => {
  if (typeof window === "undefined") return CynthetixLogo;

  // Check for dark class on html element (most reliable)
  const htmlElement = document.documentElement;
  const isDark = htmlElement.classList.contains("dark");

  return isDark ? CynthetixLogo : CynthetixDarkLogo;
};

/**
 * Gets the appropriate Syngentix logo based on theme parameter (reactive)
 * Dark mode: CynthetixLogo (regular logo)
 * Light mode: CynthetixDarkLogo (dark logo)
 */
export const getCynthetixLogoByTheme = (theme: "dark" | "light"): string => {
  return theme === "dark" ? CynthetixLogo : CynthetixDarkLogo;
};

/**
 * Gets the appropriate Finalytix logo based on theme
 */
export const getFinalytixLogo = (): string => {
  if (typeof window === "undefined") return FinalytixLogo;

  // Check for dark class on html element (most reliable)
  const htmlElement = document.documentElement;
  const isDark = htmlElement.classList.contains("dark");

  return isDark ? FinalytixDarkLogo : FinalytixLogo;
};

/**
 * Gets the appropriate Finalytix logo based on theme parameter (reactive)
 */
export const getFinalytixLogoByTheme = (theme: "dark" | "light"): string => {
  return theme === "dark" ? FinalytixDarkLogo : FinalytixLogo;
};

/**
 * Determines if Finalytix access should be shown
 */
export const shouldShowFinalytixLogo = (): boolean => {
  // Add your logic here to determine when to show Finalytix logo
  // This could be based on user permissions, route, or other conditions
  return false; // For now, always show Syngentix logo
};

export const getExcelFileLogo = (theme: "dark" | "light") => {
  return theme === "dark" ? excelDark : excelLight;
};

export const getPdfFileLogo = (theme: "dark" | "light") => {
  return theme === "dark" ? pdfDark : pdfLight;
};

export const getTtsIcon = (theme: "dark" | "light") => {
  return theme === "dark" ? ttsDark : ttsLight;
};

export const getTtsPauseIcon = (theme: "dark" | "light") => {
  return theme === "dark" ? ttsPauseDark : ttsPauseLight;
};


export const trashIcon = () => {
    return trash
}