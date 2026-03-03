import { Link } from "react-router-dom";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backTo?: string;
  backLabel?: string;
}

export function PageHeader({
  title,
  subtitle,
  backTo,
  backLabel = "Voltar",
}: PageHeaderProps) {
  return (
    <div>
      {backTo && (
        <Link
          to={backTo}
          className="text-xs text-slate-500 hover:text-slate-700"
        >
          {backLabel}
        </Link>
      )}
      <h1 className="text-xl font-bold text-slate-900 mt-1">{title}</h1>
      {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
  );
}
