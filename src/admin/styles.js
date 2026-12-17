import { COLORS } from "../constants/colors";

export const label = { fontFamily: "Inter, sans-serif", fontSize: "0.72rem", letterSpacing: "0.15em", color: COLORS.muted };

export const inputClass =
  "border-b border-white/20 bg-transparent py-2.5 focus:outline-none focus:border-white transition-colors rounded-none text-white font-light text-base w-full";
export const inputError = "border-red-400 focus:border-red-400";

export const btn =
  "uppercase text-[0.7rem] sm:text-xs tracking-widest px-2 sm:px-5 py-3 border border-white/20 hover:bg-white hover:text-black transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap text-center";
export const btnPrimary =
  "uppercase text-xs tracking-widest px-5 py-3 bg-white text-black border border-white hover:bg-neutral-200 transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-center";
export const btnDanger =
  "uppercase text-xs tracking-widest px-5 py-3 border border-red-400/60 text-red-300 hover:bg-red-500 hover:text-white hover:border-red-500 transition-colors";

export const money = (value, currency) => `${currency} ${Number(value || 0).toLocaleString("es-AR")}`;
