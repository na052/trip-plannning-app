"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createClient } from "@/lib/supabase/client"
import { Upload, X, Loader2 } from "lucide-react"
import Image from "next/image"

type Photo = {
  id: string
  photo_url: string
  caption: string | null
  created_at: string
}

type PhotoGalleryProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemId: string
  destination: string
}

export function PhotoGallery({ open, onOpenChange, itemId, destination }: PhotoGalleryProps) {
  const [photos, setPhotos] = useState<Photo[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [caption, setCaption] = useState("")

  useEffect(() => {
    if (open) {
      loadPhotos()
    }
  }, [open, itemId])

  const loadPhotos = async () => {
    setIsLoading(true)
    const supabase = createClient()
    const { data } = await supabase
      .from("itinerary_photos")
      .select("*")
      .eq("itinerary_item_id", itemId)
      .order("created_at", { ascending: false })

    if (data) {
      setPhotos(data)
    }
    setIsLoading(false)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)

    try {
      // Upload to Vercel Blob
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) throw new Error("Upload failed")

      const { url } = await response.json()

      // Save to database
      const supabase = createClient()
      const { data, error } = await supabase
        .from("itinerary_photos")
        .insert({
          itinerary_item_id: itemId,
          photo_url: url,
          caption: caption || null,
        })
        .select()
        .single()

      if (error) throw error

      if (data) {
        setPhotos([data, ...photos])
        setCaption("")
      }
    } catch (error) {
      console.error("Upload error:", error)
      alert("写真のアップロードに失敗しました")
    } finally {
      setIsUploading(false)
    }
  }

  const handleDeletePhoto = async (photoId: string) => {
    if (!confirm("この写真を削除してもよろしいですか？")) return

    const supabase = createClient()
    const { error } = await supabase.from("itinerary_photos").delete().eq("id", photoId)

    if (!error) {
      setPhotos(photos.filter((p) => p.id !== photoId))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{destination} の写真</DialogTitle>
          <DialogDescription>思い出の写真をアップロードして保存しましょう</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Upload section */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="caption">キャプション（任意）</Label>
              <Input
                id="caption"
                placeholder="写真の説明..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="photo-upload">
                <div className="flex items-center justify-center gap-2 p-6 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent/50 transition-colors">
                  {isUploading ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>アップロード中...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-5 w-5" />
                      <span>写真をアップロード</span>
                    </>
                  )}
                </div>
              </Label>
              <Input
                id="photo-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileUpload}
                disabled={isUploading}
              />
            </div>
          </div>

          {/* Photo grid */}
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : photos.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">まだ写真がありません</div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {photos.map((photo) => (
                <div key={photo.id} className="relative group">
                  <div className="aspect-square relative rounded-lg overflow-hidden border">
                    <Image
                      src={photo.photo_url || "/placeholder.svg"}
                      alt={photo.caption || "旅行の写真"}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <Button
                    variant="destructive"
                    size="icon"
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity h-8 w-8"
                    onClick={() => handleDeletePhoto(photo.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                  {photo.caption && <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{photo.caption}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
