import { Bone } from '@/components/common/skeletons';

export default function CreateTripLoading() {
  return (
    <div
      role="status"
      aria-label="Loading the trip planner"
      className="container grid grow items-start gap-10 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14 lg:py-12"
    >
      <div className="space-y-4">
        <Bone className="h-4 w-40" />
        <Bone className="h-10 w-80 max-w-full" />
        <Bone className="hidden h-16 w-full max-w-md lg:block" />
        <Bone className="hidden aspect-[42/34] w-full max-w-md rounded-full lg:block" />
      </div>
      <div className="space-y-5 rounded-2xl border p-5 sm:p-8">
        <Bone className="h-7 w-40" />
        <Bone className="h-4 w-72 max-w-full" />
        {[0, 1].map((i) => (
          <div key={i} className="space-y-2">
            <Bone className="h-4 w-24" />
            <Bone className="h-10 w-full" />
          </div>
        ))}
        <Bone className="h-10 w-full" />
      </div>
    </div>
  );
}
