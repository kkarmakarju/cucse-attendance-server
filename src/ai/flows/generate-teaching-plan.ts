'use server';

/**
 * @fileOverview An AI flow to generate a weekly teaching plan.
 *
 * - generateTeachingPlan - A function that creates a teaching plan based on topics and classes per week.
 * - GenerateTeachingPlanInput - The input type for the generateTeachingPlan function.
 * - GenerateTeachingPlanOutput - The return type for the generateTeachingPlan function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateTeachingPlanInputSchema = z.object({
  topics: z.array(z.string()).describe('A list of all topics to be covered in the semester.'),
  classesPerWeek: z.number().describe('The number of classes scheduled per week for this batch.'),
  totalWeeks: z.number().describe('The total number of weeks in the semester.'),
});
export type GenerateTeachingPlanInput = z.infer<typeof GenerateTeachingPlanInputSchema>;

const GenerateTeachingPlanOutputSchema = z.object({
  weeklyPlans: z.array(
    z.object({
      week: z.number().describe('The week number.'),
      topics: z.array(
        z.object({
          id: z.string().describe('A unique identifier for the topic.'),
          title: z.string().describe('The title of the topic to be covered.'),
          objectives: z.string().describe('The learning objectives for this topic.'),
          classes: z.number().describe('The number of classes allocated to this topic.'),
        })
      ).describe('A list of topics and their objectives for the week.'),
    })
  ).describe('The full weekly teaching plan for the semester.'),
});
export type GenerateTeachingPlanOutput = z.infer<typeof GenerateTeachingPlanOutputSchema>;

export async function generateTeachingPlan(input: GenerateTeachingPlanInput): Promise<GenerateTeachingPlanOutput> {
  return generateTeachingPlanFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateTeachingPlanPrompt',
  input: { schema: GenerateTeachingPlanInputSchema },
  output: { schema: GenerateTeachingPlanOutputSchema },
  prompt: `You are an expert curriculum designer. Your task is to create a weekly teaching plan for a semester.

  You will be given a list of topics, the number of classes that happen each week, and the total number of weeks for the semester.
  Distribute the topics evenly and logically across the specified number of weeks.
  For each topic, provide a concise title, a brief learning objective, a unique ID, and an estimated number of classes required to cover the topic.
  The total number of classes for all topics in a week should not exceed the number of classes per week.
  The total number of weeks in the plan must not exceed the provided total weeks.
  Group related topics together in the same week where it makes sense.

  Topics to cover: {{{json topics}}}
  Number of classes per week: {{{classesPerWeek}}}
  Total weeks for the semester: {{{totalWeeks}}}

  Generate a structured weekly plan. Ensure every topic has a unique 'id' string.
  `,
});

const generateTeachingPlanFlow = ai.defineFlow(
  {
    name: 'generateTeachingPlanFlow',
    inputSchema: GenerateTeachingPlanInputSchema,
    outputSchema: GenerateTeachingPlanOutputSchema,
  },
  async input => {
    const { output } = await prompt(input);
    // In case the AI fails to generate IDs, we'll add them here.
    output?.weeklyPlans.forEach(week => {
      week.topics.forEach(topic => {
        if (!topic.id) {
          topic.id = `${week.week}-${Math.random().toString(36).substring(2, 9)}`;
        }
      })
    });
    return output!;
  }
);
