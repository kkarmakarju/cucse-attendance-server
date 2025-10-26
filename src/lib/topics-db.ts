

import type { Json } from "./definitions";
import { supabase } from "./supabase/client";

export interface Topic {
  unit: string;
  topics: string[];
}

export interface WeeklyPlan {
  week: number;
  topics: {
    id: string;
    title: string;
    objectives: string;
    classes: number | "";
  }[];
}

export interface TeachingPlan {
  id?: number;
  batch_id?: number;
  type: 'ai' | 'manual';
  weekly_plans: WeeklyPlan[] | Json;
}

const defaultTopics: Topic[] = [
    {
      unit: "Unit 1: General Studies",
      topics: ["Topic A", "Topic B", "Topic C"],
    },
    {
      unit: "Unit 2: Advanced Topics",
      topics: ["Topic D", "Topic E", "Topic F"],
    },
     {
      unit: "Unit 3: Practical Applications",
      topics: ["Application 1", "Application 2", "Application 3"],
    },
];

export async function getTopicsForBatch(batchId: number): Promise<Topic[]> {
  const { data, error } = await supabase
    .from('topics')
    .select('main_topics')
    .eq('batch_id', batchId)
    .maybeSingle();

  if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
    console.error("Error fetching topics from Supabase", error);
    // On error, still return default so the app doesn't crash
    return defaultTopics;
  }
  
  if (data && data.main_topics && Array.isArray(data.main_topics)) {
    // Basic validation to ensure it's an array of Topic objects
    const isValid = (data.main_topics as any[]).every(
      (item) => typeof item.unit === 'string' && Array.isArray(item.topics)
    );
    if (isValid) {
      return data.main_topics as Topic[];
    }
  }
  
  // If no topics exist for the batch, or data is malformed, save the default ones and return them
  await saveTopicsForBatch(batchId, defaultTopics);
  return defaultTopics;
}

export async function saveTopicsForBatch(batchId: number, topics: Topic[]): Promise<void> {
  const { error } = await supabase
    .from('topics')
    .upsert({ 
        batch_id: batchId,
        main_topics: topics as Json,
     }, { onConflict: 'batch_id' });

  if (error) {
    console.error("Failed to save topics to Supabase", error);
    throw new Error(error.message);
  }
}

export async function getTeachingPlanForBatch(batchId: number): Promise<TeachingPlan | null> {
    const { data, error } = await supabase
        .from('teaching_plans')
        .select('*')
        .eq('batch_id', batchId)
        .maybeSingle();
    
    if (error) {
        console.error("Error fetching teaching plan:", error);
        return null;
    }

    return data as TeachingPlan | null;
}

export async function saveTeachingPlanForBatch(batchId: number, plan: TeachingPlan): Promise<TeachingPlan | null> {
    const { data, error } = await supabase
        .from('teaching_plans')
        .upsert({
            batch_id: batchId,
            type: plan.type,
            weekly_plans: plan.weekly_plans as Json
        }, { onConflict: 'batch_id' })
        .select()
        .single();
    
    if (error) {
        console.error("Error saving teaching plan:", error);
        throw new Error(error.message);
    }
    
    return data as TeachingPlan | null;
}

export async function deleteTeachingPlanForBatch(batchId: number): Promise<void> {
    const { error } = await supabase
        .from('teaching_plans')
        .delete()
        .eq('batch_id', batchId);
    
    if (error) {
        console.error("Error deleting teaching plan:", error);
        throw new Error(error.message);
    }
}
