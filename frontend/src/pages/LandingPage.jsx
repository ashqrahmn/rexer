import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance, { setCsrfToken } from "../services/axiosInstance";
import Navbar from "../components/layout/Navbar";
import AuthModal from "../components/auth/AuthModal";
import Button from "../components/ui/Button";
import NotesImage from "../assets/taking-notes.svg";

const LandingPage = ({ initialAuthMode = null }) => {
  const [userInfo, setUserInfo] = useState(null);
  const [authMode, setAuthMode] = useState(initialAuthMode);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await axiosInstance.get("/session");
        if (active && res.data?.authenticated && res.data?.user) {
          setCsrfToken(res.data.csrfToken);
          setUserInfo(res.data.user);
          if (initialAuthMode) {
            navigate("/home", { replace: true });
          }
        }
      } catch {
        // Unauthenticated visitor
      }
    })();

    return () => {
      active = false;
    };
  }, [initialAuthMode, navigate]);

  const handleCloseAuthModal = () => {
    setAuthMode(null);
    if (initialAuthMode) {
      navigate("/", { replace: true });
    }
  };

  const handlePrimaryAction = () => {
    if (userInfo) {
      navigate("/home");
    } else {
      setAuthMode("signup");
    }
  };

  return (
    <div className="min-h-[100dvh] bg-surface-canvas flex flex-col">
      <Navbar
        userInfo={userInfo}
        onSearchNote={() => {}}
        handleClearSearch={() => {}}
        isLandingPage={true}
        onLogoutSuccess={() => setUserInfo(null)}
        onOpenAuthModal={(mode) => setAuthMode(mode)}
      />

      <main className="app-container flex-1 flex flex-col items-center justify-center py-4 sm:py-6 text-center">
        <div className="w-48 sm:w-64 md:w-72 aspect-[4/3] flex items-center justify-center mb-4">
          <img
            src={NotesImage}
            alt="Person organizing notes"
            width={288}
            height={216}
            className="w-full h-full object-contain"
          />
        </div>

        <div className="w-full max-w-2xl">
          <h2
            className="font-semibold text-content-primary mb-1.5"
            style={{ fontSize: "var(--text-lg)" }}
          >
            Hey there!
          </h2>
          <h1
            className="font-bold text-brand-primary mb-2.5 leading-tight"
            style={{ fontSize: "var(--text-hero)" }}
          >
            Welcome to our notes
          </h1>
          <p
            className="text-content-muted mb-6 max-w-[48ch] mx-auto"
            style={{ fontSize: "var(--text-base)" }}
          >
            Your personal space to write, plan, and organize everything that matters most.
          </p>

          <Button size="lg" pill onClick={handlePrimaryAction}>
            {userInfo ? "Go to Notes" : "Get Started"}
          </Button>
        </div>
      </main>

      <AuthModal
        isOpen={Boolean(authMode)}
        mode={authMode || "login"}
        onClose={handleCloseAuthModal}
        onSwitchMode={(nextMode) => setAuthMode(nextMode)}
        onAuthSuccess={() => navigate("/home", { replace: true })}
      />
    </div>
  );
};

export default LandingPage;