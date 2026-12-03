import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { inviteDriverTelegram, setDriverChannel, unlinkDriverTelegram } from '@/api/admin';
import type { Driver, DriverChannel, TelegramInvite, TelegramStatus } from '@/api/types';
import { FormDialog } from '@/components/Field';
import { errorText } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import { strings } from '@/lib/strings';

const SECONDARY =
  'rounded border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60';

/**
 * Invites a driver to the company's Telegram bot, moves them between channels or
 * forgets their account.
 *
 * The server stores only a digest of the invitation, so the link exists once, in
 * the response; it lives in this component's state and nowhere else.
 */
export function TelegramDialog({ driver, onClose }: { driver: Driver; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [invite, setInvite] = useState<TelegramInvite | null>(null);
  const [status, setStatus] = useState<TelegramStatus>(driver.telegram_status);
  const [channel, setChannel] = useState<DriverChannel>(driver.channel);
  const [copied, setCopied] = useState(false);
  const copy = strings.telegram;
  const linked = status === 'LINKED' || status === 'BLOCKED';

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['drivers'] });
    void queryClient.invalidateQueries({ queryKey: ['driver'] });
    void queryClient.invalidateQueries({ queryKey: ['alerts'] });
  }

  const issue = useMutation({
    mutationFn: () => inviteDriverTelegram(driver.driver_uuid),
    onSuccess: (response) => {
      setInvite(response);
      setCopied(false);
      if (!linked) setStatus('INVITED');
      refresh();
    },
  });

  const move = useMutation({
    mutationFn: (target: DriverChannel) => setDriverChannel(driver.driver_uuid, target),
    onSuccess: (_response, target) => {
      setChannel(target);
      refresh();
    },
  });

  const unlink = useMutation({
    mutationFn: () => unlinkDriverTelegram(driver.driver_uuid),
    onSuccess: () => {
      setInvite(null);
      setStatus('NOT_LINKED');
      setChannel('WHATSAPP');
      refresh();
    },
  });

  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const error = issue.error ?? move.error ?? unlink.error;
  const busy = issue.isPending || move.isPending || unlink.isPending;
  const onTrip = driver.status === 'IN_TRIP';

  return (
    <FormDialog title={copy.title(driver.name)} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-slate-600">{copy.intro}</p>
        <p className="text-sm text-slate-900">
          <span className="font-medium">{copy.status[status]}</span>
          {' · '}
          {copy.channelNow(copy.channel[channel])}
        </p>
        {onTrip && <p className="text-xs text-slate-500">{copy.blockedInTrip}</p>}

        {invite && (
          <div className="space-y-2">
            <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {copy.shownOnce(formatDateTime(invite.expires_at))}
            </p>
            <div className="flex items-start gap-2">
              <code
                data-testid="telegram-link"
                className="block flex-1 rounded bg-slate-100 px-3 py-2 text-xs break-all select-all"
              >
                {invite.link}
              </code>
              <button
                type="button"
                onClick={() => void copyLink(invite.link)}
                className={SECONDARY}
              >
                {copied ? copy.copied : copy.copy}
              </button>
            </div>
          </div>
        )}

        {error != null && (
          <p
            role="alert"
            className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {errorText(error)}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          {status !== 'NOT_LINKED' && (
            <button
              type="button"
              disabled={busy || onTrip}
              onClick={() => unlink.mutate()}
              title={copy.unlinkHint}
              className="rounded border border-red-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
            >
              {copy.unlink}
            </button>
          )}
          {linked && (
            <button
              type="button"
              disabled={busy || onTrip}
              onClick={() => move.mutate(channel === 'TELEGRAM' ? 'WHATSAPP' : 'TELEGRAM')}
              className={SECONDARY}
            >
              {channel === 'TELEGRAM' ? copy.toWhatsApp : copy.toTelegram}
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => issue.mutate()}
            className="rounded bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {issue.isPending ? strings.common.loading : copy.invite}
          </button>
        </div>
      </div>
    </FormDialog>
  );
}
