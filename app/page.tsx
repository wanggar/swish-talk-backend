import VideoUpload from "@/components/video-upload";

export default function Home() {
  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">
            TwelveLabs Video Understanding Demo
          </h1>
          <p className="text-muted-foreground text-lg">
            Upload a video and get AI-powered summaries, chapters, and insights using TwelveLabs API
          </p>
        </div>

        <VideoUpload />
      </div>
    </div>
  );
}
