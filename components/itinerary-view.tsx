"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Plus,
  Calendar,
  Clock,
  Train,
  ExternalLink,
  Pencil,
  Trash2,
  ImageIcon,
  Users,
  MessageSquare,
  MapPin,
} from "lucide-react"
import { ItineraryItemDialog } from "@/components/itinerary-item-dialog"
import { PhotoGallery } from "@/components/photo-gallery"
import { ShareItineraryDialog } from "@/components/share-itinerary-dialog"
import { CommentsSection } from "@/components/comments-section"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

type Itinerary = {
  id: string
  title: string
  description: string | null
  start_date: string
  end_date: string
}

type ItineraryItem = {
  id: string
  itinerary_id: string
  date: string
  time: string | null
  destination: string
  transport_method: string | null
  travel_duration: string | null
  url: string | null
  notes: string | null
  sort_order: number
}

type SharedUser = {
  id: string
  email: string
}

export function ItineraryView({
  itinerary: initialItinerary,
  items: initialItems,
  isOwner,
  currentUserId,
}: {
  itinerary: Itinerary
  items: ItineraryItem[]
  isOwner: boolean
  currentUserId: string
}) {
  const router = useRouter()
  const [items, setItems] = useState(initialItems)
  const [itinerary, setItinerary] = useState(initialItinerary)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isAddingItem, setIsAddingItem] = useState(false)
  const [isSharing, setIsSharing] = useState(false)
  const [isEditingItinerary, setIsEditingItinerary] = useState(false)
  const [shareEmail, setShareEmail] = useState("")
  const [shareError, setShareError] = useState<string | null>(null)
  const [shareSuccess, setShareSuccess] = useState(false)
  const [sharedUsers, setSharedUsers] = useState<SharedUser[]>([])
  const [editingItem, setEditingItem] = useState<ItineraryItem | null>(null)
  const [photoGalleryItem, setPhotoGalleryItem] = useState<ItineraryItem | null>(null)
  const [commentsItem, setCommentsItem] = useState<ItineraryItem | null>(null)

  const handleAddItem = () => {
    setEditingItem(null)
    setIsDialogOpen(true)
  }

  const handleEditItem = (item: ItineraryItem) => {
    setEditingItem(item)
    setIsDialogOpen(true)
  }

  const handleDeleteItem = async (itemId: string) => {
    if (!confirm("この項目を削除してもよろしいですか？")) return

    const supabase = createClient()
    const { error } = await supabase.from("itinerary_items").delete().eq("id", itemId)

    if (!error) {
      setItems(items.filter((item) => item.id !== itemId))
    }
  }

  const handleSaveItem = async (itemData: Partial<ItineraryItem>) => {
    const supabase = createClient()

    if (editingItem) {
      // Update
      const { data, error } = await supabase
        .from("itinerary_items")
        .update(itemData)
        .eq("id", editingItem.id)
        .select()
        .single()

      if (!error && data) {
        setItems(items.map((item) => (item.id === editingItem.id ? data : item)))
      }
    } else {
      // Insert
      const { data, error } = await supabase
        .from("itinerary_items")
        .insert({
          ...itemData,
          itinerary_id: itinerary.id,
        })
        .select()
        .single()

      if (!error && data) {
        setItems([...items, data])
      }
    }

    setIsDialogOpen(false)
    router.refresh()
  }

  const handleEditItinerary = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const title = formData.get("title") as string
    const description = formData.get("description") as string
    const startDate = formData.get("startDate") as string
    const endDate = formData.get("endDate") as string

    if (new Date(endDate) < new Date(startDate)) {
      alert("終了日は開始日以降の日付を選択してください")
      return
    }

    const supabase = createClient()
    const { error } = await supabase
      .from("itineraries")
      .update({
        title,
        description,
        start_date: startDate,
        end_date: endDate,
      })
      .eq("id", itinerary.id)

    if (error) {
      console.error("Error updating itinerary:", error)
      alert("旅行の更新に失敗しました")
      return
    }

    setItinerary({
      ...itinerary,
      title,
      description,
      start_date: startDate,
      end_date: endDate,
    })
    setIsEditingItinerary(false)
    router.refresh()
  }

  // Group items by date
  const itemsByDate = items.reduce(
    (acc, item) => {
      const date = item.date
      if (!acc[date]) {
        acc[date] = []
      }
      acc[date].push(item)
      return acc
    },
    {} as Record<string, ItineraryItem[]>,
  )

  const setIsShareDialogOpen = (open: boolean) => {
    setIsSharing(open)
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <Card className="shadow-sm bg-card">
        <CardHeader>
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
            <div className="flex-1 w-full">
              <CardTitle className="text-2xl sm:text-3xl mb-2 text-balance">{itinerary.title}</CardTitle>
              <CardDescription className="text-sm sm:text-base leading-relaxed">
                {itinerary.description || "説明なし"}
              </CardDescription>
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted-foreground mt-3">
                <MapPin className="h-4 w-4 flex-shrink-0" />
                <span>{new Date(itinerary.start_date).toLocaleDateString("ja-JP")}</span>
                <span>〜</span>
                <span>{new Date(itinerary.end_date).toLocaleDateString("ja-JP")}</span>
              </div>
            </div>
            {isOwner && (
              <Dialog open={isEditingItinerary} onOpenChange={setIsEditingItinerary}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-2 w-full sm:w-auto">
                    <Pencil className="h-4 w-4" />
                    編集
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle>旅行を編集</DialogTitle>
                    <DialogDescription>旅行の基本情報を更新します</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleEditItinerary} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="edit-title">旅行名</Label>
                      <Input id="edit-title" name="title" defaultValue={itinerary.title} required />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-description">説明（任意）</Label>
                      <Textarea
                        id="edit-description"
                        name="description"
                        defaultValue={itinerary.description || ""}
                        rows={3}
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="edit-startDate">開始日</Label>
                        <Input
                          id="edit-startDate"
                          name="startDate"
                          type="date"
                          defaultValue={itinerary.start_date}
                          required
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="edit-endDate">終了日</Label>
                        <Input
                          id="edit-endDate"
                          name="endDate"
                          type="date"
                          defaultValue={itinerary.end_date}
                          required
                        />
                      </div>
                    </div>

                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setIsEditingItinerary(false)}>
                        キャンセル
                      </Button>
                      <Button type="submit">更新</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </CardHeader>
      </Card>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-2">
        <Button
          onClick={() => setIsShareDialogOpen(true)}
          variant="outline"
          size="lg"
          className="gap-2 shadow-sm flex-1 sm:flex-initial"
        >
          <Users className="h-5 w-5" />
          共有
        </Button>
        <Button onClick={handleAddItem} size="lg" className="gap-2 shadow-md hover:shadow-lg flex-1 sm:flex-initial">
          <Plus className="h-5 w-5" />
          予定を追加
        </Button>
      </div>

      {Object.keys(itemsByDate).length === 0 ? (
        <Card className="border-dashed border-2 border-border bg-card shadow-sm">
          <CardHeader className="text-center">
            <CardTitle className="text-xl sm:text-2xl">予定がありません</CardTitle>
            <CardDescription className="text-sm sm:text-base">
              最初の予定を追加して、旅行の計画を立てましょう
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button onClick={handleAddItem} size="lg" className="gap-2 shadow-md w-full sm:w-auto">
              <Plus className="h-5 w-5" />
              予定を追加
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6 sm:space-y-8">
          {Object.entries(itemsByDate).map(([date, dayItems]) => (
            <div key={date} className="space-y-3 sm:space-y-4">
              <div className="flex items-center gap-3 pb-2 border-b-2 border-primary/20">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Calendar className="h-5 w-5 text-primary" />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                  {new Date(date).toLocaleDateString("ja-JP", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    weekday: "short",
                  })}
                </h2>
              </div>

              <div className="space-y-3">
                {dayItems.map((item) => (
                  <Card key={item.id} className="hover:shadow-md transition-all bg-card shadow-sm">
                    <CardContent className="pt-4 sm:pt-6">
                      <div className="flex flex-col sm:flex-row items-start justify-between gap-3 sm:gap-4">
                        <div className="flex-1 w-full space-y-3">
                          <div className="flex flex-col sm:flex-row items-start gap-2 sm:gap-4">
                            {item.time && (
                              <div className="flex items-center gap-2 text-sm font-semibold text-primary sm:min-w-[90px]">
                                <Clock className="h-4 w-4" />
                                {item.time.slice(0, 5)}
                              </div>
                            )}
                            <div className="flex-1 w-full">
                              <h3 className="font-bold text-lg sm:text-xl text-foreground mb-2">{item.destination}</h3>

                              {(item.transport_method || item.travel_duration) && (
                                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted-foreground mb-2">
                                  <Train className="h-4 w-4 flex-shrink-0" />
                                  {item.transport_method && <span>{item.transport_method}</span>}
                                  {item.travel_duration && (
                                    <>
                                      <span>•</span>
                                      <span>{item.travel_duration}</span>
                                    </>
                                  )}
                                </div>
                              )}

                              {item.notes && (
                                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mt-2">
                                  {item.notes}
                                </p>
                              )}

                              {item.url && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs sm:text-sm text-primary hover:text-primary/80 font-medium mt-3 transition-colors"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  詳細を見る
                                </a>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex gap-1 w-full sm:w-auto justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:bg-primary/10"
                            onClick={() => setCommentsItem(item)}
                            title="コメント"
                          >
                            <MessageSquare className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:bg-primary/10"
                            onClick={() => setPhotoGalleryItem(item)}
                            title="写真を管理"
                          >
                            <ImageIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:bg-primary/10"
                            onClick={() => handleEditItem(item)}
                            title="編集"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="hover:bg-destructive/10"
                            onClick={() => handleDeleteItem(item.id)}
                            title="削除"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <ItineraryItemDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSave={handleSaveItem}
        item={editingItem}
        itineraryStartDate={itinerary.start_date}
        itineraryEndDate={itinerary.end_date}
      />

      {photoGalleryItem && (
        <PhotoGallery
          open={!!photoGalleryItem}
          onOpenChange={(open) => {
            if (!open) setPhotoGalleryItem(null)
          }}
          itemId={photoGalleryItem.id}
          destination={photoGalleryItem.destination}
        />
      )}

      <ShareItineraryDialog
        open={isSharing}
        onOpenChange={setIsSharing}
        itineraryId={itinerary.id}
        isOwner={isOwner}
        shareEmail={shareEmail}
        setShareEmail={setShareEmail}
        shareError={shareError}
        setShareError={setShareError}
        shareSuccess={shareSuccess}
        setShareSuccess={setShareSuccess}
        sharedUsers={sharedUsers}
        setSharedUsers={setSharedUsers}
      />

      {commentsItem && (
        <CommentsSection
          open={!!commentsItem}
          onOpenChange={(open) => {
            if (!open) setCommentsItem(null)
          }}
          itemId={commentsItem.id}
          destination={commentsItem.destination}
          currentUserId={currentUserId}
        />
      )}
    </div>
  )
}
