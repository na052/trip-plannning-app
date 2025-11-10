"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { MessageSquare, Send, Trash2 } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

type Comment = {
  id: string
  content: string
  user_id: string
  created_at: string
  user_email?: string
  reactions: Reaction[]
}

type Reaction = {
  id: string
  reaction: string
  user_id: string
  count?: number
}

const REACTIONS = ["👍", "❤️", "😊", "🎉", "👀"]

export function CommentsSection({
  open,
  onOpenChange,
  itemId,
  destination,
  currentUserId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemId: string
  destination: string
  currentUserId?: string
}) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState("")
  const [loading, setLoading] = useState(false)

  const loadComments = async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("itinerary_comments")
      .select(
        `
        id,
        content,
        user_id,
        created_at,
        email:user_profiles!inner(email)
      `,
      )
      .eq("itinerary_item_id", itemId)
      .order("created_at", { ascending: true })

    if (data) {
      const commentsWithReactions = await Promise.all(
        data.map(async (comment: any) => {
          const { data: reactions } = await supabase
            .from("comment_reactions")
            .select("id, reaction, user_id")
            .eq("comment_id", comment.id)

          // Group reactions by type
          const reactionGroups = reactions?.reduce((acc, reaction) => {
            const existing = acc.find((r) => r.reaction === reaction.reaction)
            if (existing) {
              existing.count = (existing.count || 0) + 1
              if (reaction.user_id === currentUserId) {
                existing.user_id = reaction.user_id
                existing.id = reaction.id
              }
            } else {
              acc.push({
                id: reaction.id,
                reaction: reaction.reaction,
                user_id: reaction.user_id,
                count: 1,
              })
            }
            return acc
          }, [] as Reaction[])

          return {
            id: comment.id,
            content: comment.content,
            user_id: comment.user_id,
            created_at: comment.created_at,
            user_email: comment.email?.email,
            reactions: reactionGroups || [],
          }
        }),
      )

      setComments(commentsWithReactions)
    }
  }

  const handleAddComment = async () => {
    if (!newComment.trim()) return

    setLoading(true)
    const supabase = createClient()

    const { error } = await supabase.from("itinerary_comments").insert({
      itinerary_item_id: itemId,
      content: newComment,
    })

    if (!error) {
      setNewComment("")
      loadComments()
    }

    setLoading(false)
  }

  const handleDeleteComment = async (commentId: string) => {
    const supabase = createClient()
    const { error } = await supabase.from("itinerary_comments").delete().eq("id", commentId)

    if (!error) {
      loadComments()
    }
  }

  const handleToggleReaction = async (commentId: string, reaction: string) => {
    const supabase = createClient()

    // Check if user already reacted with this reaction
    const comment = comments.find((c) => c.id === commentId)
    const existingReaction = comment?.reactions.find((r) => r.reaction === reaction && r.user_id === currentUserId)

    if (existingReaction) {
      // Remove reaction
      await supabase.from("comment_reactions").delete().eq("id", existingReaction.id)
    } else {
      // Add reaction
      await supabase.from("comment_reactions").insert({
        comment_id: commentId,
        reaction,
      })
    }

    loadComments()
  }

  const handleOpenChange = (open: boolean) => {
    if (open) {
      loadComments()
    }
    onOpenChange(open)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            {destination}のコメント
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {comments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-20" />
              <p>まだコメントがありません</p>
            </div>
          ) : (
            comments.map((comment) => (
              <Card key={comment.id} className="p-4">
                <div className="flex gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs">
                      {comment.user_email?.charAt(0).toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-sm font-medium">{comment.user_email}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(comment.created_at).toLocaleString("ja-JP")}
                      </p>
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap break-words">{comment.content}</p>

                    <div className="flex items-center gap-2 mt-3">
                      <div className="flex gap-1">
                        {REACTIONS.map((reaction) => {
                          const reactionData = comment.reactions.find((r) => r.reaction === reaction)
                          const isActive = reactionData?.user_id === currentUserId
                          return (
                            <Button
                              key={reaction}
                              variant={isActive ? "default" : "ghost"}
                              size="sm"
                              className="h-7 px-2 gap-1"
                              onClick={() => handleToggleReaction(comment.id, reaction)}
                            >
                              <span className="text-sm">{reaction}</span>
                              {reactionData && reactionData.count! > 0 && (
                                <span className="text-xs">{reactionData.count}</span>
                              )}
                            </Button>
                          )
                        })}
                      </div>

                      {comment.user_id === currentUserId && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 ml-auto"
                          onClick={() => handleDeleteComment(comment.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>

        <div className="border-t pt-4 mt-4">
          <div className="flex gap-2">
            <Textarea
              placeholder="コメントを入力..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="min-h-[80px]"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  handleAddComment()
                }
              }}
            />
          </div>
          <div className="flex justify-end mt-2">
            <Button onClick={handleAddComment} disabled={loading || !newComment.trim()} className="gap-2">
              <Send className="h-4 w-4" />
              送信
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
