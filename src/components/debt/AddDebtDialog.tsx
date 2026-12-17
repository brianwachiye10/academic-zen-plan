import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Plus } from 'lucide-react';
import { createDebt } from '@/services/debtService';
import { toast } from 'sonner';

interface AddDebtDialogProps {
  onSuccess: () => void;
}

export const AddDebtDialog = ({ onSuccess }: AddDebtDialogProps) => {
  const [open, setOpen] = useState(false);
  const [isOwedToMe, setIsOwedToMe] = useState(true);
  const [formData, setFormData] = useState({
    person_name: '',
    original_amount: '',
    description: '',
    due_date: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await createDebt({
        person_name: formData.person_name,
        original_amount: parseFloat(formData.original_amount),
        description: formData.description || null,
        due_date: formData.due_date || null,
        is_owed_to_me: isOwedToMe
      });

      toast.success('Debt recorded successfully');
      setOpen(false);
      setFormData({ person_name: '', original_amount: '', description: '', due_date: '' });
      onSuccess();
    } catch (error) {
      console.error('Error creating debt:', error);
      toast.error('Failed to record debt');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus size={16} className="mr-2" />
          Record Debt
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto touch-manipulation">
        <DialogHeader>
          <DialogTitle className="text-lg md:text-xl">Record New Debt</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
          <div>
            <Label>Type</Label>
            <RadioGroup value={isOwedToMe ? 'owed-to-me' : 'i-owe'} onValueChange={(v) => setIsOwedToMe(v === 'owed-to-me')}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="owed-to-me" id="owed-to-me" />
                <Label htmlFor="owed-to-me" className="cursor-pointer">Someone owes me</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="i-owe" id="i-owe" />
                <Label htmlFor="i-owe" className="cursor-pointer">I owe someone</Label>
              </div>
            </RadioGroup>
          </div>

          <div>
            <Label htmlFor="person_name">Person Name *</Label>
            <Input
              id="person_name"
              value={formData.person_name}
              onChange={(e) => setFormData({ ...formData, person_name: e.target.value })}
              placeholder="Enter name"
              required
            />
          </div>

          <div>
            <Label htmlFor="amount">Amount (KES) *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              value={formData.original_amount}
              onChange={(e) => setFormData({ ...formData, original_amount: e.target.value })}
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Optional notes"
              rows={2}
            />
          </div>

          <div>
            <Label htmlFor="due_date">Due Date (Optional)</Label>
            <Input
              id="due_date"
              type="date"
              value={formData.due_date}
              onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
            />
          </div>

          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Recording...' : 'Record Debt'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
