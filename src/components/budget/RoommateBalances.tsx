import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Users, TrendingUp, TrendingDown } from 'lucide-react';
import { getRoommateBalances } from '@/services/expenseService';

export const RoommateBalances = () => {
  const [balances, setBalances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBalances();
  }, []);

  const loadBalances = async () => {
    try {
      const data = await getRoommateBalances();
      setBalances(data);
    } catch (error) {
      console.error('Error loading balances:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card className="p-6 animate-pulse">
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 bg-muted rounded" />
          ))}
        </div>
      </Card>
    );
  }

  if (balances.length === 0) {
    return (
      <Card className="p-8 text-center">
        <Users className="mx-auto mb-3 text-muted-foreground" size={48} />
        <p className="text-muted-foreground">No roommate balances yet</p>
        <p className="text-sm text-muted-foreground mt-1">
          Add roommates and record shared expenses to see balances
        </p>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {balances.map((balance, index) => (
        <Card key={index} className="p-4 hover:shadow-lg transition-shadow">
          <div className="flex items-start gap-3">
            <Avatar className="h-12 w-12 flex-shrink-0">
              <AvatarFallback className="bg-primary/10 text-primary">
                {balance.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{balance.name}</p>
              <div className="flex items-center gap-2 mt-1">
                {balance.balance > 0 ? (
                  <TrendingUp size={16} className="text-success flex-shrink-0" />
                ) : (
                  <TrendingDown size={16} className="text-destructive flex-shrink-0" />
                )}
                <p className={`text-lg font-bold ${balance.balance >= 0 ? 'text-success' : 'text-destructive'}`}>
                  KES {Math.abs(balance.balance).toFixed(2)}
                </p>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {balance.balance >= 0 ? 'Owes you' : 'You owe'}
              </p>
              <div className="flex gap-2 mt-2">
                <Badge variant="outline" className="text-xs">
                  {balance.pendingCount} pending
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {balance.settledCount} settled
                </Badge>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
