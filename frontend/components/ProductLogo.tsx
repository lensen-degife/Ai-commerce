import React from "react";

interface Props {
  product: string;
  size?: number;
  className?: string;
}

export function ProductLogo({ product, size = 56, className = "" }: Props) {
  switch (product) {
    case "ChatGPT":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-label="ChatGPT logo"
          className={className}
        >
          <path
            d="M22.28 9.82a5.98 5.98 0 0 0-.51-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 10.69 0a6.05 6.05 0 0 0-5.77 4.18 5.99 5.99 0 0 0-4 2.9 6.05 6.05 0 0 0 .74 7.09 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9A5.99 5.99 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.2 5.99 5.99 0 0 0 4-2.9 6.06 6.06 0 0 0-.75-7.08Zm-9.02 12.6a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.8.8 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5Zm-9.66-4.13a4.47 4.47 0 0 1-.54-3.01l.14.08 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.66ZM2.34 7.9a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79A4.5 4.5 0 0 1 2.34 7.9Zm16.6 3.86L13.1 8.36l2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.49 4.49 0 0 1-.68 8.1v-5.67a.79.79 0 0 0-.4-.66Zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86 6.29 11.7a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08L8.7 5.46a.8.8 0 0 0-.39.68v6.72Zm1.1-2.37 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5v-3Z"
            fill="#10A37F"
          />
        </svg>
      );
    case "Claude":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-label="Claude logo"
          className={className}
        >
          <path
            d="M12 2L13.6 8.2L19.1 4.9L15.8 10.4L22 12L15.8 13.6L19.1 19.1L13.6 15.8L12 22L10.4 15.8L4.9 19.1L8.2 13.6L2 12L8.2 10.4L4.9 4.9L10.4 8.2L12 2Z"
            fill="#D97757"
          />
          <circle cx="12" cy="12" r="2.2" fill="#FFFFFF" />
        </svg>
      );
    case "Copilot":
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-label="Copilot logo"
          className={className}
        >
          <path
            d="M12 3.5C7.8 3.5 5 6.1 4.5 9.8C3.1 10.3 2 11.6 2 13.3V15.5C2 16.9 3.1 18 4.5 18H6.2C7.1 19.5 9.3 20.5 12 20.5C14.7 20.5 16.9 19.5 17.8 18H19.5C20.9 18 22 16.9 22 15.5V13.3C22 11.6 20.9 10.3 19.5 9.8C19 6.1 16.2 3.5 12 3.5Z"
            fill="#1E1E1E"
          />
          <rect x="6" y="10.2" width="5" height="4.4" rx="1.6" fill="#FFFFFF" />
          <rect x="13" y="10.2" width="5" height="4.4" rx="1.6" fill="#FFFFFF" />
          <circle cx="8.5" cy="12.4" r="1" fill="#2563EB" />
          <circle cx="15.5" cy="12.4" r="1" fill="#2563EB" />
        </svg>
      );
    case "Gemini":
    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-label="Gemini logo"
          className={className}
        >
          <defs>
            <linearGradient id="gemini-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4E79F8" />
              <stop offset="55%" stopColor="#8B6DF6" />
              <stop offset="100%" stopColor="#D96570" />
            </linearGradient>
          </defs>
          <path
            d="M12 2C12 7.52 16.48 12 22 12C16.48 12 12 16.48 12 22C12 16.48 7.52 12 2 12C7.52 12 12 7.52 12 2Z"
            fill="url(#gemini-grad)"
          />
        </svg>
      );
  }
}
