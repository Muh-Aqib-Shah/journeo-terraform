import {
  PageHeadingSkeleton,
  TripGridSkeleton,
} from '@/components/common/skeletons';

export default function TripsLoading() {
  return (
    <div className="container space-y-10 pb-12 pt-4">
      <PageHeadingSkeleton />
      <TripGridSkeleton
        count={6}
        className="gap-6 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3"
      />
    </div>
  );
}
