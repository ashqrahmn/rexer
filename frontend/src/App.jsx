import React, { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";

const LandingPage = lazy(() => import("./pages/LandingPage"));
const Notes = lazy(() => import("./pages/Notes"));

const App = () => {
  return (
    <Router>
      <Toaster position="bottom-left" richColors duration={3000} />
      <Suspense fallback={<div className="min-h-[100svh] bg-surface-canvas" />}>
        <Routes>
          <Route path="/" element={<LandingPage key="landing" />} />
          <Route
            path="/login"
            element={<LandingPage key="login" initialAuthMode="login" />}
          />
          <Route
            path="/signup"
            element={<LandingPage key="signup" initialAuthMode="signup" />}
          />
          <Route
            path="/reset-password"
            element={<LandingPage key="reset" initialAuthMode="reset" />}
          />
          <Route path="/notes" element={<Notes />} />
          <Route path="/home" element={<Navigate to="/notes" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
};

export default App;