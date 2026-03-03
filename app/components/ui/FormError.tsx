export function FormError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p className="text-sm text-slate-700 bg-slate-100 border border-slate-300 px-3 py-2 rounded-lg">
      {message}
    </p>
  );
}
