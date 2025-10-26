# Smart Attendance System

Welcome to the Smart Attendance System! This is a modern, AI-powered application designed to streamline attendance tracking and classroom management for both teachers and students. Built with Next.js, Supabase, and Google's Genkit, it offers a seamless and intuitive experience.

## ✨ Key Features

### For Teachers:
- **AI-Powered Attendance**: Automatically mark attendance by uploading a photo or video of the class. Facial recognition identifies students and marks them present.
- **Manual Attendance**: Flexibility to take or override attendance manually.
- **Batch Management**: Create and manage multiple class batches, each with a unique join code.
- **AI Teaching Plan Generator**: Automatically generate a week-by-week teaching plan for the semester based on a list of topics.
- **Student Roster Management**: View all students in a batch, manage their enrollment, and view individual attendance statistics.
- **Attendance Reports**: Visualize weekly attendance trends with AI-generated summaries and detailed charts.
- **Customizable Thresholds**: Set minimum attendance percentage warnings for each batch.

### For Students:
- **Easy Class Enrollment**: Join a class simply by entering the batch code provided by the teacher.
- **Daily Attendance View**: Check your attendance status for all your classes on any given day.
- **Historical Attendance**: View your complete attendance history for each class you're enrolled in.
- **View Classmates**: See a roster of other students in your batches.
- **Access Lecture Plans**: View the full teaching plan and topic list for your classes.

## 🚀 Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (with App Router)
- **Database & Auth**: [Supabase](https://supabase.io/)
- **AI/Generative**: [Google's Genkit](https://firebase.google.com/docs/genkit)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **UI Components**: [ShadCN UI](https://ui.shadcn.com/)
- **Deployment**: Firebase App Hosting

## 🛠️ Getting Started

Follow these instructions to get a local copy up and running.

### Prerequisites

- Node.js (v18 or later)
- npm or yarn

### Installation

1.  **Clone the repository:**
    ```bash
    git clone <your-repository-url>
    cd <repository-name>
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Set up Supabase:**
    - Go to [Supabase](https://supabase.io/) and create a new project.
    - Go to the **SQL Editor** and run the schema from `supabase/schema.sql` to create the necessary tables.
    - Go to **Project Settings** > **API**.
    - Find your Project URL and anon `public` key.

4.  **Set up Environment Variables:**
    - Create a `.env.local` file in the root of your project.
    - Add your Supabase credentials to the `.env.local` file:
      ```
      NEXT_PUBLIC_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
      NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
      ```

5.  **Run the development server:**
    ```bash
    npm run dev
    ```
    Open [http://localhost:9002](http://localhost:9002) with your browser to see the result.

## 📁 Project Structure

```
.
├── src/
│   ├── app/                # Next.js App Router: pages and layouts
│   │   ├── (app)/          # Logged-in application routes
│   │   └── login/          # Login and signup pages
│   ├── ai/                 # Genkit AI flows and configuration
│   ├── components/         # Shared UI components (ShadCN)
│   ├── context/            # React context providers (User, Batch)
│   ├── hooks/              # Custom React hooks
│   ├── lib/                # Libraries, definitions, and utility functions
│   │   └── supabase/       # Supabase client configuration
│   └── public/             # Static assets
├── supabase/
│   └── schema.sql          # SQL schema for Supabase tables
├── next.config.ts          # Next.js configuration
└── tailwind.config.ts      # Tailwind CSS configuration
```

This project was bootstrapped with [Firebase Studio](https://firebase.google.com/docs/studio).
