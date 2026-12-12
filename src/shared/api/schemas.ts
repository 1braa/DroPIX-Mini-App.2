import { z } from 'zod';

export const ProfileSchema = z.object({
  id: z.number(),
  username: z.string().nullable().optional(),
  balance: z.number().int(),
  bonus_balance: z.number().int(),
  status: z.enum(['active', 'frozen', 'banned']),
  age_confirmed: z.boolean().default(false),
  ref_code: z.string(),
  bonuses: z.array(z.object({
    id: z.number(),
    amount: z.number().int(),
    wager_required: z.number().int(),
    wager_done: z.number().int(),
    expires_at: z.string(),
  })).default([]),
});
export type Profile = z.infer<typeof ProfileSchema>;

export const AuthResponseSchema = z.object({
  token: z.string(),
  profile: ProfileSchema,
});

export const RaritySchema = z.enum(['common', 'rare', 'epic', 'legendary']);

export const CaseSchema = z.object({
  id: z.number(),
  slug: z.string(),
  title: z.string(),
  price: z.number().int(),
  kind: z.enum(['paid', 'free']),
  active: z.boolean(),
  image: z.string().optional(),
  emoji: z.string().optional(), // заглушка до Lottie от дизайнера
  theme: z.string().optional(), // цвет свечения карточки
});
export type CaseSummary = z.infer<typeof CaseSchema>;
export const CasesSchema = z.array(CaseSchema);

export const ApiErrorBodySchema = z.object({ code: z.string(), message: z.string().optional() });

// ---- Кейс и открытие ----
export const ItemSchema = z.object({
  id: z.number(),
  title: z.string(),
  value: z.number().int(),
  rarity: RaritySchema,
  type: z.enum(['gift', 'nft', 'stars']),
  image: z.string().optional(),
  emoji: z.string().optional(), // заглушка, пока нет картинок и анимаций от дизайнера
});
export type Item = z.infer<typeof ItemSchema>;

export const CaseItemSchema = ItemSchema.extend({ weight: z.number().int().positive() });
export type CaseItem = z.infer<typeof CaseItemSchema>;

export const CaseDetailSchema = CaseSchema.extend({ items: z.array(CaseItemSchema) });
export type CaseDetail = z.infer<typeof CaseDetailSchema>;

export const OpenResponseSchema = z.object({
  openings: z.array(z.object({
    opening_id: z.number(),
    inventory_id: z.number().nullable(), // null для приза типа stars: он сразу на балансе
    item: ItemSchema,
    price_paid: z.number().int(),
    sell_price: z.number().int().nullable(),
    nonce: z.number().int(),
    roll: z.number().int(),
  })),
  balance: z.number().int(),
  bonus_balance: z.number().int(),
});
export type OpenResponse = z.infer<typeof OpenResponseSchema>;

export const SellResponseSchema = z.object({
  sold_for: z.number().int(),
  balance: z.number().int(),
  bonus_balance: z.number().int(),
});

// ---- Пополнение ----
export const DepositConfigSchema = z.object({
  min: z.number().int(),
  max: z.number().int(),
  presets: z.array(z.number().int()),
  daily_remaining: z.number().int(),
  monthly_remaining: z.number().int(),
  bonus: z.object({
    percent: z.number().int(),
    wager_multiplier: z.number().int(),
    expires_days: z.number().int(),
  }).nullable(),
});
export type DepositConfig = z.infer<typeof DepositConfigSchema>;

export const DepositCreateSchema = z.object({ deposit_id: z.number(), invoice_url: z.string() });

export const DepositListSchema = z.array(z.object({
  id: z.number(),
  amount: z.number().int(),
  status: z.enum(['created', 'paid', 'refunded', 'failed']),
  created_at: z.string(),
}));

export const BalanceEventSchema = z.object({ balance: z.number().int(), bonus_balance: z.number().int() });

// ---- Инвентарь и вывод ----
export const InventoryItemSchema = z.object({
  id: z.number(),
  item: ItemSchema,
  status: z.enum(['held', 'withdraw_pending', 'sold', 'withdrawn']),
  sell_price: z.number().int().nullable(),
  locked_wager_left: z.number().int().nullable(), // сколько ещё отыграть, чтобы продать или вывести (бонусные средства)
});
export type InventoryItem = z.infer<typeof InventoryItemSchema>;
export const InventorySchema = z.array(InventoryItemSchema);

export const WithdrawalStatusSchema = z.enum(['pending_review', 'needs_info', 'approved', 'sent', 'rejected', 'failed', 'cancelled']);
export type WithdrawalStatus = z.infer<typeof WithdrawalStatusSchema>;

export const WithdrawalSchema = z.object({
  id: z.number(),
  inventory_id: z.number(),
  item: ItemSchema,
  status: WithdrawalStatusSchema,
  reason_code: z.string().nullable(),
  comment: z.string().nullable(),
  recipient_tg_id: z.number().nullable(),
  dispute_status: z.enum(['open', 'accepted', 'declined']).nullable(),
  created_at: z.string(),
});
export type Withdrawal = z.infer<typeof WithdrawalSchema>;
export const WithdrawalsSchema = z.array(WithdrawalSchema);

export const EligibilitySchema = z.object({
  ok: z.boolean(),
  frozen: z.boolean(),
  active_count: z.number().int(),
  max_active: z.number().int(),
  cooldown_seconds_left: z.number().int(),
});
export type Eligibility = z.infer<typeof EligibilitySchema>;

export const OkSchema = z.object({ ok: z.boolean().optional() }).passthrough();

// ---- Задания, рефералка, лента ----
export const TaskSchema = z.object({
  id: z.number(),
  type: z.enum(['subscribe_channel', 'invite_n', 'first_deposit', 'daily_login']),
  title: z.string(),
  reward_text: z.string(),
  progress: z.number().int(),
  target: z.number().int(),
  state: z.enum(['available', 'in_progress', 'claimable', 'claimed']),
  link: z.string().nullable(),
});
export type Task = z.infer<typeof TaskSchema>;
export const TasksSchema = z.array(TaskSchema);

export const ReferralsSchema = z.object({
  code: z.string(),
  link: z.string(),
  percent: z.number().int(),
  count: z.number().int(),
  earned: z.number().int(),
  friends: z.array(z.object({ label: z.string(), status: z.enum(['registered', 'deposited']) })),
});
export type Referrals = z.infer<typeof ReferralsSchema>;

export const FeedDropSchema = z.object({ id: z.string(), player: z.string().nullable(), item: ItemSchema });
export type FeedDrop = z.infer<typeof FeedDropSchema>;

// ---- Честность и история ----
export const SeedStateSchema = z.object({ server_seed_hash: z.string(), client_seed: z.string(), nonce: z.number().int() });
export const RotateSchema = z.object({
  revealed: z.object({ server_seed: z.string(), server_seed_hash: z.string(), client_seed: z.string(), nonce_count: z.number().int() }),
  current: SeedStateSchema,
});
export const VerifySchema = z.object({
  server_seed: z.string(), server_seed_hash: z.string(), client_seed: z.string(), nonce: z.number().int(),
  total_weight: z.number().int(), items: z.array(z.object({ id: z.number(), title: z.string(), weight: z.number().int() })),
  roll: z.number().int(), item_id: z.number(),
});
export const HistorySchema = z.array(z.object({
  id: z.number(),
  type: z.enum(['deposit', 'open', 'sell', 'bonus', 'task', 'referral', 'refund']),
  title: z.string(),
  amount: z.number().int(),
  created_at: z.string(),
}));
