export function PageLoading() {
  return <p className="text-slate-500">Carregando...</p>;
}

export function PageError({ message }: { message: string }) {
  return <p className="text-slate-600">{message}</p>;
}
