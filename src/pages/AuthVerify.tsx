import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, XCircle, Loader2, Mail, Shield } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Status = 'checking' | 'success' | 'error';

const AuthVerify = () => {
  const [status, setStatus] = useState<Status>('checking');
  const [email, setEmail] = useState<string | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const check = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (cancelled) return;
        if (error) {
          setErrorMsg(error.message);
          setStatus('error');
          return;
        }
        if (!data.user) {
          setErrorMsg('No authenticated session found. Please sign in with Google.');
          setStatus('error');
          return;
        }
        setEmail(data.user.email ?? null);
        setProvider(
          (data.user.app_metadata?.provider as string | undefined) ??
            (data.user.identities?.[0]?.provider as string | undefined) ??
            'unknown'
        );
        setStatus('success');
      } catch (e: any) {
        if (cancelled) return;
        setErrorMsg(e?.message ?? 'Unexpected error');
        setStatus('error');
      }
    };

    check();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-background via-background to-primary/10">
      <Card className="w-full max-w-md glass-strong">
        <CardHeader className="text-center space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Shield className="w-7 h-7 text-primary" />
          </div>
          <CardTitle className="text-2xl">OAuth Verification</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {status === 'checking' && (
            <div className="flex flex-col items-center gap-3 py-6">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Verifying your session…</p>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-xl bg-green-500/10 border border-green-500/20">
                <CheckCircle2 className="w-6 h-6 text-green-600 shrink-0" />
                <div>
                  <p className="font-semibold text-green-700 dark:text-green-400">
                    Redirect completed
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Google OAuth flow finished successfully.
                  </p>
                </div>
              </div>

              <div className="space-y-3 p-4 rounded-xl bg-muted/50 border">
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground">Connected email</p>
                    <p className="font-medium truncate">{email ?? '—'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Shield className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Provider</p>
                    <p className="font-medium capitalize">{provider}</p>
                  </div>
                </div>
              </div>

              <Button asChild className="w-full">
                <Link to="/">Continue to app</Link>
              </Button>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/20">
                <XCircle className="w-6 h-6 text-destructive shrink-0" />
                <div>
                  <p className="font-semibold text-destructive">Verification failed</p>
                  <p className="text-xs text-muted-foreground break-words">{errorMsg}</p>
                </div>
              </div>
              <Button asChild variant="outline" className="w-full">
                <Link to="/auth">Back to sign in</Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthVerify;
