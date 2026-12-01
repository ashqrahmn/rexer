import React from "react";
import Modal from "react-modal";
import { MdClose } from "react-icons/md";

const SIZE_CLASSES = {
  sm: "max-w-md",
  auth: "max-w-lg",
  md: "max-w-xl",
  lg: "max-w-2xl",
};

const AppModal = ({
  isOpen,
  onRequestClose,
  contentLabel,
  size = "md",
  showCloseButton = true,
  className = "",
  children,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onRequestClose={onRequestClose}
      contentLabel={contentLabel}
      overlayClassName="app-modal-overlay"
      className={`app-modal-content !max-h-[94dvh] ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      shouldCloseOnOverlayClick={false}
      shouldCloseOnEsc={true}
    >
      {showCloseButton && (
        <button
          type="button"
          onClick={onRequestClose}
          aria-label="Close modal"
          className="icon-btn absolute top-3 right-3 z-10"
        >
          <MdClose className="text-xl" aria-hidden="true" />
        </button>
      )}
      {children}
    </Modal>
  );
};

export default AppModal;