import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { api } from '@/shared/api/client';
import { ApiError, errorText } from '@/shared/api/errors';
import { SellResponseSchema, type OpenResponse } from '@/shared/api/schemas';
import { useAuth } from '@/features/auth/store';
import { Button } from '@/shared/ui/Button';
import { ItemArt } from '@/shared/ui/ItemArt';
import { formatStars } from '@/shared/lib/format';
import { newRequestId } from '@/shared/lib/requestId';
import { rarityColor, rarityLabel } from '@/shared/lib/rarity';
import { haptic } from '@/shared/tg/sdk';

type Opening = OpenResponse['openings'][number];

function Row({ o, big, index }: { o: Opening; big: boolean; index: number }) {
  const setBalance = useAuth((s) => s.setBalance);
  const rid = useRef(newRequestId()); // один id на одно намерение продать
  const [state, setState] = useState<'held' | 'selling' | 'sold'>('held');
  const [err, setErr] = useState<string | null>(null);
  const isStars = o.item.type === 'stars';

  const sell = async () => {
    setState('selling'); setErr(null);
    try {
      const r = await api('POST', `/inventory/${o.inventory_id}/sell`, SellResponseSchema, { request_id: rid.current });
      setBalance(r.balance, r.bonus_balance);
      haptic.success();
      setState('sold');
    } catch (e) {
      setErr(errorText[e instanceof ApiError ? e.code : 'unknown']);
      setState('held');
    }
  };

  return (
    <motion.li
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.08, type: 'spring', stiffness: 260, damping: 22 }}
      className={`flex items-center gap-3 glass p-3 ${big ? 'flex-col py-6 text-center' : ''}`}
    >
      <ItemArt item={o.item} size={big ? 140 : 64} />
      <div className={big ? '' : 'min-w-0 flex-1'}>
        <div className={`font-bold ${big ? 'text-2xl' : 'truncate'}`}>{o.item.title}</div>
        <div className="text-sm" style={{ color: rarityColor[o.item.rarity] }}>{rarityLabel[o.item.rarity]}</div>
        <div className="text-sm text-star">{formatStars(o.item.value)}</div>
        {err && <div className="mt-1 text-sm text-bad">{err}</div>}
        <Link to={`/fair?opening=${o.opening_id}`} className="mt-1 inline-block text-xs text-drop">Проверить честность</Link>
      </div>
      <div className={big ? 'w-full' : 'w-32 shrink-0'}>
        {isStars ? (
          <div className="text-center text-sm text-ok">Зачислено на баланс</div>
        ) : state === 'sold' ? (
          <div className="text-center text-sm text-mute">Продано</div>
        ) : (
          o.sell_price !== null && (
            <Button variant="quiet" busy={state === 'selling'} onClick={sell} className="!min-h-[44px] text-sm">
              Продать за {formatStars(o.sell_price)}
            </Button>
          )
        )}
      </div>
    </motion.li>
  );
}

export function Results({ res }: { res: OpenResponse }) {
  const single = res.openings.length === 1;
  return (
    <ul className="space-y-2">
      {res.openings.map((o, i) => (<Row key={o.opening_id} o={o} big={single} index={i} />))}
    </ul>
  );
}
