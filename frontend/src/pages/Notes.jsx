import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import axios from "axios";
import { MdAdd } from "react-icons/md";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import axiosInstance, { setCsrfToken } from "../services/axiosInstance";
import Navbar from "../components/layout/Navbar";
import NoteCard from "../components/notes/NoteCard";
import AddEditNotes from "../components/notes/AddEditNotes";
import AppModal from "../components/ui/AppModal";
import EmptyCard from "../components/ui/EmptyCard";
import AddNotesImg from "../assets/add-note.svg";
import NoDataImg from "../assets/no-data.svg";

const NOTES_PER_PAGE = 20;

const sortNotesByPinned = (notes) =>
  [...notes].sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)));

const NoteSkeletonGrid = ({ count = 8, className = "notes-grid" }) => (
  <div aria-busy="true" aria-label="Loading notes" className={className}>
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="rounded-md border border-border-subtle bg-surface-elevated p-4 shadow-card animate-pulse flex flex-col gap-3"
      >
        <div className="space-y-2">
          <div className="h-4 w-3/5 rounded-sm bg-surface-hover" />
          <div className="h-3 w-1/3 rounded-sm bg-surface-muted" />
        </div>
        <div className="space-y-1.5 py-1">
          <div className="h-3 w-full rounded-sm bg-surface-muted" />
          <div className="h-3 w-4/5 rounded-sm bg-surface-muted" />
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-border-subtle/70">
          <div className="h-3 w-16 rounded-sm bg-surface-muted" />
          <div className="h-6 w-6 rounded-pill bg-surface-muted" />
        </div>
      </div>
    ))}
  </div>
);

const Notes = () => {
  const [openAddEditModal, setOpenAddEditModal] = useState({
    isShown: false,
    type: "add",
    data: null,
  });

  const [allNotes, setAllNotes] = useState([]);
  const [userInfo, setUserInfo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isSearch, setIsSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const addEditRef = useRef(null);
  const searchAbortRef = useRef(null);
  const loadMoreRef = useRef(null);
  const fetchingMoreRef = useRef(false);
  const navigate = useNavigate();

  const closeModal = () => {
    setOpenAddEditModal({ isShown: false, type: "add", data: null });
  };

  const handleEdit = (noteDetails) => {
    setOpenAddEditModal({
      isShown: true,
      type: "edit",
      data: noteDetails,
    });
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const u = await axiosInstance.get("/get-user");
        if (active && u.data?.user) {
          setCsrfToken(u.data.csrfToken);
          setUserInfo(u.data.user);
        }
      } catch (e) {
        if (e.response?.status === 401) {
          navigate("/login", { replace: true });
        }
        if (active) setIsLoading(false);
        return;
      }

      try {
        const n = await axiosInstance.get("/get-all-notes", {
          params: { page: 1, limit: NOTES_PER_PAGE },
        });
        if (active && n.data?.notes) {
          setAllNotes(n.data.notes);
          setPage(1);
          setHasMore(Boolean(n.data.hasMore));
        }
      } catch (err) {
        if (err.response?.data?.message) {
          toast.error(err.response.data.message);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    const verifySessionOnFocus = async () => {
      try {
        const res = await axiosInstance.get("/session");
        if (active && !res.data?.authenticated) {
          navigate("/login", { replace: true });
        }
      } catch {
        // Handled by axios interceptor on 401
      }
    };

    window.addEventListener("focus", verifySessionOnFocus);

    return () => {
      active = false;
      searchAbortRef.current?.abort();
      window.removeEventListener("focus", verifySessionOnFocus);
    };
  }, [navigate]);

  const loadMoreNotes = useCallback(async () => {
    if (fetchingMoreRef.current || isLoading || isSearch || !hasMore) return;

    fetchingMoreRef.current = true;
    setIsFetchingMore(true);
    const nextPage = page + 1;

    try {
      const res = await axiosInstance.get("/get-all-notes", {
        params: { page: nextPage, limit: NOTES_PER_PAGE },
      });

      if (res.data?.notes) {
        setAllNotes((prev) => {
          const existingIds = new Set(prev.map((note) => note._id));
          const uniqueIncoming = res.data.notes.filter(
            (note) => !existingIds.has(note._id)
          );
          return [...prev, ...uniqueIncoming];
        });
        setPage(nextPage);
        setHasMore(Boolean(res.data.hasMore));
      }
    } catch (err) {
      if (err.response?.data?.message) {
        toast.error(err.response.data.message);
      }
    } finally {
      fetchingMoreRef.current = false;
      setIsFetchingMore(false);
    }
  }, [hasMore, isLoading, isSearch, page]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || isLoading || isSearch || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMoreNotes();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isLoading, isSearch, loadMoreNotes]);

  const onSearchNote = async (query) => {
    const trimmed = query.trim();
    if (!trimmed) {
      handleClearSearch();
      return;
    }

    searchAbortRef.current?.abort();
    const controller = new AbortController();
    searchAbortRef.current = controller;

    try {
      const response = await axiosInstance.get("/search-notes", {
        params: { query: trimmed },
        signal: controller.signal,
      });

      if (response.data?.notes) {
        setIsSearch(true);
        setHasMore(false);
        setAllNotes(response.data.notes);
      }
    } catch (err) {
      if (axios.isCancel(err) || err.code === "ERR_CANCELED") return;
      if (err.response?.data?.message) {
        toast.error(err.response.data.message);
      }
    }
  };

  const getAllNotes = async () => {
    if (isSearch && searchQuery.trim()) {
      await onSearchNote(searchQuery);
      return;
    }

    const res = await axiosInstance.get("/get-all-notes", {
      params: { page: 1, limit: NOTES_PER_PAGE },
    });
    if (res.data?.notes) {
      setAllNotes(res.data.notes);
      setPage(1);
      setHasMore(Boolean(res.data.hasMore));
    }
  };

  const deleteNote = async (data) => {
    try {
      const response = await axiosInstance.delete(`/delete-note/${data._id}`);
      if (response.data && !response.data.error) {
        toast.success(response.data.message);
        setAllNotes((prev) => prev.filter((note) => note._id !== data._id));
      }
    } catch (err) {
      if (err.response?.data?.message) {
        toast.error(err.response.data.message);
      }
    }
  };

  const updateIsPinned = async (noteData) => {
    const nextPinned = !noteData.isPinned;
    try {
      const response = await axiosInstance.put(
        `/update-note-pinned/${noteData._id}`,
        { isPinned: nextPinned }
      );

      if (response.data?.note) {
        toast.success(response.data.message);
        setAllNotes((prev) =>
          sortNotesByPinned(
            prev.map((note) =>
              note._id === noteData._id
                ? { ...note, ...response.data.note, isPinned: nextPinned }
                : note
            )
          )
        );
      }
    } catch (err) {
      if (err.response?.data?.message) {
        toast.error(err.response.data.message);
      }
    }
  };

  const handleClearSearch = async () => {
    searchAbortRef.current?.abort();
    setIsSearch(false);
    const res = await axiosInstance.get("/get-all-notes", {
      params: { page: 1, limit: NOTES_PER_PAGE },
    });
    if (res.data?.notes) {
      setAllNotes(res.data.notes);
      setPage(1);
      setHasMore(Boolean(res.data.hasMore));
    }
  };

  const handleTagClick = (tag) => {
    setSearchQuery(tag);
    onSearchNote(tag);
  };

  const availableTags = useMemo(() => {
    const uniqueTags = new Set();
    allNotes.forEach((note) => {
      (note.tags || []).forEach((tag) => {
        const normalized = tag.trim().toLowerCase();
        if (normalized) uniqueTags.add(normalized);
      });
    });
    return Array.from(uniqueTags).sort();
  }, [allNotes]);

  return (
    <div className="min-h-[100dvh] bg-surface-canvas flex flex-col">
      <Navbar
        userInfo={userInfo}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSearchNote={onSearchNote}
        handleClearSearch={handleClearSearch}
      />

      <main className="app-container app-section flex-1 pb-24">
        {isLoading ? (
          <NoteSkeletonGrid />
        ) : allNotes.length > 0 ? (
          <>
            <section aria-label="Your notes" className="notes-grid">
              {allNotes.map((note) => (
                <NoteCard
                  key={note._id}
                  title={note.title}
                  date={note.createdOn}
                  content={note.content}
                  tags={note.tags}
                  isPinned={note.isPinned}
                  bgColor={note.bgColor}
                  onEdit={() => handleEdit(note)}
                  onDelete={() => deleteNote(note)}
                  onPinNote={() => updateIsPinned(note)}
                  onTagClick={handleTagClick}
                />
              ))}
            </section>

            {isFetchingMore && (
              <NoteSkeletonGrid count={4} className="notes-grid mt-4" />
            )}

            {hasMore && !isSearch && (
              <div ref={loadMoreRef} aria-hidden="true" className="h-4 w-full" />
            )}
          </>
        ) : (
          <EmptyCard
            imgSrc={isSearch ? NoDataImg : AddNotesImg}
            message={
              isSearch
                ? "Oops! No notes found matching your search."
                : "Start creating your first note! Click the '+' button to jot down thoughts, ideas, and reminders."
            }
          />
        )}
      </main>

      <button
        type="button"
        aria-label="Add new note"
        onClick={() =>
          setOpenAddEditModal({ isShown: true, type: "add", data: null })
        }
        className="w-14 h-14 flex items-center justify-center rounded-pill fixed right-[max(1.5rem,env(safe-area-inset-right))] bottom-[max(1.5rem,env(safe-area-inset-bottom))] bg-brand-primary hover:bg-brand-primary-hover text-surface-elevated shadow-modal transition-colors z-30"
      >
        <MdAdd className="text-[30px]" aria-hidden="true" />
      </button>

      <AppModal
        isOpen={openAddEditModal.isShown}
        onRequestClose={() => {
          if (addEditRef.current) {
            addEditRef.current.requestClose();
          } else {
            closeModal();
          }
        }}
        contentLabel={openAddEditModal.type === "edit" ? "Edit Note" : "Add Note"}
        size="md"
        showCloseButton={false}
      >
        <AddEditNotes
          ref={addEditRef}
          type={openAddEditModal.type}
          noteData={openAddEditModal.data || {}}
          availableTags={availableTags}
          getAllNotes={getAllNotes}
          onClose={closeModal}
        />
      </AppModal>
    </div>
  );
};

export default Notes;