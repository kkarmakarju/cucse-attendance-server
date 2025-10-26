'use server';

import { detectFacesInPhoto } from "@/ai/flows/detect-faces-in-photo";
import { AttendanceRecord, Student } from "@/lib/definitions";

export type TakeAttendanceResponse = {
  success: boolean;
  records?: AttendanceRecord[];
  message?: string;
};

export async function takeAttendanceAction(
    students: Student[],
    imageBases64: string[],
    videoBase64: string | null
): Promise<TakeAttendanceResponse> {
  try {
    if (students.length === 0) {
      return { success: true, records: [] };
    }

    let mediaUri: string;
    if (videoBase64) {
      mediaUri = videoBase64;
    } else if (imageBases64.length > 0) {
      // For simplicity, we'll use the first image for the AI flow.
      // A more complex implementation could pass all images.
      mediaUri = imageBases64[0];
    } else {
      return { success: false, message: "No media provided." };
    }
    
    // Use AI to detect faces in the provided media
    const detectionResult = await detectFacesInPhoto({ photoDataUri: mediaUri });

    if (!detectionResult.hasFaces) {
      return { success: false, message: "No faces were detected in the uploaded media. Please try a different file." };
    }

    // If faces are detected, proceed with the simulated attendance marking
    const attendanceRecords: AttendanceRecord[] = await Promise.all(students.map(async (student) => {
      // Simulate facial recognition: 80% chance of being present
      const status = Math.random() < 0.8 ? 'present' : 'absent';
      
      // Simulate historical attendance data
      const totalClasses = 20; // Assume 20 classes so far
      // Simulate attended classes to be between 70-100% of total
      const attendedClasses = Math.floor(Math.random() * (totalClasses * 0.3) + (totalClasses * 0.7));
      
      const currentSessionAttended = status === 'present' ? 1 : 0;
      const totalAttended = attendedClasses + currentSessionAttended;
      const totalPossible = totalClasses + 1;

      return {
        student,
        status,
        attendedClasses: totalAttended,
        totalClasses: totalPossible,
        attendancePercentage: Math.round((totalAttended / totalPossible) * 100),
      };
    }));

    return { success: true, records: attendanceRecords };
  } catch (error) {
    console.error("Error in takeAttendanceAction:", error);
    // In case of an unexpected error, return a failure response
    return { success: false, message: "An unexpected error occurred while processing attendance." };
  }
}
