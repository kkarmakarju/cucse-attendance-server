
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { useBatch } from '@/context/batch-context';
import { supabase } from '@/lib/supabase/client';
import { generateBatchCode } from '@/lib/utils';
import { Copy, Gift } from 'lucide-react';

export function BatchCodeManager() {
  const { selectedBatch, setSelectedBatch } = useBatch();
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (selectedBatch) {
      setCode(selectedBatch.code);
    }
  }, [selectedBatch]);

  const handleGenerateCode = async () => {
    if (!selectedBatch) return;
    setLoading(true);

    const newCode = generateBatchCode();
    const { data, error } = await supabase
      .from('batches')
      .update({ code: newCode })
      .eq('id', selectedBatch.id)
      .select()
      .single();

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error Generating Code',
        description: error.message,
      });
    } else if (data) {
      setCode(newCode);
      setSelectedBatch(data);
      toast({
        title: 'Code Generated!',
        description: 'Students can now use this code to join your batch.',
      });
    }

    setLoading(false);
  };

  const handleCopyCode = () => {
    if (!code) return;
    navigator.clipboard.writeText(code);
    toast({
      title: 'Code Copied',
      description: 'The batch code has been copied to your clipboard.',
    });
  };
  
  if (!selectedBatch) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Batch Code</CardTitle>
        <CardDescription>
          Share this code with your students to allow them to join this batch.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {code ? (
          <div className="flex w-full items-center space-x-2">
            <Input type="text" value={code} readOnly className="font-mono text-center text-lg tracking-widest" />
            <Button type="button" size="icon" onClick={handleCopyCode}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Button onClick={handleGenerateCode} disabled={loading}>
            <Gift className="mr-2 h-4 w-4" />
            {loading ? 'Generating...' : 'Generate Batch Code'}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
