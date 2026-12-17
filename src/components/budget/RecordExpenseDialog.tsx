import { useCallback, useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Plus, UserPlus, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { recordExpense, type ExpenseRecord } from '@/services/expenseService';
import { getRoommates } from '@/services/roommateService';

interface Roommate {
  id: string;
  name: string;
}

interface RecordExpenseDialogProps {
  onSuccess: () => void;
}

export const RecordExpenseDialog = ({ onSuccess }: RecordExpenseDialogProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [roommates, setRoommates] = useState<Roommate[]>([]);
  
  const [formData, setFormData] = useState({
    amount: '',
    description: '',
    category: 'food',
    date: new Date().toISOString().split('T')[0],
    paidBy: 'You',
    paidByRoommateId: null as string | null,
    isShared: false,
    splitMethod: 'equal' as 'equal' | 'custom',
    notes: ''
  });

  const [participants, setParticipants] = useState<Array<{
    name: string;
    roommateId: string | null;
    amount: number;
  }>>([]);

  useEffect(() => {
    if (open) {
      loadRoommates();
    }
  }, [open]);

  const loadRoommates = async () => {
    try {
      const data = await getRoommates();
      setRoommates(data);
    } catch (error) {
      console.error('Error loading roommates:', error);
    }
  };

  const addParticipant = () => {
    setParticipants([...participants, { name: '', roommateId: null, amount: 0 }]);
  };

  const removeParticipant = (index: number) => {
    setParticipants(participants.filter((_, i) => i !== index));
  };

  const updateParticipant = (index: number, field: string, value: any) => {
    const updated = [...participants];
    updated[index] = { ...updated[index], [field]: value };
    setParticipants(updated);
  };

  const calculateEqualSplit = useCallback(() => {
    const amount = parseFloat(formData.amount);
    if (isNaN(amount) || participants.length === 0) return;

    const perPerson = amount / participants.length;
    setParticipants(current =>
      current.map(participant => ({ ...participant, amount: perPerson }))
    );
  }, [formData.amount, participants.length]);

  useEffect(() => {
    if (formData.splitMethod === 'equal' && participants.length > 0) {
      calculateEqualSplit();
    }
  }, [calculateEqualSplit, formData.splitMethod, participants.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast({ title: "Invalid amount", variant: "destructive" });
      return;
    }

    if (formData.isShared && participants.length === 0) {
      toast({ title: "Add at least one participant", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const expense: ExpenseRecord = {
        amount: parseFloat(formData.amount),
        description: formData.description,
        category: formData.category,
        date: formData.date,
        paidBy: formData.paidBy,
        paidByRoommateId: formData.paidByRoommateId,
        isShared: formData.isShared,
        splitMethod: formData.splitMethod,
        notes: formData.notes,
        participants: participants
      };

      await recordExpense(expense);
      
      toast({ title: "Expense recorded successfully!" });
      
      // Reset form
      setFormData({
        amount: '',
        description: '',
        category: 'food',
        date: new Date().toISOString().split('T')[0],
        paidBy: 'You',
        paidByRoommateId: null,
        isShared: false,
        splitMethod: 'equal',
        notes: ''
      });
      setParticipants([]);
      setOpen(false);
      onSuccess();
    } catch (error) {
      console.error('Error recording expense:', error);
      toast({ title: "Failed to record expense", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full sm:w-auto">
          <Plus className="mr-2" size={18} />
          Record Expense
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto touch-manipulation">
        <DialogHeader>
          <DialogTitle>Record New Expense</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Amount (KES)</Label>
              <Input
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
            
            <div>
              <Label>Category</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData({ ...formData, category: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-background z-50">
                  <SelectItem value="food">Food & Dining</SelectItem>
                  <SelectItem value="utilities">Utilities</SelectItem>
                  <SelectItem value="rent">Rent</SelectItem>
                  <SelectItem value="transport">Transport</SelectItem>
                  <SelectItem value="entertainment">Entertainment</SelectItem>
                  <SelectItem value="shopping">Shopping</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Description</Label>
            <Input
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="What was this expense for?"
              required
            />
          </div>

          <div>
            <Label>Date</Label>
            <Input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>

          <div>
            <Label>Paid By</Label>
            <Select
              value={formData.paidBy}
              onValueChange={(v) => {
                const roommate = roommates.find(r => r.name === v);
                setFormData({
                  ...formData,
                  paidBy: v,
                  paidByRoommateId: roommate?.id || null
                });
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-background z-50">
                <SelectItem value="You">You</SelectItem>
                {roommates.map(r => (
                  <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="isShared"
              checked={formData.isShared}
              onCheckedChange={(checked) => setFormData({ ...formData, isShared: !!checked })}
            />
            <Label htmlFor="isShared" className="cursor-pointer">
              This is a shared expense
            </Label>
          </div>

          {formData.isShared && (
            <>
              <div>
                <Label>Split Method</Label>
                <Select
                  value={formData.splitMethod}
                  onValueChange={(v: 'equal' | 'custom') => setFormData({ ...formData, splitMethod: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-background z-50">
                    <SelectItem value="equal">Split Equally</SelectItem>
                    <SelectItem value="custom">Custom Amounts</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <Label>Participants</Label>
                  <Button type="button" variant="outline" size="sm" onClick={addParticipant}>
                    <UserPlus size={16} className="mr-1" />
                    Add
                  </Button>
                </div>

                {participants.map((p, i) => (
                  <div key={i} className="flex gap-2 items-center">
                    <Select
                      value={p.name || undefined}
                      onValueChange={(v) => {
                        const roommate = roommates.find(r => r.name === v);
                        updateParticipant(i, 'name', v);
                        updateParticipant(i, 'roommateId', roommate?.id || null);
                      }}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select person" />
                      </SelectTrigger>
                      <SelectContent className="bg-background z-50">
                        <SelectItem value="You">You</SelectItem>
                        {roommates.map(r => (
                          <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    {formData.splitMethod === 'custom' && (
                      <Input
                        type="number"
                        step="0.01"
                        className="w-28"
                        value={p.amount || ''}
                        onChange={(e) => updateParticipant(i, 'amount', parseFloat(e.target.value) || 0)}
                        placeholder="Amount"
                      />
                    )}
                    
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeParticipant(i)}
                    >
                      <X size={16} />
                    </Button>
                  </div>
                ))}
              </div>

              <div>
                <Label>Notes (Optional)</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Any additional notes..."
                  rows={2}
                />
              </div>
            </>
          )}

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Recording...' : 'Record Expense'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
