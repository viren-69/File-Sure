/**
 * Reusable responsive width wrapper for consistent horizontal alignment across pages.
 */
export function Container({ children, className = '' }) {
  return (
    <div className={`mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </div>
  );
}
