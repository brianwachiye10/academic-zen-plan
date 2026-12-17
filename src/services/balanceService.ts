import { supabase } from '@/integrations/supabase/client';
import { ExpenseSplit } from '@/types';
import { Debt, createSettlement as createDebtSettlement } from '@/services/debtService';
import { createSettlement as createRoommateSettlement } from '@/services/roommateService';

/**
 * Bridges the two balance systems:
 *  - `debts` / `debt_settlements`            (1-to-1 IOUs)
 *  - `expense_splits` / `split_participants` (+ `settlements`) (roommate splits)
 *
 * A shared expense produces rows in BOTH systems (the split participant and a
 * "From shared expense: ..." mirror debt), so naively adding them double counts.
 * Rule used here: split_participants are the source of truth for shared-expense
 * balances; mirror debts are excluded from totals, and every settlement path
 * keeps both sides in step.
 */

const MIRROR_PREFIX = 'From shared expense';
const EPSILON = 0.005;

export const isSplitMirrorDebt = (debt: Pick<Debt, 'description'>): boolean =>
  (debt.description ?? '').startsWith(MIRROR_PREFIX);

const isMe = (name: string | null | undefined) => !name || name.trim().toLowerCase() === 'you';

export interface PersonBalance {
  name: string;
  owesYou: number;
  youOwe: number;
  /** Positive = they owe you, negative = you owe them. */
  net: number;
  fromSplits: number;
  fromDebts: number;
}

export interface UnifiedBalanceSummary {
  owedToMe: number;
  iOwe: number;
  net: number;
  pendingCount: number;
  settledCount: number;
  people: PersonBalance[];
  /** Debts that are standalone IOUs (mirror debts removed). */
  standaloneDebts: Debt[];
}

export function buildUnifiedBalances(debts: Debt[], splits: ExpenseSplit[]): UnifiedBalanceSummary {
  const people = new Map<string, PersonBalance>();
  const get = (name: string): PersonBalance => {
    let p = people.get(name);
    if (!p) {
      p = { name, owesYou: 0, youOwe: 0, net: 0, fromSplits: 0, fromDebts: 0 };
      people.set(name, p);
    }
    return p;
  };

  let pendingCount = 0;
  let settledCount = 0;

  const standaloneDebts = debts.filter(d => !isSplitMirrorDebt(d));
  standaloneDebts.forEach(d => {
    if (d.status === 'settled') {
      settledCount++;
      return;
    }
    const amount = Number(d.amount);
    if (amount <= EPSILON) return;
    pendingCount++;
    const p = get(d.person_name);
    if (d.is_owed_to_me) {
      p.owesYou += amount;
      p.fromDebts += amount;
    } else {
      p.youOwe += amount;
      p.fromDebts -= amount;
    }
  });

  splits.forEach(split => {
    if (split.is_shared === false) return;
    const payerIsMe = isMe(split.paid_by);
    split.participants.forEach(part => {
      const remaining = Number(part.amount_owed) - Number(part.amount_paid || 0);
      if (part.is_settled || remaining <= EPSILON) {
        settledCount++;
        return;
      }
      if (payerIsMe && !isMe(part.participant_name)) {
        pendingCount++;
        const p = get(part.participant_name);
        p.owesYou += remaining;
        p.fromSplits += remaining;
      } else if (!payerIsMe && isMe(part.participant_name)) {
        pendingCount++;
        const p = get(split.paid_by as string);
        p.youOwe += remaining;
        p.fromSplits -= remaining;
      }
    });
  });

  const list = Array.from(people.values()).map(p => ({ ...p, net: p.owesYou - p.youOwe }));
  list.sort((a, b) => Math.abs(b.net) - Math.abs(a.net));

  const owedToMe = list.reduce((s, p) => s + p.owesYou, 0);
  const iOwe = list.reduce((s, p) => s + p.youOwe, 0);

  return { owedToMe, iOwe, net: owedToMe - iOwe, pendingCount, settledCount, people: list, standaloneDebts };
}

// ---------------------------------------------------------------------------
// Settlement bridging
// ---------------------------------------------------------------------------

/** Reduce matching open mirror debts (oldest first). Direct update on purpose:
 *  inserting into debt_settlements would fire the legacy split trigger and
 *  double-apply the payment to split_participants. */
async function applyToMirrorDebts(personName: string, amount: number, isOwedToMe: boolean): Promise<number> {
  const { data, error } = await supabase
    .from('debts')
    .select('*')
    .eq('person_name', personName)
    .eq('is_owed_to_me', isOwedToMe)
    .neq('status', 'settled')
    .like('description', `${MIRROR_PREFIX}%`)
    .order('created_at', { ascending: true });
  if (error) throw error;

  let remaining = amount;
  for (const debt of data || []) {
    if (remaining <= EPSILON) break;
    const open = Number(debt.amount);
    const applied = Math.min(open, remaining);
    const left = open - applied;
    const { error: upErr } = await supabase
      .from('debts')
      .update({ amount: left, status: left <= EPSILON ? 'settled' : 'partially_paid' })
      .eq('id', debt.id);
    if (upErr) throw upErr;
    remaining -= applied;
  }
  return amount - remaining;
}

/** Apply a payment to a person's unsettled split rows (oldest first). */
async function applyToSplitParticipants(personName: string, amount: number): Promise<number> {
  const { data, error } = await supabase
    .from('split_participants')
    .select('id, amount_owed, amount_paid, created_at, expense_splits!inner(paid_by)')
    .eq('participant_name', personName)
    .eq('is_settled', false)
    .order('created_at', { ascending: true });
  if (error) throw error;

  let remaining = amount;
  for (const row of (data || []) as any[]) {
    if (remaining <= EPSILON) break;
    if (!isMe(row.expense_splits?.paid_by)) continue; // they owe someone else, not you
    const open = Number(row.amount_owed) - Number(row.amount_paid || 0);
    if (open <= EPSILON) continue;
    const applied = Math.min(open, remaining);
    const paid = Number(row.amount_paid || 0) + applied;
    const settled = paid >= Number(row.amount_owed) - EPSILON;
    const { error: upErr } = await supabase
      .from('split_participants')
      .update({ amount_paid: paid, is_settled: settled, settled_at: settled ? new Date().toISOString() : null })
      .eq('id', row.id);
    if (upErr) throw upErr;
    remaining -= applied;
  }
  return amount - remaining;
}

/** Apply leftover money to standalone IOUs owed to you by this person. */
async function applyToStandaloneDebts(personName: string, amount: number, method?: string, notes?: string): Promise<number> {
  const { data, error } = await supabase
    .from('debts')
    .select('*')
    .eq('person_name', personName)
    .eq('is_owed_to_me', true)
    .neq('status', 'settled')
    .not('description', 'like', `${MIRROR_PREFIX}%`)
    .order('created_at', { ascending: true });
  if (error) throw error;

  let remaining = amount;
  for (const debt of data || []) {
    if (remaining <= EPSILON) break;
    const applied = Math.min(Number(debt.amount), remaining);
    // debt_settlements insert -> existing trigger updates the debt row.
    await createDebtSettlement({
      debt_id: debt.id,
      amount: applied,
      payment_method: method ?? null,
      notes: notes ?? null,
      settled_at: new Date().toISOString(),
    });
    remaining -= applied;
  }
  return amount - remaining;
}

export interface RoommatePaymentInput {
  payerName: string;
  amount: number;
  paymentMethod?: string;
  notes?: string;
}

export interface RoommatePaymentResult {
  appliedToSplits: number;
  appliedToStandaloneDebts: number;
  unallocated: number;
}

/** "Record Payment": logs the settlement and updates split balances + debts. */
export async function recordRoommatePayment(input: RoommatePaymentInput): Promise<RoommatePaymentResult> {
  const { payerName, amount, paymentMethod, notes } = input;
  if (!(amount > 0)) throw new Error('Amount must be greater than zero');

  await createRoommateSettlement({
    payer_name: payerName,
    payee_name: 'You',
    amount,
    currency: 'KES',
    payment_method: paymentMethod,
    notes,
    settlement_date: new Date(),
  } as any);

  const appliedToSplits = await applyToSplitParticipants(payerName, amount);
  if (appliedToSplits > 0) await applyToMirrorDebts(payerName, appliedToSplits, true);

  const leftover = amount - appliedToSplits;
  const appliedToStandaloneDebts = leftover > EPSILON
    ? await applyToStandaloneDebts(payerName, leftover, paymentMethod, notes)
    : 0;

  return {
    appliedToSplits,
    appliedToStandaloneDebts,
    unallocated: Math.max(0, amount - appliedToSplits - appliedToStandaloneDebts),
  };
}

/** "Mark Paid" on a single split row: settle it and mirror the change on debts. */
export async function markParticipantPaid(participantId: string): Promise<void> {
  const { data: part, error } = await supabase
    .from('split_participants')
    .select('id, participant_name, amount_owed, amount_paid')
    .eq('id', participantId)
    .single();
  if (error) throw error;

  const remaining = Number(part.amount_owed) - Number(part.amount_paid || 0);
  const { error: upErr } = await supabase
    .from('split_participants')
    .update({ amount_paid: part.amount_owed, is_settled: true, settled_at: new Date().toISOString() })
    .eq('id', participantId);
  if (upErr) throw upErr;

  if (remaining > EPSILON) await applyToMirrorDebts(part.participant_name, remaining, true);
}

/** Settle a debt from the Debts tab, keeping split balances in step. */
export async function settleDebtWithSync(
  debt: Debt,
  amount: number,
  paymentMethod?: string,
  notes?: string,
): Promise<void> {
  if (isSplitMirrorDebt(debt)) {
    const applied = await applyToMirrorDebtById(debt, amount);
    if (debt.is_owed_to_me && applied > 0) await applyToSplitParticipants(debt.person_name, applied);
    return;
  }
  await createDebtSettlement({
    debt_id: debt.id,
    amount,
    payment_method: paymentMethod ?? null,
    notes: notes ?? null,
    settled_at: new Date().toISOString(),
  });
}

async function applyToMirrorDebtById(debt: Debt, amount: number): Promise<number> {
  const applied = Math.min(Number(debt.amount), amount);
  const left = Number(debt.amount) - applied;
  const { error } = await supabase
    .from('debts')
    .update({ amount: left, status: left <= EPSILON ? 'settled' : 'partially_paid' })
    .eq('id', debt.id);
  if (error) throw error;
  return applied;
}
