import React from "react";

const VARIANT_CLASSES = {
  primary:
    "bg-brand-primary text-surface-elevated hover:bg-brand-primary-hover shadow-card",
  outline:
    "border border-brand-primary text-brand-primary bg-transparent hover:bg-brand-primary hover:text-surface-elevated",
  ghost:
    "bg-transparent text-content-secondary hover:bg-surface-hover hover:text-content-primary",
  danger:
    "bg-status-danger text-surface-elevated hover:bg-status-danger-hover shadow-card",
};

const SIZE_CLASSES = {
  sm: "min-h-11 px-4 text-sm",
  md: "min-h-11 px-6 text-sm",
  lg: "min-h-12 px-7 text-base",
};

const Button = ({
  type = "button",
  variant = "primary",
  size = "md",
  fullWidth = false,
  pill = false,
  disabled = false,
  className = "",
  children,
  ...props
}) => {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${
        pill ? "rounded-pill" : "rounded-md"
      } ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;