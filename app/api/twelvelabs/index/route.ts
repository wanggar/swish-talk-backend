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

    const { name, models } = await request.json();

    if (!name) {
      return NextResponse.json(
        { error: 'Index name is required' },
        { status: 400 }
      );
    }

    // Default models for video analysis (Pegasus for summarization)
    const defaultModels = models || [
      {
        model_name: "pegasus1.2",
        model_options: ["visual", "audio"]
      }
    ];

    const response = await fetch(`${TWELVE_LABS_BASE_URL}/indexes`, {
      method: 'POST',
      headers: {
        'x-api-key': TWELVE_LABS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        index_name: name,
        models: defaultModels,
      }),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('TwelveLabs API error:', errorData);
      return NextResponse.json(
        { error: 'Failed to create index', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error creating index:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    if (!TWELVE_LABS_API_KEY) {
      return NextResponse.json(
        { error: 'TwelveLabs API key not configured' },
        { status: 500 }
      );
    }

    const response = await fetch(`${TWELVE_LABS_BASE_URL}/indexes`, {
      method: 'GET',
      headers: {
        'x-api-key': TWELVE_LABS_API_KEY,
      },
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('TwelveLabs API error:', errorData);
      return NextResponse.json(
        { error: 'Failed to fetch indexes', details: errorData },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Error fetching indexes:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}