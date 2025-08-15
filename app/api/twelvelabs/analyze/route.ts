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

    const { video_id, type = 'summary', prompt } = await request.json();

    if (!video_id) {
      return NextResponse.json(
        { error: 'Video ID is required' },
        { status: 400 }
      );
    }

    const requestBody: {
      video_id: string;
      type: string;
      prompt?: string;
    } = {
      video_id,
      type,
      ...(prompt && { prompt }),
    };

    const response = await fetch(`${TWELVE_LABS_BASE_URL}/analyze`, {
      method: 'POST',
      headers: {
        'x-api-key': TWELVE_LABS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('TwelveLabs API error:', errorData);
      return NextResponse.json(
        { error: 'Failed to analyze video', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error analyzing video:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}