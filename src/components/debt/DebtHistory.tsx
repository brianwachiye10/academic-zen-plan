import { Card } from '@/components/ui/card';
import { Debt } from '@/services/debtService';
import { format } from 'date-fns';
import { History, DollarSign, Calendar } from 'lucide-react';

import { formatKES } from '@/lib/currency';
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
    <div className="space-y-3 md:space-y-4">
      {debtsWithSettlements.map(debt => (
        <Card key={debt.id} className="p-3 md:p-4">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-3">
            <div className="flex-1">
              <h3 className="font-semibold text-base md:text-lg">{debt.person_name}</h3>
              <p className="text-xs md:text-sm text-muted-foreground">{debt.description}</p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs md:text-sm text-muted-foreground">Original Amount</p>
              <p className="font-semibold text-sm md:text-base">{formatKES(Number(debt.original_amount))}</p>
            </div>
          </div>

          <div className="border-t pt-3 space-y-2">
            <p className="text-xs md:text-sm font-medium mb-2">Payment History:</p>
            {debt.settlements?.map(settlement => (
              <div key={settlement.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 py-2 px-3 bg-muted rounded-lg">
                <div className="flex items-start gap-2 sm:gap-3 flex-1">
                  <DollarSign size={16} className="text-success shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm md:text-base">{formatKES(Number(settlement.amount))}</p>
                    {settlement.payment_method && (
                      <p className="text-xs text-muted-foreground">{settlement.payment_method}</p>
                    )}
                    {settlement.notes && (
                      <p className="text-xs text-muted-foreground italic truncate">{settlement.notes}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
                  <Calendar size={12} />
                  {format(new Date(settlement.settled_at), 'MMM dd, yyyy')}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Remaining Balance:</span>
            <span className="font-semibold text-lg">
              {formatKES(Number(debt.amount))}
            </span>
          </div>
        </Card>
      ))}
    </div>
  );
};
