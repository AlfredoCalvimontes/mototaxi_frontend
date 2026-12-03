import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';

import { deleteTelegramBot, getTelegramBot, saveTelegramBot } from '@/api/admin';
import { ApiError } from '@/api/client';
import { queryKeys } from '@/api/queries';
import { useAuth } from '@/auth/context';
import { ADMIN } from '@/auth/roles';
import { Field } from '@/components/Field';
import { errorText } from '@/lib/errors';
import { strings } from '@/lib/strings';

/** `null` while the company has no bot. */
async function loadBot() {
  try {
    return await getTelegramBot();
  } catch (error) {
    if (error instanceof ApiError && error.isNotFound) return null;
    throw error;
  }
}

/**
 * The company's driver bot. Everyone who administers the company sees it; only a
 * Super Admin acting as the company writes it. The token is write-only.
 */
export function TelegramBotCard() {
  const { user, actingAsTenant } = useAuth();
  const queryClient = useQueryClient();
  const [token, setToken] = useState('');
  // There is a company to ask about, and the caller may administer it.
  const visible = !!user && ADMIN.includes(user.role) && !!(user.tenant_id ?? actingAsTenant);
  const canWrite = user?.role === 'SUPERADMIN' && !!actingAsTenant;
  const bot = useQuery({
    queryKey: queryKeys.telegramBot,
    queryFn: () => loadBot(),
    enabled: visible,
  });
  const copy = strings.telegram;

  function refresh() {
    setToken('');
    void queryClient.invalidateQueries({ queryKey: queryKeys.telegramBot });
  }

  const save = useMutation({ mutationFn: saveTelegramBot, onSuccess: refresh });
  const remove = useMutation({ mutationFn: deleteTelegramBot, onSuccess: refresh });
  const error = save.error ?? remove.error ?? bot.error;

  function submit(event: FormEvent) {
    event.preventDefault();
    if (token.trim()) save.mutate({ token: token.trim(), is_active: true });
  }

  if (!visible) return null;

  return (
    <form
      onSubmit={submit}
      className="space-y-3 rounded-lg border border-slate-200 bg-white p-4"
      aria-label={copy.botHeading}
    >
      <h2 className="text-sm font-medium text-slate-900">{copy.botHeading}</h2>
      {bot.data !== undefined && (
        <p className="text-sm text-slate-600">
          {bot.data ? copy.botConfigured(bot.data.username) : copy.botMissing}
        </p>
      )}
      {canWrite && (
        <>
          <Field
            label={copy.botToken}
            type="password"
            value={token}
            onChange={setToken}
            hint={copy.botTokenHint}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={!token.trim() || save.isPending}
              className="rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {copy.botSave}
            </button>
            {bot.data && (
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => remove.mutate()}
                className="rounded border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                {copy.botDelete}
              </button>
            )}
          </div>
        </>
      )}
      {error != null && (
        <p
          role="alert"
          className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {errorText(error)}
        </p>
      )}
    </form>
  );
}
