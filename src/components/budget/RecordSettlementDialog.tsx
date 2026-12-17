import { useState } from 'react';
import { CheckCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { Roommate } from '@/types';
import { recordRoommatePayment } from '@/services/balanceService';
import { formatKES } from '@/lib/currency';

interface RecordSettlementDialogProps {
  roommates: Roommate[];
  /** Outstanding amount each person owes you (name -> KES), used as a hint. */
  owedByName?: Record<string, number>;
  onSuccess: () => void | Promise<void>;
}

export const RecordSettlementDialog = ({ roommates, owedByName = {}, onSuccess }: RecordSettlementDialogProps) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [payer, setPayer] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('mobile_money');
  const [notes, setNotes] = useState('');

  const owed = payer ? owedByName[payer] ?? 0 : 0;

  const reset = () => {
    setPayer('');
    setAmount('');
    setPaymentMethod('mobile_money');
    setNotes('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = parseFloat(amount);
    if (!payer || !(value > 0)) {
      toast({ title: 'Choose who paid and enter an amount', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const result = await recordRoommatePayment({
        payerName: payer,
        amount: value,
        paymentMethod,
        notes: notes || undefined,
      });
      await onSuccess();
      setOpen(false);
      reset();
      toast({
        title: 'Payment recorded',
        description: result.unallocated > 0
          ? `${formatKES(result.unallocated)} was more than ${payer} owed and was logged as an extra payment.`
          : `Balances for ${payer} were updated.`,
      });
    } catch (error) {
      console.error('Error recording settlement:', error);
      toast({ title: 'Error recording settlement', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <CheckCircle size={20} className="mr-2" />
          Record Payment
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto touch-manipulation">
        <DialogHeader>
          <DialogTitle>Record Payment</DialogTitle>
          <DialogDescription>
            Record a payment received from a roommate. Their split balances and any matching open debts are updated together.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Who Paid</Label>
            <Select value={payer} onValueChange={setPayer}>
              <SelectTrigger>
                <SelectValue placeholder="Select roommate" />
              </SelectTrigger>
              <SelectContent className="bg-background z-50">
                {roommates.filter(r => r.is_active).map(r => (
                  <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {payer && (
              <p className="text-xs text-muted-foreground mt-1">
                {owed > 0 ? `Currently owes you ${formatKES(owed)}` : 'Nothing outstanding for this person'}
              </p>
            )}
          </div>
          <div>
            <Label>Amount (KES)</Label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <Label>Payment Method</Label>
            <Select value={paymentMethod} onValueChange={setPaymentMethod}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-background z-50">
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                <SelectItem value="mobile_money">M-Pesa</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Notes (Optional)</Label>
            <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add any notes..." />
          </div>
          <Button type="submit" className="w-full" disabled={saving}>
            {saving ? 'Recording...' : 'Record Payment'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
