'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { CommentSkeleton } from '@/components/common/skeletons';
import { StateMessage } from '@/components/common/state-message';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { fetchWithAuth } from '@/lib/auth';

interface ReviewTypes {
  comment_text: string;
  username: string | null;
  created_at: string;
  comment_id: string;
}

// Oldest first, so replies read top to bottom like a conversation.
const byDate = (list: ReviewTypes[]) =>
  [...list].sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime() ||
      Number(a.comment_id) - Number(b.comment_id),
  );

interface CommentProps {
  trip_id: number;
}

export const Reviews: React.FC<CommentProps> = ({ trip_id }) => {
  const [mycomment, setMyComment] = useState<string>('');
  const [comments, setComments] = useState<ReviewTypes[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading',
  );
  const [posting, setPosting] = useState(false);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const res = await fetch(`/api/explore/trips/comment/get?id=${trip_id}`);
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setComments(byDate(Array.isArray(data) ? data : []));
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  }, [trip_id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleComment = async () => {
    const text = mycomment.trim();
    if (!text || posting) return;
    setPosting(true);
    try {
      const res = await fetchWithAuth(`/api/explore/trips/comment/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment: text, tripId: trip_id }),
      });
      const response = await res.json();
      if (!res.ok || !Array.isArray(response.comments)) {
        throw new Error(response.error);
      }
      setComments(byDate(response.comments));
      setStatus('ready');
      setMyComment('');
    } catch {
      toast.error("Couldn't post your review. Please try again.", {
        className: '!text-red-700',
      });
    }
    setPosting(false);
  };

  let list;
  if (status === 'loading') list = <CommentSkeleton />;
  else if (status === 'error')
    list = (
      <StateMessage
        size="sm"
        variant="error"
        title="Reviews didn't load"
        action={
          <Button variant="outline" size="sm" onClick={load}>
            Try again
          </Button>
        }
      />
    );
  else if (comments.length === 0)
    list = (
      <StateMessage
        size="sm"
        title="No reviews yet"
        description="Been somewhere on this trip? Be the first to share a tip."
      />
    );
  else
    list = comments.map((cmnt) => (
      <div className="flex" key={cmnt.comment_id}>
        <div>
          <Avatar>
            <AvatarImage src="" alt="avatar" />
            <AvatarFallback>
              {(cmnt.username ?? '?').at(0)?.toUpperCase()}
            </AvatarFallback>
          </Avatar>
        </div>
        <div className="ml-3 min-w-0">
          <p className="truncate text-sm font-bold">
            {cmnt.username ?? 'Former member'}
          </p>
          <p className="whitespace-pre-line break-words">{cmnt.comment_text}</p>
        </div>
      </div>
    ));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">
          Reviews
          {status === 'ready' && comments.length > 0 && (
            <span className="ml-2 text-base font-medium text-muted-foreground">
              {comments.length}
            </span>
          )}
        </h2>
      </div>
      <hr />
      {list}
      <hr />
      <div className="relative flex pt-5">
        <div>
          <Avatar>
            <AvatarImage src="" alt="avatar" />
            <AvatarFallback>ME</AvatarFallback>
          </Avatar>
        </div>
        <div className="ml-2 w-full">
          <Textarea
            placeholder="Add a review..."
            aria-label="Add a review"
            className="w-full rounded-md border-2 border-black pr-24"
            value={mycomment}
            disabled={posting}
            onChange={(e) => setMyComment(e.target.value)}
          />
        </div>

        <Button
          variant="outline"
          className={`absolute bottom-2 right-2 ${!mycomment.trim() ? 'hidden' : 'flex'}`}
          disabled={posting}
          onClick={handleComment}
        >
          {posting && <Spinner className="mr-2" />}
          {posting ? 'Posting' : 'Post'}
        </Button>
      </div>
    </div>
  );
};
