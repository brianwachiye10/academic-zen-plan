import { Card } from '@/components/ui/card';
import { Debt } from '@/services/debtService';
import { format } from 'date-fns';
import { History, DollarSign, Calendar } from 'lucide-react';

interface DebtHistoryProps {
  debts: Debt[];
}

export const DebtHistory = ({ debts }: DebtHistoryProps) => {
  const debtsWithSettlements = debts.filter(d => d.settlements && d.settlements.length > 0);

  if (debtsWithSettlements.length === 0) {
    return (
      <Card className="p-8 text-center">
        <History className="mx-auto mb-4 text-muted-foreground" size={48} />
        <p className="text-muted-foreground">No settlement history yet.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {debtsWithSettlements.map(debt => (
        <Card key={debt.id} className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="font-semibold">{debt.person_name}</h3>
              <p className="text-sm text-muted-foreground">{debt.description}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-muted-foreground">Original Amount</p>
              <p className="font-semibold">KES {Number(debt.original_amount).toFixed(2)}</p>
            </div>
          </div>

          <div className="border-t pt-3 space-y-2">
            <p className="text-sm font-medium mb-2">Payment History:</p>
            {debt.settlements?.map(settlement => (
              <div key={settlement.id} className="flex items-center justify-between py-2 px-3 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  <DollarSign size={16} className="text-success" />
                  <div>
                    <p className="font-medium">KES {Number(settlement.amount).toFixed(2)}</p>
                    {settlement.payment_method && (
                      <p className="text-xs text-muted-foreground">{settlement.payment_method}</p>
                    )}
                    {settlement.notes && (
                      <p className="text-xs text-muted-foreground italic">{settlement.notes}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar size={12} />
                  {format(new Date(settlement.settled_at), 'MMM dd, yyyy')}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Remaining Balance:</span>
            <span className="font-semibold text-lg">
              KES {Number(debt.amount).toFixed(2)}
            </span>
          </div>
        </Card>
      ))}
    </div>
  );
};
