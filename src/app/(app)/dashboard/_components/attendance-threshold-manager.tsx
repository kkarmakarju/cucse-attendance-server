
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useBatch } from '@/context/batch-context';
import { supabase } from '@/lib/supabase/client';
import { AlertTriangle, Save } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import { Input } from '@/components/ui/input';
import { debounce } from 'lodash';

export function AttendanceThresholdManager() {
  const { selectedBatch, setSelectedBatch } = useBatch();
  const [threshold, setThreshold] = useState(75);
  const { toast } = useToast();

  useEffect(() => {
    if (selectedBatch) {
      setThreshold(selectedBatch.min_attendance_percentage || 75);
    }
  }, [selectedBatch]);

  const handleThresholdChange = (value: number) => {
    if (isNaN(value)) return;
    const newThreshold = Math.max(0, Math.min(100, value));
    setThreshold(newThreshold);
  };

  const handleSaveThreshold = async () => {
    if (!selectedBatch) return;

    const { data, error } = await supabase
      .from('batches')
      .update({ min_attendance_percentage: threshold })
      .eq('id', selectedBatch.id)
      .select()
      .single();
    
    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error Saving Threshold',
        description: error.message,
      });
    } else if (data) {
      setSelectedBatch(data);
      toast({
        title: 'Threshold Saved',
        description: `Minimum attendance for ${selectedBatch.name} is now ${threshold}%.`,
      });
    }
  };
  
  if (!selectedBatch) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Attendance Warning Threshold</CardTitle>
        <CardDescription>
          Set the minimum required attendance percentage. Students below this threshold will be flagged.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col space-y-4">
            <div className="flex items-center space-x-4">
                <Slider
                    value={[threshold]}
                    onValueChange={(value) => handleThresholdChange(value[0])}
                    max={100}
                    step={1}
                    className="w-full"
                />
                <Input
                    type="number"
                    value={threshold}
                    onChange={(e) => handleThresholdChange(parseInt(e.target.value))}
                    className="w-24 text-center font-bold text-lg"
                    min="0"
                    max="100"
                />
                 <span className="text-lg font-bold">%</span>
            </div>
            <div className="flex items-center text-sm text-muted-foreground p-3 bg-muted rounded-md">
                <AlertTriangle className="h-5 w-5 mr-3 text-destructive" />
                <span>
                    Students on the roster with attendance below <strong>{threshold}%</strong> will be highlighted with a warning.
                </span>
            </div>
        </div>
      </CardContent>
       <CardFooter className="border-t px-6 py-4">
        <Button onClick={handleSaveThreshold}>
          <Save className="mr-2 h-4 w-4" />
          Save Threshold
        </Button>
      </CardFooter>
    </Card>
  );
}
