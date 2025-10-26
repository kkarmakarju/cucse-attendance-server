'use server';

/**
 * @fileOverview An AI flow to detect faces in a photo or video.
 *
 * - detectFacesInPhoto - A function that analyzes an image/video and returns whether it contains faces.
 * - DetectFacesInput - The input type for the detectFacesInPhoto function.
 * - DetectFacesOutput - The return type for the detectFacesInPhoto function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DetectFacesInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo or video of a classroom, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type DetectFacesInput = z.infer<typeof DetectFacesInputSchema>;

const DetectFacesOutputSchema = z.object({
  hasFaces: z.boolean().describe('Whether or not the image/video contains one or more human faces.'),
});
export type DetectFacesOutput = z.infer<typeof DetectFacesOutputSchema>;

export async function detectFacesInPhoto(input: DetectFacesInput): Promise<DetectFacesOutput> {
  return detectFacesFlow(input);
}

const prompt = ai.definePrompt({
  name: 'detectFacesPrompt',
  input: {schema: DetectFacesInputSchema},
  output: {schema: DetectFacesOutputSchema},
  prompt: `You are an AI assistant that determines if an image or video contains human faces. 
  
  Analyze the following media and determine if there are any human faces present. 
  It could be a single person or a group of people.
  Only respond with true if you are confident that there are human faces.
  
  Media: {{media url=photoDataUri}}`,
});

const detectFacesFlow = ai.defineFlow(
  {
    name: 'detectFacesFlow',
    inputSchema: DetectFacesInputSchema,
    outputSchema: DetectFacesOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
