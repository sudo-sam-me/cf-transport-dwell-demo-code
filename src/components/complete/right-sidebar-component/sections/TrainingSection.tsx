/**
 * Training Section
 * 
 * Embedded training videos for the RightRail.
 */

"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { ExternalLink } from "lucide-react"
import type { TrainingVideo } from "../types"

interface TrainingSectionProps {
  trainingVideos: TrainingVideo[]
  openTrainingVideo: string | null
  setOpenTrainingVideo: (id: string | null) => void
}

export function TrainingSection({
  trainingVideos,
  openTrainingVideo,
  setOpenTrainingVideo,
}: TrainingSectionProps) {
  return (
    <div className="space-y-3">
      {trainingVideos.map((video) => (
        <div key={video.id} className="rounded-lg border bg-background p-3 space-y-2">
          <div>
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold">{video.title}</p>
              <span className="text-[10px] text-muted-foreground shrink-0">{video.duration}</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">{video.description}</p>
            <a
              href={video.watchUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-primary hover:underline inline-flex items-center gap-1 mt-1"
            >
              Open in new tab
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => setOpenTrainingVideo(openTrainingVideo === video.id ? null : video.id)}
          >
            {openTrainingVideo === video.id ? "Close video" : "Watch here"}
          </Button>
          {openTrainingVideo === video.id && (
            <div className="aspect-video w-full">
              <iframe
                className="h-full w-full rounded-md"
                src={video.url}
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default TrainingSection
