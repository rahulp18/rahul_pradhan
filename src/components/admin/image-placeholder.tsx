export function ImagePlaceholder({
  url,
  label,
}: {
  url?: string | null;
  label: string;
}) {
  return (
    <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
      <p className="mb-2 font-medium text-foreground">{label}</p>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={label} className="max-h-32 rounded-md" />
      ) : (
        <p>Image upload arrives in Phase 4</p>
      )}
    </div>
  );
}
