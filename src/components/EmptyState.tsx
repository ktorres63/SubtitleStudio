interface EmptyStateProps {
  title: string;
  description: string;
}

/** Estado vacío reutilizable para paneles sin contenido todavía. */
export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <p className="text-sm font-medium text-neutral-300">{title}</p>
      <p className="max-w-xs text-xs leading-relaxed text-neutral-500">{description}</p>
    </div>
  );
}
