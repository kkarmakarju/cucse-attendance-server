import * as React from 'react';
import { Bot } from 'lucide-react';

export function Logo(props: React.SVGProps<SVGSVGElement>) {
  return (
    <div className="flex items-center gap-3 py-2" >
        <div className="p-2 bg-primary rounded-lg">
            <Bot className="h-6 w-6 text-primary-foreground" />
        </div>
        <span className="text-xl font-bold tracking-tight whitespace-nowrap">Smart Attendance</span>
    </div>
  );
}
