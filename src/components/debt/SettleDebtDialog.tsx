import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { DollarSign } from 'lucide-react';
import { Debt } from '@/services/debtService';
import { settleDebtWithSync } from '@/services/balanceService';
import { toast } from '@/hooks/use-toast';

import { formatKES } from '@/lib/currency';
interface SettleDebtDialogProps {
  debt: Debt;
  onSuccess: () => void;
}

export const SettleDebtDialog = ({ debt, onSuccess }: SettleDebtDialogProps) => {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({
    amount: '',
    payment_method: '',
    notes: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const amount = parseFloat(formData.amount);
    if (amount <= 0 || amount > Number(debt.amount)) {
      setLoading(false);
      return;
    }

    try {
      await settleDebtWithSync(
        debt,
        amount,
        formData.payment_method || undefined,
        formData.notes || undefined
      );

      setOpen(false);
      setFormData({ amount: '', payment_method: '', notes: '' });
      onSuccess();
      toast({ title: 'Payment recorded' });
    } catch (error) {
      console.error('Error settling debt:', error);
      toast({ title: 'Failed to record payment', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <DollarSign size={14} className="mr-1" />
          Settle
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto touch-manipulation">
        <DialogHeader>
          <DialogTitle className="text-lg md:text-xl">Record Payment</DialogTitle>
        </DialogHeader>
        <div className="mb-3 md:mb-4 p-3 bg-muted rounded-lg">
          <p className="text-xs md:text-sm text-muted-foreground">Outstanding Amount</p>
          <p className="text-lg md:text-xl font-bold">{formatKES(Number(debt.amount))}</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
          <div>
            <Label htmlFor="amount">Payment Amount (KES) *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              max={Number(debt.amount)}
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              placeholder="0.00"
              required
            />
            <p className="text-xs text-muted-foreground mt-1">
              Maximum: {formatKES(Number(debt.amount))}
            </p>
          </div>

          <div>
            <Label htmlFor="payment_method">Payment Method</Label>
            <Input
              id="payment_method"
              value={formData.payment_method}
              onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
              placeholder="e.g., M-Pesa, Cash, Bank Transfer"
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Optional notes"
              rows={2}
            />
          </div>

          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Recording...' : 'Record Payment'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
