// Re-mounts on each top-level navigation, so new pages fade in instead of
// appearing with a hard cut.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col motion-safe:duration-300 motion-safe:animate-in motion-safe:fade-in-0">
      {children}
    </div>
  );
}
