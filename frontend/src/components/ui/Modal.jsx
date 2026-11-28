import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-lg',
  className = '',
}) {
  const modalRef = useRef(null);
  // Parents pass a new onClose function on every render; keep the latest in a
  // ref so the effect below only re-runs when the dialog opens or closes.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    // Closed dialogs do nothing (previously their cleanup could unlock page
    // scrolling while another dialog was open).
    if (!isOpen) return undefined;

    const previouslyFocused = document.activeElement;
    const getFocusable = () =>
      Array.from(
        modalRef.current?.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) || []
      );

    // Move focus into the dialog: the first form field if there is one, else the first button
    const fields = getFocusable().filter((el) => el.matches('input, select, textarea'));
    (fields[0] || getFocusable()[0])?.focus();

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onCloseRef.current?.();
        return;
      }
      // Keep Tab / Shift+Tab cycling inside the dialog
      if (e.key === 'Tab') {
        const focusable = getFocusable();
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      // Return focus to whatever opened the dialog
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/60 backdrop-blur-xs transition-opacity animate-fade-up"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog container: bottom-sheet on mobile, centered modal on desktop */}
      <div
        ref={modalRef}
        className={`relative z-10 w-full ${maxWidth} bg-surface rounded-t-2xl sm:rounded-2xl border border-line shadow-2xl p-6 sm:p-7 max-h-[90vh] overflow-y-auto modal-panel ${className}`}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            {title && (
              <h3 id="modal-title" className="text-lg sm:text-xl font-display font-bold text-text">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-xs sm:text-sm text-text-2 mt-1">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 text-text-3 hover:text-text rounded-lg hover:bg-canvas transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
}

export default Modal;
