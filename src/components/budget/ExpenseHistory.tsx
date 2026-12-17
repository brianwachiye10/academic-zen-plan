import { useCallback, useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Search, Receipt, Users, User, Trash2 } from 'lucide-react';
import { getExpenseHistory, deleteExpenseSplit } from '@/services/expenseService';
import { format } from 'date-fns';
import { toast } from 'sonner';

import { formatKES } from '@/lib/currency';
export const ExpenseHistory = () => {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<string | null>(null);

  useEffect(() => {
    loadExpenses();
  }, []);

  const loadExpenses = async () => {
    try {
      const data = await getExpenseHistory();
      setExpenses(data);
    } catch (error) {
      console.error('Error loading expenses:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterExpenses = useCallback(() => {
    let filtered = [...expenses];

    if (searchTerm) {
      filtered = filtered.filter(e => 
        e.notes?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.paid_by?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (typeFilter === 'shared') {
      filtered = filtered.filter(e => e.is_shared);
    } else if (typeFilter === 'personal') {
      filtered = filtered.filter(e => !e.is_shared);
    }

    setFilteredExpenses(filtered);
  }, [expenses, searchTerm, typeFilter]);

  useEffect(() => {
    filterExpenses();
  }, [filterExpenses]);

  const handleDeleteClick = (expenseId: string) => {
    setExpenseToDelete(expenseId);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!expenseToDelete) return;

    try {
      await deleteExpenseSplit(expenseToDelete);
      toast.success('Expense deleted successfully');
      loadExpenses();
    } catch (error) {
      console.error('Error deleting expense:', error);
      toast.error('Failed to delete expense');
    } finally {
      setDeleteDialogOpen(false);
      setExpenseToDelete(null);
    }
  };

  if (loading) {
    return (
      <Card className="p-6">
        <div className="animate-pulse space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded" />
          ))}
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={18} />
            <Input
              placeholder="Search expenses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-background z-50">
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="shared">Shared</SelectItem>
              <SelectItem value="personal">Personal</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      <div className="space-y-3">
        {filteredExpenses.length === 0 ? (
          <Card className="p-8 text-center">
            <Receipt className="mx-auto mb-3 text-muted-foreground" size={48} />
            <p className="text-muted-foreground">No expenses found</p>
          </Card>
        ) : (
          filteredExpenses.map((expense) => (
            <Card key={expense.id} className="p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    {expense.is_shared ? (
                      <Users size={16} className="text-primary flex-shrink-0" />
                    ) : (
                      <User size={16} className="text-muted-foreground flex-shrink-0" />
                    )}
                    <p className="font-medium truncate">{expense.notes || 'Expense'}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <span>Paid by: {expense.paid_by || 'Unknown'}</span>
                    <span>•</span>
                    <span>{format(new Date(expense.created_at), 'MMM d, yyyy')}</span>
                    {expense.is_shared && (
                      <>
                        <span>•</span>
                        <Badge variant="secondary" className="text-xs">
                          {expense.split_participants?.length || 0} participants
                        </Badge>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-2 flex-shrink-0">
                  <div className="text-right">
                    <p className="text-lg font-bold">
                      {formatKES(Number(expense.total_amount))}
                    </p>
                    <Badge variant={expense.is_shared ? "default" : "outline"} className="text-xs">
                      {expense.split_method === 'equal' ? 'Equal Split' : 'Custom Split'}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteClick(expense.id)}
                    className="h-8 w-8"
                  >
                    <Trash2 size={16} className="text-destructive" />
                  </Button>
                </div>
              </div>
              {expense.is_shared && expense.split_participants && expense.split_participants.length > 0 && (
                <div className="mt-3 pt-3 border-t">
                  <p className="text-xs text-muted-foreground mb-2">Participants:</p>
                  <div className="flex flex-wrap gap-2">
                    {expense.split_participants.map((participant: any) => (
                      <div key={participant.id} className="flex items-center gap-1 text-xs bg-muted px-2 py-1 rounded">
                        <span>{participant.participant_name}</span>
                        <span className="text-muted-foreground">
                          - {formatKES(Number(participant.amount_owed))}
                        </span>
                        {participant.is_settled && (
                          <Badge variant="outline" className="ml-1 text-xs bg-success/10 text-success">
                            Paid
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))
        )}
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Expense</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this expense? This will also remove all associated participant records and related debts. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
