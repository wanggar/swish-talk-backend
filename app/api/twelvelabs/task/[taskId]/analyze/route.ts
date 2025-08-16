import { NextRequest, NextResponse } from 'next/server';

const TWELVE_LABS_API_KEY = process.env.TWELVE_LABS_API_KEY;
const TWELVE_LABS_BASE_URL = process.env.TWELVE_LABS_BASE_URL || 'https://api.twelvelabs.io/v1.3';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ taskId: string }> }
) {
  try {
    if (!TWELVE_LABS_API_KEY) {
      return NextResponse.json(
        { error: 'TwelveLabs API key not configured' },
        { status: 500 }
      );
    }

    const { taskId } = await params;

    if (!taskId) {
      return NextResponse.json(
        { error: 'Task ID is required' },
        { status: 400 }
      );
    }

    // Get the video_id from the task
    const taskResponse = await fetch(`${TWELVE_LABS_BASE_URL}/tasks/${taskId}`, {
      method: 'GET',
      headers: {
        'x-api-key': TWELVE_LABS_API_KEY as string,
      },
    });

    if (!taskResponse.ok) {
      const errorData = await taskResponse.text();
      console.error('TwelveLabs task API error:', errorData);
      return NextResponse.json(
        { error: 'Failed to fetch task information', details: errorData },
        { status: taskResponse.status }
      );
    }

    const taskData = await taskResponse.json();

    // Ensure task is ready before analysis
    if (taskData.status !== 'ready') {
      return NextResponse.json(
        { error: 'Video is not ready for analysis yet. Please wait for upload and indexing to complete.' },
        { status: 400 }
      );
    }

    // Get analysis parameters from request body
    const { analysisType = 'summary', prompt } = await request.json().catch(() => ({}));

    // Provide a default prompt if not supplied
    const defaultPromptByType: Record<string, string> = {
      summary: 'Summarize the video. Include: 1) a concise summary, 2) 3-6 chapter titles with start/end seconds, and 3) 3-5 key highlights.'
    };
    const finalPrompt = (typeof prompt === 'string' && prompt.trim().length > 0)
      ? prompt
      : (defaultPromptByType[analysisType] ?? 'Analyze the video and provide a concise written summary.');

    // Perform the analysis
    const analysisResponse = await fetch(`${TWELVE_LABS_BASE_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'x-api-key': TWELVE_LABS_API_KEY as string,
      },
      body: JSON.stringify({
        video_id: taskData.video_id,
        type: analysisType,
        prompt: finalPrompt,
      }),
    });

    if (!analysisResponse.ok) {
      const errorData = await analysisResponse.text();
      console.error('TwelveLabs analysis API error:', errorData);
      return NextResponse.json(
        { error: 'Failed to analyze video', details: errorData },
        { status: analysisResponse.status }
      );
    }

    // Always read as text first to handle streaming responses
    const rawText = await analysisResponse.text();
    console.log('Raw response from TwelveLabs analyze API:', rawText);
    
    let analysisData: any;
    
    // Extract all text from streaming response
    try {
      const lines = rawText.split('\n').filter(line => line.trim().length > 0);
      let fullText = '';
      let metadata: any = null;
      
      for (const line of lines) {
        try {
          const event = JSON.parse(line);
          if (event.event_type === 'text_generation' && event.text) {
            fullText += event.text;
          } else if (event.event_type === 'stream_end') {
            metadata = event.metadata;
          }
        } catch {
          // Skip malformed lines
          continue;
        }
      }
      
      if (fullText.length > 0) {
        // Parse the structured text into summary, chapters, and highlights
        const sections = fullText.split(/\d+\)\s*/);
        let summary = '';
        let chapters: Array<{ title: string; start: number; end: number }> = [];
        let highlights: string[] = [];
        
        if (sections.length >= 2) {
          // Extract summary (first section)
          summary = sections[1].split(/\n\n|2\)/)[0].replace(/^Summary:\s*/, '').trim();
          
          // Extract chapters from the text
          const chapterMatch = fullText.match(/2\)\s*Chapter Titles:([\s\S]*?)(?=3\)|$)/);
          if (chapterMatch) {
            const chapterText = chapterMatch[1];
            const chapterLines = chapterText.split('\n').filter(line => line.trim().startsWith('-'));
            chapters = chapterLines.map((line, index) => {
              const match = line.match(/- (.+?):\s*(.+?)\s*\((\d+)s.*?(\d+)s/);
              if (match) {
                return {
                  title: `${match[1]}: ${match[2]}`,
                  start: parseInt(match[3]),
                  end: parseInt(match[4])
                };
              }
              return {
                title: line.replace(/^-\s*/, '').trim(),
                start: index,
                end: index + 1
              };
            });
          }
          
          // Extract highlights
          const highlightMatch = fullText.match(/3\)\s*Key Highlights:([\s\S]*?)$/);
          if (highlightMatch) {
            const highlightText = highlightMatch[1];
            highlights = highlightText
              .split('\n')
              .filter(line => line.trim().startsWith('-'))
              .map(line => line.replace(/^-\s*/, '').trim())
              .filter(line => line.length > 0);
          }
        }
        
        analysisData = {
          summary: summary || fullText,
          chapters: chapters.length > 0 ? chapters : undefined,
          highlights: highlights.length > 0 ? highlights : undefined,
          fullText: fullText,
          metadata: metadata
        };
        
        console.log('Successfully extracted analysis from stream:', { 
          summary: summary.substring(0, 100) + '...', 
          chaptersCount: chapters.length,
          highlightsCount: highlights.length 
        });
      } else {
        // Fallback: try to parse as single JSON
        analysisData = JSON.parse(rawText);
        console.log('Successfully parsed as single JSON:', analysisData);
      }
    } catch (error) {
      console.log('Failed to parse streaming response, using raw text:', error);
      analysisData = { text: rawText };
    }

    const finalResponse = {
      status: 'completed',
      video_id: taskData.video_id,
      analysis: analysisData
    };
    
    console.log('Final response being sent to frontend:', JSON.stringify(finalResponse, null, 2));
    
    return NextResponse.json(finalResponse);

  } catch (error) {
    console.error('Error in task analyze:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}