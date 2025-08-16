import { NextRequest, NextResponse } from 'next/server';

const TWELVE_LABS_API_KEY = process.env.TWELVE_LABS_API_KEY;
const TWELVE_LABS_BASE_URL = process.env.TWELVE_LABS_BASE_URL || 'https://api.twelvelabs.io/v1.3';

// Helper function to check task status with polling
async function pollTaskUntilIndexed(taskId: string): Promise<{ status: string; video_id?: string }> {
  const maxAttempts = 60; // 2 minutes with 2-second intervals
  let attempts = 0;

  while (attempts < maxAttempts) {
    const response = await fetch(`${TWELVE_LABS_BASE_URL}/tasks/${taskId}`, {
      method: 'GET',
      headers: {
        'x-api-key': TWELVE_LABS_API_KEY as string,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to check task status: ${response.status}`);
    }

    const taskData = await response.json();
    
    if (taskData.status === 'ready') {
      return { status: 'ready', video_id: taskData.video_id };
    } else if (taskData.status === 'failed') {
      throw new Error('Video processing failed');
    }

    // Still processing, wait before next attempt
    await new Promise(resolve => setTimeout(resolve, 2000));
    attempts++;
  }

  throw new Error('Video processing timed out');
}

export async function POST(request: NextRequest) {
  try {
    if (!TWELVE_LABS_API_KEY) {
      return NextResponse.json(
        { error: 'TwelveLabs API key not configured' },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const indexId = formData.get('index_id') as string;
    const videoFile = formData.get('video_file') as File;

    if (!indexId) {
      return NextResponse.json(
        { error: 'Index ID is required' },
        { status: 400 }
      );
    }

    if (!videoFile) {
      return NextResponse.json(
        { error: 'Video file is required' },
        { status: 400 }
      );
    }

    // Validate file size (max 2GB as per Twelve Labs docs)
    const maxFileSize = 2 * 1024 * 1024 * 1024; // 2GB in bytes
    if (videoFile.size > maxFileSize) {
      return NextResponse.json(
        { error: `Video file too large. Maximum size is ${maxFileSize / (1024 * 1024 * 1024)}GB. Current size: ${(videoFile.size / (1024 * 1024 * 1024)).toFixed(2)}GB` },
        { status: 400 }
      );
    }

    // Create FormData for TwelveLabs API
    const uploadFormData = new FormData();
    uploadFormData.append('index_id', indexId);
    uploadFormData.append('video_file', videoFile);
    uploadFormData.append('language', 'en');

    // Create AbortController for timeout handling
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minutes timeout

    try {
      // Step 1: Upload video and get task ID
      const response = await fetch(`${TWELVE_LABS_BASE_URL}/tasks`, {
        method: 'POST',
        headers: {
          'x-api-key': TWELVE_LABS_API_KEY as string,
        },
        body: uploadFormData,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.text();
        console.error('TwelveLabs API error:', response.status, errorData);
        
        // Provide more specific error messages based on status codes
        let errorMessage = 'Failed to upload video';
        if (response.status === 413) {
          errorMessage = 'Video file too large for upload';
        } else if (response.status === 415) {
          errorMessage = 'Unsupported video format';
        } else if (response.status === 422) {
          errorMessage = 'Invalid video file or parameters';
        } else if (response.status === 401) {
          errorMessage = 'Invalid API key';
        }

        return NextResponse.json(
          { error: errorMessage, details: errorData, status: response.status },
          { status: response.status }
        );
      }

      const uploadData = await response.json();
      const taskId = uploadData._id;

      // Step 2: Poll until video is indexed and ready for analysis
      const indexResult = await pollTaskUntilIndexed(taskId);

      return NextResponse.json({
        _id: taskId,
        video_id: indexResult.video_id,
        status: indexResult.status,
        message: 'Video uploaded and indexed successfully. Ready for analysis.'
      });

    } catch (fetchError: any) {
      clearTimeout(timeoutId);
      
      if (fetchError.name === 'AbortError') {
        console.error('Upload timeout:', fetchError);
        return NextResponse.json(
          { error: 'Upload timeout - video file may be too large or connection is slow' },
          { status: 408 }
        );
      }
      
      throw fetchError; // Re-throw to be caught by outer catch
    }
  } catch (error: any) {
    console.error('Error uploading video:', error);
    
    // Provide more specific error messages
    let errorMessage = 'Internal server error';
    if (error.code === 'ECONNRESET' || error.code === 'EPIPE') {
      errorMessage = 'Connection lost during upload. Please try again with a smaller file or better internet connection.';
    } else if (error.code === 'ENOTFOUND') {
      errorMessage = 'Unable to connect to TwelveLabs API. Please check your internet connection.';
    }
    
    return NextResponse.json(
      { error: errorMessage, details: error.message },
      { status: 500 }
    );
  }
}