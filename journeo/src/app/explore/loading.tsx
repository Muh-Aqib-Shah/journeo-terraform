import {
  PageHeadingSkeleton,
  TripGridSkeleton,
} from '@/components/common/skeletons';

export default function ExploreLoading() {
  return (
    <div className="container space-y-10 pb-12 pt-4">
      <PageHeadingSkeleton />
      <TripGridSkeleton />
    </div>
  );
}
