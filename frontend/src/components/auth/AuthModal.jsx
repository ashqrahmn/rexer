import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiChevronDown } from "react-icons/fi";
import { toast } from "sonner";
import { validateEmail } from "../../utils/helper";
import { SECURITY_QUESTIONS } from "../../constants/securityQuestions";
import axiosInstance, { setCsrfToken } from "../../services/axiosInstance";
import AppModal from "../ui/AppModal";
import Button from "../ui/Button";
import FormField from "../ui/FormField";

const MODAL_TITLES = {
  login: "Login",
  signup: "Create Account",
  reset: "Reset Password",
};

const SecurityQuestionField = ({ id, value, onChange }) => (
  <div className="flex flex-col gap-1 min-w-0">
    <label
      htmlFor={id}
      className="text-xs font-medium tracking-wide uppercase text-content-muted"
    >
      Security Question
    </label>
    <div className="relative flex items-center w-full min-h-11 bg-surface-elevated border border-border-default focus-within:border-brand-primary rounded-md transition-colors">
      <select
        id={id}
        name="securityQuestion"
        value={value}
        onChange={onChange}
        className={`w-full min-w-0 appearance-none bg-transparent pl-4 pr-10 py-2 text-sm outline-none cursor-pointer ${
          value ? "text-content-primary" : "text-content-subtle"
        }`}
      >
        <option value="" disabled>
          Select a security question
        </option>
        {SECURITY_QUESTIONS.map((question) => (
          <option
            key={question}
            value={question}
            className="text-content-primary bg-surface-elevated"
          >
            {question}
          </option>
        ))}
      </select>
      <FiChevronDown
        size={18}
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 text-content-icon"
      />
    </div>
  </div>
);

const AuthForm = ({ mode, onSwitchMode, onAuthSuccess }) => {
  const isLogin = mode === "login";
  const isSignup = mode === "signup";
  const isReset = mode === "reset";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [securityQuestion, setSecurityQuestion] = useState("");
  const [securityAnswer, setSecurityAnswer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (isSignup && !name.trim()) {
      toast.error("Please enter your name.");
      return;
    }

    if (!validateEmail(email.trim())) {
      toast.error("Please enter a valid email address.");
      return;
    }

    if ((isSignup || isReset) && !securityQuestion) {
      toast.error("Please select a security question.");
      return;
    }

    if ((isSignup || isReset) && !securityAnswer.trim()) {
      toast.error("Please enter your security answer.");
      return;
    }

    if (isLogin) {
      if (!password) {
        toast.error("Please enter the password.");
        return;
      }
    } else if (isSignup) {
      if (!password || password.length < 8) {
        toast.error("Password must be at least 8 characters.");
        return;
      }
    } else if (isReset) {
      if (!password || password.length < 8) {
        toast.error("New password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        toast.error("Passwords do not match.");
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (isLogin) {
        const response = await axiosInstance.post("/login", {
          email: email.trim(),
          password,
        });

        if (response.data && !response.data.error) {
          setCsrfToken(response.data.csrfToken);
          toast.success(response.data.message);
          if (onAuthSuccess) {
            onAuthSuccess();
          } else {
            navigate("/home", { replace: true });
          }
          return;
        }
      } else if (isSignup) {
        const response = await axiosInstance.post("/create-account", {
          fullName: name.trim(),
          email: email.trim(),
          password,
          securityQuestion,
          securityAnswer: securityAnswer.trim(),
        });

        if (response.data?.error) {
          toast.error(response.data.message);
          return;
        }

        if (response.data && !response.data.error) {
          toast.success(response.data.message);
          onSwitchMode?.("login");
        }
      } else if (isReset) {
        const response = await axiosInstance.post("/reset-password", {
          email: email.trim(),
          securityQuestion,
          securityAnswer: securityAnswer.trim(),
          newPassword: password,
          confirmPassword,
        });

        if (response.data?.error) {
          toast.error(response.data.message);
          return;
        }

        if (response.data && !response.data.error) {
          toast.success(response.data.message);
          onSwitchMode?.("login");
        }
      }
    } catch (err) {
      const apiMessage =
        err.response?.data?.message || "An unexpected error occurred. Please try again.";
      toast.error(apiMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2.5" noValidate>
      <div className="pr-8">
        <h2
          className="font-semibold text-content-primary"
          style={{ fontSize: "var(--text-xl)" }}
        >
          {isLogin
            ? "Welcome back"
            : isSignup
            ? "Create your account"
            : "Reset your password"}
        </h2>
        <p className="text-sm text-content-muted mt-0.5">
          {isLogin
            ? "Sign in to access your synced notes."
            : isSignup
            ? "Organize your thoughts across all your devices."
            : "Verify your details to set a new password."}
        </p>
      </div>

      {isSignup ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <FormField
            id="auth-name"
            name="fullName"
            label="Name"
            type="text"
            placeholder="Your full name"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <FormField
            id="auth-email"
            name="email"
            label="Email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      ) : (
        <FormField
          id="auth-email"
          name="email"
          label="Email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      )}

      {(isSignup || isReset) && (
        <>
          <SecurityQuestionField
            id="auth-security-question"
            value={securityQuestion}
            onChange={(e) => setSecurityQuestion(e.target.value)}
          />

          <FormField
            id="auth-security-answer"
            name="securityAnswer"
            label="Security Answer"
            type="text"
            placeholder="Enter your answer"
            autoComplete="off"
            maxLength={200}
            value={securityAnswer}
            onChange={(e) => setSecurityAnswer(e.target.value)}
          />
        </>
      )}

      <FormField
        id="auth-password"
        name="password"
        label={isReset ? "New Password" : "Password"}
        type="password"
        placeholder={isLogin ? "Enter your password" : "Minimum 8 characters"}
        autoComplete={isLogin ? "current-password" : "new-password"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {isLogin && (
        <div className="flex justify-end -mt-1">
          <button
            type="button"
            onClick={() => onSwitchMode?.("reset")}
            className="text-xs font-medium text-brand-primary hover:text-brand-primary-hover underline underline-offset-2 py-1 px-1"
          >
            Forgot password?
          </button>
        </div>
      )}

      {isReset && (
        <FormField
          id="auth-confirm-password"
          name="confirmPassword"
          label="Confirm Password"
          type="password"
          placeholder="Re-enter new password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
      )}

      <Button type="submit" fullWidth disabled={isSubmitting} className="mt-1">
        {isSubmitting
          ? isLogin
            ? "Logging in..."
            : isSignup
            ? "Creating Account..."
            : "Resetting Password..."
          : isLogin
          ? "Login"
          : isSignup
          ? "Create Account"
          : "Reset Password"}
      </Button>

      <p className="text-sm text-content-muted text-center">
        {isLogin
          ? "Not registered yet? "
          : isSignup
          ? "Already have an account? "
          : "Remembered your password? "}
        <button
          type="button"
          onClick={() => onSwitchMode?.(isLogin ? "signup" : "login")}
          className="font-medium text-brand-primary hover:text-brand-primary-hover underline underline-offset-2 py-1 px-1"
        >
          {isLogin ? "Create an Account" : "Login"}
        </button>
      </p>
    </form>
  );
};

const AuthModal = ({ isOpen, mode = "login", onClose, onSwitchMode, onAuthSuccess }) => {
  return (
    <AppModal
      isOpen={isOpen}
      onRequestClose={onClose}
      contentLabel={MODAL_TITLES[mode] || "Authentication"}
      size="auth"
      className="!p-5 sm:!p-6"
    >
      <AuthForm
        key={`${mode}-${isOpen}`}
        mode={mode}
        onSwitchMode={onSwitchMode}
        onAuthSuccess={onAuthSuccess}
      />
    </AppModal>
  );
};

export default AuthModal;