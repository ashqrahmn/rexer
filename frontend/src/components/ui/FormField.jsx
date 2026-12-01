import React, { useState } from "react";
import { FaRegEye, FaRegEyeSlash } from "react-icons/fa6";

const FormField = ({
  id,
  name,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  required = false,
  maxLength,
  hideLabel = false,
}) => {
  const [isShowPassword, setIsShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword && isShowPassword ? "text" : type;

  return (
    <div className="flex flex-col gap-1 min-w-0">
      <label
        htmlFor={id}
        className={
          hideLabel
            ? "sr-only"
            : "text-xs font-medium tracking-wide uppercase text-content-muted"
        }
      >
        {label}
      </label>

      <div className="flex items-center w-full min-h-11 bg-surface-elevated border border-border-default focus-within:border-brand-primary rounded-md transition-colors">
        <input
          id={id}
          name={name}
          type={resolvedType}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          maxLength={maxLength}
          className="w-full min-w-0 bg-transparent px-4 py-2 text-sm text-content-primary placeholder:text-content-subtle outline-none"
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setIsShowPassword((prev) => !prev)}
            aria-label={isShowPassword ? "Hide password" : "Show password"}
            aria-pressed={isShowPassword}
            className="inline-flex items-center justify-center min-w-11 min-h-11 shrink-0 text-content-icon hover:text-brand-primary transition-colors"
          >
            {isShowPassword ? (
              <FaRegEye size={18} className="text-brand-primary" aria-hidden="true" />
            ) : (
              <FaRegEyeSlash size={18} aria-hidden="true" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default FormField;