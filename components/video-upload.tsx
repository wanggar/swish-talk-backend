"use client"

import { useState, useCallback, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Upload, CheckCircle, AlertCircle, Play, FileVideo, Loader2, Sparkles } from 'lucide-react'
import ApiKeySetup from './api-key-setup'

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
interface VideoUploadProps {}

type UploadPhase = 'idle' | 'uploading' | 'ready' | 'analyzing' | 'completed' | 'error'

interface AnalysisResult {
  summary?: string
  chapters?: Array<{ title: string; start: number; end: number }>
  highlights?: string[]
  error?: string
}

export default function VideoUpload({}: VideoUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadPhase, setUploadPhase] = useState<UploadPhase>('idle')
  const [taskId, setTaskId] = useState<string | null>(null)
  const [videoId, setVideoId] = useState<string | null>(null)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [apiKeyConfigured, setApiKeyConfigured] = useState<boolean | null>(null)
  const [showProcessingModal, setShowProcessingModal] = useState(false)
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
      setUploadPhase('idle')
      setTaskId(null)
      setVideoId(null)
    } else {
      setError('Please select a valid video file')
    }
  }, [])

  // Using existing index ID instead of creating new ones
  const EXISTING_INDEX_ID = '686eb9439f3b3b5424ece4e8'

  const uploadAndIndexVideo = async (indexId: string, file: File): Promise<{ taskId: string; videoId: string }> => {
    const formData = new FormData()
    formData.append('index_id', indexId)
    formData.append('video_file', file)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 600000) // 10 minutes timeout for upload + indexing

    try {
      const response = await fetch('/api/twelvelabs/upload', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to upload video' }))
        throw new Error(errorData.error || `Upload failed with status ${response.status}`)
      }

      const data = await response.json()
      return { taskId: data._id, videoId: data.video_id }
    } catch (error: any) {
      clearTimeout(timeoutId)
      if (error.name === 'AbortError') {
        throw new Error('Upload timeout - video file may be too large or connection is slow')
      }
      throw error
    }
  }

  const analyzeVideo = async (taskId: string): Promise<AnalysisResult> => {
    const response = await fetch(`/api/twelvelabs/task/${taskId}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        analysisType: 'summary'
      }),
    })
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Failed to analyze video' }))
      throw new Error(errorData.error || 'Failed to analyze video')
    }

    const data = await response.json()
    
    if (data.status === 'completed' && data.analysis) {
      return {
        summary: data.analysis.summary,
        chapters: data.analysis.chapters,
        highlights: data.analysis.highlights,
      }
    }

    throw new Error('Analysis failed or video not ready')
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    try {
      setUploadPhase('uploading')
      setError(null)
      setShowProcessingModal(true)

      // Upload and index video (this includes waiting for indexing to complete)
      const { taskId: newTaskId, videoId: newVideoId } = await uploadAndIndexVideo(EXISTING_INDEX_ID, selectedFile)
      setTaskId(newTaskId)
      setVideoId(newVideoId)
      setUploadPhase('ready')
      setShowProcessingModal(false)

    } catch (err) {
      console.error('Upload error:', err)
      setError(err instanceof Error ? err.message : 'Upload failed')
      setUploadPhase('error')
      setShowProcessingModal(false)
    }
  }

  const handleAnalyze = async () => {
    if (!taskId) return

    try {
      setUploadPhase('analyzing')
      setError(null)

      const result = await analyzeVideo(taskId)
      setAnalysisResult(result)
      setUploadPhase('completed')

    } catch (err) {
      console.error('Analysis error:', err)
      setError(err instanceof Error ? err.message : 'Analysis failed')
      setUploadPhase('ready') // Go back to ready state so user can try again
    }
  }

  const resetUpload = () => {
    setSelectedFile(null)
    setUploadPhase('idle')
    setTaskId(null)
    setVideoId(null)
    setAnalysisResult(null)
    setError(null)
    setShowProcessingModal(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const getPhaseIcon = () => {
    switch (uploadPhase) {
      case 'uploading':
        return <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
      case 'ready':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'analyzing':
        return <Loader2 className="h-5 w-5 animate-spin text-purple-500" />
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />
      default:
        return <Upload className="h-5 w-5 text-gray-400" />
    }
  }

  const getPhaseText = () => {
    switch (uploadPhase) {
      case 'uploading':
        return 'Uploading and processing video...'
      case 'ready':
        return 'Video ready for analysis'
      case 'analyzing':
        return 'Generating AI analysis...'
      case 'completed':
        return 'Analysis complete!'
      case 'error':
        return 'Error occurred'
      default:
        return 'Ready to upload'
    }
  }

  const getPhaseBadgeVariant = () => {
    switch (uploadPhase) {
      case 'uploading':
        return 'default'
      case 'ready':
        return 'secondary'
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
            Upload a video and analyze its content using TwelveLabs AI - now with separate upload and analysis phases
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
                  disabled={uploadPhase === 'uploading'}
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
                  disabled={uploadPhase === 'uploading'}
                >
                  Remove
                </Button>
              </div>
            )}
          </div>

          {/* Phase 1: Upload Button */}
          {uploadPhase === 'idle' || uploadPhase === 'error' ? (
            <div className="flex justify-center">
              <Button
                onClick={handleUpload}
                disabled={!selectedFile}
                className="min-w-[200px]"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Video
              </Button>
            </div>
          ) : null}

          {/* Phase 2: Analyze Button */}
          {uploadPhase === 'ready' && (
            <div className="flex flex-col items-center space-y-4">
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <span className="text-sm font-medium text-green-700">Video uploaded successfully!</span>
                </div>
                <p className="text-xs text-gray-500">Your video is ready for AI analysis</p>
              </div>
              <Button
                onClick={handleAnalyze}
                className="min-w-[200px] bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Analyze with AI
              </Button>
            </div>
          )}

          {/* Status Display */}
          {(uploadPhase === 'uploading' || uploadPhase === 'analyzing' || uploadPhase === 'completed') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getPhaseIcon()}
                  <span className="text-sm font-medium">{getPhaseText()}</span>
                  {taskId && (
                    <span className="text-xs text-gray-500 ml-2">Task: {taskId.slice(0, 8)}...</span>
                  )}
                  {videoId && (
                    <span className="text-xs text-gray-500 ml-2">Video: {videoId.slice(0, 8)}...</span>
                  )}
                </div>
                <Badge variant={getPhaseBadgeVariant()}>
                  {uploadPhase.charAt(0).toUpperCase() + uploadPhase.slice(1)}
                </Badge>
              </div>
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
              {uploadPhase === 'ready' && (
                <Button 
                  onClick={handleAnalyze} 
                  variant="outline" 
                  size="sm" 
                  className="mt-2"
                >
                  Try Analysis Again
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Processing Modal */}
      <Dialog open={showProcessingModal} onOpenChange={() => {}}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
              Processing Video
            </DialogTitle>
            <DialogDescription>
              Your video is being uploaded and processed. This may take a few minutes depending on the video size.
              Please don't close this window.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-center py-6">
            <div className="text-center space-y-2">
              <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto" />
              <p className="text-sm text-gray-600">Uploading and indexing video...</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Analysis Results */}
      {analysisResult && uploadPhase === 'completed' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-6 w-6 text-purple-500" />
              AI Analysis Results
            </CardTitle>
            <CardDescription>
              AI-generated summary and analysis of your video content
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {analysisResult.summary && (
              <div>
                <h3 className="text-lg font-semibold mb-3">Summary</h3>
                <div className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200">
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

            <div className="pt-4 border-t flex gap-3">
              <Button onClick={resetUpload} variant="outline">
                Upload Another Video
              </Button>
              <Button onClick={handleAnalyze} variant="secondary">
                <Sparkles className="w-4 h-4 mr-2" />
                Analyze Again
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}