import { NextRequest, NextResponse } from 'next/server';

const TWELVE_LABS_API_KEY = process.env.TWELVE_LABS_API_KEY;
const TWELVE_LABS_BASE_URL = process.env.TWELVE_LABS_BASE_URL || 'https://api.twelvelabs.io/v1.3';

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

    // Create FormData for TwelveLabs API
    const uploadFormData = new FormData();
    uploadFormData.append('index_id', indexId);
    uploadFormData.append('video_file', videoFile);
    uploadFormData.append('language', 'en');

    const response = await fetch(`${TWELVE_LABS_BASE_URL}/tasks`, {
      method: 'POST',
      headers: {
        'x-api-key': TWELVE_LABS_API_KEY,
      },
      body: uploadFormData,
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('TwelveLabs API error:', errorData);
      return NextResponse.json(
        { error: 'Failed to upload video', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error uploading video:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}