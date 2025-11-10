"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createClient } from "@/lib/supabase/client"
import { Users, Trash2, Mail } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

type Share = {
  id: string
  user_id: string
  role: string
  email?: string
}

export function ShareItineraryDialog({
  open,
  onOpenChange,
  itineraryId,
  isOwner,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  itineraryId: string
  isOwner: boolean
}) {
  const [email, setEmail] = useState("")
  const [role, setRole] = useState<"viewer" | "editor">("viewer")
  const [shares, setShares] = useState<Share[]>([])
  const [loading, setLoading] = useState(false)

  const loadShares = async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("itinerary_shares")
      .select(`
        id,
        user_id,
        role,
        email:user_profiles!inner(email)
      `)
      .eq("itinerary_id", itineraryId)

    if (data) {
      setShares(
        data.map((share: any) => ({
          id: share.id,
          user_id: share.user_id,
          role: share.role,
          email: share.email?.email,
        })),
      )
    }
  }

  const handleAddShare = async () => {
    if (!email) return

    setLoading(true)
    const supabase = createClient()

    // Find user by email
    const { data: userData, error: userError } = await supabase
      .from("user_profiles")
      .select("id")
      .eq("email", email)
      .single()

    if (userError || !userData) {
      alert("ユーザーが見つかりません")
      setLoading(false)
      return
    }

    // Add share
    const { error } = await supabase.from("itinerary_shares").insert({
      itinerary_id: itineraryId,
      user_id: userData.id,
      role,
    })

    if (error) {
      if (error.code === "23505") {
        alert("このユーザーは既に共有されています")
      } else {
        alert("共有に失敗しました")
      }
    } else {
      setEmail("")
      loadShares()
    }

    setLoading(false)
  }

  const handleRemoveShare = async (shareId: string) => {
    const supabase = createClient()
    const { error } = await supabase.from("itinerary_shares").delete().eq("id", shareId)

    if (!error) {
      loadShares()
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (open) {
      loadShares()
    }
    onOpenChange(open)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            旅行を共有
          </DialogTitle>
          <DialogDescription>メールアドレスで他のユーザーを招待できます</DialogDescription>
        </DialogHeader>

        {isOwner && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">メールアドレス</Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="user@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={role} onValueChange={(v) => setRole(v as "viewer" | "editor")}>
                  <SelectTrigger className="w-[120px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="viewer">閲覧</SelectItem>
                    <SelectItem value="editor">編集</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button onClick={handleAddShare} disabled={loading || !email} className="w-full">
              招待する
            </Button>
          </div>
        )}

        {shares.length > 0 && (
          <div className="space-y-2">
            <Label>共有中のユーザー</Label>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {shares.map((share) => (
                <Card key={share.id} className="p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{share.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={share.role === "editor" ? "default" : "secondary"}>
                        {share.role === "editor" ? "編集者" : "閲覧者"}
                      </Badge>
                      {isOwner && (
                        <Button variant="ghost" size="icon" onClick={() => handleRemoveShare(share.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
