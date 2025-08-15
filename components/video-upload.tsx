"use client"

import { useState, useCallback, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Upload, CheckCircle, AlertCircle, Play, FileVideo, Loader2 } from 'lucide-react'
import ApiKeySetup from './api-key-setup'

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface VideoUploadProps {}

type UploadStatus = 'idle' | 'uploading' | 'processing' | 'analyzing' | 'completed' | 'error'

interface AnalysisResult {
  summary?: string
  chapters?: Array<{ title: string; start: number; end: number }>
  highlights?: string[]
  error?: string
}

export default function VideoUpload({}: VideoUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle')
  const [progress, setProgress] = useState(0)
  const [taskId, setTaskId] = useState<string | null>(null)
  const [videoId, setVideoId] = useState<string | null>(null)
  const [indexId, setIndexId] = useState<string | null>(null)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Check if API key is configured
  useEffect(() => {
    const checkApiKey = async () => {
      try {
        const response = await fetch('/api/twelvelabs/index')
        if (response.status === 500) {
          const data = await response.json()
          if (data.error === 'TwelveLabs API key not configured') {
            setApiKeyConfigured(false)
            return
          }
        }
        setApiKeyConfigured(true)
      } catch {
        setApiKeyConfigured(false)
      }
    }
    
    checkApiKey()
  }, [])

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file && file.type.startsWith('video/')) {
      setSelectedFile(file)
      setError(null)
      setAnalysisResult(null)
      setUploadStatus('idle')
      setProgress(0)
    } else {
      setError('Please select a valid video file')
    }
  }, [])

  // Using existing index ID instead of creating new ones
  const EXISTING_INDEX_ID = '686eb9439f3b3b5424ece4e8'

  const uploadVideo = async (indexId: string, file: File): Promise<string> => {
    const formData = new FormData()
    formData.append('index_id', indexId)
    formData.append('video_file', file)

    const response = await fetch('/api/twelvelabs/upload', {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      throw new Error('Failed to upload video')
    }

    const data = await response.json()
    return data._id
  }

  const pollTaskStatus = async (taskId: string): Promise<string> => {
    const maxAttempts = 30
    let attempts = 0

    while (attempts < maxAttempts) {
      const response = await fetch(`/api/twelvelabs/task/${taskId}`)
      
      if (!response.ok) {
        throw new Error('Failed to check task status')
      }

      const data = await response.json()
      
      if (data.status === 'completed') {
        return data.video_id
      } else if (data.status === 'failed') {
        throw new Error('Video processing failed')
      }

      // Update progress based on status
      const statusProgress = {
        'pending': 20,
        'validating': 40,
        'indexing': 60,
        'completed': 100
      }
      
      setProgress(statusProgress[data.status as keyof typeof statusProgress] || 20)
      
      await new Promise(resolve => setTimeout(resolve, 2000))
      attempts++
    }

    throw new Error('Video processing timed out')
  }

  const analyzeVideo = async (videoId: string): Promise<AnalysisResult> => {
    const response = await fetch('/api/twelvelabs/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        video_id: videoId,
        type: 'summary',
      }),
    })

    if (!response.ok) {
      throw new Error('Failed to analyze video')
    }

    const data = await response.json()
    return {
      summary: data.summary,
      chapters: data.chapters,
      highlights: data.highlights,
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    try {
      setUploadStatus('uploading')
      setProgress(10)
      setError(null)

      // Using existing index instead of creating a new one
      setIndexId(EXISTING_INDEX_ID)
      setProgress(20)

      // Step 1: Upload video
      const newTaskId = await uploadVideo(EXISTING_INDEX_ID, selectedFile)
      setTaskId(newTaskId)
      setUploadStatus('processing')
      setProgress(30)

      // Step 2: Poll for completion
      const newVideoId = await pollTaskStatus(newTaskId)
      setVideoId(newVideoId)
      setProgress(80)

      // Step 3: Analyze video
      setUploadStatus('analyzing')
      setProgress(90)
      const result = await analyzeVideo(newVideoId)
      setAnalysisResult(result)
      setProgress(100)
      setUploadStatus('completed')

    } catch (err) {
      console.error('Upload error:', err)
      setError(err instanceof Error ? err.message : 'Upload failed')
      setUploadStatus('error')
    }
  }

  const resetUpload = () => {
    setSelectedFile(null)
    setUploadStatus('idle')
    setProgress(0)
    setTaskId(null)
    setVideoId(null)
    setIndexId(null)
    setAnalysisResult(null)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const getStatusIcon = () => {
    switch (uploadStatus) {
      case 'uploading':
      case 'processing':
      case 'analyzing':
        return <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />
      default:
        return <Upload className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusText = () => {
    switch (uploadStatus) {
      case 'uploading':
        return 'Uploading video...'
      case 'processing':
        return 'Processing video content...'
      case 'analyzing':
        return 'Generating summary and analysis...'
      case 'completed':
        return 'Analysis complete!'
      case 'error':
        return 'Upload failed'
      default:
        return 'Ready to upload'
    }
  }

  const getStatusBadgeVariant = () => {
    switch (uploadStatus) {
      case 'uploading':
      case 'processing':
      case 'analyzing':
        return 'default'
      case 'completed':
        return 'secondary'
      case 'error':
        return 'destructive'
      default:
        return 'outline'
    }
  }

  // Show API key setup if not configured
  if (apiKeyConfigured === false) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <ApiKeySetup />
      </div>
    )
  }

  // Show loading while checking API key
  if (apiKeyConfigured === null) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
            <span className="ml-2 text-gray-500">Checking configuration...</span>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileVideo className="h-6 w-6" />
            Video Upload & Analysis
          </CardTitle>
          <CardDescription>
            Upload a video to analyze its content and generate summaries using TwelveLabs AI
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* File Selection */}
          <div className="space-y-4">
            <div className="flex items-center justify-center w-full">
              <label
                htmlFor="video-upload"
                className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
              >
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 mb-4 text-gray-500" />
                  <p className="mb-2 text-sm text-gray-500">
                    <span className="font-semibold">Click to upload</span> your video
                  </p>
                  <p className="text-xs text-gray-500">MP4, AVI, MOV (MAX. 2GB)</p>
                </div>
                <input
                  id="video-upload"
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept="video/*"
                  onChange={handleFileSelect}
                  disabled={uploadStatus !== 'idle' && uploadStatus !== 'error'}
                />
              </label>
            </div>

            {selectedFile && (
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Play className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="text-sm font-medium">{selectedFile.name}</p>
                    <p className="text-xs text-gray-500">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetUpload}
                  disabled={uploadStatus === 'uploading' || uploadStatus === 'processing'}
                >
                  Remove
                </Button>
              </div>
            )}
          </div>

          {/* Upload Button */}
          <div className="flex justify-center">
            <Button
              onClick={handleUpload}
              disabled={!selectedFile || (uploadStatus !== 'idle' && uploadStatus !== 'error')}
              className="min-w-[200px]"
            >
              {uploadStatus === 'idle' || uploadStatus === 'error' ? (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  Upload & Analyze
                </>
              ) : (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              )}
            </Button>
          </div>

          {/* Status and Progress */}
          {uploadStatus !== 'idle' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getStatusIcon()}
                  <span className="text-sm font-medium">{getStatusText()}</span>
                  {taskId && (
                    <span className="text-xs text-gray-500 ml-2">Task: {taskId.slice(0, 8)}...</span>
                  )}
                  {videoId && (
                    <span className="text-xs text-gray-500 ml-2">Video: {videoId.slice(0, 8)}...</span>
                  )}
                  {indexId && (
                    <span className="text-xs text-gray-500 ml-2">Index: {indexId.slice(0, 8)}...</span>
                  )}
                </div>
                <Badge variant={getStatusBadgeVariant()}>
                  {uploadStatus.charAt(0).toUpperCase() + uploadStatus.slice(1)}
                </Badge>
              </div>
              
              {(uploadStatus === 'uploading' || uploadStatus === 'processing' || uploadStatus === 'analyzing') && (
                <Progress value={progress} className="w-full" />
              )}
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <p className="text-red-700 font-medium">Error</p>
              </div>
              <p className="text-red-600 text-sm mt-1">{error}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {analysisResult && uploadStatus === 'completed' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-6 w-6 text-green-500" />
              Analysis Results
            </CardTitle>
            <CardDescription>
              AI-generated summary and analysis of your video content
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {analysisResult.summary && (
              <div>
                <h3 className="text-lg font-semibold mb-3">Summary</h3>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-gray-700 leading-relaxed">{analysisResult.summary}</p>
                </div>
              </div>
            )}

            {analysisResult.chapters && analysisResult.chapters.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-3">Chapters</h3>
                <div className="space-y-2">
                  {analysisResult.chapters.map((chapter, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">{chapter.title}</span>
                      <span className="text-sm text-gray-500">
                        {Math.floor(chapter.start / 60)}:{(chapter.start % 60).toFixed(0).padStart(2, '0')} - 
                        {Math.floor(chapter.end / 60)}:{(chapter.end % 60).toFixed(0).padStart(2, '0')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {analysisResult.highlights && analysisResult.highlights.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold mb-3">Key Highlights</h3>
                <div className="space-y-2">
                  {analysisResult.highlights.map((highlight, index) => (
                    <div key={index} className="p-3 bg-blue-50 border-l-4 border-blue-400 rounded">
                      <p className="text-blue-800">{highlight}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t">
              <Button onClick={resetUpload} variant="outline">
                Upload Another Video
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}