import React, { useEffect, useId, useRef } from "react";

export type ButtonVariant = "default" | "primary" | "danger" | "ghost";
export type ButtonSize = "sm" | "md";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = "default",
  size = "md",
  loading = false,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}) => {
  const variantClass =
    variant === "primary"
      ? "rs-btn-primary"
      : variant === "danger"
        ? "rs-btn-danger"
        : variant === "ghost"
          ? "rs-btn-ghost"
          : "";
  const sizeClass = size === "sm" ? "rs-btn-sm" : "";

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`rs-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...rest}
    >
      {loading ? "Working..." : children}
    </button>
  );
};

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: "div" | "section" | "article";
  elevated?: boolean;
}

export const Card: React.FC<CardProps> = ({
  as: Tag = "div",
  elevated = false,
  className = "",
  children,
  ...rest
}) => (
  <Tag
    className={`rs-card ${elevated ? "rs-card-elevated" : ""} ${className}`.trim()}
    {...rest}
  >
    {children}
  </Tag>
);

export type BadgeVariant = "neutral" | "info" | "success" | "warning" | "danger";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = "neutral",
  className = "",
  children,
  ...rest
}) => (
  <span className={`rs-badge rs-badge-${variant} ${className}`.trim()} {...rest}>
    {children}
  </span>
);

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  hint,
  error,
  id,
  className = "",
  ...rest
}) => {
  const fallbackId = useId();
  const fieldId = id ?? fallbackId;
  const errorId = `${fieldId}-error`;
  const hintId = `${fieldId}-hint`;

  return (
    <div className="rs-input-group">
      <label htmlFor={fieldId} className="rs-input-label">
        {label}
      </label>
      <input
        id={fieldId}
        className={`rs-control ${error ? "rs-control-error" : ""} ${className}`.trim()}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        {...rest}
      />
      {hint && !error ? (
        <p id={hintId} className="rs-input-hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="rs-input-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  id,
  className = "",
  ...rest
}) => {
  const fallbackId = useId();
  const fieldId = id ?? fallbackId;
  const errorId = `${fieldId}-error`;

  return (
    <div className="rs-input-group">
      <label htmlFor={fieldId} className="rs-input-label">
        {label}
      </label>
      <textarea
        id={fieldId}
        className={`rs-control ${error ? "rs-control-error" : ""} ${className}`.trim()}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...rest}
      />
      {error ? (
        <p id={errorId} className="rs-input-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  id,
  className = "",
  children,
  ...rest
}) => {
  const fallbackId = useId();
  const fieldId = id ?? fallbackId;

  return (
    <div className="rs-input-group">
      <label htmlFor={fieldId} className="rs-input-label">
        {label}
      </label>
      <select
        id={fieldId}
        className={`rs-control ${error ? "rs-control-error" : ""} ${className}`.trim()}
        aria-invalid={error ? true : undefined}
        {...rest}
      >
        {children}
      </select>
      {error ? (
        <p className="rs-input-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  title,
  onClose,
  children,
  footer,
}) => {
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus?.();
    };
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div
      className="rs-modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="rs-modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="rs-modal-header">
          <h2 id={titleId} className="rs-modal-title">
            {title}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="rs-icon-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>
        <div className="rs-modal-body">{children}</div>
        {footer ? <div className="rs-modal-footer">{footer}</div> : null}
      </div>
    </div>
  );
};
