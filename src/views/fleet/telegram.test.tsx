import { screen } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import { describe, expect, test } from 'vitest';

import * as fx from '@/test/fixtures';
import { renderApp } from '@/test/render';
import { server } from '@/test/server';
import { TelegramDialog } from '@/views/fleet/TelegramDialog';
import { TelegramBotCard } from '@/views/TelegramBotCard';

const BASE = '/api/v1';

describe('Telegram del conductor', () => {
  test('invitar muestra el enlace una sola vez', async () => {
    const { user } = renderApp(<TelegramDialog driver={fx.driver} onClose={() => {}} />);

    await user.click(screen.getByRole('button', { name: 'Invitar a Telegram' }));

    expect(await screen.findByTestId('telegram-link')).toHaveTextContent(
      'https://t.me/empresa_bot?start=abc',
    );
    expect(screen.getByText(/Invitado/)).toBeInTheDocument();
  });

  test('un conductor vinculado puede volver a WhatsApp', async () => {
    let sent: unknown;
    server.use(
      http.patch(`${BASE}/admin/drivers/:uuid/channel`, async ({ request }) => {
        sent = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const { user } = renderApp(
      <TelegramDialog
        driver={{ ...fx.driver, channel: 'TELEGRAM', telegram_status: 'LINKED' }}
        onClose={() => {}}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Pasar a WhatsApp' }));

    expect(await screen.findByRole('button', { name: 'Pasar a Telegram' })).toBeInTheDocument();
    expect(sent).toEqual({ channel: 'WHATSAPP' });
  });

  test('sin bot configurado la tarjeta lo dice', async () => {
    renderApp(<TelegramBotCard />);

    expect(await screen.findByText('La empresa todavía no tiene bot.')).toBeInTheDocument();
  });
});
