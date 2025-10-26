'use server';

/**
 * @fileOverview A flow that summarizes attendance reports to identify trends and issues.
 *
 * - summarizeAttendanceReport - A function that generates a summary of attendance trends.
 * - SummarizeAttendanceReportInput - The input type for the summarizeAttendanceReport function.
 * - SummarizeAttendanceReportOutput - The return type for the summarizeAttendanceReport function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeAttendanceReportInputSchema = z.object({
  attendanceRecords: z.string().describe('A JSON string representing the attendance records, including student names, dates, and attendance status.'),
});
export type SummarizeAttendanceReportInput = z.infer<typeof SummarizeAttendanceReportInputSchema>;

const SummarizeAttendanceReportOutputSchema = z.object({
  summary: z.string().describe('A summary of attendance trends, including days with the highest absence rates and overall attendance percentage.'),
});
export type SummarizeAttendanceReportOutput = z.infer<typeof SummarizeAttendanceReportOutputSchema>;

export async function summarizeAttendanceReport(input: SummarizeAttendanceReportInput): Promise<SummarizeAttendanceReportOutput> {
  return summarizeAttendanceReportFlow(input);
}

const prompt = ai.definePrompt({
  name: 'summarizeAttendanceReportPrompt',
  input: {schema: SummarizeAttendanceReportInputSchema},
  output: {schema: SummarizeAttendanceReportOutputSchema},
  prompt: `You are an AI assistant that analyzes attendance records and provides a summary of attendance trends.

  Analyze the following attendance records and identify trends, such as days with the highest absence rates and the overall attendance percentage.

  Attendance Records: {{{attendanceRecords}}}

  Provide a concise summary of these trends.
  `,
});

const summarizeAttendanceReportFlow = ai.defineFlow(
  {
    name: 'summarizeAttendanceReportFlow',
    inputSchema: SummarizeAttendanceReportInputSchema,
    outputSchema: SummarizeAttendanceReportOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
