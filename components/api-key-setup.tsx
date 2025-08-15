"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertCircle, ExternalLink, Key } from 'lucide-react'

export default function ApiKeySetup() {
  return (
    <Card className="border-amber-200 bg-amber-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-amber-800">
          <Key className="h-5 w-5" />
          API Key Required
        </CardTitle>
        <CardDescription className="text-amber-700">
          To use this demo, you need to configure your TwelveLabs API key
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-amber-800">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 mt-0.5 text-amber-600" />
          <div className="space-y-2">
            <p className="text-sm font-medium">Setup Instructions:</p>
            <ol className="text-sm space-y-1 list-decimal list-inside ml-4">
              <li>
                Sign up for a free account at{' '}
                <a 
                  href="https://twelvelabs.io" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-amber-700 hover:text-amber-900 underline"
                >
                  twelvelabs.io
                  <ExternalLink className="h-3 w-3" />
                </a>
              </li>
              <li>Get your API key from the TwelveLabs dashboard</li>
              <li>Update the <Badge variant="outline" className="text-amber-800 border-amber-300">TWELVE_LABS_API_KEY</Badge> in your <code className="bg-amber-100 px-1 rounded">.env.local</code> file</li>
              <li>Restart the development server</li>
            </ol>
          </div>
        </div>
        
        <div className="p-3 bg-amber-100 rounded-lg">
          <p className="text-xs text-amber-700">
            <strong>Note:</strong> TwelveLabs offers a free tier with 10 hours of video indexing to get started.
            No credit card required for the free tier.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}