import { cn } from '@/lib/utils';

function Bone({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-muted', className)} />;
}

export function TripCardSkeleton() {
  return (
    <div className="space-y-3">
      <Bone className="h-[10.5rem] rounded-lg" />
      <div className="space-y-2 px-2">
        <Bone className="h-5 w-16" />
        <Bone className="h-5 w-3/4" />
        <Bone className="h-4 w-full" />
        <div className="flex items-center gap-2 pt-2">
          <Bone className="size-8 rounded-full" />
          <Bone className="h-4 w-24" />
        </div>
      </div>
    </div>
  );
}

export function TripGridSkeleton({
  count = 8,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label="Loading trips"
      className={cn(
        'grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
        className,
      )}
    >
      {Array.from({ length: count }, (_, i) => (
        <TripCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function PageHeadingSkeleton() {
  return (
    <div className="flex flex-col items-center space-y-3 py-2">
      <Bone className="h-7 w-48" />
      <Bone className="h-4 w-72" />
    </div>
  );
}

export function CommentSkeleton() {
  return (
    <div role="status" aria-label="Loading reviews" className="space-y-5">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex gap-3">
          <Bone className="size-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Bone className="h-4 w-28" />
            <Bone className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TripDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading trip" className="w-full">
      <div className="container mx-auto flex flex-col items-center gap-2 px-4 pb-3">
        <Bone className="h-9 w-72 max-w-full" />
        <Bone className="h-5 w-48" />
      </div>
      <div className="container mx-auto px-4 py-8">
        <Bone className="mb-16 h-64 w-full rounded-xl md:h-80 lg:h-96" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Bone className="mx-auto h-8 w-32" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex gap-4 rounded-lg border p-4">
                <Bone className="size-24 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-2">
                  <Bone className="h-5 w-2/3" />
                  <Bone className="h-4 w-full" />
                  <Bone className="h-4 w-1/3" />
                </div>
              </div>
            ))}
          </div>
          <Bone className="hidden h-[400px] rounded-xl lg:block" />
        </div>
      </div>
    </div>
  );
}

export { Bone };
