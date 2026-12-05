'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { OrderMessage } from '@/types';
import { useToast } from '@/components/ui/Toast';
import { MessageSquare, Send, Loader2 } from 'lucide-react';

interface OrderMessageThreadProps {
  orderId: string;
  currentRole: 'admin' | 'buyer';
}

export function OrderMessageThread({ orderId, currentRole }: OrderMessageThreadProps) {
  const { showToast } = useToast();
  const [messages, setMessages] = useState<OrderMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    let active = true;
    api.orders
      .listMessages(orderId)
      .then((rows) => {
        if (active) setMessages(rows);
      })
      .catch(() => {
        // Non-blocking
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      const created = await api.orders.postMessage(orderId, trimmed);
      setMessages((prev) => [...prev, created]);
      setBody('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to send message.';
      showToast(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
      <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-forest" />
          <h3 className="font-heading font-semibold text-[15.5px] text-ink">
            Operations Correspondence
          </h3>
        </div>
        <span className="text-[12px] text-ink-secondary tabular-nums">
          {messages.length} message{messages.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="p-5 space-y-3 max-h-[340px] overflow-y-auto bg-offwhite/40">
        {loading ? (
          <p className="text-[13px] text-ink-secondary py-4 text-center">
            Loading correspondence...
          </p>
        ) : messages.length === 0 ? (
          <p className="text-[13px] text-ink-secondary py-4 text-center">
            No messages yet. Use this thread for direct order instructions, customs clarifications, or delivery updates.
          </p>
        ) : (
          messages.map((m) => {
            const isOwn = m.senderRole === currentRole;
            const dateLabel = m.createdAt
              ? new Date(m.createdAt).toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';
            return (
              <div
                key={m.id}
                className={`rounded border p-3.5 text-[13px] ${
                  isOwn
                    ? 'bg-white border-forest/30 ml-6'
                    : 'bg-white border-hairline mr-6'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-semibold text-[12px] text-ink">
                    {m.senderName || (m.senderRole === 'admin' ? 'NYULI Operations' : 'Buyer')}
                    <span className="ml-1.5 font-normal text-ink-secondary uppercase text-[10.5px] tracking-wider">
                      {m.senderRole === 'admin' ? 'Operations' : 'Buyer'}
                    </span>
                  </span>
                  <span className="text-[11px] text-ink-secondary tabular-nums">
                    {dateLabel}
                  </span>
                </div>
                <p className="text-ink leading-relaxed whitespace-pre-wrap">{m.body}</p>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="p-4 border-t border-hairline bg-white flex gap-2">
        <input
          type="text"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={
            currentRole === 'admin'
              ? 'Write an update or clarification for the buyer...'
              : 'Send a note to the NYULI Operations Desk...'
          }
          className="input-field flex-1 text-[13px]"
          maxLength={2000}
        />
        <button
          type="submit"
          disabled={sending || !body.trim()}
          className="bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shrink-0"
        >
          {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
