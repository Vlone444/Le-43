/** iPhone ou iPad (un iPad récent se présente comme un Mac, mais avec un écran tactile). À appeler dans le navigateur. */
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
