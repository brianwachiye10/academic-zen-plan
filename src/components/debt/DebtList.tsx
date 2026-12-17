import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Debt, deleteDebt } from '@/services/debtService';
import { format } from 'date-fns';
import { Trash2, Search, DollarSign } from 'lucide-react';
import { toast } from 'sonner';
import { SettleDebtDialog } from './SettleDebtDialog';

import { formatKES } from '@/lib/currency';
interface DebtListProps {
  debts: Debt[];
  onUpdate: () => void;
}

export const DebtList = ({ debts, onUpdate }: DebtListProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const filteredDebts = debts.filter(debt => {
    const matchesSearch = debt.person_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          debt.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || debt.status === statusFilter;
    const matchesType = typeFilter === 'all' || 
                        (typeFilter === 'owed-to-me' && debt.is_owed_to_me) ||
                        (typeFilter === 'i-owe' && !debt.is_owed_to_me);
    return matchesSearch && matchesStatus && matchesType;
  });

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this debt record?')) return;
    
    try {
      await deleteDebt(id);
      toast.success('Debt deleted successfully');
      onUpdate();
    } catch (error) {
      console.error('Error deleting debt:', error);
      toast.error('Failed to delete debt');
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'outline'> = {
      pending: 'default',
      partially_paid: 'secondary',
      settled: 'outline'
    };
    return <Badge variant={variants[status]}>{status.replace('_', ' ')}</Badge>;
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card className="p-3 md:p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={16} />
            <Input
              placeholder="Search by name or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent className="bg-background z-50">
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="partially_paid">Partially Paid</SelectItem>
              <SelectItem value="settled">Settled</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by type" />
            </SelectTrigger>
            <SelectContent className="bg-background z-50">
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="owed-to-me">Owed to Me</SelectItem>
              <SelectItem value="i-owe">I Owe</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Debt Cards */}
      <div className="space-y-3">
        {filteredDebts.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground">No debts found matching your filters.</p>
          </Card>
        ) : (
          filteredDebts.map(debt => (
            <Card key={debt.id} className="p-3 md:p-4">
              <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
                <div className="flex-1 w-full sm:w-auto">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <h3 className="font-semibold text-base md:text-lg">{debt.person_name}</h3>
                    {getStatusBadge(debt.status)}
                    <Badge variant={debt.is_owed_to_me ? 'default' : 'secondary'}>
                      {debt.is_owed_to_me ? 'Owes Me' : 'I Owe'}
                    </Badge>
                  </div>
                  
                  {debt.description && (
                    <p className="text-sm text-muted-foreground mb-2">{debt.description}</p>
                  )}
                  
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs md:text-sm">
                    <div className="flex items-center gap-1">
                      <DollarSign size={14} className="shrink-0" />
                      <span className="font-semibold">
                        {formatKES(Number(debt.amount))}
                      </span>
                      {debt.status !== 'pending' && (
                        <span className="text-muted-foreground">
                          / {formatKES(Number(debt.original_amount))}
                        </span>
                      )}
                    </div>
                    
                    {debt.due_date && (
                      <span className="text-muted-foreground">
                        Due: {format(new Date(debt.due_date), 'MMM dd, yyyy')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 w-full sm:w-auto justify-end">
                  {debt.status !== 'settled' && (
                    <SettleDebtDialog debt={debt} onSuccess={onUpdate} />
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(debt.id)}
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
