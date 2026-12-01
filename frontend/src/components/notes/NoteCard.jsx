import React from "react";
import { MdOutlinePushPin, MdDelete } from "react-icons/md";
import { motion, useReducedMotion } from "motion/react";
import { formatNoteDate } from "../../utils/helper";
import { getNoteSurfaceToken } from "../../constants/noteColors";

const NoteCard = ({
  title,
  date,
  content,
  tags = [],
  bgColor,
  isPinned,
  onEdit,
  onDelete,
  onPinNote,
  onTagClick,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const surfaceColor = getNoteSurfaceToken(bgColor);
  const safeTags = Array.isArray(tags) ? tags : [];

  const handleCardKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onEdit();
    }
  };

  return (
    <div className="note-card-wrapper">
      <motion.article
        role="button"
        tabIndex={0}
        aria-label={`Edit note: ${title || "Untitled"}`}
        whileHover={prefersReducedMotion ? undefined : { y: -2 }}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
        transition={{ duration: 0.15 }}
        className="note-card transition-shadow"
        style={{ backgroundColor: surfaceColor }}
        onClick={onEdit}
        onKeyDown={handleCardKeyDown}
      >
        {/* Row 1: Header (aligned via CSS Subgrid) */}
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-content-primary truncate">
              {title}
            </h3>
            <time className="block text-xs text-content-subtle mt-0.5">
              {formatNoteDate(date)}
            </time>
          </div>

          <button
            type="button"
            aria-label={isPinned ? "Unpin note" : "Pin note"}
            aria-pressed={isPinned}
            onClick={(e) => {
              e.stopPropagation();
              onPinNote();
            }}
            className={`icon-btn -mt-2 -mr-2 shrink-0 ${
              isPinned ? "text-brand-primary" : "text-content-icon"
            }`}
          >
            <MdOutlinePushPin className="text-lg" aria-hidden="true" />
          </button>
        </div>

        {/* Row 2: Body (aligned via CSS Subgrid) */}
        <p className="text-xs sm:text-sm text-content-secondary line-clamp-3 break-words min-w-0">
          {content}
        </p>

        {/* Row 3: Footer (aligned via CSS Subgrid) */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-subtle/70 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
            {safeTags.slice(0, 2).map((item, idx) => (
              <button
                key={`${item}-${idx}`}
                type="button"
                aria-label={`Filter by tag ${item}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onTagClick?.(item);
                }}
                className="text-xs text-content-muted hover:text-brand-primary truncate max-w-[8rem] py-1 rounded-sm transition-colors"
              >
                #{item}
              </button>
            ))}
            {safeTags.length > 2 && (
              <span className="text-xs text-content-subtle shrink-0">
                +{safeTags.length - 2}
              </span>
            )}
          </div>

          <button
            type="button"
            aria-label={`Delete note: ${title || "Untitled"}`}
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="icon-btn -mb-2 -mr-2 shrink-0 hover:text-status-danger"
          >
            <MdDelete className="text-lg" aria-hidden="true" />
          </button>
        </div>
      </motion.article>
    </div>
  );
};

export default NoteCard;