import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/shared/api/client';
import { ApiError, errorText } from '@/shared/api/errors';
import { TaskSchema, TasksSchema, type Task } from '@/shared/api/schemas';
import { useAuth } from '@/features/auth/store';
import { Button } from '@/shared/ui/Button';
import { newRequestId } from '@/shared/lib/requestId';
import { haptic, openTelegramLink } from '@/shared/tg/sdk';

const icon: Record<Task['type'], string> = { subscribe_channel: '📣', invite_n: '🤝', first_deposit: '💳', daily_login: '📅' };

export function Tasks() {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['tasks'], queryFn: () => api('GET', '/tasks', TasksSchema) });
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Задания</h1>
      {isLoading && <div className="glass h-40 animate-pulse" />}
      {isError && <button className="text-drop" onClick={() => void refetch()}>Не загрузилось. Повторить</button>}
      <ul className="space-y-3">{data?.map((t) => <TaskCard key={t.id} t={t} />)}</ul>
    </div>
  );
}

function TaskCard({ t }: { t: Task }) {
  const qc = useQueryClient();
  const refresh = useAuth((s) => s.refreshProfile);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const rid = useRef<string | null>(null);

  const claim = async () => {
    const key = (rid.current ??= newRequestId());
    setBusy(true); setErr(null);
    try {
      await api('POST', `/tasks/${t.id}/claim`, TaskSchema, { request_id: key });
      rid.current = null;
      haptic.success();
      void qc.invalidateQueries({ queryKey: ['tasks'] });
      void refresh().catch(() => {});
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'unknown';
      if (code !== 'network' && code !== 'timeout') rid.current = null;
      setErr(code === 'not_eligible' ? 'Условие пока не выполнено. Проверьте и попробуйте ещё раз.' : errorText[code]);
    } finally { setBusy(false); }
  };

  const pct = Math.min(100, Math.round((t.progress / t.target) * 100));
  return (
    <li className="glass space-y-3 p-4">
      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-chip bg-white/10 text-2xl" aria-hidden>{icon[t.type]}</div>
        <div className="min-w-0 flex-1">
          <div className="font-bold">{t.title}</div>
          <div className="text-sm text-star">{t.reward_text}</div>
        </div>
      </div>
      {t.target > 1 && (
        <div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-drop to-action" style={{ width: `${pct}%` }} /></div>
          <div className="mt-1 text-xs text-mute">{t.progress} из {t.target}</div>
        </div>
      )}
      {err && <p className="text-sm text-bad" role="alert">{err}</p>}
      {t.state === 'claimed' && <div className="text-center text-sm text-ok">Награда получена</div>}
      {t.state === 'in_progress' && <div className="text-center text-sm text-mute">Выполняется</div>}
      {(t.state === 'available' || t.state === 'claimable') && (
        <div className="flex gap-2">
          {t.link && <Button variant="quiet" className="!min-h-[44px] text-sm" onClick={() => openTelegramLink(t.link as string)}>Перейти</Button>}
          <Button busy={busy} className="!min-h-[44px] text-sm" onClick={() => void claim()}>{t.state === 'claimable' ? 'Получить награду' : t.link ? 'Проверить' : 'Выполнить'}</Button>
        </div>
      )}
    </li>
  );
}
