export default function Alert({ type = "error", children }) {
  if (!children) return null;

  const styles = {
    error: "border-coral/30 bg-coral-light text-coral",
    success: "border-teal/30 bg-teal-light text-teal-dark",
  };

  return (
    <div className={`rounded-md border px-3.5 py-2.5 text-sm ${styles[type]}`} role="status">
      {children}
    </div>
  );
}
