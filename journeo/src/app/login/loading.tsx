import { Bone } from '@/components/common/skeletons';

export default function LoginLoading() {
  return (
    <div
      role="status"
      aria-label="Loading sign in"
      className="container grid flex-1 items-center gap-12 py-10 lg:grid-cols-2 lg:gap-16"
    >
      <div className="hidden space-y-4 lg:block">
        <Bone className="h-4 w-48" />
        <Bone className="h-12 w-96" />
        <Bone className="h-24 w-80" />
      </div>
      <div className="mx-auto w-full max-w-md space-y-4 rounded-2xl border p-6 sm:p-8">
        <Bone className="h-10 w-full" />
        <Bone className="h-8 w-48" />
        <Bone className="h-10 w-full" />
        <Bone className="h-10 w-full" />
        <Bone className="h-10 w-full" />
      </div>
    </div>
  );
}
