import React, { useState, useImperativeHandle } from "react";
import { MdAdd, MdClose } from "react-icons/md";
import { PiPaintBucketFill } from "react-icons/pi";
import { toast } from "sonner";
import axiosInstance from "../../services/axiosInstance";
import {
  DEFAULT_NOTE_COLOR,
  NOTE_COLOR_OPTIONS,
  getNoteSurfaceToken,
} from "../../constants/noteColors";
import Button from "../ui/Button";

const AddEditNotes = ({
  noteData,
  type,
  availableTags = [],
  getAllNotes,
  onClose,
  ref,
}) => {
  const [title, setTitle] = useState(noteData?.title || "");
  const [content, setContent] = useState(noteData?.content || "");
  const [tags, setTags] = useState(noteData?.tags || []);
  const [inputValue, setInputValue] = useState("");
  const [selectedColor, setSelectedColor] = useState(
    noteData?.bgColor || DEFAULT_NOTE_COLOR
  );
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addNewNote = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const response = await axiosInstance.post("/add-note", {
        title: title.trim(),
        content: content.trim(),
        tags,
        bgColor: selectedColor,
      });

      if (response.data?.note) {
        toast.success(response.data.message);
        await getAllNotes();
        onClose();
      }
    } catch (err) {
      if (err.response?.data?.message) {
        toast.error(err.response.data.message);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const editNote = async () => {
    if (isSubmitting) return false;
    setIsSubmitting(true);
    const noteId = noteData._id;
    try {
      const response = await axiosInstance.put(`/edit-note/${noteId}`, {
        title: title.trim(),
        content: content.trim(),
        tags,
        bgColor: selectedColor,
      });

      if (response.data?.note) {
        toast.success(response.data.message);
        await getAllNotes();
        return true;
      }
      return false;
    } catch (err) {
      if (err.response?.data?.message) {
        toast.error(err.response.data.message);
      }
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Please enter the title.");
      return;
    }
    if (!content.trim()) {
      toast.error("Please enter the content.");
      return;
    }

    if (type === "edit") {
      const saved = await editNote();
      if (saved) onClose();
    } else {
      await addNewNote();
    }
  };

  const handleClose = async () => {
    if (isSubmitting) return;
    if (type === "edit" && hasChanges) {
      if (!title.trim()) {
        toast.error("Please enter the title.");
        return;
      }
      if (!content.trim()) {
        toast.error("Please enter the content.");
        return;
      }
      const saved = await editNote();
      if (!saved) return;
    }
    onClose();
  };

  useImperativeHandle(ref, () => ({
    requestClose: handleClose,
  }));

  const handleEditorKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSave();
    }
  };

  const handleTitleChange = (e) => {
    setTitle(e.target.value);
    setHasChanges(true);
  };

  const handleContentChange = (e) => {
    setContent(e.target.value);
    setHasChanges(true);
  };

  const handleInputChange = (e) => {
    setInputValue(e.target.value);
  };

  const addNewTag = (tagToAdd = inputValue) => {
    const normalized = tagToAdd.trim().toLowerCase().replace(/^#+/, "");
    if (!normalized) return;
    if (tags.some((t) => t.toLowerCase() === normalized)) {
      toast.error("This tag already exists.");
      return;
    }
    if (tags.length >= 20) {
      toast.error("Maximum 20 tags allowed.");
      return;
    }

    setTags([...tags, normalized]);
    setInputValue("");
    setHasChanges(true);
  };

  const handleTagKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addNewTag();
    }
  };

  const handleRemoveTag = (tagToRemove) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
    setHasChanges(true);
  };

  const normalizedInput = inputValue.trim().toLowerCase().replace(/^#+/, "");
  const suggestedTags = availableTags
    .filter(
      (tag) =>
        !tags.some((existing) => existing.toLowerCase() === tag.toLowerCase()) &&
        (!normalizedInput || tag.toLowerCase().includes(normalizedInput))
    )
    .slice(0, 12);

  return (
    <div className="relative flex flex-col gap-4">
      <button
        type="button"
        onClick={handleClose}
        aria-label="Close note editor"
        className="icon-btn absolute -top-2 -right-2"
      >
        <MdClose className="text-xl" aria-hidden="true" />
      </button>

      <div className="flex flex-col gap-1.5 pr-10">
        <label
          htmlFor="note-title"
          className="text-xs font-medium tracking-wide uppercase text-content-muted"
        >
          Title
        </label>
        <input
          id="note-title"
          name="title"
          type="text"
          className="w-full text-xl sm:text-2xl font-medium text-content-primary bg-transparent border-b border-border-subtle focus:border-brand-primary pb-2 outline-none transition-colors placeholder:text-content-subtle"
          placeholder="Note title"
          value={title}
          onChange={handleTitleChange}
          onKeyDown={handleEditorKeyDown}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="note-content"
          className="text-xs font-medium tracking-wide uppercase text-content-muted"
        >
          Content
        </label>
        <textarea
          id="note-content"
          name="content"
          className="w-full text-sm text-content-primary bg-surface-muted border border-border-subtle focus:border-brand-primary p-3 rounded-md outline-none resize-y min-h-[10rem] transition-colors placeholder:text-content-subtle"
          placeholder="Write your note... (Ctrl + Enter to save)"
          rows={8}
          value={content}
          onChange={handleContentChange}
          onKeyDown={handleEditorKeyDown}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="note-tag-input"
          className="text-xs font-medium tracking-wide uppercase text-content-muted"
        >
          Tags
        </label>

        {tags.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap max-h-28 overflow-y-auto pr-1">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-content-secondary bg-surface-muted border border-border-subtle pl-3 pr-1.5 py-1 rounded-pill"
              >
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  aria-label={`Remove tag ${tag}`}
                  className="inline-flex items-center justify-center w-6 h-6 rounded-pill text-content-subtle hover:text-status-danger hover:bg-surface-hover transition-colors"
                >
                  <MdClose className="text-sm" aria-hidden="true" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 mt-1">
          <input
            id="note-tag-input"
            name="tagInput"
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleTagKeyDown}
            maxLength={30}
            placeholder="Add a tag"
            className="flex-1 min-w-[10rem] max-w-xs min-h-11 text-sm bg-surface-elevated text-content-primary border border-border-default focus:border-brand-primary px-3 rounded-md outline-none transition-colors placeholder:text-content-subtle"
          />

          <button
            type="button"
            onClick={() => addNewTag()}
            aria-label="Add tag"
            className="icon-btn border border-border-default hover:border-brand-primary"
          >
            <MdAdd className="text-xl" aria-hidden="true" />
          </button>

          <div className="relative">
            {showColorPicker && (
              <div
                role="radiogroup"
                aria-label="Note background color"
                className="absolute bottom-full mb-2 right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 flex items-center gap-2 bg-surface-elevated border border-border-subtle p-2 rounded-md shadow-popover z-20"
              >
                {NOTE_COLOR_OPTIONS.map((option) => {
                  const isSelected =
                    selectedColor.toUpperCase() === option.value.toUpperCase();
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`Set note color to ${option.label}`}
                      onClick={() => {
                        setSelectedColor(option.value);
                        setShowColorPicker(false);
                        setHasChanges(true);
                      }}
                      className={`w-8 h-8 rounded-pill border-2 transition-transform hover:scale-110 ${
                        isSelected
                          ? "border-brand-primary scale-105"
                          : "border-border-default"
                      }`}
                      style={{ backgroundColor: option.token }}
                    />
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowColorPicker((prev) => !prev)}
              aria-label="Choose note background color"
              aria-expanded={showColorPicker}
              className="icon-btn border border-border-default"
              style={{ backgroundColor: getNoteSurfaceToken(selectedColor) }}
            >
              <PiPaintBucketFill size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {suggestedTags.length > 0 && (
          <div className="flex flex-col gap-1.5 mt-1">
            <span className="text-[11px] font-medium text-content-muted">
              Suggested tags
            </span>
            <div className="flex items-center gap-1.5 flex-wrap max-h-20 overflow-y-auto pr-1">
              {suggestedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => addNewTag(tag)}
                  className="inline-flex items-center gap-1 text-xs text-content-secondary bg-surface-elevated hover:bg-surface-hover border border-dashed border-border-default hover:border-brand-primary hover:text-brand-primary px-2.5 py-1 rounded-pill transition-colors"
                >
                  <MdAdd className="text-xs" aria-hidden="true" />
                  <span>#{tag}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {type !== "edit" && (
        <Button
          type="button"
          fullWidth
          disabled={isSubmitting}
          onClick={handleSave}
          className="mt-1"
        >
          {isSubmitting ? "Adding..." : "Add Note"}
        </Button>
      )}
    </div>
  );
};

export default AddEditNotes;