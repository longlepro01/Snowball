import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "gold" | "success" | "white" | "ghost" | "danger" | "pink";
type Size = "sm" | "md" | "lg" | "xl" | "icon";

// "3D" buttons: a darker bottom edge that disappears when pressed.
const variants: Record<Variant, string> = {
  primary: "bg-brand text-white shadow-[0_4px_0_var(--brand-dark)]",
  gold: "bg-xp text-[#4a3500] shadow-[0_4px_0_var(--xp-dark)]",
  success: "bg-done text-white shadow-[0_4px_0_var(--done-dark)]",
  pink: "bg-pink text-white shadow-[0_4px_0_var(--pink-dark)]",
  danger: "bg-accent text-white shadow-[0_4px_0_var(--accent-shadow)]",
  white: "border-2 border-line bg-surface text-ink shadow-[0_4px_0_var(--line)] hover:bg-surface-2",
  ghost: "text-muted hover:bg-surface-2 hover:text-ink",
};

const sizes: Record<Size, string> = {
  sm: "h-10 px-4 text-sm rounded-xl",
  md: "h-12 px-5 rounded-2xl",
  lg: "h-14 px-6 text-lg rounded-2xl",
  xl: "h-16 px-8 text-xl rounded-3xl",
  icon: "h-11 w-11 justify-center rounded-xl",
};

export function Button({
  variant = "white",
  size = "md",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  const pressable = variant !== "ghost";
  return (
    <button
      type="button"
      className={`inline-flex shrink-0 items-center gap-2 font-extrabold tracking-wide uppercase transition-[transform,box-shadow,filter] duration-75 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none ${pressable ? "active:translate-y-1 active:shadow-none" : ""} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}
