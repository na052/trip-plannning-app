"use client"

import type React from "react"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

type ItineraryItem = {
  id: string
  date: string
  time: string | null
  destination: string
  transport_method: string | null
  travel_duration: string | null
  url: string | null
  notes: string | null
}

type ItineraryItemDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (item: Partial<ItineraryItem>) => void
  item: ItineraryItem | null
  itineraryStartDate: string
  itineraryEndDate: string
}

export function ItineraryItemDialog({
  open,
  onOpenChange,
  onSave,
  item,
  itineraryStartDate,
  itineraryEndDate,
}: ItineraryItemDialogProps) {
  const [formData, setFormData] = useState({
    date: "",
    time: "",
    destination: "",
    transport_method: "",
    travel_duration: "",
    url: "",
    notes: "",
  })

  useEffect(() => {
    if (item) {
      setFormData({
        date: item.date || "",
        time: item.time || "",
        destination: item.destination || "",
        transport_method: item.transport_method || "",
        travel_duration: item.travel_duration || "",
        url: item.url || "",
        notes: item.notes || "",
      })
    } else {
      setFormData({
        date: itineraryStartDate,
        time: "",
        destination: "",
        transport_method: "",
        travel_duration: "",
        url: "",
        notes: "",
      })
    }
  }, [item, itineraryStartDate])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      date: formData.date,
      time: formData.time || null,
      destination: formData.destination,
      transport_method: formData.transport_method || null,
      travel_duration: formData.travel_duration || null,
      url: formData.url || null,
      notes: formData.notes || null,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{item ? "予定を編集" : "予定を追加"}</DialogTitle>
          <DialogDescription>旅程の詳細を入力してください</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="date">日付</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  min={itineraryStartDate}
                  max={itineraryEndDate}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="time">時間（任意）</Label>
                <Input
                  id="time"
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="destination">行き先</Label>
              <Input
                id="destination"
                placeholder="例：清水寺"
                value={formData.destination}
                onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="transport_method">移動手段（任意）</Label>
                <Input
                  id="transport_method"
                  placeholder="例：電車"
                  value={formData.transport_method}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      transport_method: e.target.value,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="travel_duration">移動時間（任意）</Label>
                <Input
                  id="travel_duration"
                  placeholder="例：30分"
                  value={formData.travel_duration}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      travel_duration: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="url">関連URL（任意）</Label>
              <Input
                id="url"
                type="url"
                placeholder="https://example.com"
                value={formData.url}
                onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">メモ（任意）</Label>
              <Textarea
                id="notes"
                placeholder="追加情報やメモ..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              キャンセル
            </Button>
            <Button type="submit">{item ? "更新" : "追加"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
