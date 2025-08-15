# TwelveLabs Video Understanding Demo

A Next.js application that demonstrates video analysis capabilities using the TwelveLabs Video Understanding API. Upload videos and get AI-powered summaries, chapters, and insights.

## Features

- 🎥 **Video Upload**: Support for various video formats (MP4, AVI, MOV)
- 🤖 **AI Analysis**: Automatic video content analysis using TwelveLabs Pegasus model
- 📝 **Smart Summaries**: Generate comprehensive video summaries
- 📚 **Chapter Detection**: Automatic chapter identification with timestamps
- 🎯 **Key Highlights**: Extract important moments and insights
- 📊 **Real-time Progress**: Live progress tracking during upload and processing
- 💡 **Error Handling**: Comprehensive error handling and user feedback

## Prerequisites

- Node.js 18+ and npm
- TwelveLabs API account and API key
- Modern web browser with JavaScript enabled

## Setup Instructions

### 1. Clone and Install Dependencies

```bash
npm install
```

### 2. Configure TwelveLabs API

1. Sign up for a TwelveLabs account at [twelvelabs.io](https://twelvelabs.io)
2. Get your API key from the TwelveLabs dashboard
3. Update the `.env.local` file with your API key:

```bash
# TwelveLabs API Configuration
TWELVE_LABS_API_KEY=your_actual_api_key_here
TWELVE_LABS_BASE_URL=https://api.twelvelabs.io/v1.3
```

### 3. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## How It Works

The demo follows the TwelveLabs workflow for video analysis:

### 1. **Create Index**
- Automatically creates a new index with Pegasus 1.2 model
- Configured for visual and audio analysis

### 2. **Upload Video**
- Uploads video file to TwelveLabs platform
- Supports files up to 2GB
- Returns a task ID for monitoring

### 3. **Monitor Processing**
- Polls the task status every 2 seconds
- Shows real-time progress updates
- Waits for video indexing to complete

### 4. **Analyze Content**
- Calls the analyze endpoint for summaries
- Generates structured analysis results
- Displays summaries, chapters, and highlights

## API Endpoints

The application includes several API routes:

- `POST /api/twelvelabs/index` - Create a new index
- `GET /api/twelvelabs/index` - List existing indexes
- `POST /api/twelvelabs/upload` - Upload video for indexing
- `GET /api/twelvelabs/task/[taskId]` - Check task status
- `POST /api/twelvelabs/analyze` - Analyze video content

## Video Requirements

- **Formats**: MP4, AVI, MOV (or any format supported by FFmpeg)
- **Resolution**: Minimum 360x360, maximum 3840x2160
- **Duration**: 4 seconds to 60 minutes (Pegasus model limit)
- **File Size**: Maximum 2GB
- **Aspect Ratio**: 1:1, 4:3, 4:5, 5:4, 16:9, 9:16, or 17:9

## Technology Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **Styling**: Tailwind CSS, shadcn/ui components
- **API**: TwelveLabs Video Understanding API v1.3
- **Icons**: Lucide React
- **Progress Tracking**: Radix UI Progress component

## Usage Tips

1. **Video Selection**: Choose videos with clear audio and visual content for best results
2. **Processing Time**: Processing time varies based on video length and complexity
3. **Error Handling**: Check the error messages for troubleshooting upload issues
4. **API Limits**: Be aware of TwelveLabs API rate limits and usage quotas

## Troubleshooting

### Common Issues

1. **API Key Not Working**
   - Verify your API key is correct in `.env.local`
   - Check that the key has necessary permissions

2. **Upload Fails**
   - Ensure video meets format and size requirements
   - Check network connection and try again

3. **Processing Timeout**
   - Large videos may take longer to process
   - Try with a shorter video first

4. **Analysis Errors**
   - Verify the video was successfully indexed
   - Check TwelveLabs service status

### Getting Help

- Check the [TwelveLabs Documentation](https://docs.twelvelabs.io)
- Review the browser console for detailed error messages
- Ensure all environment variables are properly set

## Demo Workflow

1. **Select Video**: Click the upload area and choose a video file
2. **Upload**: Click "Upload & Analyze" to start the process
3. **Wait**: Monitor the progress bar as the video processes
4. **Review Results**: View the generated summary, chapters, and highlights
5. **Upload Another**: Use "Upload Another Video" to analyze more content

## Development

To extend this demo:

1. **Add Search**: Implement video search functionality using the search API
2. **Custom Analysis**: Add custom prompts for specific analysis types
3. **Video Player**: Integrate a video player to show chapters and highlights
4. **Batch Upload**: Support multiple video uploads
5. **User Management**: Add user accounts and video libraries

## License

This project is for demonstration purposes. Check TwelveLabs terms of service for API usage guidelines.