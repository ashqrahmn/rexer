import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaMagnifyingGlass } from "react-icons/fa6";
import { IoMdClose } from "react-icons/io";
import { toast } from "sonner";
import { getInitials } from "../../utils/helper";
import axiosInstance, { clearCsrfToken } from "../../services/axiosInstance";
import Button from "../ui/Button";
import LogoImg from "../../assets/rexer.png";

const Navbar = ({
  userInfo,
  searchQuery = "",
  onSearchQueryChange,
  onSearchNote,
  handleClearSearch,
  isLandingPage = false,
  onLogoutSuccess,
  onOpenAuthModal,
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  const navigate = useNavigate();

  const onLogout = async () => {
    try {
      await axiosInstance.post("/logout");
    } catch {
      toast.error("Logout request failed, clearing local session.");
    } finally {
      clearCsrfToken();
      setIsDropdownOpen(false);
      onLogoutSuccess?.();
      navigate("/", { replace: true });
    }
  };

  const handleSearchChange = (value) => {
    onSearchQueryChange?.(value);
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    searchTimeoutRef.current = setTimeout(() => {
      const trimmed = value.trim();
      if (trimmed) {
        onSearchNote?.(trimmed);
      } else {
        handleClearSearch?.();
      }
    }, 150);
  };

  const onClearSearch = () => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    onSearchQueryChange?.("");
    handleClearSearch?.();
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  const handleLoginClick = () => {
    if (onOpenAuthModal) {
      onOpenAuthModal("login");
    } else {
      navigate("/login");
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-colors ${
        isLandingPage
          ? "bg-surface-canvas/95 backdrop-blur-sm"
          : "bg-surface-elevated shadow-nav border-b border-border-subtle"
      }`}
    >
      <nav
        aria-label="Primary navigation"
        className="app-container flex flex-wrap items-center justify-between gap-x-4 gap-y-3 py-3"
      >
        <Link
          to="/"
          aria-label="REXER Home"
          className="order-1 inline-flex items-center min-h-11 shrink-0 rounded-sm"
        >
          <img
            src={LogoImg}
            alt="REXER Logo"
            width={80}
            height={28}
            className="w-20 h-auto object-contain"
          />
        </Link>

        {!isLandingPage && userInfo && (
          <div className="order-3 w-full md:order-2 md:flex-1 md:max-w-md md:mx-auto min-w-0">
            <div className="flex items-center bg-surface-canvas border border-border-subtle focus-within:border-brand-primary rounded-md px-3 min-h-11 transition-colors">
              <label htmlFor="search-notes" className="sr-only">
                Search notes
              </label>
              <input
                id="search-notes"
                name="searchNotes"
                type="text"
                placeholder="Search notes or tags..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    if (searchTimeoutRef.current) {
                      clearTimeout(searchTimeoutRef.current);
                    }
                    const trimmed = searchQuery.trim();
                    trimmed ? onSearchNote?.(trimmed) : handleClearSearch?.();
                  }
                }}
                className="w-full min-w-0 bg-transparent py-2 text-sm text-content-primary placeholder:text-content-subtle outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={onClearSearch}
                  aria-label="Clear search"
                  className="inline-flex items-center justify-center min-w-9 min-h-9 text-content-subtle hover:text-content-primary transition-colors"
                >
                  <IoMdClose className="text-lg" aria-hidden="true" />
                </button>
              )}
              <FaMagnifyingGlass
                className="text-content-icon shrink-0 ml-1"
                aria-hidden="true"
              />
            </div>
          </div>
        )}

        <div className="order-2 md:order-3 shrink-0">
          {!userInfo ? (
            <Button variant="outline" size="sm" pill onClick={handleLoginClick}>
              Login
            </Button>
          ) : (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={isDropdownOpen}
                aria-controls="user-account-menu"
                aria-label={`Account menu for ${userInfo.fullName}`}
                className="w-11 h-11 flex items-center justify-center rounded-pill bg-surface-inverse text-content-inverse text-xs font-medium transition-opacity hover:opacity-90"
              >
                {getInitials(userInfo.fullName)}
              </button>

              {isDropdownOpen && (
                <div
                  id="user-account-menu"
                  role="menu"
                  className="absolute top-full right-0 mt-2 w-max min-w-48 max-w-[calc(100vw-2rem)] sm:max-w-xs bg-surface-elevated border border-border-subtle rounded-md shadow-popover p-1.5 z-50"
                >
                  <div className="px-3 py-2 border-b border-border-subtle">
                    <p className="text-sm font-medium text-content-primary truncate">
                      {userInfo.fullName}
                    </p>
                    {userInfo.email && (
                      <p className="text-xs text-content-subtle break-all">
                        {userInfo.email}
                      </p>
                    )}
                  </div>

                  {isLandingPage && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsDropdownOpen(false);
                        navigate("/notes");
                      }}
                      className="w-full text-left min-h-11 px-3 py-2 text-sm text-content-secondary hover:bg-surface-hover hover:text-content-primary rounded-sm transition-colors mt-1"
                    >
                      My Notes
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={onLogout}
                    className="w-full text-left min-h-11 px-3 py-2 text-sm text-status-danger hover:bg-surface-hover rounded-sm transition-colors mt-0.5"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;