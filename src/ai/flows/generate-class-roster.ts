'use server';

/**
 * @fileOverview A class roster generation AI agent.
 *
 * - generateClassRoster - A function that generates a class roster from a text prompt.
 * - GenerateClassRosterInput - The input type for the generateClassRoster function.
 * - GenerateClassRosterOutput - The return type for the generateClassRoster function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateClassRosterInputSchema = z.object({
  textPrompt: z
    .string()
    .describe(
      'A text prompt containing a list of student names and IDs, or instructions to generate them.'
    ),
});
export type GenerateClassRosterInput = z.infer<typeof GenerateClassRosterInputSchema>;

const GenerateClassRosterOutputSchema = z.object({
  roster: z.array(
    z.object({
      studentName: z.string().describe('The name of the student.'),
      studentId: z.string().describe('The ID of the student.'),
      department: z.string().describe('The department of the student.'),
    })
  ).describe('An array of student objects, each containing a student name, ID, and department.'),
});
export type GenerateClassRosterOutput = z.infer<typeof GenerateClassRosterOutputSchema>;

export async function generateClassRoster(input: GenerateClassRosterInput): Promise<GenerateClassRosterOutput> {
  return generateClassRosterFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateClassRosterPrompt',
  input: {schema: GenerateClassRosterInputSchema},
  output: {schema: GenerateClassRosterOutputSchema},
  prompt: `You are a helpful assistant that generates class rosters in JSON format.

  Given the following text prompt, generate a class roster with student names, IDs, and departments.
  The department should be a simple, clean string related to the class described in the prompt (e.g., "Computer Science", "Physics").

  Text Prompt: {{{textPrompt}}}

  Ensure that the output is a JSON array of student objects, each containing a studentName, studentId, and department field.
  If there is any ambiguity about the student id, make a reasonable determination.
  If the text prompt only contains student names, create a unique student id for each student.
  Do not include any extra characters or formatting in the department name field.`,
});

const generateClassRosterFlow = ai.defineFlow(
  {
    name: 'generateClassRosterFlow',
    inputSchema: GenerateClassRosterInputSchema,
    outputSchema: GenerateClassRosterOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
