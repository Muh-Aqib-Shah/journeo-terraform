import { StateMessage } from '@/components/common/state-message';

export default function Loading() {
  return (
    <div className="container flex grow items-center justify-center">
      <StateMessage variant="loading" title="Loading…" />
    </div>
  );
}
